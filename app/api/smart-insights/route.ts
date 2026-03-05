import { NextResponse } from 'next/server';

const apiKey = process.env.GEMINI_API_KEY || '';

export async function POST(req: Request) {
    try {
        const { inventory, businessName } = await req.json();

        if (!inventory || inventory.length === 0) {
            return NextResponse.json({ insights: "Aún no tienes suficientes artículos en tu inventario para generar estrategias cruzadas." });
        }

        // Simplify payload for Gemini Context
        const dataContext = inventory.map((i: any) => ({
            name: i.metadata_ia?.nombre_producto || `Producto sin nombre (${i.id.substring(0, 4)})`,
            price: i.precio_original,
            flashSaleActive: i.metadata_ia?.flash_sale_active || false,
            clicksAcumulados: i.metricas_clicks ? i.metricas_clicks.length : 0,
        }));

        const prompt = `Eres un Growth Hacker experto en "Offline to Online" (O2O) y retención, analizando el inventario digital del negocio local llamado "${businessName}". 

Aquí tienes un resumen en JSON de sus productos actuales activos, precios y sus métricas de clics:

${JSON.stringify(dataContext)}

Tu trabajo es sugerirle 3 tácticas "Smart Replenish" rápidas, súper concretas y directamente aplicables (cortas, potentes y accionables) para que venda más HOY. 
Ejemplos de tácticas esperadas basándote ÚNICAMENTE en los datos de arriba: Hacer un bundle/combo entre el más y menos clickeado, destacar el de mayor interacción con rebaja, o sugerir eliminar el que no tiene vistas.

Regresa un texto limpio, amistoso pero profesional tipo "Consultor de Silicon Valley que ayuda a PyMEs", formateado estricto en Markdown (\`##\`, \`-\`, y texto en **negritas** para énfasis). Usa algunos emojis. No agregues introducciones largas ni conclusiones innecesarias, ve al grano en 3 puntos.`;

        const aiResponse = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`, {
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

        const insightsText = aiData.candidates?.[0]?.content?.parts?.[0]?.text || "No se pudo generar estrategia en este momento corto.";

        return NextResponse.json({ success: true, insights: insightsText });

    } catch (e: any) {
        return NextResponse.json({ error: e.message }, { status: 500 });
    }
}
