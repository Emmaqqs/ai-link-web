"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { Sidebar } from "@/components/Sidebar";
import { MobileHeader } from "@/components/MobileHeader";
import { MobileNavbar } from "@/components/MobileNavbar";
import { Activity, Loader2, Stethoscope, ArrowLeft, MousePointerClick, Users, Percent } from "lucide-react";
import { toast } from "sonner";
import { SafeMarkdown } from "@/components/SafeMarkdown";
import { buildClientAiCacheKey, readClientAiCache, writeClientAiCache } from "@/lib/client-ai-cache";
import { isCacheFresh, type AiCacheRow } from "@/lib/services/ai-cache";

const RANGES = [
    { id: "week", label: "7 días" },
    { id: "month", label: "30 días" },
    { id: "quarter", label: "90 días" },
];

const RANGE_DAYS: Record<string, number> = {
    week: 7,
    month: 30,
    quarter: 90,
};

function summaryText(summary: AiCacheRow["request_summary"] | null | undefined, key: string, fallback: string) {
    const value = summary?.[key];
    return typeof value === "string" || typeof value === "number" ? String(value) : fallback;
}

export default function DiagnosticoPage() {
    const router = useRouter();
    const [profile, setProfile] = useState<any>(null);
    const [user, setUser] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [running, setRunning] = useState(false);
    const [range, setRange] = useState("month");
    const [diagnostico, setDiagnostico] = useState<string>("");
    const [metricas, setMetricas] = useState<any>(null);
    const [comparisonSummary, setComparisonSummary] = useState<string | null>(null);
    const [history, setHistory] = useState<AiCacheRow[]>([]);
    const [historyLoading, setHistoryLoading] = useState(false);
    const [activeCacheUntil, setActiveCacheUntil] = useState<string | null>(null);

    useEffect(() => {
        const loadData = async () => {
            try {
                const { data: { session } } = await supabase.auth.getSession();
                if (!session) {
                    router.push("/login");
                    setLoading(false);
                    return;
                }

                setUser(session.user);
                const { data: profRows, error } = await supabase
                    .from("perfiles_negocio")
                    .select("*")
                    .eq("owner_id", session.user.id)
                    .order("created_at", { ascending: true })
                    .limit(1);

                if (error) throw error;

                const prof = profRows?.[0] || null;
                setProfile(prof);
                if (!prof) {
                    router.push("/dashboard");
                    return;
                }

                await loadHistory(prof.id);
                setLoading(false);
            } catch (error) {
                console.error("Error loading marketing diagnosis", error);
                router.push("/dashboard");
                setLoading(false);
            }
        };

        loadData();
    }, []);

    const loadHistory = async (negocioId: string) => {
        setHistoryLoading(true);
        try {
            const { data, error } = await supabase
                .from("ai_report_cache")
                .select("id, feature, negocio_id, request_hash, request_payload, request_summary, response_markdown, comparison_summary, previous_cache_id, generated_at, expires_at")
                .eq("feature", "diagnostico_ventas")
                .eq("negocio_id", negocioId)
                .order("generated_at", { ascending: false })
                .limit(5);

            if (error) throw error;

            const rows = (data || []) as AiCacheRow[];
            setHistory(rows);

            const active = rows.find(row => isCacheFresh(row.expires_at));
            setActiveCacheUntil(active?.expires_at || null);

            const latest = rows[0];
            if (latest) {
                setDiagnostico(latest.response_markdown);
                setComparisonSummary(latest.comparison_summary || null);
                setMetricas({
                    totalClicks: Number(latest.request_summary?.totalClicks || 0),
                    totalLeads: Number(latest.request_summary?.totalLeads || 0),
                    conversionPct: Number(latest.request_summary?.conversionPct || 0),
                    periodoDias: Number(latest.request_summary?.days || 0),
                });
            }
        } catch (error) {
            console.error("Error loading diagnosis history", error);
        } finally {
            setHistoryLoading(false);
        }
    };

    const buildCurrentSnapshot = async () => {
        const days = RANGE_DAYS[range] || 30;
        const since = new Date(Date.now() - days * 86400000).toISOString();

        const [{ data: inventory }, { data: leads }, { data: zona }] = await Promise.all([
            supabase
                .from("inventario_ia")
                .select("id, tipo, metadata_ia, precio_original, copy_generado, created_at, metricas_clicks(*)")
                .eq("negocio_id", profile.id),
            supabase
                .from("leads")
                .select("id, created_at")
                .eq("negocio_id", profile.id)
                .gte("created_at", since),
            supabase
                .from("analisis_zona")
                .select("resumen_ia")
                .eq("negocio_id", profile.id)
                .order("generado_at", { ascending: false })
                .limit(1),
        ]);

        const inventoryDigest = (inventory || []).map((item: any) => {
            const clicksPeriodo = (item.metricas_clicks || []).filter((c: any) => c.created_at >= since);
            return {
                nombre: item.metadata_ia?.nombre_producto,
                tipo: item.tipo,
                precio: item.precio_original,
                copyLen: (item.copy_generado || "").length,
                clicks: clicksPeriodo.length,
                canales: [...new Set(clicksPeriodo.map((c: any) => c.canal_origen).filter(Boolean))],
            };
        });

        const totalClicks = inventoryDigest.reduce((sum: number, item: any) => sum + (item.clicks || 0), 0);
        const totalLeads = leads?.length || 0;
        const conversionPct = totalClicks > 0 ? Number(((totalLeads / totalClicks) * 100).toFixed(1)) : 0;
        const topItem = [...inventoryDigest].sort((a: any, b: any) => (b.clicks || 0) - (a.clicks || 0))[0] || null;

        return {
            days,
            requestPayload: {
                negocio_id: profile.id,
                range,
                days,
                totalClicks,
                totalLeads,
                conversionPct,
                inventoryDigest,
                zoneSummary: zona?.[0]?.resumen_ia || null,
            },
            requestSummary: {
                range,
                days,
                totalClicks,
                totalLeads,
                conversionPct,
                inventoryCount: inventoryDigest.length,
                zoneHasContext: !!zona?.[0]?.resumen_ia,
                topItemName: topItem?.nombre || null,
                topItemClicks: topItem?.clicks || 0,
            },
        };
    };

    const run = async () => {
        if (!profile?.id) return;
        if (activeCacheUntil && isCacheFresh(activeCacheUntil)) {
            toast.error("Este diagnóstico ya fue generado. Podrás volver a generarlo cuando venza la caché de 7 días.");
            return;
        }
        setRunning(true);
        try {
            const snapshot = await buildCurrentSnapshot();
            const cacheKey = buildClientAiCacheKey("diagnostico_ventas", profile.id, range);
            const fingerprint = JSON.stringify(snapshot.requestPayload);
            const cached = readClientAiCache<{ diagnostico: string; metricas: any; comparisonSummary?: string | null }>(cacheKey);

            if (cached && cached.fingerprint === fingerprint) {
                setDiagnostico(cached.data.diagnostico);
                setMetricas(cached.data.metricas);
                setComparisonSummary(cached.data.comparisonSummary || null);
                toast.success("Diagnóstico cargado desde caché");
                return;
            }

            const res = await fetch("/api/diagnostico-ventas", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ negocio_id: profile.id, range }),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || "Error");
            setDiagnostico(data.diagnostico);
            setMetricas(data.metricas);
            setComparisonSummary(data.comparisonSummary || null);
            writeClientAiCache(cacheKey, {
                fingerprint,
                generatedAt: data.generatedAt || new Date().toISOString(),
                expiresAt: data.expiresAt || new Date(Date.now() + 7 * 86400000).toISOString(),
                data: {
                    diagnostico: data.diagnostico,
                    metricas: data.metricas,
                    comparisonSummary: data.comparisonSummary || null,
                },
            });
            await loadHistory(profile.id);
            toast.success(data.cached ? "Diagnóstico cargado desde caché" : "Diagnóstico listo");
        } catch (e: any) {
            toast.error(e.message);
        } finally {
            setRunning(false);
        }
    };

    if (loading) {
        return <div className="h-screen bg-background flex items-center justify-center"><Loader2 className="w-10 h-10 animate-spin text-brand" /></div>;
    }

    return (
        <div className="min-h-screen bg-background text-foreground flex flex-col md:flex-row">
            <MobileHeader profile={profile} />
            <Sidebar profile={profile} user={user} />

            <main className="flex-1 p-6 md:p-12 pb-24 md:pb-8 overflow-y-auto">
                <div className="max-w-4xl mx-auto">
                    <Link href="/marketing" className="inline-flex items-center gap-2 text-foreground/55 hover:text-brand mb-6 text-sm font-bold">
                        <ArrowLeft className="w-4 h-4" /> Volver a Marketing
                    </Link>

                    <header className="mb-8 space-y-2">
                        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-marketing/10 border border-marketing/20 text-[10px] font-black uppercase tracking-widest text-marketing">
                            <Stethoscope className="w-3 h-3" /> Diagnóstico
                        </div>
                        <h1 className="text-4xl font-black tracking-tighter italic uppercase">¿Por qué <span className="text-marketing">no vendo</span>?</h1>
                        <p className="text-foreground/55 font-medium text-sm">La IA cruza inventario, clicks, leads y tu zona para detectar fugas.</p>
                    </header>

                    <div className="flex flex-wrap items-center gap-3 mb-6">
                        <div className="flex gap-2">
                            {RANGES.map(r => (
                                <button
                                    key={r.id}
                                    onClick={() => setRange(r.id)}
                                    className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-widest transition-colors ${range === r.id ? "bg-brand text-black" : "bg-foreground/5 text-foreground/55 hover:bg-foreground/10"}`}
                                >
                                    {r.label}
                                </button>
                            ))}
                        </div>
                        <button onClick={run} disabled={running} className="marketing-button-primary ml-auto">
                            {running ? <Loader2 className="w-5 h-5 animate-spin" /> : <Activity className="w-5 h-5" />}
                            {activeCacheUntil && isCacheFresh(activeCacheUntil) ? "CACHE ACTIVA" : diagnostico ? "RE-DIAGNOSTICAR" : "DIAGNOSTICAR"}
                        </button>
                    </div>

                    {activeCacheUntil && isCacheFresh(activeCacheUntil) && (
                        <div className="mb-6 rounded-2xl border border-brand/20 bg-brand/5 p-4">
                            <p className="text-[10px] font-black uppercase tracking-widest text-brand mb-1">Generación bloqueada</p>
                            <p className="text-sm text-foreground/75 leading-relaxed">
                                Ya existe un diagnóstico vigente. Podrás generar uno nuevo después de {new Date(activeCacheUntil).toLocaleDateString("es-MX", { day: "2-digit", month: "short", year: "numeric" })}.
                            </p>
                        </div>
                    )}

                    {metricas && (
                        <div className="grid grid-cols-3 gap-3 mb-6">
                            <div className="premium-card p-5 flex items-center gap-3">
                                <MousePointerClick className="w-5 h-5 text-brand" />
                                <div>
                                    <p className="text-xl font-black">{metricas.totalClicks}</p>
                                    <p className="text-[10px] uppercase font-bold text-foreground/55">Clicks</p>
                                </div>
                            </div>
                            <div className="premium-card p-5 flex items-center gap-3">
                                <Users className="w-5 h-5 text-marketing" />
                                <div>
                                    <p className="text-xl font-black">{metricas.totalLeads}</p>
                                    <p className="text-[10px] uppercase font-bold text-foreground/55">Leads</p>
                                </div>
                            </div>
                            <div className="premium-card p-5 flex items-center gap-3">
                                <Percent className="w-5 h-5 text-success" />
                                <div>
                                    <p className="text-xl font-black">{metricas.conversionPct}%</p>
                                    <p className="text-[10px] uppercase font-bold text-foreground/55">Conversión</p>
                                </div>
                            </div>
                        </div>
                    )}

                    {comparisonSummary && (
                        <div className="mb-6 rounded-2xl border border-brand/20 bg-brand/5 p-4">
                            <p className="text-[10px] font-black uppercase tracking-widest text-brand mb-1">Comparación vs. última ejecución</p>
                            <p className="text-sm text-foreground/75 leading-relaxed">{comparisonSummary}</p>
                        </div>
                    )}

                    <section className="mt-8 mb-8">
                        <div className="flex items-center justify-between mb-4">
                            <h2 className="text-xs font-black uppercase tracking-widest text-foreground/55">Historial reciente</h2>
                            {historyLoading && <span className="text-[10px] font-bold text-foreground/45">Cargando...</span>}
                        </div>
                        <div className="grid gap-3">
                            {history.map((item) => (
                                <button
                                    key={item.id}
                                    onClick={() => {
                                        setDiagnostico(item.response_markdown);
                                        setComparisonSummary(item.comparison_summary || null);
                                        setMetricas({
                                            totalClicks: Number(item.request_summary?.totalClicks || 0),
                                            totalLeads: Number(item.request_summary?.totalLeads || 0),
                                            conversionPct: Number(item.request_summary?.conversionPct || 0),
                                            periodoDias: Number(item.request_summary?.days || 0),
                                        });
                                    }}
                                    className={`text-left rounded-2xl border p-4 transition-colors ${item.id === history[0]?.id ? "border-brand/30 bg-brand/5" : "border-foreground/10 bg-foreground/5 hover:border-foreground/20"}`}
                                >
                                    <div className="flex items-center justify-between gap-4">
                                        <div>
                                            <p className="text-sm font-black uppercase tracking-wider">{summaryText(item.request_summary, "range", "último reporte")}</p>
                                            <p className="text-xs text-foreground/55 mt-1">
                                                {new Date(item.generated_at).toLocaleString("es-MX", { dateStyle: "medium", timeStyle: "short" })}
                                            </p>
                                        </div>
                                        <div className="text-right">
                                            <p className="text-[10px] font-black uppercase tracking-widest text-brand">{isCacheFresh(item.expires_at) ? "Activo" : "Expirado"}</p>
                                            <p className="text-xs text-foreground/45">{summaryText(item.request_summary, "topItemName", "Sin artículo top")}</p>
                                        </div>
                                    </div>
                                </button>
                            ))}
                            {history.length === 0 && !historyLoading && (
                                <div className="rounded-2xl border border-dashed border-foreground/10 p-5 text-sm text-foreground/55">
                                    Aún no hay diagnósticos guardados.
                                </div>
                            )}
                        </div>
                    </section>

                    {!diagnostico ? (
                        <div className="premium-card p-12 text-center space-y-3">
                            <div className="w-16 h-16 mx-auto rounded-full bg-marketing/10 border border-marketing/20 flex items-center justify-center">
                                <Stethoscope className="w-8 h-8 text-marketing" />
                            </div>
                            <p className="text-sm text-foreground/55 max-w-md mx-auto">Selecciona un periodo y haz clic en diagnosticar para que la IA cruce tus métricas con tu Cerebro IA y zona.</p>
                        </div>
                    ) : (
                        <article className="premium-card p-8">
                            <SafeMarkdown
                                content={diagnostico}
                                className="prose prose-invert max-w-none prose-headings:font-black prose-headings:text-foreground prose-p:text-foreground/80 prose-li:text-foreground/80 prose-strong:text-foreground prose-a:text-brand prose-pre:bg-black/40 prose-pre:border prose-pre:border-foreground/10 prose-pre:rounded-2xl prose-pre:p-0 prose-code:text-brand-100"
                            />
                        </article>
                    )}
                </div>
                <MobileNavbar />
            </main>
        </div>
    );
}
