"use client";

import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { Sidebar } from "@/components/Sidebar";
import { MobileHeader } from "@/components/MobileHeader";
import { MobileNavbar } from "@/components/MobileNavbar";
import { Calendar, Sparkles, Loader2, CheckCircle2, ArrowRight, Video, Image as ImageIcon, X } from "lucide-react";
import { buildBrainContext } from "@/lib/services/brain";
import { toast } from "sonner";
import Link from "next/link";
import { useRouter } from "next/navigation";

export default function AIPlanner() {
    const router = useRouter();
    const [profile, setProfile] = useState<any>(null);
    const [user, setUser] = useState<any>(null);
    const [inventory, setInventory] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [generating, setGenerating] = useState(false);
    const [plan, setPlan] = useState<any[]>([]);
    const [selectedDay, setSelectedDay] = useState<any | null>(null);

    useEffect(() => {
        loadData();
    }, []);

    const loadData = async () => {
        try {
            const { data: { session } } = await supabase.auth.getSession();
            if (!session) {
                router.push("/login");
                setLoading(false);
                return;
            }

            setUser(session.user);
            const { data: profRows, error: profError } = await supabase.from("perfiles_negocio").select("*").eq("owner_id", session.user.id).order("created_at", { ascending: true }).limit(1);
            if (profError) throw profError;
            const prof = profRows?.[0] || null;
            const { data: inv } = prof ? await supabase.from("inventario_ia").select("*").eq("negocio_id", prof.id) : { data: [] };

            // Load existing strategy from DB - This might fail if table not created yet
            const { data: strat, error: stratError } = await supabase
                .from("estrategias_marketing")
                .select("*")
                .eq("owner_id", session.user.id)
                .order("created_at", { ascending: false })
                .limit(1);

            setProfile(prof);
            setInventory(inv || []);
            if (strat?.[0] && !stratError) setPlan(strat[0].plan_json);
            if (!prof) {
                router.push("/dashboard");
                return;
            }
        } catch (error) {
            console.error("Error loading planner data:", error);
            router.push("/dashboard");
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
                    location: profile?.ubicacion,
                    aiContext: profile?.contexto_ia,
                    rubro: profile?.rubro,
                    latitude: profile?.latitude,
                    longitude: profile?.longitude,
                    brain: buildBrainContext(profile),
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

    const openDay = (item: any) => {
        setSelectedDay(item);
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
                            <p className="text-gray-500 dark:text-white/55 font-medium max-w-lg">Tu hoja de ruta para dominar el mercado esta semana.</p>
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
                                <p className="text-gray-500 dark:text-white/55 max-w-sm mx-auto font-medium">Haz clic en generar para que nuestra IA analice tu inventario y cree una estrategia de 7 días.</p>
                            </div>

                            <Link href="/creator/video" className="premium-card p-8 flex items-center justify-between group hover:border-brand/50 transition-all">
                                <div>
                                    <h3 className="text-lg font-black uppercase italic tracking-tighter text-brand">¿Quieres un video hoy?</h3>
                                    <p className="text-xs text-gray-500 dark:text-white/55 font-medium tracking-tight">Usa nuestro generador de TikTok Ads automático.</p>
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
                                    <button onClick={() => openDay(item)} className="bg-secondary text-secondary-foreground border border-gray-200 dark:border-white/10 font-black text-xs px-4 py-2 rounded-full rotate-[-2deg] group-hover:bg-brand group-hover:text-white transition-all shadow-lg group-hover:shadow-brand/20">
                                        {item.dia.toUpperCase()}
                                    </button>
                                    <div className="flex-1 space-y-2">
                                        <div className="flex items-center gap-3">
                                            <span className="text-[10px] font-black text-brand bg-brand/10 px-2.5 py-1 rounded-lg uppercase tracking-widest">{item.formato}</span>
                                            <span className="text-[10px] font-black text-gray-500 dark:text-white/55 bg-gray-100 dark:bg-white/5 px-2.5 py-1 rounded-lg uppercase tracking-widest border border-gray-100 dark:border-white/5">{item.objetivo}</span>
                                        </div>
                                        <h3 className="text-2xl font-black uppercase italic tracking-tighter text-foreground">{item.titulo}</h3>
                                        <p className="text-sm text-gray-500 dark:text-white/55 font-medium">{item.preparar}</p>
                                    </div>
                                    <div className="flex gap-2 w-full md:w-auto">
                                        <button
                                            onClick={() => toast.success("Día marcado como completado!")}
                                            className="flex-1 md:flex-none p-5 rounded-2xl bg-gray-100 dark:bg-white/5 border border-gray-200 dark:border-white/10 hover:bg-gray-200 dark:hover:bg-white/10 transition-colors"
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

            {selectedDay && (
                <div className="fixed inset-0 z-[80] bg-black/60 backdrop-blur-sm flex items-end md:items-center justify-center p-0 md:p-6">
                    <div className="w-full max-w-lg bg-card text-card-foreground border border-gray-200 dark:border-white/10 rounded-t-3xl md:rounded-3xl shadow-2xl p-6 md:p-8">
                        <div className="flex items-start justify-between gap-4 mb-6">
                            <div>
                                <p className="text-[10px] font-black uppercase tracking-widest text-brand mb-1">{selectedDay.dia} · {selectedDay.formato}</p>
                                <h2 className="text-2xl font-black uppercase italic tracking-tighter">{selectedDay.titulo}</h2>
                                <p className="text-sm text-gray-500 dark:text-white/55 font-medium mt-1">{selectedDay.preparar}</p>
                            </div>
                            <button onClick={() => setSelectedDay(null)} className="touch-target w-10 h-10 rounded-2xl bg-gray-100 dark:bg-white/5 border border-gray-200 dark:border-white/10 flex items-center justify-center text-gray-500 dark:text-white/60 hover:text-gray-900 dark:hover:text-white shrink-0">
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        <div className="rounded-2xl bg-gray-100 dark:bg-white/5 border border-gray-200 dark:border-white/10 p-4 mb-6 space-y-1.5 text-sm">
                            <p className="text-gray-600 dark:text-white/75"><strong className="text-foreground">Objetivo:</strong> {selectedDay.objetivo}</p>
                            <p className="text-gray-600 dark:text-white/75"><strong className="text-foreground">Formato:</strong> {selectedDay.formato}</p>
                            {selectedDay.preparar && <p className="text-gray-600 dark:text-white/75"><strong className="text-foreground">Material:</strong> {selectedDay.preparar}</p>}
                        </div>

                        <p className="text-[10px] font-black uppercase tracking-widest text-gray-500 dark:text-white/45 mb-3">Crear contenido para este día</p>
                        <div className="grid grid-cols-2 gap-3">
                            <Link
                                href="/dashboard"
                                onClick={() => setSelectedDay(null)}
                                className="group flex flex-col items-center gap-3 rounded-3xl border border-gray-200 dark:border-white/10 bg-gray-100 dark:bg-white/5 hover:border-brand/50 hover:bg-brand/5 p-6 text-center transition-all"
                            >
                                <div className="w-14 h-14 rounded-2xl bg-brand/10 border border-brand/20 flex items-center justify-center group-hover:bg-brand/20 transition-colors">
                                    <ImageIcon className="w-7 h-7 text-brand" />
                                </div>
                                <div>
                                    <p className="text-sm font-black uppercase italic tracking-tighter">Crear imagen</p>
                                    <p className="text-[10px] text-gray-500 dark:text-white/50 font-medium mt-0.5">Anuncio con IA</p>
                                </div>
                            </Link>
                            <Link
                                href="/creator/video"
                                onClick={() => setSelectedDay(null)}
                                className="group flex flex-col items-center gap-3 rounded-3xl border border-gray-200 dark:border-white/10 bg-gray-100 dark:bg-white/5 hover:border-brand/50 hover:bg-brand/5 p-6 text-center transition-all"
                            >
                                <div className="w-14 h-14 rounded-2xl bg-brand/10 border border-brand/20 flex items-center justify-center group-hover:bg-brand/20 transition-colors">
                                    <Video className="w-7 h-7 text-brand" />
                                </div>
                                <div>
                                    <p className="text-sm font-black uppercase italic tracking-tighter">Crear video</p>
                                    <p className="text-[10px] text-gray-500 dark:text-white/50 font-medium mt-0.5">TikTok / Reel</p>
                                </div>
                            </Link>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
