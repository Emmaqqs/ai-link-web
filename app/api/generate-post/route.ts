import { NextResponse } from 'next/server';

export async function POST(req: Request) {
    try {
        if (!process.env.GEMINI_API_KEY) {
            console.warn("⚠️ GEMINI_API_KEY not configured - returning mock post");
            return NextResponse.json({ 
                opciones: [
                    { "label": "DIRECTO (Hard Sell)", "text": "🔥 ¡ESTO Es Increíble!\n\nEste producto es exactamente lo que necesitabas. Con un precio de $[price], es una oportunidad que no puedes dejar pasar.\n\nNo es solo un producto, es la solución a tu problema.\n\n🛍️ ¡Cómpralo ahora! [Link]" },
                    { "label": "STORYTELLING", "text": "✨ ¿Sabes qué pasó cuando descubrí este producto?\n\nCambie mi vida. No exagero. Desde el primer momento supe que esto era lo que faltaba.\n\nAhora lo quiero compartir contigo. Solo por [price].\n\n→ Haz clic aquí [Link]" },
                    { "label": "BENEFICIOS", "text": "💪 3 razones por las que NECESITAS esto:\n\n✅ Te va a ahorrar tiempo\n✅ Mejora tu calidad de vida\n✅ El mejor precio del mercado: solo [price]\n\nNo esperes más. Tu futuro agradecido te está esperando.\n\n[Link] 🎁" }
                ],
                mock: true
            });
        }

        const { imageUrl, price, productName, businessName, location, aiContext, slug, origin } = await req.json();

        if (!imageUrl) {
            return NextResponse.json({ error: 'Image URL is required' }, { status: 400 });
        }

        // 1. Fetch the image and convert it to base64
        const imageResp = await fetch(imageUrl);
        if (!imageResp.ok) throw new Error('Failed to fetch image from Storage');

        const imageBuffer = await imageResp.arrayBuffer();
        const base64Image = Buffer.from(imageBuffer).toString('base64');
        const mimeType = imageResp.headers.get('content-type') || 'image/jpeg';

        // 2. Query Gemini API
        const nameContext = productName ? `El producto u oferta es: "${productName}". ` : '';
        const businessContext = businessName ? `Mi negocio se llama "${businessName}"${location ? ` y está ubicado en ${location}` : ''}. ` : '';
        
        const [bizContext, targetPersona] = (aiContext || "").split(' | ');
        const extraContext = bizContext ? `Contexto del negocio: ${bizContext}. ` : '';
        const personaContext = targetPersona ? `TU PÚBLICO OBJETIVO ES: ${targetPersona}. Adapta el lenguaje a ellos. ` : '';
        const linkStr = (slug && origin) ? `${origin}/p/${slug}` : '[Link de la tienda]';

        const prompt = `${businessContext}${nameContext}${extraContext}${personaContext}Eres un experto Copywriter en Redes Sociales.
Basado en la imagen adjunta y en los detalles proporcionados (precio: ${price}), escribe 3 opciones de Post de venta diferentes.

ESTRUCTURA DE RESPUESTA REQUERIDA (JSON STRING):
{
  "opciones": [
    { "label": "DIRECTO (Hard Sell)", "text": "Post enfocado en la oferta, precio y gancho inmediato." },
    { "label": "STORYTELLING", "text": "Post que cuenta una pequeña historia o emoción sobre el producto." },
    { "label": "BENEFICIOS", "text": "Post que lista 3 beneficios clave de forma limpia." }
  ]
}

REGLAS PARA CADA POST:
1. Empezar con un gancho (hook) con un emoji.
2. Mencionar el precio (${price}).
3. Incluir el link: ${linkStr}
4. Máximo 4 párrafos.

IMPORTANTE: Devuelve ÚNICAMENTE el código JSON, sin decoradores como \`\`\`json.`;

        const aiResponse = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${process.env.GEMINI_API_KEY}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                contents: [{
                    parts: [
                        { text: prompt },
                        { inlineData: { data: base64Image, mimeType } }
                    ]
                }]
            })
        });

        const aiData = await aiResponse.json();
        if (!aiResponse.ok) throw new Error(aiData.error?.message || "Error Gemini");

        let rawText = aiData.candidates?.[0]?.content?.parts?.[0]?.text || '';
        let result = { opciones: [] };
        try {
            const cleanJson = rawText.replace(/```json|```/g, '').trim();
            result = JSON.parse(cleanJson);
        } catch (e) {
            result = { opciones: [{ label: "Post Generado", text: rawText }] } as any;
        }

        return NextResponse.json({
            success: true,
            opciones: (result as any).opciones || result,
        });
    } catch (error: any) {
        console.error('API Error:', error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
