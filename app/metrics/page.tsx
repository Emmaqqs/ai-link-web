"use client";

import { useState, useEffect, useMemo } from "react";
import { supabase } from "@/lib/supabase";
import { useRouter } from "next/navigation";
import { 
  Sparkles, Loader2, TrendingUp, Clock, BrainCircuit 
} from "lucide-react";
import { subWeeks, subMonths, isAfter, format, startOfDay } from "date-fns";
import { toast } from "sonner";

import { useInventory } from "@/hooks/useInventory";
import { Sidebar } from "@/components/Sidebar";
import { MobileHeader } from "@/components/MobileHeader";
import { MobileNavbar } from "@/components/MobileNavbar";
import { InfoBox } from "@/components/ui/InfoBox";

export default function Metrics() {
    const router = useRouter();
    const [user, setUser] = useState<any>(null);
    const [profile, setProfile] = useState<any>(null);
    const [loadingInitial, setLoadingInitial] = useState(true);
    const [timeRange, setTimeRange] = useState<"day" | "week" | "month">("week");

    // Smart Insights (AI Insights)
    const [smartInsights, setSmartInsights] = useState<string | null>(null);
    const [loadingInsights, setLoadingInsights] = useState(false);

    const { 
        history, 
        fetchHistory 
    } = useInventory(profile?.id);

    useEffect(() => {
        checkUser();
    }, []);

    useEffect(() => {
        if (profile?.id) {
            fetchHistory();
        }
    }, [profile, fetchHistory]);

    const checkUser = async () => {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session) {
            router.push("/login");
            return;
        }
        setUser(session.user);
        await loadProfile(session.user.id);
    };

    const loadProfile = async (userId: string) => {
        try {
            const { data } = await supabase
                .from("perfiles_negocio")
                .select("*")
                .eq("owner_id", userId)
                .single();

            if (data) {
                setProfile(data);
            }
        } catch (err: any) {
            console.error(err);
        } finally {
            setLoadingInitial(false);
        }
    };

    // Filtered data based on timeRange
    const filteredHistory = useMemo(() => {
        const now = new Date();
        let startDate: Date;

        if (timeRange === "day") startDate = startOfDay(now);
        else if (timeRange === "week") startDate = subWeeks(now, 1);
        else startDate = subMonths(now, 1);

        return history.map(item => ({
            ...item,
            filtered_clicks: (item as any).metricas_clicks?.filter((c: any) => isAfter(new Date(c.created_at), startDate)) || []
        }));
    }, [history, timeRange]);

    const stats = useMemo(() => {
        const totalClicks = filteredHistory.reduce((acc, item) => acc + item.filtered_clicks.length, 0);
        const sortedByClicks = [...filteredHistory].sort((a, b) => b.filtered_clicks.length - a.filtered_clicks.length);
        const topProduct = sortedByClicks[0];

        // Recommendations
        const recommendations = [];
        if (topProduct && topProduct.filtered_clicks.length > 5 && !topProduct.metadata_ia?.flash_sale_active) {
            recommendations.push({
                type: 'FLASH',
                title: 'Detectado Tráfico Inusual',
                desc: `${topProduct.metadata_ia?.nombre_producto} está recibiendo muchos clicks. ¡Lanza una oferta flash para cerrar ventas!`,
                actionLabel: 'Activar Oferta -20%',
                productId: topProduct.id
            });
        }

        if (sortedByClicks.length >= 3 && sortedByClicks[0].filtered_clicks.length > 5) {
            recommendations.push({
                type: 'VIDEO_ADS',
                title: 'Crea un Video Reel de tus Top 3',
                desc: `Tus productos más vistos están listos para un video automatizado. Súbelo a TikTok y aumenta el alcance.`,
                actionLabel: 'Diseñar Video',
                link: '/creator/video',
                ids: sortedByClicks.slice(0, 3).map(p => p.id)
            });
        }

        if (sortedByClicks.length >= 2 && sortedByClicks[0].filtered_clicks.length > 3 && sortedByClicks[1].filtered_clicks.length > 3) {
            recommendations.push({
                type: 'COMBO',
                title: 'Oportunidad de Combo',
                desc: `Tus dos productos estrella están calientes. Crea un combo para aumentar el ticket promedio.`,
                actionLabel: 'Diseñar Combo IA',
                ids: [sortedByClicks[0].id, sortedByClicks[1].id]
            });
        }

        // Simple day-by-day click map for the chart
        const clickTrend: Record<string, number> = {};
        filteredHistory.forEach(item => {
            item.filtered_clicks.forEach((c: any) => {
                const day = format(new Date(c.created_at), "dd/MM");
                clickTrend[day] = (clickTrend[day] || 0) + 1;
            });
        });

        return { totalClicks, topProduct, clickTrend, recommendations };
    }, [filteredHistory]);

    const { 
        handleFlashSale 
    } = useInventory();

    const applyAction = async (rec: any) => {
        if (rec.type === 'FLASH') {
            try {
                await handleFlashSale(rec.productId, "20", "24");
                toast.success("¡Oferta Flash activada con éxito!");
                fetchHistory();
            } catch (err: any) {
                toast.error("Error: " + err.message);
            }
        } else if (rec.type === 'COMBO') {
            window.open(`/combo?ids=${rec.ids.join(',')}`, '_blank');
        }
    };

    const handleGetInsights = async () => {
        setLoadingInsights(true);
        try {
            const res = await fetch('/api/smart-insights', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    inventory: filteredHistory,
                    businessName: profile?.nombre_negocio,
                    location: profile?.ubicacion,
                    aiContext: profile?.contexto_ia,
                    range: timeRange
                })
            });
            const json = await res.json();
            if (!res.ok) throw new Error(json.error || "Error obteniendo insights de IA");

            setSmartInsights(json.insights);
            toast.success("Insights generados con éxito");
        } catch (error: any) {
            toast.error(error.message);
        } finally {
            setLoadingInsights(false);
        }
    }

    if (loadingInitial) {
        return <div className="min-h-screen bg-black flex items-center justify-center text-white"><Loader2 className="w-10 h-10 animate-spin text-purple-500" /></div>;
    }

    return (
        <div className="min-h-screen bg-black text-white font-sans flex flex-col md:flex-row">
            <MobileHeader profile={profile} />
            <Sidebar profile={profile} user={user} />

            <main className="flex-1 overflow-y-auto relative p-6 md:p-12 mb-20 md:mb-0">
                <div className="max-w-7xl mx-auto">
                    <header className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
                        <div>
                            <h1 className="text-4xl font-black tracking-tighter mb-2 italic">MACHINE INTELLIGENCE</h1>
                            <p className="text-white/40 font-medium">Comportamiento del consumidor analizado en tiempo real.</p>
                        </div>

                        {/* Time Filter */}
                        <div className="flex bg-white/5 border border-white/10 p-1.5 rounded-2xl">
                            {(["day", "week", "month"] as const).map((r) => (
                                <button
                                    key={r}
                                    onClick={() => setTimeRange(r)}
                                    className={`px-6 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${timeRange === r ? "bg-white text-black shadow-lg" : "text-white/40 hover:text-white"}`}
                                >
                                    {r === "day" ? "Hoy" : r === "week" ? "Semana" : "Mes"}
                                </button>
                            ))}
                        </div>
                    </header>

                    {/* Stats Grid */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
                        <InfoBox className="relative overflow-hidden group border-purple-500/20">
                            <div className="absolute -right-4 -top-4 w-24 h-24 bg-purple-500/10 rounded-full blur-2xl" />
                            <p className="text-white/40 text-[10px] font-black uppercase tracking-widest mb-4 flex items-center gap-2">
                                <TrendingUp className="w-3 h-3 text-purple-400" /> TRÁFICO TOTAL
                            </p>
                            <p className="text-6xl font-black text-white mb-2 tracking-tighter italic">{stats.totalClicks}</p>
                            <p className="text-white/20 text-xs font-mono">clicks registrados</p>
                        </InfoBox>

                        <InfoBox className="relative overflow-hidden group border-green-500/20">
                            <div className="absolute -right-4 -top-4 w-24 h-24 bg-green-500/10 rounded-full blur-2xl" />
                            <p className="text-white/40 text-[10px] font-black uppercase tracking-widest mb-4 flex items-center gap-2">
                                <TrendingUp className="w-3 h-3 text-green-400" /> BEST SELLER
                            </p>
                            {stats.topProduct && stats.topProduct.filtered_clicks.length > 0 ? (
                                <div>
                                    <p className="text-lg font-bold text-white truncate mb-1">
                                        {(stats.topProduct as any).metadata_ia?.nombre_producto || "PRODUCTO ID: " + stats.topProduct.landing_page_slug.toUpperCase()}
                                    </p>
                                    <p className="text-green-400 text-4xl font-black italic">{stats.topProduct.filtered_clicks.length}</p>
                                    <p className="text-white/20 text-xs font-mono uppercase tracking-widest mt-1">interacciones</p>
                                </div>
                            ) : (
                                <div className="py-2 italic text-white/20 text-sm">CALCULANDO...</div>
                            )}
                        </InfoBox>

                        <InfoBox className="relative overflow-hidden group border-blue-500/20">
                            <div className="absolute -right-4 -top-4 w-24 h-24 bg-blue-500/10 rounded-full blur-2xl" />
                            <p className="text-white/40 text-[10px] font-black uppercase tracking-widest mb-4 flex items-center gap-2">
                                <Clock className="w-3 h-3 text-blue-400" /> TENDENCIA TEMPORAL
                            </p>
                            <div className="flex items-end gap-1.5 h-16 mt-2">
                                {Object.entries(stats.clickTrend).slice(-7).map(([day, count], idx) => {
                                    const max = Math.max(...Object.values(stats.clickTrend), 1);
                                    const height = (count / max) * 100;
                                    return (
                                        <div key={idx} className="flex-1 flex flex-col items-center gap-2 group/bar">
                                            <div
                                                className="w-full bg-white/10 rounded-full group-hover/bar:bg-purple-500/50 transition-all cursor-help relative"
                                                style={{ height: `${Math.max(height, 10)}%` }}
                                                title={`${day}: ${count} clicks`}
                                            >
                                                {height > 50 && <div className="absolute top-1 left-1/2 -translate-x-1/2 w-1 h-1 bg-white/40 rounded-full" />}
                                            </div>
                                            <span className="text-[9px] text-white/20 font-black font-mono">{day}</span>
                                        </div>
                                    )
                                })}
                                {Object.keys(stats.clickTrend).length === 0 && (
                                    <div className="w-full h-full border border-dashed border-white/10 rounded-[20px] flex items-center justify-center text-[10px] text-white/20 uppercase tracking-widest font-black">ESPERANDO DATOS...</div>
                                )}
                            </div>
                        </InfoBox>
                    </div>

                    {/* Smart Actions Grid */}
                    {stats.recommendations.length > 0 && (
                        <div className="mb-12 space-y-4">
                            <h3 className="text-xs font-black uppercase tracking-[0.3em] text-white/30 ml-2 italic">Oportunidades de Crecimiento Detectadas</h3>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                {stats.recommendations.map((rec, i) => (
                                    <div key={i} className={`p-6 rounded-[2rem] border-2 bg-black flex flex-col justify-between gap-6 relative overflow-hidden group ${rec.type === 'FLASH' ? 'border-red-500/20' : 'border-purple-500/20'}`}>
                                        <div className="absolute -right-10 -top-10 w-32 h-32 blur-3xl rounded-full transition-colors group-hover:scale-110 duration-500" style={{ backgroundColor: rec.type === 'FLASH' ? 'rgba(239, 68, 68, 0.1)' : 'rgba(168, 85, 247, 0.1)' }} />
                                        
                                        <div className="relative z-10">
                                            <div className={`p-2 w-fit rounded-lg mb-4 ${rec.type === 'FLASH' ? 'bg-red-500/20' : 'bg-purple-500/20'}`}>
                                                <Sparkles className={`w-5 h-5 ${rec.type === 'FLASH' ? 'text-red-400' : 'text-purple-400'}`} />
                                            </div>
                                            <h4 className="text-xl font-black mb-2 tracking-tighter">{rec.title}</h4>
                                            <p className="text-sm text-white/40 leading-relaxed font-bold">{rec.desc}</p>
                                        </div>

                                        <button 
                                            onClick={() => applyAction(rec)}
                                            className={`relative z-10 w-full py-4 text-xs font-black uppercase tracking-widest rounded-xl transition-all hover:scale-[1.02] active:scale-95 ${rec.type === 'FLASH' ? 'bg-red-600 text-white shadow-lg shadow-red-600/20' : 'bg-white text-black shadow-lg shadow-white/5'}`}
                                        >
                                            {rec.actionLabel}
                                        </button>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                    <div className="mb-12 border-2 border-purple-500/30 bg-purple-500/10 rounded-[40px] p-8 md:p-12 relative overflow-hidden shadow-[0_0_100px_rgba(168,85,247,0.15)]">
                        <div className="absolute top-0 right-0 p-12 opacity-5 pointer-events-none">
                            <BrainCircuit className="w-64 h-64" />
                        </div>
                        <div className="relative z-10 text-center md:text-left flex flex-col lg:flex-row items-center gap-12">
                            <div className="flex-1">
                                <div className="inline-flex items-center gap-2 px-4 py-2 bg-purple-500/20 border border-purple-500/30 rounded-full text-purple-400 text-xs font-black tracking-widest uppercase mb-6">
                                    <Sparkles className="w-3 h-3" /> AI STRATEGIST CO-PILOT
                                </div>
                                <h2 className="text-4xl font-black text-white mb-4 tracking-tighter">SUGERENCIAS DE VENTA IA</h2>
                                <p className="text-xl text-purple-200/50 max-w-2xl leading-relaxed font-medium">
                                    Analizamos picos de tráfico en tiempo real para sugerirte <span className="text-white font-bold underline decoration-purple-500">ofertas relámpago</span>, <span className="text-white font-bold underline decoration-purple-500">configuración de combos</span> y el horario óptimo para lanzamientos.
                                </p>
                            </div>

                            <button
                                onClick={handleGetInsights}
                                disabled={loadingInsights || history.length === 0}
                                className="bg-white text-black hover:scale-105 active:scale-95 transition-all font-black px-12 py-6 rounded-3xl text-lg flex items-center gap-4 shadow-2xl disabled:opacity-40 disabled:grayscale group"
                            >
                                {loadingInsights ? <Loader2 className="w-6 h-6 animate-spin" /> : (
                                    <>
                                        GENERAR ESTRATEGIA
                                        <Sparkles className="w-6 h-6 text-purple-600 group-hover:rotate-12 transition-transform" />
                                    </>
                                )}
                            </button>
                        </div>

                        {smartInsights && (
                            <div className="mt-12 bg-black/60 border border-white/10 rounded-[32px] p-8 md:p-10 backdrop-blur-3xl animate-in fade-in slide-in-from-bottom-8">
                                <div className="prose prose-invert prose-purple max-w-none 
                                    text-lg leading-relaxed text-white/70
                                    [&>h2]:text-purple-400 [&>h2]:text-2xl [&>h2]:font-black [&>h2]:mb-8 [&>h2]:mt-10 first:[&>h2]:mt-0
                                    [&>ul]:space-y-6 [&>ul>li]:border-l-2 [&>ul>li]:border-purple-500/50 [&>ul>li]:pl-6
                                    [&>strong]:text-white [&>strong]:font-black">
                                    <div dangerouslySetInnerHTML={{
                                        __html: smartInsights
                                            .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
                                            .replace(/\n\n/g, '<br/><br/>')
                                            .replace(/## (.*?)\n/g, '<h2 class="font-black text-purple-400 mt-4 mb-2 uppercase tracking-tighter">$1</h2>')
                                            .replace(/- (.*?)\n/g, '<li class="ml-4 mb-2">$1</li>')
                                    }} />
                                </div>
                            </div>
                        )}
                    </div>
                </div>

                <MobileNavbar />
            </main>
        </div>
    );
}
