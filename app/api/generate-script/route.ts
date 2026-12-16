import { NextResponse } from 'next/server';
import { llmComplete, safeJsonParse } from '@/lib/services/llm';
import { brainFromPayload, brainToPrompt } from '@/lib/services/brain';

const MOCK = {
    opciones: [
        { label: "GANCHO AGRESIVO", text: "[V: Primer plano] ¡MIRA ESTO! [0-5s] Te va a enamorar. [V: Zoom] Solo por hoy. [5-10s] Link en bio. [10-15s]" },
        { label: "PROBLEMA / SOLUCIÓN", text: "[V: Problema] ¿Cansado de esto? [0-5s] [V: Revelar] La solución. [5-10s] [V: Link] Link en bio. [10-15s]" },
        { label: "NARRACIÓN ESTÉTICA", text: "[V: Ambiente] Un momento especial. [0-5s] [V: Producto] Calidad. [5-10s] [V: Transición] Solo para ti. [10-15s]" }
    ],
    mock: true as const,
};

export async function POST(req: Request) {
    try {
        const body = await req.json();
        const { productName, price, description } = body;
        const brain = brainFromPayload(body);
        const brainBlock = brainToPrompt(brain);

        const prompt = `Actúa como un experto Director Creativo de TikTok y Reels.
Escribe 3 opciones de GUIÓN de 15 segundos para vender este producto.

${brainBlock}
Producto: ${productName}
Precio: $${price}
Descripción: ${description || ''}

ESTRUCTURA DE RESPUESTA REQUERIDA (JSON):
{
  "opciones": [
    { "label": "GANCHO AGRESIVO", "text": "Guion enfocado en el impacto visual y precio." },
    { "label": "PROBLEMA / SOLUCIÓN", "text": "Guion que empieza con un dolor del cliente." },
    { "label": "NARRACIÓN ESTÉTICA", "text": "Guion más elegante, enfocado en el deseo." }
  ]
}

REGLAS:
- Incluye sugerencias visuales entre paréntesis [V: Graba el producto de cerca].
- Indica los segundos aproximados.
- Máximo 3 bloques por guion.
- Adapta el tono al público objetivo y tono de marca.

IMPORTANTE: Devuelve ÚNICAMENTE el JSON.`;

        const result = await llmComplete({
            provider: 'groq',
            prompt,
            json: true,
            temperature: 0.8,
        });

        if (!result) {
            return NextResponse.json(MOCK);
        }

        const parsed = safeJsonParse<{ opciones: any[] }>(result.text);
        const opciones = parsed?.opciones || [{ label: "Guion Generado", text: result.text }];

        return NextResponse.json({ success: true, opciones, provider: result.provider });
    } catch (error: any) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
