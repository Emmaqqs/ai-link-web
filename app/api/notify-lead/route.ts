import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabaseAdmin = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function POST(req: Request) {
    try {
        const { negocioId, nombre, whatsapp, mensaje } = await req.json();

        if (!negocioId || !nombre || !whatsapp) {
            return NextResponse.json({ error: 'Datos incompletos' }, { status: 400 });
        }

        // Obtener email del dueño del negocio
        const { data: profile } = await supabaseAdmin
            .from('perfiles_negocio')
            .select('owner_id, nombre_negocio')
            .eq('id', negocioId)
            .single();

        if (!profile) {
            return NextResponse.json({ error: 'Negocio no encontrado' }, { status: 404 });
        }

        const { data: { user } } = await supabaseAdmin.auth.admin.getUserById(profile.owner_id);
        const ownerEmail = user?.email;

        if (!ownerEmail) {
            return NextResponse.json({ ok: true, notified: false, reason: 'No owner email found' });
        }

        // Enviar email via Resend REST API (no SDK needed)
        const resendKey = process.env.RESEND_API_KEY;
        if (!resendKey) {
            console.warn('[notify-lead] RESEND_API_KEY not set — skipping email notification');
            return NextResponse.json({ ok: true, notified: false, reason: 'RESEND_API_KEY not configured' });
        }

        const emailRes = await fetch('https://api.resend.com/emails', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${resendKey}`,
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                from: 'AI-Link <notificaciones@ai-link.app>',
                to: [ownerEmail],
                subject: `🔔 Nuevo mensaje de ${nombre} en ${profile.nombre_negocio}`,
                html: `
                    <div style="font-family:sans-serif;max-width:520px;margin:0 auto;background:#0a0a0a;color:#fff;padding:32px;border-radius:16px;border:1px solid #222;">
                        <h2 style="color:#FF4D00;margin:0 0 24px">Nuevo Lead en tu Tienda</h2>
                        <table style="width:100%;border-collapse:collapse;">
                            <tr><td style="padding:8px 0;color:#888;font-size:12px;text-transform:uppercase;letter-spacing:0.1em;">Nombre</td><td style="padding:8px 0;font-weight:bold;">${nombre}</td></tr>
                            <tr><td style="padding:8px 0;color:#888;font-size:12px;text-transform:uppercase;letter-spacing:0.1em;">WhatsApp</td><td style="padding:8px 0;font-weight:bold;">${whatsapp}</td></tr>
                            <tr><td style="padding:8px 0;color:#888;font-size:12px;text-transform:uppercase;letter-spacing:0.1em;vertical-align:top;">Mensaje</td><td style="padding:8px 0;">${mensaje}</td></tr>
                        </table>
                        <a href="https://wa.me/${whatsapp.replace(/\D/g, '')}" style="display:inline-block;margin-top:24px;background:#FF4D00;color:#fff;padding:12px 24px;border-radius:8px;font-weight:bold;text-decoration:none;">
                            Responder por WhatsApp
                        </a>
                        <p style="margin-top:32px;color:#444;font-size:11px;">AI-Link Marketing Suite</p>
                    </div>
                `,
            }),
        });

        if (!emailRes.ok) {
            const err = await emailRes.json();
            console.error('[notify-lead] Resend error:', err);
            return NextResponse.json({ ok: true, notified: false, reason: err.message });
        }

        return NextResponse.json({ ok: true, notified: true });
    } catch (err: any) {
        console.error('[notify-lead] Error:', err);
        return NextResponse.json({ error: err.message }, { status: 500 });
    }
}
