"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { Sidebar } from "@/components/Sidebar";
import { MobileHeader } from "@/components/MobileHeader";
import { MobileNavbar } from "@/components/MobileNavbar";
import { GuidedTour, GuidedTourRef, type TourStep } from "@/components/GuidedTour";
import { MapPin, Activity, Calendar, Sparkles, ArrowRight, Megaphone, Loader2, HelpCircle } from "lucide-react";

interface HubCard {
    id: string;
    href: string;
    title: string;
    desc: string;
    icon: any;
    accent: string;
}

const CARDS: HubCard[] = [
    {
        id: "marketing-zona",
        href: "/marketing/zona",
        title: "Análisis de zona",
        desc: "Mapa de competidores y oportunidades en tu radio.",
        icon: MapPin,
        accent: "from-brand/30 to-brand/0",
    },
    {
        id: "marketing-diagnostico",
        href: "/marketing/diagnostico",
        title: "Diagnóstico de ventas",
        desc: "¿Por qué no vende? Hipótesis y acciones priorizadas.",
        icon: Activity,
        accent: "from-marketing/30 to-marketing/0",
    },
    {
        id: "marketing-planner",
        href: "/planner",
        title: "Plan semanal",
        desc: "Calendario de 7 días generado con IA.",
        icon: Calendar,
        accent: "from-success/30 to-success/0",
    },
    {
        id: "marketing-insights",
        href: "/marketing/insights",
        title: "Smart Insights",
        desc: "Tendencias, ofertas y combos sugeridos.",
        icon: Sparkles,
        accent: "from-purple-500/30 to-purple-500/0",
    },
];

const MARKETING_TOUR_STEPS: TourStep[] = [
    {
        targetId: "marketing-zona",
        title: "📍 Análisis de zona",
        content: "Detecta negocios cercanos similares al tuyo. Cruza ubicación, rubro y Cerebro IA para sugerir oportunidades locales. Úsalo antes de lanzar promociones por colonia.",
    },
    {
        targetId: "marketing-diagnostico",
        title: "📊 Diagnóstico de ventas",
        content: "Revisa inventario, clics, leads y señales de conversión. Te explica qué puede estar frenando las ventas y devuelve acciones concretas para mejorar.",
    },
    {
        targetId: "marketing-planner",
        title: "🗓️ Plan semanal",
        content: "Genera una agenda de contenido para 7 días. Cada día puede convertirse en un post con imagen o video. Ideal para dejar lista la semana de publicaciones.",
    },
    {
        targetId: "marketing-insights",
        title: "✨ Smart Insights",
        content: "Analiza qué productos atraen más interés. Sugiere ofertas, combos y horarios con base en datos. Úsalo cuando ya tengas visitas o productos publicados.",
    },
];

export default function MarketingHub() {
    const router = useRouter();
    const tourRef = useRef<GuidedTourRef>(null);
    const [profile, setProfile] = useState<any>(null);
    const [user, setUser] = useState<any>(null);
    const [loading, setLoading] = useState(true);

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
            } catch (error) {
                console.error("Error loading marketing hub", error);
                router.push("/dashboard");
            } finally {
                setLoading(false);
            }
        };

        void loadData();
    }, [router]);

    if (loading) {
        return (
            <div className="h-screen bg-background flex items-center justify-center">
                <Loader2 className="w-10 h-10 animate-spin text-brand" />
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-background text-foreground flex flex-col md:flex-row">
            <GuidedTour ref={tourRef} steps={MARKETING_TOUR_STEPS} />
            <MobileHeader profile={profile} />
            <Sidebar profile={profile} user={user} />

            <main className="flex-1 p-6 md:p-12 pb-24 md:pb-8 overflow-y-auto">
                <div className="max-w-5xl mx-auto">
                    <header className="mb-12 space-y-3">
                        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand/10 border border-brand/20 text-[10px] font-black uppercase tracking-widest text-brand">
                            <Megaphone className="w-3 h-3" /> Marketing con IA
                        </div>
                        <div className="flex items-start justify-between gap-4">
                            <div>
                                <h1 className="text-4xl md:text-5xl font-black tracking-tighter italic uppercase">
                                    Centro de <span className="text-brand">Marketing IA</span>
                                </h1>
                                <p className="text-foreground/55 font-medium max-w-2xl mt-2">
                                    Análisis de mercado, zona geográfica, diagnóstico y estrategia. Todo apalancado en el Cerebro IA de tu negocio.
                                </p>
                            </div>
                            <button
                                onClick={() => tourRef.current?.startTour()}
                                title="Ver tour del menú"
                                aria-label="Ver tour de Marketing IA"
                                className="touch-target shrink-0 w-11 h-11 rounded-2xl border border-foreground/10 bg-foreground/5 hover:bg-foreground/10 flex items-center justify-center text-foreground/55 hover:text-brand transition-all group"
                            >
                                <HelpCircle className="w-5 h-5 group-hover:scale-110 transition-transform" />
                            </button>
                        </div>
                    </header>

                    {!profile?.contexto_ia && !profile?.propuesta_valor && (
                        <Link
                            href="/settings"
                            className="block premium-card p-6 mb-8 border-amber-500/30 bg-amber-500/5"
                        >
                            <p className="text-sm font-bold text-amber-700 dark:text-amber-300">Cerebro IA vacío</p>
                            <p className="text-xs text-foreground/55 mt-1">
                                Configura tu propuesta de valor, público objetivo y zona para que la IA dé recomendaciones específicas. <span className="text-brand">Ir a Ajustes →</span>
                            </p>
                        </Link>
                    )}

                    <div className="grid md:grid-cols-2 gap-4">
                        {CARDS.map((c) => {
                            const Icon = c.icon;
                            return (
                                <Link
                                    key={c.href}
                                    id={c.id}
                                    href={c.href}
                                    className="group premium-card p-8 flex items-start gap-5 hover:border-brand/50 transition-all relative overflow-hidden"
                                >
                                    <div className={`absolute inset-0 bg-gradient-to-br ${c.accent} opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none`} />
                                    <div className="relative bg-brand/10 border border-brand/20 p-4 rounded-2xl shrink-0">
                                        <Icon className="w-6 h-6 text-brand" />
                                    </div>
                                    <div className="flex-1 relative min-w-0">
                                        <h3 className="text-xl font-black uppercase italic tracking-tighter mb-1">{c.title}</h3>
                                        <p className="text-sm text-foreground/55 font-medium">{c.desc}</p>
                                    </div>
                                    <ArrowRight className="relative w-5 h-5 text-foreground/35 group-hover:text-brand group-hover:translate-x-1 transition-all shrink-0 self-center" />
                                </Link>
                            );
                        })}
                    </div>
                </div>
                <MobileNavbar />
            </main>
        </div>
    );
}
