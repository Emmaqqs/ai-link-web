import { NextResponse } from 'next/server';

export async function POST(req: Request) {
    try {
        const { productName, price, businessName, location, aiContext, description } = await req.json();

        const prompt = `Actúa como un experto Director Creativo de TikTok y Reels. 
        Escribe un GUIÓN TÉCNICO de 15 segundos para vender este producto.
        
        Producto: ${productName}
        Precio: ${price}
        Negocio: ${businessName} ${location ? `en ${location}` : ''}
        Contexto del Negocio: ${aiContext || 'N/A'}
        Descripción del Producto: ${description}

        El guion debe tener 3 actos rápidos:
        1. EL GANCHO (Seg 0-3): Algo visual o una pregunta que detenga el scroll.
        2. EL VALOR (Seg 3-12): El beneficio principal y por qué comprar hoy.
        3. CTA (Seg 12-15): Cómo comprar (WhatsApp/Bio).

        Usa un lenguaje dinámico, joven y persuasivo. Incluye sugerencias de qué grabar (visuales) entre paréntesis.
        ESTRUCTURA DE RESPUESTA: 
        SOLO el texto del guion con los tiempos y visuales. No agregues "Aquí tienes el guion".`;

        const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${process.env.GEMINI_API_KEY}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                contents: [{ parts: [{ text: prompt }] }]
            })
        });

        const data = await response.json();

        if (!response.ok) {
            console.error("Gemini Script Error:", data);
            throw new Error(data.error?.message || "Error al conectar con la IA de Gemini");
        }

        const script = data.candidates?.[0]?.content?.parts?.[0]?.text || "No se pudo generar el guion debido a una restricción de contenido o error inesperado.";

        return NextResponse.json({ script });
    } catch (error: any) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
