import { NextResponse } from 'next/server';

const apiKey = process.env.GEMINI_API_KEY || '';

export async function POST(req: Request) {
    try {
        const { imageUrl, price, productName, businessName, location, aiContext, slug, origin } = await req.json();

        if (!imageUrl) {
            return NextResponse.json({ error: 'Image URL is required' }, { status: 400 });
        }

        // 1. Fetch the image and convert it to base64 so Gemini can process it directly from the backend
        const imageResp = await fetch(imageUrl);
        if (!imageResp.ok) throw new Error('Failed to fetch image from Storage');

        const imageBuffer = await imageResp.arrayBuffer();
        const base64Image = Buffer.from(imageBuffer).toString('base64');
        const mimeType = imageResp.headers.get('content-type') || 'image/jpeg';

        // 2. Query Gemini API via fetch
        const nameContext = productName ? `El producto u oferta es: "${productName}". ` : '';
        const businessContext = businessName ? `Mi negocio se llama "${businessName}"${location ? ` y está ubicado en ${location}` : ''}. ` : '';
        const extraContext = aiContext ? `Contexto del negocio: ${aiContext}. ` : '';
        const linkStr = (slug && origin) ? `${origin}/p/${slug}` : '[Link de la tienda]';

        const prompt = `${businessContext}${nameContext}${extraContext}Eres un experto Copywriter en Redes Sociales (Instagram/Facebook).
Basado en la imagen adjunta y en los detalles proporcionados (precio: ${price}), escribe un Post VENDEDOR y altamente persuasivo para publicarlo hoy mismo. 

El post debe:
1. Empezar con un gancho (hook) con un emoji llamativo.
2. Destacar 2 beneficios clave o el antojo principal del producto de la imagen.
3. Mencionar explícitamente el precio (${price}) de forma atractiva.
4. Terminar con un Call To Action (Llamado a la acción) que apunte a hacer click en este link: ${linkStr}
5. Estar formateado limpiamente, con espacios y emojis (no exageres con los emojis, máximo 5 en total).
6. Longitud máxima: 4 párrafos cortos.

Importante: Devuelve SOLO el texto del post, listo para "Copiar y Pegar". No incluyas comentarios iniciales como "Aquí tienes el copy de ventas:".`;

        const aiResponse = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                contents: [
                    {
                        parts: [
                            { text: prompt },
                            {
                                inlineData: {
                                    data: base64Image,
                                    mimeType,
                                }
                            }
                        ]
                    }
                ]
            })
        });

        const aiData = await aiResponse.json();

        if (!aiResponse.ok) {
            console.error("Gemini Post Generation Error Detail:", aiData);
            throw new Error(aiData.error?.message || "Error al conectar con la IA de Gemini");
        }

        let postCopy = aiData.candidates?.[0]?.content?.parts?.[0]?.text || 'No se pudo generar el texto.';

        return NextResponse.json({
            success: true,
            postCopy: postCopy.trim(),
        });
    } catch (error: any) {
        console.error('API Error:', error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
