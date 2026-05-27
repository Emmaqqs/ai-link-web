import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { llmComplete } from '@/lib/services/llm';
import { brainFromPayload, brainToPrompt } from '@/lib/services/brain';
import { buildComparisonSummary, createAiRequestHash, getLatestAiCache, getLatestFreshAiCache, storeAiCache } from '@/lib/services/ai-cache';

const supabaseAdmin = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL || '',
    process.env.SUPABASE_SERVICE_ROLE_KEY || ''
);

const CACHE_FEATURE = 'smart_insights' as const;

const MOCK_INSIGHTS = `📊 **Análisis Mock:**

1. Tus artículos más populares son los que generan más engagement.
2. Considera hacer una oferta en los artículos lentos.
3. Combina productos/servicios complementarios para aumentar ticket promedio.

(Configure GEMINI_API_KEY o GROQ_API_KEY para análisis reales)`;

export async function POST(req: Request) {
    try {
        const body = await req.json();
        const { inventory, range } = body;
        const brain = brainFromPayload(body);
        const negocioId = body.negocio_id || body.businessId || body.owner_id;

        if (!negocioId) {
            return NextResponse.json({ error: 'negocio_id requerido' }, { status: 400 });
        }

        if (!inventory || inventory.length === 0) {
            return NextResponse.json({ insights: "Aún no tienes suficientes artículos en tu inventario para generar estrategias cruzadas." });
        }

        const dataContext = inventory.map((i: any) => ({
            name: i.metadata_ia?.nombre_producto || `Producto sin nombre (${i.id.substring(0, 4)})`,
            tipo: i.tipo || 'producto',
            price: i.precio_original,
            flashSaleActive: i.metadata_ia?.flash_sale_active || false,
            clicksEnPeriodo: i.filtered_clicks ? i.filtered_clicks.length : 0,
            horariosPico: i.filtered_clicks?.map((c: any) => new Date(c.created_at).getHours()) || []
        }));

        const totalClicks = dataContext.reduce((sum: number, item: any) => sum + (item.clicksEnPeriodo || 0), 0);
        const activeItems = dataContext.filter((item: any) => (item.clicksEnPeriodo || 0) > 0).length;
        const topItem = [...dataContext].sort((a: any, b: any) => (b.clicksEnPeriodo || 0) - (a.clicksEnPeriodo || 0))[0] || null;
        const requestPayload = { inventory: dataContext, range: range || 'week' };
        const requestSummary = {
            range: range || 'week',
            inventoryCount: dataContext.length,
            totalClicks,
            activeItems,
            topItemName: topItem?.name || null,
            topItemClicks: topItem?.clicksEnPeriodo || 0,
        };
        const requestHash = createAiRequestHash(CACHE_FEATURE, requestPayload);

        const locked = await getLatestFreshAiCache(supabaseAdmin, CACHE_FEATURE, negocioId);
        if (locked) {
            return NextResponse.json({
                success: true,
                insights: locked.response_markdown,
                provider: 'cache',
                cached: true,
                cacheLocked: true,
                comparisonSummary: locked.comparison_summary,
                generatedAt: locked.generated_at,
                expiresAt: locked.expires_at,
                cacheKey: locked.request_hash,
            });
        }

        const prompt = `Eres un Growth Hacker experto en "Offline to Online" (O2O) y analítica predictiva.

${brainToPrompt(brain)}

Tu objetivo es analizar el rendimiento del inventario en el periodo de: ${range === 'day' ? 'Hoy' : range === 'week' ? 'Esta Semana' : 'Este Mes'}.

DATOS DEL INVENTARIO Y CLICKS:
${JSON.stringify(dataContext)}

INSTRUCCIONES:
Genera un informe estratégico dividido en 3 Secciones:
1. ## 📈 Análisis de Tendencia: Identifica qué artículo está "caliente" y en qué horarios la gente está haciendo más clics.
2. ## ⚡ Oferta Relámpago Sugerida: Elige el artículo con más clics y sugiere un precio de "Flash Sale" agresivo para cerrar la venta hoy mismo.
3. ## 📦 Combo Estratégico: Sugiere un paquete que combine el artículo más popular con uno que tenga menos clics para mover inventario estancado.

ESTILO:
- Directo, táctico, profesional pero motivador.
- Usa Emojis.
- Respuesta estrictamente en Markdown.
- No incluyas explicaciones de por qué lo haces, ve al grano.`;

        const result = await llmComplete({
            provider: 'groq',
            prompt,
            temperature: 0.6,
        });

        const responseMarkdown = result?.text || MOCK_INSIGHTS;
        const previous = await getLatestAiCache(supabaseAdmin, CACHE_FEATURE, negocioId);
        const comparisonSummary = buildComparisonSummary(previous?.request_summary as Record<string, unknown> | null, requestSummary);
        const stored = await storeAiCache(supabaseAdmin, {
            feature: CACHE_FEATURE,
            negocioId,
            requestHash,
            requestPayload,
            requestSummary,
            responseMarkdown,
            comparisonSummary,
            previousCacheId: previous?.id || null,
        });

        return NextResponse.json({
            success: true,
            insights: responseMarkdown,
            provider: result?.provider || 'mock',
            cached: false,
            cacheLocked: true,
            comparisonSummary,
            generatedAt: stored.generated_at,
            expiresAt: stored.expires_at,
            cacheKey: requestHash,
        });

    } catch (e: any) {
        return NextResponse.json({ error: e.message }, { status: 500 });
    }
}
