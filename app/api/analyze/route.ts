import { NextResponse } from 'next/server';
import { buildProductImageUrl } from '@/lib/cloudinary';
import { llmComplete, safeJsonParse } from '@/lib/services/llm';
import { brainToPrompt, buildBrainContext } from '@/lib/services/brain';

export async function POST(req: Request) {
    try {
        const body = await req.json();
        const { imageUrl, price, productName, productDescription, businessContext, tipo } = body;
        const itemType: 'producto' | 'servicio' = tipo === 'servicio' ? 'servicio' : 'producto';

        if (!imageUrl) {
            return NextResponse.json({ error: 'Image URL is required' }, { status: 400 });
        }

        // Si no hay key de Gemini, devolver mock (visión requiere Gemini hoy)
        if (!process.env.GEMINI_API_KEY) {
            console.warn("⚠️ GEMINI_API_KEY not configured - returning mock response");
            return NextResponse.json({
                error: 'GEMINI_API_KEY no está configurada en el servidor.',
                mock: true,
                mockData: {
                    titulo: itemType === 'servicio' ? "Servicio destacado [MOCK]" : "Producto increíble [MOCK]",
                    descripcion: "Descripción de ejemplo generada por el mock.",
                    palabras_clave: [itemType, "mock", "demo"]
                }
            }, { status: 200 });
        }

        // 1. Fetch + base64
        const imageResp = await fetch(imageUrl);
        if (!imageResp.ok) throw new Error('Failed to fetch image from Storage');
        const imageBuffer = await imageResp.arrayBuffer();
        const base64Image = Buffer.from(imageBuffer).toString('base64');
        const mimeType = imageResp.headers.get('content-type') || 'image/jpeg';

        // 2. Brain (compat con businessContext legacy)
        const brain = buildBrainContext({
            nombre_negocio: businessContext?.name,
            ubicacion: businessContext?.location,
            zona_cobertura: businessContext?.location,
            contexto_ia: businessContext?.aiContext,
        });

        const nameInstruction = productName
            ? `El usuario indicó que ${itemType === 'servicio' ? 'el servicio' : 'el producto'} es: "${productName}". Usa ese mismo nombre exacto en el campo "nombre".`
            : `Infiere el nombre a partir de la imagen y el contexto. Devuelve un nombre corto y descriptivo (máximo 4 palabras) en el campo "nombre".`;

        const descriptionInstruction = productDescription?.trim()
            ? `El usuario ya escribió la descripción: "${productDescription.trim()}". Usa exactamente esa descripción en el campo "descripcion", no la modifiques.`
            : `Genera una descripción persuasiva de máximo 20 palabras para vender ${itemType === 'servicio' ? 'este servicio' : 'este producto'} en el campo "descripcion".`;

        const colorInstruction = itemType === 'servicio'
            ? `Identifica un color que represente la imagen o el ambiente del servicio para usarlo como color de marca.`
            : `Identifica el color predominante del producto que sea más vibrante o característico para usarlo como color de marca en su landing page.`;

        const brainBlock = brainToPrompt(brain);

        const prompt = `${brainBlock}

${nameInstruction} ${descriptionInstruction}
${colorInstruction}
Responde ÚNICAMENTE con un objeto JSON válido con este formato exacto (sin markdown, sin texto extra):
{"nombre":"<nombre>","descripcion":"<descripción>","color_hex":"<código hex, ej: #FF5733>"}`;

        const result = await llmComplete({
            provider: 'gemini',
            prompt,
            image: { base64: base64Image, mime: mimeType },
            json: true,
        });

        if (!result) {
            throw new Error('No LLM provider configured');
        }

        const parsed = safeJsonParse<{ nombre?: string; descripcion?: string; color_hex?: string }>(result.text) || {};

        const description = productDescription?.trim() || parsed.descripcion || 'Sin descripción generada en este momento.';
        const inferredName = parsed.nombre || productName || (itemType === 'servicio' ? 'Servicio' : 'Producto');
        const colorHex = parsed.color_hex || '#FF4D00';

        const cloudinaryUrl = buildProductImageUrl({
            imageUrl,
            price: price || '$0.00',
            businessName: businessContext?.name || 'AI-Link',
            logoUrl: businessContext?.logoUrl,
        });

        return NextResponse.json({
            success: true,
            description,
            inferredName,
            colorHex,
            cloudinaryUrl,
            tipo: itemType,
        });
    } catch (error: any) {
        console.error('API Error:', error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
