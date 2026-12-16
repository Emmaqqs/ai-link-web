"use client";

import { useState, useEffect, useMemo } from "react";
import { supabase } from "@/lib/supabase";
import { useRouter } from "next/navigation";
import {
    Sparkles, Loader2, TrendingUp, Clock, BrainCircuit,
    MapPin, Globe, Share2, MousePointer2, Award, Info
} from "lucide-react";
import { subWeeks, subMonths, isAfter, format, startOfDay, eachDayOfInterval, startOfISOWeek, endOfISOWeek } from "date-fns";
import { toast } from "sonner";
import {
    LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
    AreaChart, Area, PieChart, Pie, Cell, BarChart, Bar
} from "recharts";

import Image from "next/image";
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
    const [leadsCount, setLeadsCount] = useState(0);

    const {
        history,
        fetchHistory,
        handleFlashSale
    } = useInventory(profile?.id);

    useEffect(() => {
        checkUser();
    }, []);

    useEffect(() => {
        if (profile?.id) {
            fetchHistory();
        }
    }, [profile?.id, fetchHistory]);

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
            const { data, error } = await supabase
                .from("perfiles_negocio")
                .select("*")
                .eq("owner_id", userId)
                .order("created_at", { ascending: true })
                .limit(1);

            if (error) throw error;

            if (data?.[0]) {
                setProfile(data[0]);
                // Contar leads reales para la métrica de conversión
                const { count } = await supabase
                    .from("leads")
                    .select("*", { count: "exact", head: true })
                    .eq("negocio_id", data[0].id);
                setLeadsCount(count ?? 0);
            } else {
                router.push("/dashboard");
                return;
            }
        } catch (err: any) {
            console.error(err);
            router.push("/dashboard");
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

    const dashboardData = useMemo(() => {
        const totalClicks = filteredHistory.reduce((acc, item) => acc + item.filtered_clicks.length, 0);
        const sortedProducts = [...filteredHistory].sort((a, b) => b.filtered_clicks.length - a.filtered_clicks.length);
        const top3 = sortedProducts.slice(0, 3).filter(p => p.filtered_clicks.length > 0);

        // 1. Trend Data for Recharts
        const now = new Date();
        let interval: { start: Date; end: Date };

        if (timeRange === "day") {
            interval = { start: startOfDay(now), end: now };
        } else if (timeRange === "week") {
            interval = { start: subWeeks(now, 1), end: now };
        } else {
            interval = { start: subMonths(now, 1), end: now };
        }

        const days = eachDayOfInterval(interval);
        const trendMap: Record<string, number> = {};
        days.forEach(d => trendMap[format(d, "MMM dd")] = 0);

        filteredHistory.forEach(item => {
            item.filtered_clicks.forEach((c: any) => {
                const dayKey = format(new Date(c.created_at), "MMM dd");
                if (trendMap[dayKey] !== undefined) trendMap[dayKey]++;
            });
        });

        const trendData = Object.entries(trendMap).map(([name, clicks]) => ({ name, clicks }));

        // 2. Traffic Sources
        const sources: Record<string, number> = {};
        filteredHistory.forEach(item => {
            item.filtered_clicks.forEach((c: any) => {
                const src = c.canal_origen || 'otros';
                sources[src] = (sources[src] || 0) + 1;
            });
        });

        const COLORS = ['#FF4D00', '#FFC400', '#00FF94', '#FF0033', '#FFFFFF'];
        const sourceData = Object.entries(sources)
            .map(([name, value], i) => ({
                name: name.toUpperCase(),
                value,
                color: COLORS[i % COLORS.length]
            }))
            .sort((a, b) => b.value - a.value);

        // 3. Recommendations (Logic from previous version)
        const recommendations = [];
        const topProduct = sortedProducts[0];
        if (topProduct && topProduct.filtered_clicks.length > 5 && !topProduct.metadata_ia?.flash_sale_active) {
            recommendations.push({
                type: 'FLASH',
                title: 'Tráfico de Alta Intención',
                desc: `${topProduct.metadata_ia?.nombre_producto} despega. ¡Captura esas ventas con una oferta de 24h!`,
                actionLabel: 'Activar Oferta Flash',
                productId: topProduct.id
            });
        }

        return { totalClicks, top3, trendData, sourceData, recommendations };
    }, [filteredHistory, timeRange]);

    const handleApplyAction = async (rec: any) => {
        if (rec.type === 'FLASH') {
            try {
                await handleFlashSale(rec.productId, "20", "24");
                toast.success("¡Estrategia activada! Oferta flash en vivo.");
                fetchHistory();
            } catch (err: any) {
                toast.error("Error: " + err.message);
            }
        }
    };

    const handleGetInsights = async () => {
        setLoadingInsights(true);
        try {
            const res = await fetch('/api/smart-insights', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    negocio_id: profile?.id,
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
            toast.success("Insights estratégicos generados");
        } catch (error: any) {
            toast.error(error.message);
        } finally {
            setLoadingInsights(false);
        }
    };

    if (loadingInitial) {
        return <div className="min-h-screen bg-background flex items-center justify-center"><Loader2 className="w-10 h-10 animate-spin text-brand" /></div>;
    }

    return (
        <div className="min-h-screen bg-background text-foreground font-sans flex flex-col md:flex-row">
            <MobileHeader profile={profile} />
            <Sidebar profile={profile} user={user} />

            <main className="flex-1 overflow-y-auto relative p-6 md:p-12 mb-20 md:mb-0">
                <div className="absolute top-0 right-0 w-1/3 h-1/3 bg-brand/5 blur-[120px] pointer-events-none" />

                <div className="max-w-7xl mx-auto relative z-10">
                    <header className="flex flex-col lg:flex-row justify-between items-start lg:items-end gap-8 mb-16">
                        <div className="space-y-2">
                            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand/10 border border-brand/20 text-[10px] font-black uppercase tracking-widest text-brand mb-2">
                                <Sparkles className="w-3 h-3" /> Dashboard de Analítica Avanzada
                            </div>
                            <h1 className="text-5xl font-black tracking-tighter italic uppercase text-foreground">Centro de <span className="text-brand">Mando IA</span></h1>
                            <p className="text-gray-500 dark:text-white/55 font-medium max-w-lg">Analiza el comportamiento de tus clientes y optimiza tus ventas con inteligencia artificial.</p>
                        </div>

                        <div className="flex bg-gray-100 dark:bg-white/5 border border-gray-200 dark:border-white/10 p-1.5 rounded-2xl backdrop-blur-xl">
                            {(["day", "week", "month"] as const).map((r) => (
                                <button
                                    key={r}
                                    onClick={() => setTimeRange(r)}
                                    className={`px-8 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${timeRange === r ? "bg-white text-black shadow-2xl scale-105" : "text-gray-500 dark:text-white/55 hover:text-gray-900 dark:hover:text-white"}`}
                                >
                                    {r === "day" ? "24H" : r === "week" ? "7D" : "30D"}
                                </button>
                            ))}
                        </div>
                    </header>

                    {/* Quick Stats Grid */}
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
                        <InfoBox className="border-brand/10 hover:border-brand/30 transition-colors">
                            <p className="text-[10px] font-black text-gray-500 dark:text-white/45 uppercase tracking-[0.2em] mb-4">Alcance Total</p>
                            <div className="flex items-end gap-3">
                                <span className="text-5xl font-black italic tracking-tighter text-foreground">{dashboardData.totalClicks}</span>
                                <span className="text-[10px] font-black text-brand mb-2 uppercase tracking-widest">Clicks</span>
                            </div>
                        </InfoBox>
                        <InfoBox className="border-brand/10 hover:border-brand/30 transition-colors">
                            <p className="text-[10px] font-black text-gray-500 dark:text-white/45 uppercase tracking-[0.2em] mb-4">Producto Estrella</p>
                            <div className="flex items-center gap-4">
                                <Award className="w-8 h-8 text-brand shrink-0" />
                                <div className="min-w-0">
                                    <p className="text-sm font-black truncate text-foreground uppercase italic">{dashboardData.top3[0]?.metadata_ia?.nombre_producto || 'Sin datos'}</p>
                                    <p className="text-[10px] font-bold text-gray-500 dark:text-white/45 tracking-tight">{dashboardData.top3[0]?.filtered_clicks.length || 0} visitas este periodo</p>
                                </div>
                            </div>
                        </InfoBox>
                        <InfoBox className="border-success/10 hover:border-success/30 transition-colors">
                            <p className="text-[10px] font-black text-gray-500 dark:text-white/45 uppercase tracking-[0.2em] mb-4">Canal Principal</p>
                            <div className="flex items-center gap-4">
                                <Share2 className="w-8 h-8 text-success shrink-0" />
                                <div>
                                    <p className="text-sm font-black text-foreground uppercase italic">{dashboardData.sourceData[0]?.name || '---'}</p>
                                    <p className="text-[10px] font-bold text-gray-500 dark:text-white/45 tracking-tight">Mayor fuente de tráfico</p>
                                </div>
                            </div>
                        </InfoBox>
                        <InfoBox className="border-marketing/10 hover:border-marketing/30 transition-colors">
                            <p className="text-[10px] font-black text-gray-500 dark:text-white/45 uppercase tracking-[0.2em] mb-4">Leads Recibidos</p>
                            <div className="flex items-end gap-3">
                                <span className="text-5xl font-black italic tracking-tighter text-foreground">{leadsCount}</span>
                                <span className="text-[10px] font-black text-marketing mb-2 uppercase tracking-widest">Contactos</span>
                            </div>
                        </InfoBox>
                    </div>

                    {/* Chart Section */}
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-12">
                        {/* Trend Chart */}
                        <div className="lg:col-span-2 premium-card p-8 relative overflow-hidden">
                            <div className="flex items-center justify-between mb-8">
                                <h3 className="text-lg font-black italic tracking-tighter flex items-center gap-3">
                                    <Clock className="w-5 h-5 text-brand" /> TENDENCIA DE VISITAS
                                </h3>
                                <div className="text-[10px] font-black text-gray-400 dark:text-white/35 uppercase tracking-[0.2em] bg-gray-100 dark:bg-white/5 px-4 py-2 rounded-full border border-gray-100 dark:border-white/5">Actualizado en tiempo real</div>
                            </div>

                            <div className="h-[300px] w-full">
                                <ResponsiveContainer width="100%" height="100%">
                                    <AreaChart data={dashboardData.trendData}>
                                        <defs>
                                            <linearGradient id="colorClicks" x1="0" y1="0" x2="0" y2="1">
                                                <stop offset="5%" stopColor="#FF4D00" stopOpacity={0.3} />
                                                <stop offset="95%" stopColor="#FF4D00" stopOpacity={0} />
                                            </linearGradient>
                                        </defs>
                                        <CartesianGrid strokeDasharray="3 3" stroke="#ffffff05" vertical={false} />
                                        <XAxis
                                            dataKey="name"
                                            axisLine={false}
                                            tickLine={false}
                                            tick={{ fill: '#ffffff30', fontSize: 10, fontWeight: 'bold' }}
                                            dy={10}
                                        />
                                        <YAxis
                                            axisLine={false}
                                            tickLine={false}
                                            tick={{ fill: '#ffffff30', fontSize: 10, fontWeight: 'bold' }}
                                        />
                                        <Tooltip
                                            contentStyle={{ backgroundColor: '#000', border: '1px solid #ffffff10', borderRadius: '16px', fontSize: '12px', fontWeight: '900' }}
                                            itemStyle={{ color: '#FF4D00' }}
                                        />
                                        <Area
                                            type="monotone"
                                            dataKey="clicks"
                                            stroke="#FF4D00"
                                            strokeWidth={4}
                                            fillOpacity={1}
                                            fill="url(#colorClicks)"
                                            animationDuration={1500}
                                        />
                                    </AreaChart>
                                </ResponsiveContainer>
                            </div>
                        </div>

                        {/* Traffic Sources Chart */}
                        <div className="glass border-gray-100 dark:border-white/5 p-8 rounded-[2.5rem] flex flex-col">
                            <h3 className="text-lg font-black italic tracking-tighter flex items-center gap-2 mb-8">
                                <Globe className="w-5 h-5 text-green-500" /> FUENTES DE TRÁFICO
                            </h3>

                            <div className="flex-1 flex flex-col justify-center">
                                {dashboardData.sourceData.length > 0 ? (
                                    <div className="space-y-6">
                                        {dashboardData.sourceData.map((src, i) => (
                                            <div key={i} className="space-y-2">
                                                <div className="flex justify-between items-center text-[10px] font-black uppercase tracking-widest">
                                                    <span className="flex items-center gap-2">
                                                        <div className="w-2 h-2 rounded-full" style={{ backgroundColor: src.color }} />
                                                        {src.name}
                                                    </span>
                                                    <span className="text-gray-500 dark:text-white/55">{Math.round((src.value / dashboardData.totalClicks) * 100)}%</span>
                                                </div>
                                                <div className="h-1.5 w-full bg-gray-100 dark:bg-white/5 rounded-full overflow-hidden">
                                                    <div
                                                        className="h-full rounded-full transition-all duration-1000"
                                                        style={{
                                                            width: `${(src.value / dashboardData.totalClicks) * 100}%`,
                                                            backgroundColor: src.color
                                                        }}
                                                    />
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                ) : (
                                    <div className="flex-1 flex flex-col items-center justify-center text-center opacity-20">
                                        <MapPin className="w-12 h-12 mb-4" />
                                        <p className="text-[10px] font-black uppercase tracking-widest">Esperando primeras visitas...</p>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Winners Podium */}
                    <div className="mb-16">
                        <div className="flex items-center gap-3 mb-8">
                            <Award className="w-6 h-6 text-yellow-500" />
                            <h2 className="text-2xl font-black italic tracking-tighter uppercase">Ranking de Ganadores</h2>
                        </div>

                        {dashboardData.top3.length > 0 ? (
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-end">
                                {/* 2nd Place */}
                                {dashboardData.top3[1] && (
                                    <div className="order-2 md:order-1 flex flex-col items-center">
                                        <div className="relative group transition-all duration-500 mb-6">
                                            <div className="absolute -inset-2 bg-gradient-to-t from-gray-300 dark:from-white/20 to-transparent blur-xl opacity-0 group-hover:opacity-100 transition-opacity" />
                                            <Image src={dashboardData.top3[1].asset_renderizado_url} alt={dashboardData.top3[1].metadata_ia?.nombre_producto || "Producto"} width={160} height={160} className="w-32 h-32 md:w-40 md:h-40 object-cover rounded-[2rem] border-2 border-gray-200 dark:border-white/10 shadow-2xl relative z-10" />
                                            <div className="absolute -bottom-3 -right-3 w-10 h-10 bg-gray-300 dark:bg-white/30 text-background font-black flex items-center justify-center rounded-xl shadow-xl z-20 text-lg italic">2</div>
                                        </div>
                                        <p className="text-sm font-black text-center uppercase tracking-tighter truncate w-full px-4 mb-1 italic">{dashboardData.top3[1].metadata_ia?.nombre_producto}</p>
                                        <p className="text-xs font-bold text-gray-500 dark:text-white/45 uppercase tracking-widest">{dashboardData.top3[1].filtered_clicks.length} visitas</p>
                                    </div>
                                )}

                                {/* 1st Place */}
                                {dashboardData.top3[0] && (
                                    <div className="order-1 md:order-2 flex flex-col items-center">
                                        <div className="relative group transition-all duration-500 mb-8 scale-110">
                                            <div className="absolute -inset-4 bg-gradient-to-t from-yellow-500/20 to-transparent blur-2xl opacity-100 transition-opacity" />
                                            <div className="absolute -top-6 left-1/2 -translate-x-1/2 animate-bounce">
                                                <Award className="w-8 h-8 text-yellow-500 drop-shadow-[0_0_10px_rgba(234,179,8,0.5)]" />
                                            </div>
                                            <Image src={dashboardData.top3[0].asset_renderizado_url} alt={dashboardData.top3[0].metadata_ia?.nombre_producto || "Producto"} width={224} height={224} className="w-40 h-40 md:w-56 md:h-56 object-cover rounded-[2.5rem] border-4 border-yellow-500/30 shadow-[0_0_50px_rgba(234,179,8,0.2)] relative z-10" />
                                            <div className="absolute -bottom-4 -right-4 w-12 h-12 bg-yellow-500 text-black font-black flex items-center justify-center rounded-2xl shadow-2xl z-20 text-xl italic">1</div>
                                        </div>
                                        <p className="text-lg font-black text-center uppercase tracking-tighter truncate w-full px-4 mb-1 italic">{dashboardData.top3[0].metadata_ia?.nombre_producto}</p>
                                        <p className="text-xs font-bold text-yellow-500/60 uppercase tracking-widest">{dashboardData.top3[0].filtered_clicks.length} visitas estelares</p>
                                    </div>
                                )}

                                {/* 3rd Place */}
                                {dashboardData.top3[2] && (
                                    <div className="order-3 flex flex-col items-center">
                                        <div className="relative group transition-all duration-500 mb-6">
                                            <Image src={dashboardData.top3[2].asset_renderizado_url} alt={dashboardData.top3[2].metadata_ia?.nombre_producto || "Producto"} width={128} height={128} className="w-24 h-24 md:w-32 md:h-32 object-cover rounded-[1.5rem] border-2 border-gray-200 dark:border-white/10 shadow-xl relative z-10" />
                                            <div className="absolute -bottom-2 -right-2 w-8 h-8 bg-amber-700 text-foreground font-black flex items-center justify-center rounded-lg shadow-xl z-20 text-sm italic">3</div>
                                        </div>
                                        <p className="text-sm font-black text-center uppercase tracking-tighter truncate w-full px-4 mb-1 italic">{dashboardData.top3[2].metadata_ia?.nombre_producto}</p>
                                        <p className="text-xs font-bold text-gray-500 dark:text-white/45 uppercase tracking-widest">{dashboardData.top3[2].filtered_clicks.length} visitas</p>
                                    </div>
                                )}
                            </div>
                        ) : (
                            <div className="py-20 glass border-gray-100 dark:border-white/5 border-dashed border-2 rounded-[3rem] text-center">
                                <MousePointer2 className="w-12 h-12 text-gray-400 dark:text-white/25 mx-auto mb-4" />
                                <p className="text-gray-400 dark:text-white/35 font-black uppercase tracking-widest text-[10px]">Sin actividad ganadora detectada aún</p>
                            </div>
                        )}
                    </div>

                    {/* AI Strategist Co-Pilot */}
                    <div className="mb-12 border-2 border-brand/30 bg-brand/5 rounded-[3rem] p-8 md:p-16 relative overflow-hidden group">
                        <div className="absolute top-0 right-0 p-12 opacity-5 pointer-events-none group-hover:scale-110 transition-transform duration-1000">
                            <BrainCircuit className="w-64 h-64 text-brand" />
                        </div>

                        <div className="relative z-10">
                            <div className="flex flex-col lg:flex-row items-center gap-12">
                                <div className="flex-1 text-center lg:text-left">
                                    <div className="inline-flex items-center gap-2 px-4 py-2 bg-brand/10 border border-brand/20 rounded-full text-brand text-xs font-black tracking-widest uppercase mb-6 shadow-xl shadow-brand/10">
                                        <Sparkles className="w-3 h-3" /> AI STRATEGIST CO-PILOT
                                    </div>
                                    <h2 className="text-4xl md:text-5xl font-black text-foreground mb-6 italic tracking-tighter">TRANSFORMA DATOS EN VENTAS</h2>
                                    <p className="text-xl text-gray-500 dark:text-white/55 max-w-2xl leading-relaxed font-semibold">
                                        Nuestra IA analiza los picos de tráfico para darte el momento exacto donde un descuento o un video ad duplicaría tu conversión.
                                    </p>
                                </div>

                                <button
                                    onClick={handleGetInsights}
                                    disabled={loadingInsights || history.length === 0}
                                    className="bg-white text-black hover:bg-brand hover:text-gray-900 dark:hover:text-white hover:scale-105 active:scale-95 transition-all font-black px-12 py-6 rounded-[2rem] text-lg flex items-center gap-4 shadow-[0_20px_50px_rgba(255,255,255,0.1)] shadow-brand/10 disabled:opacity-30 disabled:grayscale group"
                                >
                                    {loadingInsights ? <Loader2 className="w-6 h-6 animate-spin" /> : (
                                        <>
                                            REVELAR ESTRATEGIA
                                            <Sparkles className="w-6 h-6 text-brand group-hover:text-gray-900 dark:hover:text-white transition-colors" />
                                        </>
                                    )}
                                </button>
                            </div>

                            {dashboardData.recommendations.length > 0 && !smartInsights && (
                                <div className="mt-16 grid grid-cols-1 md:grid-cols-2 gap-6 animate-in slide-in-from-bottom-8 duration-500">
                                    {dashboardData.recommendations.map((rec, i) => (
                                        <div key={i} className="premium-card p-8 flex flex-col justify-between hover:border-brand/50 transition-colors">
                                            <div>
                                                <div className="p-3 bg-brand/10 w-fit rounded-2xl mb-6 border border-brand/20">
                                                    <Info className="w-6 h-6 text-brand" />
                                                </div>
                                                <h4 className="text-xl font-black mb-3 italic tracking-tight">{rec.title}</h4>
                                                <p className="text-gray-500 dark:text-white/55 text-sm font-bold leading-relaxed mb-8">{rec.desc}</p>
                                            </div>
                                            <button
                                                onClick={() => handleApplyAction(rec)}
                                                className="marketing-button-secondary w-full py-4 text-xs font-black"
                                            >
                                                {rec.actionLabel}
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            )}

                            {smartInsights && (
                                <div className="mt-12 bg-white dark:bg-[#080808] border border-brand/20 rounded-[3rem] p-8 md:p-12 backdrop-blur-3xl animate-in fade-in slide-in-from-bottom-12 duration-700 shadow-2xl shadow-brand/10">
                                    <div className="prose prose-invert max-w-none text-gray-800 dark:text-white/85">
                                        <div dangerouslySetInnerHTML={{
                                            __html: smartInsights
                                                .replace(/\*\*(.*?)\*\*/g, '<strong class="text-foreground font-black">$1</strong>')
                                                .replace(/\n\n/g, '<br/><br/>')
                                                .replace(/## (.*?)\n/g, '<h3 class="text-2xl font-black text-brand mt-8 mb-4 uppercase tracking-tighter italic border-b border-brand/20 pb-2">$1</h3>')
                                                .replace(/- (.*?)\n/g, '<li class="ml-4 mb-2 list-none flex gap-3 text-gray-600 dark:text-white/65 font-bold"><div class="w-2 h-2 rounded-full bg-brand shrink-0 mt-1.5 shadow-[0_0_10px_rgba(255,77,0,0.5)]" />$1</li>')
                                        }} />
                                    </div>
                                    <button
                                        onClick={() => setSmartInsights(null)}
                                        className="mt-12 text-[10px] font-black text-gray-400 dark:text-white/35 hover:text-brand uppercase tracking-[0.3em] transition-all"
                                    >
                                        CERRAR ANÁLISIS
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                <MobileNavbar />
            </main>
        </div>
    );
}
