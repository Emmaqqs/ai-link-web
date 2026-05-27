import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { llmComplete } from '@/lib/services/llm';
import { buildBrainContext, brainToPrompt } from '@/lib/services/brain';
import { buildComparisonSummary, createAiRequestHash, getLatestAiCache, getLatestFreshAiCache, storeAiCache } from '@/lib/services/ai-cache';

const supabaseAdmin = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL || '',
    process.env.SUPABASE_SERVICE_ROLE_KEY || ''
);

const RANGE_DAYS: Record<string, number> = { week: 7, month: 30, quarter: 90 };
const CACHE_FEATURE = 'diagnostico_ventas' as const;

const MOCK = {
    mock: true,
    diagnostico: `## 🔍 Hipótesis principales\n1. Tráfico bajo (pocos clicks).\n2. Conversión baja (clicks → leads).\n3. Producto/servicio sin diferenciación clara.\n\n(Configure GROQ_API_KEY o GEMINI_API_KEY para diagnóstico real)`
};

export async function POST(req: Request) {
    try {
        const { negocio_id, range } = await req.json();
        if (!negocio_id) {
            return NextResponse.json({ error: 'negocio_id requerido' }, { status: 400 });
        }

        const days = RANGE_DAYS[range || 'month'] || 30;
        const since = new Date(Date.now() - days * 86400000).toISOString();

        // 1. Perfil
        const { data: profile } = await supabaseAdmin
            .from('perfiles_negocio')
            .select('*')
            .eq('id', negocio_id)
            .single();
        if (!profile) return NextResponse.json({ error: 'Negocio no encontrado' }, { status: 404 });

        // 2. Inventario + clicks
        const { data: inventory } = await supabaseAdmin
            .from('inventario_ia')
            .select('id, tipo, metadata_ia, precio_original, copy_generado, created_at, metricas_clicks(*)')
            .eq('negocio_id', negocio_id);

        // 3. Leads del periodo
        const { data: leads } = await supabaseAdmin
            .from('leads')
            .select('id, created_at')
            .eq('negocio_id', negocio_id)
            .gte('created_at', since);

        // 4. Análisis de zona cacheado (si existe)
        const { data: zona } = await supabaseAdmin
            .from('analisis_zona')
            .select('resumen_ia, competidores_resumen')
            .eq('negocio_id', negocio_id)
            .order('generado_at', { ascending: false })
            .limit(1)
            .maybeSingle();

        const brain = buildBrainContext(profile);

        const inventoryDigest = (inventory || []).map((i: any) => {
            const clicksPeriodo = (i.metricas_clicks || []).filter((c: any) => c.created_at >= since);
            return {
                nombre: i.metadata_ia?.nombre_producto,
                tipo: i.tipo,
                precio: i.precio_original,
                copyLen: (i.copy_generado || '').length,
                clicks: clicksPeriodo.length,
                paises: [...new Set(clicksPeriodo.map((c: any) => c.pais).filter(Boolean))],
                canales: [...new Set(clicksPeriodo.map((c: any) => c.canal_origen).filter(Boolean))],
            };
        });

        const totalClicks = inventoryDigest.reduce((a, b) => a + b.clicks, 0);
        const totalLeads = leads?.length || 0;
        const conversionPct = totalClicks > 0 ? ((totalLeads / totalClicks) * 100).toFixed(1) : '0';

        const topItem = [...inventoryDigest].sort((a, b) => b.clicks - a.clicks)[0] || null;
        const requestPayload = {
            negocio_id,
            range: range || 'month',
            days,
            totalClicks,
            totalLeads,
            conversionPct: Number(conversionPct),
            inventoryDigest,
            zoneSummary: zona?.resumen_ia || null,
        };
        const requestSummary = {
            range: range || 'month',
            days,
            totalClicks,
            totalLeads,
            conversionPct: Number(conversionPct),
            inventoryCount: inventoryDigest.length,
            zoneHasContext: !!zona?.resumen_ia,
            topItemName: topItem?.nombre || null,
            topItemClicks: topItem?.clicks || 0,
        };
        const requestHash = createAiRequestHash(CACHE_FEATURE, requestPayload);

        const locked = await getLatestFreshAiCache(supabaseAdmin, CACHE_FEATURE, negocio_id);
        if (locked) {
            return NextResponse.json({
                diagnostico: locked.response_markdown,
                metricas: {
                    totalClicks,
                    totalLeads,
                    conversionPct: Number(conversionPct),
                    periodoDias: days,
                },
                provider: 'cache',
                cached: true,
                cacheLocked: true,
                comparisonSummary: locked.comparison_summary,
                generatedAt: locked.generated_at,
                expiresAt: locked.expires_at,
                cacheKey: locked.request_hash,
            });
        }

        const prompt = `Eres consultor de marketing analizando un negocio que percibe bajas ventas.

${brainToPrompt(brain)}

PERIODO ANALIZADO: últimos ${days} días.

MÉTRICAS:
- Total clicks en landings: ${totalClicks}
- Total leads capturados: ${totalLeads}
- Tasa clicks→leads: ${conversionPct}%

INVENTARIO (${inventoryDigest.length} items):
${JSON.stringify(inventoryDigest, null, 2)}

${zona?.resumen_ia ? `CONTEXTO DE ZONA (cache previa):\n${zona.resumen_ia}\n` : ''}

Genera diagnóstico en Markdown con estas 4 secciones EXACTAS:

## 🔍 Hipótesis principales (3, ordenadas por probabilidad)
Para cada hipótesis: nombre + por qué los datos la sugieren.

## 📊 Evidencia en los datos
Cita los números específicos del inventario / métricas que sustentan las hipótesis.

## 🛠️ Acciones correctivas priorizadas (3)
Cada acción: qué hacer, en cuál producto/servicio, expectativa de impacto.

## 📈 KPI a vigilar próximas 2 semanas
3 KPIs concretos y umbrales.

ESTILO: Directo, sin disclaimers, sin "como consultor". Menciona artículos por nombre.`;

        const result = await llmComplete({
            provider: 'groq',
            prompt,
            temperature: 0.5,
        });

        const responseMarkdown = result?.text || MOCK.diagnostico;
        const previous = await getLatestAiCache(supabaseAdmin, CACHE_FEATURE, negocio_id);
        const comparisonSummary = buildComparisonSummary(previous?.request_summary as Record<string, unknown> | null, requestSummary);
        const stored = await storeAiCache(supabaseAdmin, {
            feature: CACHE_FEATURE,
            negocioId: negocio_id,
            requestHash,
            requestPayload,
            requestSummary,
            responseMarkdown,
            comparisonSummary,
            previousCacheId: previous?.id || null,
        });

        return NextResponse.json({
            diagnostico: responseMarkdown,
            metricas: {
                totalClicks,
                totalLeads,
                conversionPct: Number(conversionPct),
                periodoDias: days,
            },
            provider: result?.provider || 'mock',
            cached: false,
            cacheLocked: true,
            comparisonSummary,
            generatedAt: stored.generated_at,
            expiresAt: stored.expires_at,
            cacheKey: requestHash,
        });

    } catch (e: any) {
        console.error('[diagnostico-ventas]', e);
        return NextResponse.json({ error: e.message }, { status: 500 });
    }
}
