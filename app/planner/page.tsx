"use client";

import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { Sidebar } from "@/components/Sidebar";
import { MobileHeader } from "@/components/MobileHeader";
import { MobileNavbar } from "@/components/MobileNavbar";
import { Calendar, Sparkles, Loader2, Send, CheckCircle2, ArrowRight, Video } from "lucide-react";
import { toast } from "sonner";
import Link from "next/link";

export default function AIPlanner() {
    const [profile, setProfile] = useState<any>(null);
    const [inventory, setInventory] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [generating, setGenerating] = useState(false);
    const [plan, setPlan] = useState<any[]>([]);

    useEffect(() => {
        loadData();
    }, []);

    const loadData = async () => {
        try {
            const { data: { session } } = await supabase.auth.getSession();
            if (!session) {
                setLoading(false);
                return;
            }

            const { data: prof } = await supabase.from("perfiles_negocio").select("*").eq("owner_id", session.user.id).single();
            const { data: inv } = prof ? await supabase.from("inventario_ia").select("*").eq("negocio_id", prof.id) : { data: [] };
            
            // Load existing strategy from DB - This might fail if table not created yet
            const { data: strat, error: stratError } = await supabase
                .from("estrategias_marketing")
                .select("*")
                .eq("owner_id", session.user.id)
                .order("created_at", { ascending: false })
                .limit(1)
                .single();

            setProfile(prof);
            setInventory(inv || []);
            if (strat && !stratError) setPlan(strat.plan_json);
        } catch (error) {
            console.error("Error loading planner data:", error);
        } finally {
            setLoading(false);
        }
    };

    const generatePlan = async () => {
        setGenerating(true);
        try {
            const { data: { session } } = await supabase.auth.getSession();
            const res = await fetch("/api/generate-plan", {
                method: "POST",
                body: JSON.stringify({
                    inventory,
                    businessName: profile?.nombre_negocio,
                    aiContext: profile?.contexto_ia
                })
            });
            const data = await res.json();
            if (data.plan) {
                setPlan(data.plan);
                // Save to DB
                await supabase.from("estrategias_marketing").insert({
                    owner_id: session?.user.id,
                    plan_json: data.plan
                });
                toast.success("Estrategia guardada en la base de datos");
            }
        } catch (e) {
            console.error(e);
            toast.error("Error al generar o guardar plan. ¿Corriste la migración de la tabla?");
        } finally {
            setGenerating(false);
        }
    };

    if (loading) return <div className="h-screen bg-black flex items-center justify-center"><Loader2 className="w-10 h-10 animate-spin text-purple-500" /></div>;

    return (
        <div className="min-h-screen bg-black text-white flex flex-col md:flex-row">
            <MobileHeader profile={profile} />
            <Sidebar profile={profile} user={null} />

            <main className="flex-1 p-6 md:p-12 mb-20 md:mb-0 overflow-y-auto">
                <div className="max-w-5xl mx-auto">
                    <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 mb-12">
                        <div>
                            <h1 className="text-4xl font-black tracking-tighter flex items-center gap-3">
                                <Calendar className="w-8 h-8 text-purple-500" /> PLANIFICADOR IA
                            </h1>
                            <p className="text-white/40 font-mono text-xs uppercase tracking-[0.2em] mt-2">Tu estrategia de contenidos para la semana.</p>
                        </div>
                        <button 
                            onClick={generatePlan}
                            disabled={generating}
                            className="bg-white text-black font-black px-8 py-4 rounded-2xl flex items-center gap-3 hover:scale-105 active:scale-95 transition-all shadow-[0_10px_30px_rgba(255,255,255,0.1)] disabled:opacity-50"
                        >
                            {generating ? <Loader2 className="w-5 h-5 animate-spin" /> : <Sparkles className="w-5 h-5" />} 
                            {plan.length > 0 ? 'RE-GENERAR ESTRATEGIA' : 'GENERAR MI SEMANA'}
                        </button>
                    </header>

                    {plan.length === 0 ? (
                        <div className="flex flex-col gap-6">
                            <div className="border-2 border-dashed border-white/10 rounded-[40px] p-20 text-center space-y-4">
                                <div className="bg-white/5 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6">
                                    <Calendar className="w-10 h-10 text-white/20" />
                                </div>
                                <h2 className="text-2xl font-bold">Calendario Vacío</h2>
                                <p className="text-white/40 max-w-sm mx-auto">Haz clic en generar para que nuestra IA analice tu inventario y cree una estrategia de 7 días.</p>
                            </div>
                            
                            <Link href="/creator/video" className="bg-purple-600/10 border border-purple-500/20 rounded-[32px] p-8 flex items-center justify-between group hover:border-purple-500 transition-all">
                                <div>
                                    <h3 className="text-lg font-bold text-purple-400">¿Quieres un video hoy?</h3>
                                    <p className="text-xs text-white/40">Usa nuestro generador de TikTok Ads automático.</p>
                                </div>
                                <div className="bg-purple-600 p-4 rounded-2xl group-hover:scale-110 transition-transform">
                                    <Video className="w-6 h-6 text-white" />
                                </div>
                            </Link>
                        </div>
                    ) : (
                        <div className="grid gap-4">
                            {plan.map((item, i) => (
                                <div key={i} className="group bg-white/5 border border-white/10 rounded-[32px] p-8 hover:border-purple-500/50 transition-all flex flex-col md:flex-row gap-8 items-start md:items-center">
                                    <div className="bg-white text-black font-black text-xs px-4 py-2 rounded-full rotate-[-2deg] group-hover:bg-purple-500 group-hover:text-white transition-colors">
                                        {item.dia.toUpperCase()}
                                    </div>
                                    <div className="flex-1 space-y-2">
                                        <div className="flex items-center gap-3">
                                            <span className="text-[10px] font-black text-purple-400 bg-purple-400/10 px-2 py-0.5 rounded uppercase tracking-tighter">{item.formato}</span>
                                            <span className="text-[10px] font-black text-blue-400 bg-blue-400/10 px-2 py-0.5 rounded uppercase tracking-tighter">{item.objetivo}</span>
                                        </div>
                                        <h3 className="text-xl font-bold leading-tight">{item.titulo}</h3>
                                        <p className="text-sm text-white/40">{item.preparar}</p>
                                    </div>
                                    <div className="flex gap-2 w-full md:w-auto">
                                        <button 
                                            onClick={() => toast.success("Día marcado como completado!")}
                                            className="flex-1 md:flex-none p-4 rounded-2xl bg-white/5 border border-white/10 hover:bg-white/10 transition-colors"
                                        >
                                            <CheckCircle2 className="w-5 h-5 text-green-500/50" />
                                        </button>
                                        <Link 
                                            href={item.formato.includes("REEL") ? "/creator/video" : "/dashboard"}
                                            className="flex-1 md:flex-none p-4 rounded-2xl bg-purple-600 hover:bg-purple-700 text-white transition-all hover:translate-x-1 flex items-center justify-center"
                                        >
                                            <ArrowRight className="w-5 h-5" />
                                        </Link>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
                <MobileNavbar />
            </main>
        </div>
    );
}
