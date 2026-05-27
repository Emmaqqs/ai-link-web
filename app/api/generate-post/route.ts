import { NextResponse } from 'next/server';
import { llmComplete, safeJsonParse } from '@/lib/services/llm';
import { brainFromPayload, brainToPrompt } from '@/lib/services/brain';

const MOCK = {
    opciones: [
        { label: "DIRECTO (Hard Sell)", text: "🔥 ¡ESTO Es Increíble!\n\nEste producto es exactamente lo que necesitabas. Con un precio de $[price], es una oportunidad que no puedes dejar pasar.\n\n🛍️ ¡Cómpralo ahora! [Link]" },
        { label: "STORYTELLING", text: "✨ ¿Sabes qué pasó cuando descubrí este producto?\n\nCambió mi vida. No exagero. Solo por [price].\n\n→ Haz clic aquí [Link]" },
        { label: "BENEFICIOS", text: "💪 3 razones por las que NECESITAS esto:\n\n✅ Te va a ahorrar tiempo\n✅ Mejora tu calidad de vida\n✅ El mejor precio del mercado: solo [price]\n\n[Link] 🎁" }
    ],
    mock: true as const,
};

export async function POST(req: Request) {
    try {
        const body = await req.json();
        const { imageUrl, price, productName, slug, origin, plannerContext, targetNetwork } = body;
        const brain = brainFromPayload(body);

        if (!imageUrl) {
            return NextResponse.json({ error: 'Image URL is required' }, { status: 400 });
        }

        const imageResp = await fetch(imageUrl);
        if (!imageResp.ok) throw new Error('Failed to fetch image from Storage');
        const imageBuffer = await imageResp.arrayBuffer();
        const base64Image = Buffer.from(imageBuffer).toString('base64');
        const mimeType = imageResp.headers.get('content-type') || 'image/jpeg';

        const nameContext = productName ? `El artículo es: "${productName}". ` : '';
        const linkStr = (slug && origin) ? `${origin}/p/${slug}` : '[Link de la tienda]';
        const brainBlock = brainToPrompt(brain);
        const plannerBlock = plannerContext
            ? `Plan del día: ${plannerContext.dia || ''} / ${plannerContext.titulo || ''}
Formato: ${plannerContext.formato || ''}
Objetivo: ${plannerContext.objetivo || ''}
Material a preparar: ${plannerContext.preparar || ''}
Red social objetivo: ${targetNetwork || 'instagram'}`
            : `Red social objetivo: ${targetNetwork || 'instagram'}`;

        const prompt = `${brainBlock}
${nameContext}

${plannerBlock}

Eres un experto Copywriter en Redes Sociales.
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
5. Adapta el tono al público objetivo y al tono de marca declarados.

IMPORTANTE: Devuelve ÚNICAMENTE el código JSON, sin decoradores como \`\`\`json.`;

        const result = await llmComplete({
            provider: 'gemini',
            prompt,
            image: { base64: base64Image, mime: mimeType },
            json: true,
        });

        if (!result) {
            return NextResponse.json(MOCK);
        }

        const parsed = safeJsonParse<{ opciones: any[] }>(result.text);
        const opciones = parsed?.opciones || [{ label: "Post Generado", text: result.text }];

        return NextResponse.json({ success: true, opciones, provider: result.provider });
    } catch (error: any) {
        console.error('API Error:', error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
