import { GoogleGenAI } from '@google/genai';
import { NextResponse } from 'next/server';

let ai: any = null;

// Lazy load GoogleGenAI only when needed
function getAIClient() {
    if (!process.env.GEMINI_API_KEY) {
        return null;
    }
    if (!ai) {
        ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
    }
    return ai;
}

export async function POST(req: Request) {
    const aiClient = getAIClient();
    
    if (!aiClient) {
        console.warn("⚠️ GEMINI_API_KEY not configured - returning mock response");
        return NextResponse.json({ 
            error: 'GEMINI_API_KEY no está configurada en el servidor.',
            mock: true,
            mockData: {
                titulo: "Producto increíble [MOCK]",
                descripcion: "Esta es una descripción de ejemplo generada por el mock del sistema.",
                palabras_clave: ["producto", "mock", "demo"]
            }
        }, { status: 200 });
    }
    
    try {
        const { imageUrl, price, productName, productDescription, businessContext } = await req.json();

        if (!imageUrl) {
            return NextResponse.json({ error: 'Image URL is required' }, { status: 400 });
        }

        // 1. Fetch the image and convert it to base64 so Gemini can process it directly from the backend
        const imageResp = await fetch(imageUrl);
        if (!imageResp.ok) throw new Error('Failed to fetch image from Supabase Storage');

        const imageBuffer = await imageResp.arrayBuffer();
        const base64Image = Buffer.from(imageBuffer).toString('base64');
        const mimeType = imageResp.headers.get('content-type') || 'image/jpeg';

        // 2. Query Gemini API via fetch (bypassing SDK issues)
        const { name, location, aiContext } = businessContext || {};
        const businessInfo = name ? `Este producto pertenece al negocio "${name}"${location ? ` ubicado en ${location}` : ''}. ` : '';
        const additionalContext = aiContext ? `Contexto del negocio: ${aiContext}. ` : '';

        const nameInstruction = productName
            ? `El usuario indicó que el producto es: "${productName}". Usa ese mismo nombre exacto en el campo "nombre".`
            : `Infiere el nombre del producto a partir de la imagen y el contexto. Devuelve un nombre corto y descriptivo (máximo 4 palabras) en el campo "nombre".`;

        const descriptionInstruction = productDescription?.trim()
            ? `El usuario ya escribió la descripción: "${productDescription.trim()}". Usa exactamente esa descripción en el campo "descripcion", no la modifiques.`
            : `Genera una descripción persuasiva de máximo 20 palabras para vender este producto en el campo "descripcion".";`;

        const prompt = `${businessInfo}${additionalContext}${nameInstruction} ${descriptionInstruction}
Identifica el color predominante del producto que sea más vibrante o característico para usarlo como color de marca en su landing page.
Responde ÚNICAMENTE con un objeto JSON válido con este formato exacto (sin markdown, sin texto extra):
{"nombre":"<nombre del producto>","descripcion":"<descripción del producto>","color_hex":"<código hex, ej: #FF5733>"}`;


        const aiResponse = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${process.env.GEMINI_API_KEY}`, {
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
            console.error("Gemini API Error Detail:", aiData);
            throw new Error(aiData.error?.message || "Error al conectar con la IA de Gemini");
        }

        const rawText = aiData.candidates?.[0]?.content?.parts?.[0]?.text || '{}';

        // Parse JSON response from Gemini, stripping any markdown fences if present
        let parsedAI: { nombre?: string; descripcion?: string; color_hex?: string } = {};
        try {
            const cleaned = rawText.replace(/```json|```/g, '').trim();
            parsedAI = JSON.parse(cleaned);
        } catch {
            // Fallback: treat entire text as description
            parsedAI = { nombre: productName || 'Producto', descripcion: rawText };
        }

        const description = productDescription?.trim() || parsedAI.descripcion || 'Sin descripción generada en este momento.';
        const inferredName = parsedAI.nombre || productName || 'Producto';
        const colorHex = parsedAI.color_hex || '#FF4D00'; // Fallback brand orange

        // 3. Build Cloudinary Dynamic URL
        const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
        const priceText = encodeURIComponent(price || '$0.00');

        // We use the fetch API of cloudinary to process the remote Supabase URL directly
        // This allows us to not have to explicitly upload to cloudinary for the MVP
        // w_1024,f_webp,q_auto: Optimize size
        // l_text:Arial_80_bold:${price}: Overlay text
        // g_south_east,x_40,y_40,co_white: Position on bottom right with white color
        const cloudinaryUrl = `https://res.cloudinary.com/${cloudName}/image/fetch/w_1024,f_webp,q_auto/co_white,l_text:Arial_80_bold:${priceText}/fl_layer_apply,g_south_east,x_40,y_40/${imageUrl}`;

        return NextResponse.json({
            success: true,
            description,
            inferredName,
            colorHex,
            cloudinaryUrl,
        });
    } catch (error: any) {
        console.error('API Error:', error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
