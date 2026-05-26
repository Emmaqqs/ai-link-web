import { NextResponse } from 'next/server';

export async function POST(req: Request) {
    try {
        if (!process.env.GEMINI_API_KEY) {
            console.warn("⚠️ GEMINI_API_KEY not configured - returning mock insights");
            return NextResponse.json({ 
                insights: "📊 Análisis Mock:\n\n1. Tus productos más populares son los que generan más engagement.\n2. Considera hacer una oferta en los productos lentos.\n3. Combina productos complementarios para aumentar ticket promedio.\n\n(Configure GEMINI_API_KEY para análisis reales)",
                mock: true
            });
        }

        const { inventory, businessName, location, aiContext, range } = await req.json();

        if (!inventory || inventory.length === 0) {
            return NextResponse.json({ insights: "Aún no tienes suficientes artículos en tu inventario para generar estrategias cruzadas." });
        }

        // Simplify payload for Gemini Context with temporal awareness
        const dataContext = inventory.map((i: any) => ({
            name: i.metadata_ia?.nombre_producto || `Producto sin nombre (${i.id.substring(0, 4)})`,
            price: i.precio_original,
            flashSaleActive: i.metadata_ia?.flash_sale_active || false,
            clicksEnPeriodo: i.filtered_clicks ? i.filtered_clicks.length : 0,
            horariosPico: i.filtered_clicks?.map((c: any) => new Date(c.created_at).getHours()) || []
        }));

        const prompt = `Eres un Growth Hacker experto en "Offline to Online" (O2O) y analítica predictiva para el negocio "${businessName}" ${location ? `ubicado en ${location}` : ''}.
${aiContext ? `Contexto del negocio: ${aiContext}` : ''}
Tu objetivo es analizar el rendimiento del inventario en el periodo de: ${range === 'day' ? 'Hoy' : range === 'week' ? 'Esta Semana' : 'Este Mes'}.

DATOS DEL INVENTARIO Y CLICKS:
${JSON.stringify(dataContext)}

INSTRUCCIONES:
Genera un informe estratégico dividido en 3 Secciones:
1. ## 📈 Análisis de Tendencia: Identifica qué producto está "caliente" y en qué horarios la gente está haciendo más clics.
2. ## ⚡ Oferta Relámpago Sugerida: Elige el producto con más clics y sugiere un precio de "Flash Sale" agresivo para cerrar la venta hoy mismo.
3. ## 📦 Combo Estratégico: Sugiere un paquete que combine el producto más popular con uno que tenga menos clics para mover inventario estancado.

ESTILO:
- Directo, táctico, profesional pero motivador.
- Usa Emojis.
- Respuesta estrictamente en Markdown.
- No incluyas explicaciones de por qué lo haces, ve al grano.`;

        const aiResponse = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${process.env.GEMINI_API_KEY}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                contents: [{ parts: [{ text: prompt }] }]
            })
        });

        const aiData = await aiResponse.json();

        if (!aiResponse.ok) {
            console.error(aiData);
            throw new Error("No se pudo contactar a la IA estratega en este momento.");
        }

        const insightsText = aiData.candidates?.[0]?.content?.parts?.[0]?.text || "No se pudo generar estrategia en este momento.";

        return NextResponse.json({ success: true, insights: insightsText });

    } catch (e: any) {
        return NextResponse.json({ error: e.message }, { status: 500 });
    }
}
