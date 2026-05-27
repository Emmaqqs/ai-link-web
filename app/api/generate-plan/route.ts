import { NextResponse } from 'next/server';
import { llmComplete, safeJsonParse } from '@/lib/services/llm';
import { brainFromPayload, brainToPrompt } from '@/lib/services/brain';

const MOCK = {
    plan: [
        { dia: "Lunes", titulo: "Presentación de producto", formato: "Post", objetivo: "Branding", preparar: "Foto del producto" },
        { dia: "Martes", titulo: "Tutorial rápido", formato: "Reel", objetivo: "Engagement", preparar: "Video corto" },
        { dia: "Miércoles", titulo: "Oferta especial", formato: "Post", objetivo: "Venta", preparar: "Texto promocional" },
        { dia: "Jueves", titulo: "Combo recomendado", formato: "Combo", objetivo: "Venta", preparar: "Pack de 2 productos" },
        { dia: "Viernes", titulo: "Reseña cliente", formato: "Post", objetivo: "Social Proof", preparar: "Testimonio" },
        { dia: "Sábado", titulo: "Guión educativo", formato: "Reel", objetivo: "Engagement", preparar: "Contenido educativo" },
        { dia: "Domingo", titulo: "Resumen semanal", formato: "Post", objetivo: "Branding", preparar: "Recap visual" }
    ],
    mock: true as const,
};

export async function POST(req: Request) {
    try {
        const body = await req.json();
        const { inventory } = body;
        const brain = brainFromPayload(body);
        const brainBlock = brainToPrompt(brain);

        const inventoryDigest = (inventory || []).map((i: any) => ({
            name: i.metadata_ia?.nombre_producto,
            tipo: i.tipo || 'producto',
            price: i.precio_original
        }));

        const prompt = `Eres un Director de Marketing experto.

${brainBlock}

DATOS DEL INVENTARIO:
${JSON.stringify(inventoryDigest)}

INSTRUCCIÓN:
Crea un CALENDARIO DE CONTENIDO estratégico de 7 días (Lunes a Domingo).
Para cada día indica:
- Título del post.
- Formato (Post, Reel/Guion, o Combo).
- Objetivo táctico (Venta, Engagement, Branding).
- Qué preparar.

RESPONDE ÚNICAMENTE CON UN JSON VÁLIDO CON ESTA ESTRUCTURA:
{
  "plan": [
    { "dia": "Lunes", "titulo": "...", "formato": "...", "objetivo": "...", "preparar": "..." }
  ]
}

REGLAS:
- Al menos 1 Combo a la semana.
- Al menos 2 Reels/Guiones.
- Máximo 1 Oferta agresiva.
- Tono adaptado al Público Objetivo y al Tono de Marca declarados.`;

        const result = await llmComplete({
            provider: 'groq',
            prompt,
            json: true,
            temperature: 0.7,
        });

        if (!result) {
            return NextResponse.json(MOCK);
        }

        const parsed = safeJsonParse<{ plan: any[] }>(result.text);
        return NextResponse.json({ success: true, plan: parsed?.plan || [], provider: result.provider });

    } catch (e: any) {
        return NextResponse.json({ error: e.message }, { status: 500 });
    }
}
