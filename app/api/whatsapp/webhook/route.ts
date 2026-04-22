import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

const META_API_VERSION = 'v21.0';

// ─── GET: Verificación del webhook con Meta ────────────────────────────────────
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const mode      = searchParams.get('hub.mode');
  const token     = searchParams.get('hub.verify_token');
  const challenge = searchParams.get('hub.challenge');

  if (mode === 'subscribe' && token === process.env.WHATSAPP_VERIFY_TOKEN) {
    console.log('[whatsapp] Webhook verificado por Meta');
    return new Response(challenge, { status: 200 });
  }

  return NextResponse.json({ error: 'Token inválido' }, { status: 403 });
}

// ─── POST: Recibir mensajes entrantes de WhatsApp ─────────────────────────────
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    // Meta espera siempre un 200 rápido, aunque ignoremos el evento
    if (body.object !== 'whatsapp_business_account') {
      return NextResponse.json({ status: 'ignored' });
    }

    for (const entry of body.entry ?? []) {
      for (const change of entry.changes ?? []) {
        if (change.field !== 'messages') continue;

        const value         = change.value;
        const phoneNumberId = value.metadata?.phone_number_id as string;
        const messages      = value.messages ?? [];

        for (const message of messages) {
          // Solo procesamos mensajes de texto por ahora
          if (message.type !== 'text') continue;

          const from   = message.from as string;   // número del cliente
          const msgId  = message.id  as string;
          const text   = (message.text?.body as string)?.trim();

          if (!text) continue;

          // Buscar el negocio vinculado a este phone_number_id
          const { data: negocio } = await supabase
            .from('perfiles_negocio')
            .select('id, nombre_negocio')
            .eq('wa_phone_number_id', phoneNumberId)
            .single();

          if (!negocio) {
            console.warn(`[whatsapp] No hay negocio vinculado a phone_number_id: ${phoneNumberId}`);
            continue;
          }

          // Marcar como leído (no bloquea el flujo)
          markAsRead(phoneNumberId, msgId).catch(() => {});

          // Obtener historial de conversación (últimos 10 mensajes)
          const { data: historial } = await supabase
            .from('whatsapp_conversaciones')
            .select('role, contenido')
            .eq('negocio_id', negocio.id)
            .eq('wa_from', from)
            .order('created_at', { ascending: true })
            .limit(10);

          // Obtener catálogo del negocio para dar contexto a Gemini
          const { data: productos } = await supabase
            .from('inventario_ia')
            .select('metadata_ia, precio_original')
            .eq('negocio_id', negocio.id)
            .eq('estado', 'completado')
            .limit(30);

          const catalogoTexto = (productos ?? [])
            .map((p) => {
              const meta = p.metadata_ia as Record<string, any>;
              const nombre = meta?.nombre || 'Producto';
              const precio = `$${p.precio_original}`;
              const desc   = meta?.descripcion ? ` — ${meta.descripcion}` : '';
              const oferta = meta?.flash_sale_active
                ? ` (Oferta: ${meta.flash_sale_discount}% dto.)`
                : '';
              return `• ${nombre}: ${precio}${desc}${oferta}`;
            })
            .join('\n') || 'No hay productos disponibles en este momento.';

          const systemContext = `Eres un asistente de ventas de "${negocio.nombre_negocio}" en WhatsApp.
Responde de forma concisa (máximo 3 oraciones), en español, y orienta siempre hacia la compra.
NO inventes precios ni información que no tengas en el catálogo.
Si no puedes ayudar, invita a escribir directamente al vendedor.

Catálogo actual:
${catalogoTexto}`;

          // Construir historial en formato Gemini
          const geminiHistory = (historial ?? []).map((m) => ({
            role: m.role === 'bot' ? 'model' : 'user',
            parts: [{ text: m.contenido }],
          }));

          // Llamar a Gemini
          const geminiRes = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${process.env.GEMINI_API_KEY}`,
            {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                system_instruction: { parts: [{ text: systemContext }] },
                contents: [
                  ...geminiHistory,
                  { role: 'user', parts: [{ text }] },
                ],
                generationConfig: { maxOutputTokens: 300, temperature: 0.7 },
              }),
            }
          );

          const geminiData = await geminiRes.json();
          const reply: string =
            geminiData.candidates?.[0]?.content?.parts?.[0]?.text ||
            'Disculpa, no pude procesar tu mensaje. Por favor, escríbenos directamente.';

          // Guardar ambos mensajes en el historial
          await supabase.from('whatsapp_conversaciones').insert([
            { negocio_id: negocio.id, wa_from: from, role: 'user', contenido: text  },
            { negocio_id: negocio.id, wa_from: from, role: 'bot',  contenido: reply },
          ]);

          // Enviar respuesta al cliente por WhatsApp
          await sendWhatsAppMessage(phoneNumberId, from, reply);
        }
      }
    }

    return NextResponse.json({ status: 'ok' });
  } catch (err: any) {
    console.error('[whatsapp webhook]', err);
    // Siempre devolver 200 a Meta para evitar reintentos
    return NextResponse.json({ status: 'error', message: err.message });
  }
}

// ─── Helpers Meta Cloud API ───────────────────────────────────────────────────

async function sendWhatsAppMessage(phoneNumberId: string, to: string, message: string) {
  const res = await fetch(
    `https://graph.facebook.com/${META_API_VERSION}/${phoneNumberId}/messages`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${process.env.WHATSAPP_ACCESS_TOKEN}`,
      },
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        to,
        type: 'text',
        text: { body: message },
      }),
    }
  );

  if (!res.ok) {
    const err = await res.json();
    console.error('[whatsapp] Error al enviar mensaje:', err);
  }
}

async function markAsRead(phoneNumberId: string, messageId: string) {
  await fetch(
    `https://graph.facebook.com/${META_API_VERSION}/${phoneNumberId}/messages`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${process.env.WHATSAPP_ACCESS_TOKEN}`,
      },
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        status: 'read',
        message_id: messageId,
      }),
    }
  );
}
