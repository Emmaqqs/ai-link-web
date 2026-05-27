"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { Sidebar } from "@/components/Sidebar";
import { MobileHeader } from "@/components/MobileHeader";
import { MobileNavbar } from "@/components/MobileNavbar";
import { Sparkles, Loader2, ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import { SafeMarkdown } from "@/components/SafeMarkdown";
import { buildClientAiCacheKey, readClientAiCache, writeClientAiCache } from "@/lib/client-ai-cache";
import { isCacheFresh, type AiCacheRow } from "@/lib/services/ai-cache";

const RANGES = [
    { id: "day", label: "Hoy" },
    { id: "week", label: "Semana" },
    { id: "month", label: "Mes" },
];

function summaryText(summary: AiCacheRow["request_summary"] | null | undefined, key: string, fallback: string) {
    const value = summary?.[key];
    return typeof value === "string" || typeof value === "number" ? String(value) : fallback;
}

export default function InsightsPage() {
    const router = useRouter();
    const [profile, setProfile] = useState<any>(null);
    const [user, setUser] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [generating, setGenerating] = useState(false);
    const [range, setRange] = useState("week");
    const [insights, setInsights] = useState<string>("");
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
                console.error("Error loading marketing insights", error);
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
                .eq("feature", "smart_insights")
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
                setInsights(latest.response_markdown);
                setComparisonSummary(latest.comparison_summary || null);
            }
        } catch (error) {
            console.error("Error loading insights history", error);
        } finally {
            setHistoryLoading(false);
        }
    };

    const run = async () => {
        if (!profile?.id) return;
        if (activeCacheUntil && isCacheFresh(activeCacheUntil)) {
            toast.error("Estos insights ya fueron generados. Podrás volver a generarlos cuando venza la caché de 7 días.");
            return;
        }
        setGenerating(true);
        try {
            const since = new Date(Date.now() - (range === "day" ? 1 : range === "week" ? 7 : 30) * 86400000).toISOString();
            const { data: inv } = await supabase
                .from("inventario_ia")
                .select("id, tipo, metadata_ia, precio_original, metricas_clicks(*)")
                .eq("negocio_id", profile.id);

            const inventoryWithFiltered = (inv || []).map((i: any) => ({
                ...i,
                filtered_clicks: (i.metricas_clicks || []).filter((c: any) => c.created_at >= since),
            }));

            const requestPayload = {
                negocio_id: profile.id,
                range,
                inventory: inventoryWithFiltered.map((item: any) => ({
                    id: item.id,
                    tipo: item.tipo,
                    precio_original: item.precio_original,
                    nombre: item.metadata_ia?.nombre_producto || null,
                    filteredClicks: item.filtered_clicks.map((c: any) => c.created_at),
                })),
            };
            const cacheKey = buildClientAiCacheKey("smart_insights", profile.id, range);
            const fingerprint = JSON.stringify(requestPayload);
            const cached = readClientAiCache<{ insights: string; comparisonSummary?: string | null }>(cacheKey);

            if (cached && cached.fingerprint === fingerprint) {
                setInsights(cached.data.insights);
                setComparisonSummary(cached.data.comparisonSummary || null);
                toast.success("Insights cargados desde caché");
                return;
            }

            const res = await fetch("/api/smart-insights", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    inventory: inventoryWithFiltered,
                    negocio_id: profile.id,
                    businessName: profile.nombre_negocio,
                    location: profile.zona_cobertura || profile.ubicacion,
                    aiContext: profile.contexto_ia,
                    rubro: profile.rubro,
                    range,
                }),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error);
            setInsights(data.insights);
            setComparisonSummary(data.comparisonSummary || null);
            writeClientAiCache(cacheKey, {
                fingerprint,
                generatedAt: data.generatedAt || new Date().toISOString(),
                expiresAt: data.expiresAt || new Date(Date.now() + 7 * 86400000).toISOString(),
                data: {
                    insights: data.insights,
                    comparisonSummary: data.comparisonSummary || null,
                },
            });
            await loadHistory(profile.id);
            toast.success(data.cached ? "Insights cargados desde caché" : "Insights generados");
        } catch (e: any) {
            toast.error(e.message);
        } finally {
            setGenerating(false);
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
                        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-purple-500/10 border border-purple-500/20 text-[10px] font-black uppercase tracking-widest text-purple-400">
                            <Sparkles className="w-3 h-3" /> Predictivo
                        </div>
                        <h1 className="text-4xl font-black tracking-tighter italic uppercase">Smart <span className="text-brand">Insights</span></h1>
                        <p className="text-foreground/55 font-medium text-sm">Tendencias, ofertas relámpago y combos sugeridos por IA.</p>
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
                        <button onClick={run} disabled={generating || Boolean(activeCacheUntil && isCacheFresh(activeCacheUntil))} className="marketing-button-primary ml-auto">
                            {generating ? <Loader2 className="w-5 h-5 animate-spin" /> : <Sparkles className="w-5 h-5" />}
                            {activeCacheUntil && isCacheFresh(activeCacheUntil) ? "CACHE ACTIVA" : insights ? "RE-GENERAR" : "GENERAR INSIGHTS"}
                        </button>
                    </div>

                    {activeCacheUntil && isCacheFresh(activeCacheUntil) && (
                        <div className="mb-6 rounded-2xl border border-brand/20 bg-brand/5 p-4">
                            <p className="text-[10px] font-black uppercase tracking-widest text-brand mb-1">Generación bloqueada</p>
                            <p className="text-sm text-foreground/75 leading-relaxed">
                                Ya existe un insight vigente. Podrás crear uno nuevo después de {new Date(activeCacheUntil).toLocaleDateString("es-MX", { day: "2-digit", month: "short", year: "numeric" })}.
                            </p>
                        </div>
                    )}

                    <section className="mt-2 mb-8">
                        <div className="flex items-center justify-between mb-4">
                            <h2 className="text-xs font-black uppercase tracking-widest text-foreground/55">Historial reciente</h2>
                            {historyLoading && <span className="text-[10px] font-bold text-foreground/45">Cargando...</span>}
                        </div>
                        <div className="grid gap-3">
                            {history.map((item) => (
                                <button
                                    key={item.id}
                                    onClick={() => {
                                        setInsights(item.response_markdown);
                                        setComparisonSummary(item.comparison_summary || null);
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
                                    Aún no hay insights guardados.
                                </div>
                            )}
                        </div>
                    </section>

                    {comparisonSummary && (
                        <div className="mb-6 rounded-2xl border border-brand/20 bg-brand/5 p-4">
                            <p className="text-[10px] font-black uppercase tracking-widest text-brand mb-1">Comparación vs. última ejecución</p>
                            <p className="text-sm text-foreground/75 leading-relaxed">{comparisonSummary}</p>
                        </div>
                    )}

                    {!insights ? (
                        <div className="premium-card p-12 text-center">
                            <p className="text-sm text-foreground/55 max-w-md mx-auto">Haz clic en generar insights para que la IA analice tu inventario y sugiera ofertas, combos y horarios pico.</p>
                        </div>
                    ) : (
                        <article className="premium-card p-8">
                            <SafeMarkdown
                                content={insights}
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
