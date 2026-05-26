import { NextResponse } from 'next/server';

export async function POST(req: Request) {
    try {
        if (!process.env.GEMINI_API_KEY) {
            console.warn("⚠️ GEMINI_API_KEY not configured - returning mock plan");
            return NextResponse.json({ 
                plan: [
                    { "dia": "Lunes", "titulo": "Presentación de producto", "formato": "Post", "objetivo": "Branding", "preparar": "Foto del producto" },
                    { "dia": "Martes", "titulo": "Tutorial rápido", "formato": "Reel", "objetivo": "Engagement", "preparar": "Video corto" },
                    { "dia": "Miércoles", "titulo": "Oferta especial", "formato": "Post", "objetivo": "Venta", "preparar": "Texto promocional" },
                    { "dia": "Jueves", "titulo": "Combo recomendado", "formato": "Combo", "objetivo": "Venta", "preparar": "Pack de 2 productos" },
                    { "dia": "Viernes", "titulo": "Reseña cliente", "formato": "Post", "objetivo": "Social Proof", "preparar": "Testimonio" },
                    { "dia": "Sábado", "titulo": "Guión educativo", "formato": "Reel", "objetivo": "Engagement", "preparar": "Contenido educativo" },
                    { "dia": "Domingo", "titulo": "Resumen semanal", "formato": "Post", "objetivo": "Branding", "preparar": "Recap visual" }
                ],
                mock: true
            });
        }

        const { inventory, businessName, aiContext } = await req.json();

        const [bizContext, targetPersona] = (aiContext || "").split(' | ');

        const prompt = `Eres un Director de Marketing experto para el negocio "${businessName}".
Contexto: ${bizContext}
Público Objetivo: ${targetPersona}

DATOS DEL INVENTARIO:
${JSON.stringify(inventory.map((i: any) => ({ name: i.metadata_ia?.nombre_producto, price: i.precio_original })))}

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
    { "dia": "Lunes", "titulo": "...", "formato": "...", "objetivo": "...", "preparar": "..." },
    ...
  ]
}

REGLAS:
- Al menos 1 Combo a la semana.
- Al menos 2 Reels/Guiones.
- Máximo 1 Oferta agresiva.
- Tono adaptado al Público Objetivo.`;

        const aiResponse = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${process.env.GEMINI_API_KEY}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                contents: [{ parts: [{ text: prompt }] }]
            })
        });

        const aiData = await aiResponse.json();
        if (!aiResponse.ok) throw new Error("Error Gemini Plan");

        const rawText = aiData.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
        let result = { plan: [] };
        try {
            const cleanJson = rawText.replace(/```json|```/g, '').trim();
            result = JSON.parse(cleanJson);
        } catch (e) {
            result = { plan: [] };
        }

        return NextResponse.json({ success: true, plan: result.plan });

    } catch (e: any) {
        return NextResponse.json({ error: e.message }, { status: 500 });
    }
}
