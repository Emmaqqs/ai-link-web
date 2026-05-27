"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { Sidebar } from "@/components/Sidebar";
import { MobileHeader } from "@/components/MobileHeader";
import { MobileNavbar } from "@/components/MobileNavbar";
import { MapPin, Loader2, RefreshCw, Star, ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import { SafeMarkdown } from "@/components/SafeMarkdown";
import { isCacheFresh } from "@/lib/services/ai-cache";

interface ZoneHistoryRow {
    id: string;
    negocio_id: string;
    lat: number;
    lng: number;
    radio_metros: number;
    rubro_buscado: string | null;
    raw_places: unknown;
    resumen_ia: string | null;
    competidores_resumen: Competidor[] | null;
    generado_at: string;
    expira_at: string;
}

interface Competidor {
    nombre: string;
    direccion?: string;
    rating?: number | null;
    reviews?: number;
    tipo?: string;
    distancia_km?: number | null;
}

export default function ZonaPage() {
    const router = useRouter();
    const [profile, setProfile] = useState<any>(null);
    const [user, setUser] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [analyzing, setAnalyzing] = useState(false);
    const [resumen, setResumen] = useState<string>("");
    const [competidores, setCompetidores] = useState<Competidor[]>([]);
    const [cached, setCached] = useState(false);
    const [history, setHistory] = useState<ZoneHistoryRow[]>([]);
    const [historyLoading, setHistoryLoading] = useState(false);
    const [activeCacheUntil, setActiveCacheUntil] = useState<string | null>(null);

    useEffect(() => {
        const loadData = async () => {
            try {
                const { data: { session } } = await supabase.auth.getSession();
                if (!session) { router.push("/login"); setLoading(false); return; }
                setUser(session.user);
                const { data: profRows, error } = await supabase
                    .from("perfiles_negocio").select("*")
                    .eq("owner_id", session.user.id)
                    .order("created_at", { ascending: true })
                    .limit(1);
                if (error) throw error;
                const prof = profRows?.[0] || null;
                setProfile(prof);
                if (!prof) { router.push("/dashboard"); return; }

                await loadHistory(prof.id);
                setLoading(false);
            } catch (error) {
                console.error("Error loading marketing zone", error);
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
                .from("analisis_zona")
                .select("id, negocio_id, lat, lng, radio_metros, rubro_buscado, raw_places, resumen_ia, competidores_resumen, generado_at, expira_at")
                .eq("negocio_id", negocioId)
                .order("generado_at", { ascending: false })
                .limit(5);

            if (error) throw error;

            const rows = (data || []) as ZoneHistoryRow[];
            setHistory(rows);

            const active = rows.find(row => isCacheFresh(row.expira_at));
            setActiveCacheUntil(active?.expira_at || null);

            const latest = rows[0];
            if (latest?.resumen_ia) {
                setResumen(latest.resumen_ia);
                setCompetidores((latest.competidores_resumen || []) as Competidor[]);
                setCached(isCacheFresh(latest.expira_at));
            }
        } catch (error) {
            console.error("Error loading zone history", error);
        } finally {
            setHistoryLoading(false);
        }
    };

    const runAnalysis = async (force = false) => {
        if (!profile?.id) return;
        if (activeCacheUntil && isCacheFresh(activeCacheUntil)) {
            toast.error("Ya existe un análisis vigente. Podrás generar uno nuevo cuando venza la caché de 7 días.");
            return;
        }
        setAnalyzing(true);
        try {
            const res = await fetch("/api/analisis-zona", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ negocio_id: profile.id, force }),
            });
            const data = await res.json();
            if (!res.ok) {
                if (data.missingLocation) {
                    toast.error("Configura tu ubicación GPS en Ajustes > Mi Negocio.");
                    return;
                }
                throw new Error(data.error || "Error al analizar");
            }
            setResumen(data.resumen);
            setCompetidores(data.competidores || []);
            setCached(!!data.cached);
            await loadHistory(profile.id);
            toast.success(data.cached ? "Análisis cargado (cache 7 días)" : "Análisis generado");
        } catch (e: any) {
            toast.error(e.message);
        } finally {
            setAnalyzing(false);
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

                    <header className="mb-8 space-y-2 flex flex-col md:flex-row md:items-end md:justify-between gap-4">
                        <div>
                            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand/10 border border-brand/20 text-[10px] font-black uppercase tracking-widest text-brand mb-2">
                                <MapPin className="w-3 h-3" /> Análisis geográfico
                            </div>
                            <h1 className="text-4xl font-black tracking-tighter italic uppercase">Tu <span className="text-brand">zona</span> bajo análisis</h1>
                            <p className="text-foreground/55 font-medium text-sm mt-1">
                                Radio {profile?.radio_cobertura_km || 5}km · Rubro: {profile?.rubro || "otro"}
                            </p>
                        </div>
                        <button
                            onClick={() => runAnalysis(false)}
                            disabled={analyzing || Boolean(activeCacheUntil && isCacheFresh(activeCacheUntil))}
                            className="marketing-button-primary"
                        >
                            {analyzing ? <Loader2 className="w-5 h-5 animate-spin" /> : <RefreshCw className="w-5 h-5" />}
                            {activeCacheUntil && isCacheFresh(activeCacheUntil) ? "CACHE ACTIVA" : (resumen ? "ACTUALIZAR" : "ANALIZAR ZONA")}
                        </button>
                    </header>

                    {activeCacheUntil && isCacheFresh(activeCacheUntil) && (
                        <div className="mb-6 rounded-2xl border border-brand/20 bg-brand/5 p-4">
                            <p className="text-[10px] font-black uppercase tracking-widest text-brand mb-1">Generación bloqueada</p>
                            <p className="text-sm text-foreground/75 leading-relaxed">
                                Ya existe un análisis de zona vigente. Podrás crear uno nuevo después de {new Date(activeCacheUntil).toLocaleDateString("es-MX", { day: "2-digit", month: "short", year: "numeric" })}.
                            </p>
                        </div>
                    )}

                    <section className="mb-8">
                        <div className="flex items-center justify-between mb-4">
                            <h2 className="text-xs font-black uppercase tracking-widest text-foreground/55">Historial reciente</h2>
                            {historyLoading && <span className="text-[10px] font-bold text-foreground/45">Cargando...</span>}
                        </div>
                        <div className="grid gap-3">
                            {history.map((item: any) => (
                                <button
                                    key={item.id}
                                    onClick={() => {
                                        setResumen(item.resumen_ia || "");
                                        setCompetidores((item.competidores_resumen || []) as Competidor[]);
                                        setCached(isCacheFresh(item.expira_at));
                                    }}
                                    className={`text-left rounded-2xl border p-4 transition-colors ${item.id === history[0]?.id ? "border-brand/30 bg-brand/5" : "border-foreground/10 bg-foreground/5 hover:border-foreground/20"}`}
                                >
                                    <div className="flex items-center justify-between gap-4">
                                        <div>
                                            <p className="text-sm font-black uppercase tracking-wider">Zona</p>
                                            <p className="text-xs text-foreground/55 mt-1">
                                                {new Date(item.generado_at).toLocaleString("es-MX", { dateStyle: "medium", timeStyle: "short" })}
                                            </p>
                                        </div>
                                        <div className="text-right">
                                            <p className="text-[10px] font-black uppercase tracking-widest text-brand">{isCacheFresh(item.expira_at) ? "Activo" : "Expirado"}</p>
                                            <p className="text-xs text-foreground/45">Radio {Math.round((item.radio_metros || 0) / 1000)}km</p>
                                        </div>
                                    </div>
                                </button>
                            ))}
                            {history.length === 0 && !historyLoading && (
                                <div className="rounded-2xl border border-dashed border-foreground/10 p-5 text-sm text-foreground/55">
                                    Aún no hay análisis de zona guardados.
                                </div>
                            )}
                        </div>
                    </section>

                    {!resumen ? (
                        <div className="premium-card p-12 text-center space-y-3">
                            <div className="w-16 h-16 mx-auto rounded-full bg-brand/10 border border-brand/20 flex items-center justify-center">
                                <MapPin className="w-8 h-8 text-brand" />
                            </div>
                            <h3 className="text-xl font-black uppercase italic">Sin análisis aún</h3>
                            <p className="text-sm text-foreground/55 max-w-md mx-auto">Haz clic en analizar zona. Usaremos Google Places y la IA para mapear competidores y oportunidades en tu radio de cobertura.</p>
                        </div>
                    ) : (
                        <div className="space-y-6">
                            {cached && (
                                <p className="text-xs text-foreground/45 italic">Cache vigente (renueva cada 7 días).</p>
                            )}
                            <article className="premium-card p-8">
                                <SafeMarkdown
                                    content={resumen}
                                    className="prose prose-invert max-w-none prose-headings:font-black prose-headings:tracking-tight prose-headings:text-foreground prose-p:text-foreground/80 prose-li:text-foreground/80 prose-strong:text-foreground prose-a:text-brand prose-pre:bg-black/40 prose-pre:border prose-pre:border-foreground/10 prose-pre:rounded-2xl prose-pre:p-0 prose-code:text-brand-100"
                                />
                            </article>

                            {competidores.length > 0 && (
                                <section>
                                    <h2 className="text-xs font-black uppercase tracking-widest text-foreground/55 mb-3">Competidores detectados ({competidores.length})</h2>
                                    <div className="grid md:grid-cols-2 gap-3">
                                        {competidores.slice(0, 12).map((c, i) => (
                                            <div key={i} className="bg-foreground/5 border border-foreground/10 rounded-2xl p-4">
                                                <div className="flex items-start justify-between gap-2">
                                                    <h3 className="font-black text-sm text-foreground truncate">{c.nombre}</h3>
                                                    {c.rating != null && (
                                                        <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-400 shrink-0">
                                                            <Star className="w-3 h-3 fill-amber-400" /> {c.rating}
                                                        </span>
                                                    )}
                                                </div>
                                                <p className="text-[11px] text-foreground/45 mt-1 truncate">{c.tipo} · {c.distancia_km ?? "?"}km · {c.reviews ?? 0} reviews</p>
                                            </div>
                                        ))}
                                    </div>
                                </section>
                            )}
                        </div>
                    )}
                </div>
                <MobileNavbar />
            </main>
        </div>
    );
}
