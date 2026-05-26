import { NextResponse } from 'next/server';

export async function POST(req: Request) {
    try {
        if (!process.env.GEMINI_API_KEY) {
            console.warn("⚠️ GEMINI_API_KEY not configured - returning mock script");
            return NextResponse.json({ 
                opciones: [
                    { "label": "GANCHO AGRESIVO", "text": "[V: Primer plano del producto] ¡MIRA ESTO! [0-5s] Este producto te va a enamorar. [V: Efecto de zoom] Solo por hoy. [5-10s] ¿Esperas qué? [V: Call to action] Link en bio. [10-15s]" },
                    { "label": "PROBLEMA / SOLUCIÓN", "text": "[V: Problema relatable] ¿Cansado de esto? [0-5s] Existe una solución. [V: Revelar producto] Este es nuestro producto. [5-10s] Cambia tu vida hoy. [V: Link] Link en bio. [10-15s]" },
                    { "label": "NARRACIÓN ESTÉTICA", "text": "[V: Ambiente elegante] Un momento especial requiere algo especial. [0-5s] [V: Producto en acción] Descubre la calidad. [5-10s] [V: Transición suave] Solo para ti. [10-15s]" }
                ],
                mock: true
            });
        }

        const { productName, price, businessName, location, aiContext, description } = await req.json();

        const [bizContext, targetPersona] = (aiContext || "").split(' | ');
        const personaContext = targetPersona ? `TU PÚBLICO OBJETIVO ES: ${targetPersona}. Adapta el tono a ellos. ` : '';

        const prompt = `Actúa como un experto Director Creativo de TikTok y Reels. 
Escribe 3 opciones de GUIÓN de 15 segundos para vender este producto.

${personaContext}
Producto: ${productName}
Precio: $${price}
Negocio: ${businessName} ${location ? `en ${location}` : ''}
Contexto: ${bizContext}
Descripción: ${description}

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

IMPORTANTE: Devuelve ÚNICAMENTE el JSON.`;

        const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${process.env.GEMINI_API_KEY}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                contents: [{ parts: [{ text: prompt }] }]
            })
        });

        const data = await response.json();
        if (!response.ok) throw new Error(data.error?.message || "Error Gemini");

        let rawText = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
        let result = { opciones: [] };
        try {
            const cleanJson = rawText.replace(/```json|```/g, '').trim();
            result = JSON.parse(cleanJson);
        } catch (e) {
            result = { opciones: [{ label: "Guion Generado", text: rawText }] } as any;
        }

        return NextResponse.json({ 
            success: true,
            opciones: (result as any).opciones || result
        });
    } catch (error: any) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
