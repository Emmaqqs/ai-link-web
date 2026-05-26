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
    const [user, setUser] = useState<any>(null);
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

            setUser(session.user);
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
            if (!session) {
                toast.error("Debes iniciar sesión para generar un plan.");
                return;
            }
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
                    owner_id: session.user.id,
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

    if (loading) return <div className="h-screen bg-background flex items-center justify-center"><Loader2 className="w-10 h-10 animate-spin text-brand" /></div>;

    return (
        <div className="min-h-screen bg-background text-foreground flex flex-col md:flex-row">
            <MobileHeader profile={profile} />
            <Sidebar profile={profile} user={user} />

            <main className="flex-1 p-6 md:p-12 mb-20 md:mb-0 overflow-y-auto">
                <div className="max-w-5xl mx-auto">
                    <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 mb-16">
                        <div className="space-y-2">
                             <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand/10 border border-brand/20 text-[10px] font-black uppercase tracking-widest text-brand mb-2">
                                <Sparkles className="w-3 h-3" /> Growth Co-Pilot
                            </div>
                            <h1 className="text-5xl font-black tracking-tighter italic uppercase">Estrategia <span className="text-brand">IA Semanal</span></h1>
                            <p className="text-foreground/55 font-medium max-w-lg">Tu hoja de ruta para dominar el mercado esta semana.</p>
                        </div>
                        <button 
                            onClick={generatePlan}
                            disabled={generating}
                            className="marketing-button-primary"
                        >
                            {generating ? <Loader2 className="w-5 h-5 animate-spin" /> : <Sparkles className="w-5 h-5" />} 
                            {plan.length > 0 ? 'RE-GENERAR ESTRATEGIA' : 'GENERAR MI SEMANA'}
                        </button>
                    </header>

                    {plan.length === 0 ? (
                        <div className="flex flex-col gap-6">
                            <div className="premium-card p-20 text-center space-y-4">
                                <div className="bg-brand/5 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6 border border-brand/10">
                                    <Calendar className="w-10 h-10 text-brand" />
                                </div>
                                <h2 className="text-2xl font-black uppercase italic tracking-tighter">Calendario Vacío</h2>
                                <p className="text-foreground/55 max-w-sm mx-auto font-medium">Haz clic en generar para que nuestra IA analice tu inventario y cree una estrategia de 7 días.</p>
                            </div>
                            
                            <Link href="/creator/video" className="premium-card p-8 flex items-center justify-between group hover:border-brand/50 transition-all">
                                <div>
                                    <h3 className="text-lg font-black uppercase italic tracking-tighter text-brand">¿Quieres un video hoy?</h3>
                                    <p className="text-xs text-foreground/55 font-medium tracking-tight">Usa nuestro generador de TikTok Ads automático.</p>
                                </div>
                                <div className="bg-brand p-4 rounded-2xl group-hover:scale-110 transition-transform shadow-xl shadow-brand/20">
                                    <Video className="w-6 h-6 text-foreground" />
                                </div>
                            </Link>
                        </div>
                    ) : (
                        <div className="grid gap-4">
                            {plan.map((item, i) => (
                                <div key={i} className="group premium-card p-8 hover:border-brand/50 transition-all flex flex-col md:flex-row gap-8 items-start md:items-center">
                                    <div className="bg-white text-black font-black text-xs px-4 py-2 rounded-full rotate-[-2deg] group-hover:bg-brand group-hover:text-foreground transition-all shadow-lg group-hover:shadow-brand/20">
                                        {item.dia.toUpperCase()}
                                    </div>
                                    <div className="flex-1 space-y-2">
                                        <div className="flex items-center gap-3">
                                            <span className="text-[10px] font-black text-brand bg-brand/10 px-2.5 py-1 rounded-lg uppercase tracking-widest">{item.formato}</span>
                                            <span className="text-[10px] font-black text-foreground/55 bg-foreground/5 px-2.5 py-1 rounded-lg uppercase tracking-widest border border-foreground/5">{item.objetivo}</span>
                                        </div>
                                        <h3 className="text-2xl font-black uppercase italic tracking-tighter text-foreground">{item.titulo}</h3>
                                        <p className="text-sm text-foreground/55 font-medium">{item.preparar}</p>
                                    </div>
                                    <div className="flex gap-2 w-full md:w-auto">
                                        <button 
                                            onClick={() => toast.success("Día marcado como completado!")}
                                            className="flex-1 md:flex-none p-5 rounded-2xl bg-foreground/5 border border-foreground/10 hover:bg-foreground/10 transition-colors"
                                        >
                                            <CheckCircle2 className="w-6 h-6 text-success" />
                                        </button>
                                        <Link 
                                            href={item.formato.includes("REEL") ? "/creator/video" : "/dashboard"}
                                            className="flex-1 md:flex-none p-5 rounded-2xl bg-brand text-foreground transition-all shadow-xl shadow-brand/20 hover:scale-110 active:scale-90 flex items-center justify-center"
                                        >
                                            <ArrowRight className="w-6 h-6" />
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
