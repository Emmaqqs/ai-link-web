import { GoogleGenAI } from '@google/genai';
import { NextResponse } from 'next/server';

const apiKey = process.env.GEMINI_API_KEY || '';
const ai = new GoogleGenAI({ apiKey });

export async function POST(req: Request) {
    try {
        const { imageUrl, price, productName } = await req.json();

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
        const nameContext = productName ? `El producto es un/una "${productName}". ` : '';
        const prompt = `${nameContext}Genera ÚNICAMENTE una descripción persuasiva para vender este producto. Obligatorio: la respuesta debe ser una sola oración, de máximo 15 palabras. No incluyas opciones, numeración, introducciones, comillas, ni texto adicional.`;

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
            console.error("Gemini API Error Detail:", aiData);
            throw new Error(aiData.error?.message || "Error al conectar con la IA de Gemini");
        }

        const description = aiData.candidates?.[0]?.content?.parts?.[0]?.text || 'Sin descripción generada en este momento.';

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
            cloudinaryUrl,
        });
    } catch (error: any) {
        console.error('API Error:', error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
