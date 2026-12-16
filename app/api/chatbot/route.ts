import { NextResponse } from 'next/server';

export async function POST(req: Request) {
    if (!process.env.GEMINI_API_KEY) {
        return NextResponse.json({ error: 'GEMINI_API_KEY no configurada' }, { status: 500 });
    }

    try {
        const { message, productName, metadata, businessContext, conversationHistory } = await req.json();

        if (!message?.trim()) {
            return NextResponse.json({ error: 'Mensaje vacío' }, { status: 400 });
        }

        const businessBlock = businessContext ? `\nInformación del negocio:\n${businessContext}\n` : '';
        const systemContext = `Eres un asistente de ventas experto y amigable para el producto "${productName}".${businessBlock}
Información del producto:
- Nombre: ${productName}
- Descripción: ${metadata?.descripcion || 'Producto de alta calidad'}
- Categoría: ${metadata?.categoria || 'General'}
- En oferta flash: ${metadata?.flash_sale_active ? `Sí, ${metadata.flash_sale_discount}% de descuento` : 'No'}
Responde de manera concisa (máximo 2-3 oraciones), en español, y orienta siempre hacia la compra.
NO inventes precios ni información que no tengas. Si no sabes algo, di que contacten al vendedor por WhatsApp.`;

        const history = (conversationHistory || []).map((m: { role: string; content: string }) => ({
            role: m.role === 'bot' ? 'model' : 'user',
            parts: [{ text: m.content }],
        }));

        const response = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${process.env.GEMINI_API_KEY}`,
            {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    system_instruction: { parts: [{ text: systemContext }] },
                    contents: [
                        ...history,
                        { role: 'user', parts: [{ text: message }] },
                    ],
                    generationConfig: { maxOutputTokens: 200, temperature: 0.7 },
                }),
            }
        );

        const data = await response.json();
        if (!response.ok) throw new Error(data.error?.message || 'Error Gemini API');

        const reply = data.candidates?.[0]?.content?.parts?.[0]?.text || 'No pude procesar tu consulta. Contacta al vendedor por WhatsApp.';
        return NextResponse.json({ reply });
    } catch (err: any) {
        console.error('[chatbot]', err);
        return NextResponse.json({ error: err.message }, { status: 500 });
    }
}
