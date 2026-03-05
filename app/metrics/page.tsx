"use client";

import { useState, useEffect, useMemo } from "react";
import { supabase } from "@/lib/supabase";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { LayoutDashboard, LogOut, Sparkles, MousePointerClick, Loader2, BarChart, BrainCircuit, Package, Calendar, TrendingUp, Clock, Filter, Settings as SettingsIcon } from "lucide-react";
import { subDays, subWeeks, subMonths, isAfter, format, startOfDay } from "date-fns";

export default function Metrics() {
    const router = useRouter();
    const [user, setUser] = useState<any>(null);
    const [profile, setProfile] = useState<any>(null);
    const [history, setHistory] = useState<any[]>([]);
    const [loadingInitial, setLoadingInitial] = useState(true);
    const [timeRange, setTimeRange] = useState<"day" | "week" | "month">("week");

    // Smart Insights (AI Insights)
    const [smartInsights, setSmartInsights] = useState<string | null>(null);
    const [loadingInsights, setLoadingInsights] = useState(false);

    useEffect(() => {
        checkUser();
    }, []);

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
                .single();

            if (data) {
                setProfile(data);
                await loadHistory(data.id);
            }
        } catch (err: any) {
            console.error(err);
        } finally {
            setLoadingInitial(false);
        }
    };

    const loadHistory = async (negocioId: string) => {
        const { data } = await supabase
            .from("inventario_ia")
            .select(`
        *,
        metricas_clicks (*)
      `)
            .eq("negocio_id", negocioId)
            .order("created_at", { ascending: false });

        if (data) setHistory(data);
    };

    const handleLogout = async () => {
        await supabase.auth.signOut();
        router.push("/");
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
            filtered_clicks: item.metricas_clicks?.filter((c: any) => isAfter(new Date(c.created_at), startDate)) || []
        }));
    }, [history, timeRange]);

    const stats = useMemo(() => {
        const totalClicks = filteredHistory.reduce((acc, item) => acc + item.filtered_clicks.length, 0);
        const topProduct = [...filteredHistory].sort((a, b) => b.filtered_clicks.length - a.filtered_clicks.length)[0];

        // Simple day-by-day click map for the chart
        const clickTrend: Record<string, number> = {};
        filteredHistory.forEach(item => {
            item.filtered_clicks.forEach((c: any) => {
                const day = format(new Date(c.created_at), "dd/MM");
                clickTrend[day] = (clickTrend[day] || 0) + 1;
            });
        });

        return { totalClicks, topProduct, clickTrend };
    }, [filteredHistory]);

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
        } catch (error: any) {
            alert(error.message);
        } finally {
            setLoadingInsights(false);
        }
    }

    if (loadingInitial) {
        return <div className="min-h-screen bg-black flex items-center justify-center text-white"><Loader2 className="w-10 h-10 animate-spin text-purple-500" /></div>;
    }

    return (
        <div className="min-h-screen bg-black text-white font-sans flex flex-col md:flex-row">
            {/* Mobile Header */}
            <div className="md:hidden flex items-center justify-between p-4 border-b border-white/10 bg-black/50 backdrop-blur-xl sticky top-0 z-50">
                <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded-full bg-purple-500 flex items-center justify-center">
                        <Sparkles className="w-3 h-3 text-white" />
                    </div>
                    <span className="font-bold tracking-tight text-lg">AI-Link</span>
                </div>
                <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-white/20 border border-white/10 flex items-center justify-center overflow-hidden">
                        {profile?.logo_url ? <img src={profile.logo_url} className="w-full h-full object-cover" /> : <span className="font-bold text-white/50 text-xs">{profile?.nombre_negocio?.charAt(0).toUpperCase()}</span>}
                    </div>
                    <button onClick={handleLogout} className="p-2 text-white/50 hover:text-white">
                        <LogOut className="w-5 h-5" />
                    </button>
                </div>
            </div>

            {/* Desktop Sidebar */}
            <aside className="hidden md:flex w-64 border-r border-white/10 bg-black/50 backdrop-blur-xl p-6 flex-col sticky top-0 h-screen">
                <div className="flex items-center gap-3 mb-12">
                    <div className="w-8 h-8 rounded-full bg-purple-500 flex items-center justify-center">
                        <Sparkles className="w-4 h-4 text-white" />
                    </div>
                    <span className="font-bold tracking-tight text-xl">AI-Link</span>
                </div>

                <nav className="flex-1 space-y-2">
                    <Link href="/dashboard" className="w-full flex items-center gap-3 px-4 py-3 hover:bg-white/5 rounded-xl text-white/60 hover:text-white font-medium transition-colors">
                        <LayoutDashboard className="w-5 h-5" />
                        Nuevo Producto
                    </Link>
                    <Link href="/inventory" className="w-full flex items-center gap-3 px-4 py-3 hover:bg-white/5 rounded-xl text-white/60 hover:text-white font-medium transition-colors">
                        <Package className="w-5 h-5" />
                        Inventario
                    </Link>
                    <Link href="/metrics" className="w-full flex items-center gap-3 px-4 py-3 bg-white/10 rounded-xl text-white font-medium transition-colors">
                        <BarChart className="w-5 h-5" />
                        Métricas IA
                    </Link>
                    <Link href="/settings" className="w-full flex items-center gap-3 px-4 py-3 hover:bg-white/5 rounded-xl text-white/60 hover:text-white font-medium transition-colors">
                        <SettingsIcon className="w-5 h-5" />
                        Configuración
                    </Link>
                </nav>

                <div className="mt-8 pt-8 border-t border-white/10 font-medium">
                    <div className="flex items-center gap-3 mb-6">
                        <div className="w-10 h-10 rounded-full bg-white/20 border border-white/10 flex items-center justify-center overflow-hidden flex-shrink-0">
                            {profile?.logo_url ? <img src={profile.logo_url} className="w-full h-full object-cover" /> : <span className="font-bold text-white/50">{profile?.nombre_negocio?.charAt(0).toUpperCase()}</span>}
                        </div>
                        <div className="overflow-hidden">
                            <p className="text-sm text-white truncate">{profile?.nombre_negocio}</p>
                            <p className="text-xs text-white/40 truncate">{user?.email}</p>
                        </div>
                    </div>
                    <button onClick={handleLogout} className="w-full flex items-center gap-3 px-4 py-3 text-white/50 hover:bg-white/5 rounded-xl transition-colors text-sm font-medium">
                        <LogOut className="w-4 h-4" />
                        Cerrar Sesión
                    </button>
                </div>
            </aside>

            <main className="flex-1 overflow-y-auto relative p-6 md:p-12 mb-20 md:mb-0">
                <div className="max-w-7xl mx-auto">
                    <header className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
                        <div>
                            <h1 className="text-4xl font-black tracking-tight mb-2">Machine Intelligence</h1>
                            <p className="text-white/50">Analizando el comportamiento de tus clientes en tiempo real.</p>
                        </div>

                        {/* Time Filter */}
                        <div className="flex bg-white/5 border border-white/10 p-1.5 rounded-2xl">
                            {(["day", "week", "month"] as const).map((r) => (
                                <button
                                    key={r}
                                    onClick={() => setTimeRange(r)}
                                    className={`px-6 py-2 rounded-xl text-xs font-bold uppercase tracking-widest transition-all ${timeRange === r ? "bg-white text-black shadow-lg" : "text-white/40 hover:text-white"}`}
                                >
                                    {r === "day" ? "Hoy" : r === "week" ? "Semana" : "Mes"}
                                </button>
                            ))}
                        </div>
                    </header>

                    {/* Stats Grid */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
                        <div className="bg-white/[0.03] border border-white/10 p-8 rounded-[2.5rem] relative overflow-hidden group">
                            <div className="absolute -right-4 -top-4 w-24 h-24 bg-purple-500/5 group-hover:bg-purple-500/10 transition-colors rounded-full blur-2xl" />
                            <p className="text-white/40 text-xs font-black uppercase tracking-tighter mb-4 flex items-center gap-2">
                                <TrendingUp className="w-3 h-3 text-purple-400" /> TRÁFICO TOTAL
                            </p>
                            <p className="text-5xl font-black text-white mb-2">{stats.totalClicks}</p>
                            <p className="text-white/30 text-xs">Clicks en el periodo seleccionado</p>
                        </div>

                        <div className="bg-white/[0.03] border border-white/10 p-8 rounded-[2.5rem] relative overflow-hidden group">
                            <div className="absolute -right-4 -top-4 w-24 h-24 bg-green-500/5 group-hover:bg-green-500/10 transition-colors rounded-full blur-2xl" />
                            <p className="text-white/40 text-xs font-black uppercase tracking-tighter mb-4 flex items-center gap-2">
                                <TrendingUp className="w-3 h-3 text-green-400" /> Best Seller
                            </p>
                            {stats.topProduct && stats.topProduct.filtered_clicks.length > 0 ? (
                                <div>
                                    <p className="text-xl font-bold text-white truncate mb-1">
                                        {stats.topProduct.metadata_ia?.nombre_producto || "ID: " + stats.topProduct.landing_page_slug.toUpperCase()}
                                    </p>
                                    <p className="text-green-400 text-3xl font-black">{stats.topProduct.filtered_clicks.length}</p>
                                    <p className="text-white/30 text-xs">Interacciones directas</p>
                                </div>
                            ) : (
                                <div className="py-2 italic text-white/20 text-sm">Sin datos aún</div>
                            )}
                        </div>

                        <div className="bg-white/[0.03] border border-white/10 p-8 rounded-[2.5rem] relative overflow-hidden group">
                            <div className="absolute -right-4 -top-4 w-24 h-24 bg-blue-500/5 group-hover:bg-blue-500/10 transition-colors rounded-full blur-2xl" />
                            <p className="text-white/40 text-xs font-black uppercase tracking-tighter mb-4 flex items-center gap-2">
                                <Clock className="w-3 h-3 text-blue-400" /> Actividad Temporal
                            </p>
                            <div className="flex items-end gap-1 h-12 mt-2">
                                {Object.entries(stats.clickTrend).slice(-7).map(([day, count], idx) => {
                                    const max = Math.max(...Object.values(stats.clickTrend), 1);
                                    const height = (count / max) * 100;
                                    return (
                                        <div key={idx} className="flex-1 flex flex-col items-center gap-1 group/bar">
                                            <div
                                                className="w-full bg-white/20 rounded-t-md group-hover/bar:bg-purple-500/50 transition-all cursor-help"
                                                style={{ height: `${Math.max(height, 5)}%` }}
                                                title={`${day}: ${count} clicks`}
                                            />
                                            <span className="text-[8px] text-white/20 font-bold">{day}</span>
                                        </div>
                                    )
                                })}
                                {Object.keys(stats.clickTrend).length === 0 && (
                                    <div className="w-full h-full border border-dashed border-white/10 rounded-xl flex items-center justify-center text-[10px] text-white/20 uppercase tracking-widest">Calculando...</div>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* AI Strategist Button */}
                    <div className="mb-12 border-2 border-purple-500/30 bg-purple-500/10 rounded-[3rem] p-10 relative overflow-hidden shadow-[0_0_80px_rgba(168,85,247,0.15)]">
                        <div className="absolute top-0 right-0 p-12 opacity-10 pointer-events-none">
                            <BrainCircuit className="w-48 h-48" />
                        </div>
                        <div className="relative z-10 text-center md:text-left flex flex-col md:flex-row items-center gap-10">
                            <div className="flex-1">
                                <h2 className="text-3xl font-black text-white mb-4">Sugerencias de Venta IA</h2>
                                <p className="text-lg text-purple-200/60 max-w-xl leading-relaxed">
                                    Nuestra IA analiza los picos de tráfico en tus productos para sugerirte **ofertas relámpago**, **combos estratégicos** y el **mejor horario** para publicar.
                                </p>
                            </div>

                            <button
                                onClick={handleGetInsights}
                                disabled={loadingInsights || history.length === 0}
                                className="bg-white text-black hover:scale-105 active:scale-95 transition-all font-black px-10 py-5 rounded-2xl text-lg flex items-center gap-4 shadow-2xl disabled:opacity-50 disabled:cursor-not-allowed group"
                            >
                                {loadingInsights ? <Loader2 className="w-6 h-6 animate-spin" /> : (
                                    <>
                                        ¡Analizar y Sugerir Ofertas!
                                        <Sparkles className="w-6 h-6 text-purple-600 group-hover:animate-pulse" />
                                    </>
                                )}
                            </button>
                        </div>

                        {smartInsights && (
                            <div className="mt-12 bg-black/60 border border-white/10 rounded-3xl p-8 backdrop-blur-xl animate-in fade-in slide-in-from-bottom-5">
                                <div className="prose prose-invert prose-purple max-w-none 
                                    [&>h2]:text-purple-400 [&>h2]:text-2xl [&>h2]:font-black [&>h2]:mb-6 [&>h2]:mt-8 first:[&>h2]:mt-0
                                    [&>ul]:space-y-4 [&>ul>li]:text-white/80 [&>ul>li]:text-lg
                                    [&>p]:text-white/60 [&>p]:leading-loose">
                                    <div dangerouslySetInnerHTML={{
                                        __html: smartInsights
                                            .replace(/\*\*(.*?)\*\*/g, '<strong class="text-white">$1</strong>')
                                            .replace(/\n\n/g, '<br/><br/>')
                                            .replace(/## (.*?)\n/g, '<h2 class="font-black text-purple-400 mt-4 mb-2">$1</h2>')
                                            .replace(/- (.*?)\n/g, '<li class="ml-4 list-disc mb-2">$1</li>')
                                    }} />
                                </div>
                            </div>
                        )}
                    </div>
                </div>

                {/* Mobile Bottom Navigation */}
                <nav className="md:hidden fixed bottom-0 left-0 right-0 h-16 bg-black/80 backdrop-blur-xl border-t border-white/10 flex items-center justify-around px-6 z-50">
                    <Link href="/dashboard" className="flex flex-col items-center gap-1 text-white/50 ">
                        <LayoutDashboard className="w-5 h-5 text-white/50" />
                        <span className="text-[10px] font-bold uppercase tracking-wider">Crear</span>
                    </Link>
                    <Link href="/inventory" className="flex flex-col items-center gap-1 text-white/50">
                        <Package className="w-5 h-5 text-white/50" />
                        <span className="text-[10px] font-bold uppercase tracking-wider">Inventario</span>
                    </Link>
                    <Link href="/metrics" className="flex flex-col items-center gap-1 text-white">
                        <BarChart className="w-5 h-5 text-purple-400" />
                        <span className="text-[10px] font-bold uppercase tracking-wider font-extrabold">Métricas</span>
                    </Link>
                    <Link href="/settings" className="flex flex-col items-center gap-1 text-white/50">
                        <SettingsIcon className="w-5 h-5" />
                        <span className="text-[10px] font-bold uppercase tracking-wider">Ajustes</span>
                    </Link>
                </nav>
            </main>
        </div>
    );
}
