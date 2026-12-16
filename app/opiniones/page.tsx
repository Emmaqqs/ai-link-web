"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { MessageSquare, Loader2, Send, Star } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { Sidebar } from "@/components/Sidebar";
import { MobileHeader } from "@/components/MobileHeader";
import { MobileNavbar } from "@/components/MobileNavbar";
import { toast } from "sonner";

interface OpinionRow {
    id: string;
    negocio_id: string;
    inventario_id: string | null;
    parent_id: string | null;
    autor_nombre: string;
    comentario: string;
    rating: number | null;
    es_respuesta_owner: boolean;
    created_at: string;
    inventario_ia?: {
        landing_page_slug?: string;
        metadata_ia?: {
            nombre_producto?: string;
        };
    } | null;
}

export default function OpinionesPage() {
    const router = useRouter();
    const [user, setUser] = useState<any>(null);
    const [profile, setProfile] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [opinions, setOpinions] = useState<OpinionRow[]>([]);
    const [replyByOpinion, setReplyByOpinion] = useState<Record<string, string>>({});
    const [sendingReplyId, setSendingReplyId] = useState<string | null>(null);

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

        const { data: prof, error } = await supabase
            .from("perfiles_negocio")
            .select("*")
            .eq("owner_id", session.user.id)
            .order("created_at", { ascending: true })
            .limit(1)
            .maybeSingle();

        if (error) {
            console.error("Error loading business profile for opiniones", error);
        }

        setProfile(prof);
        if (prof?.id) {
            await loadOpinions(prof.id);
        }
        setLoading(false);
    };

    const loadOpinions = async (negocioId: string) => {
        const { data, error } = await supabase
            .from("opiniones")
            .select("*, inventario_ia(landing_page_slug, metadata_ia)")
            .eq("negocio_id", negocioId)
            .order("created_at", { ascending: false });

        if (error) {
            toast.error("No se pudieron cargar las opiniones");
            return;
        }

        setOpinions((data || []) as OpinionRow[]);
    };

    const topLevel = useMemo(
        () => opinions.filter(op => !op.parent_id && !op.es_respuesta_owner),
        [opinions]
    );

    const repliesByParent = useMemo(() => {
        return opinions.reduce<Record<string, OpinionRow[]>>((acc, op) => {
            if (op.parent_id && op.es_respuesta_owner) {
                if (!acc[op.parent_id]) acc[op.parent_id] = [];
                acc[op.parent_id].push(op);
            }
            return acc;
        }, {});
    }, [opinions]);

    const sendReply = async (opinion: OpinionRow) => {
        const text = (replyByOpinion[opinion.id] || "").trim();
        if (!text) {
            toast.error("Escribe una respuesta");
            return;
        }

        setSendingReplyId(opinion.id);
        const { error } = await supabase.from("opiniones").insert({
            negocio_id: opinion.negocio_id,
            inventario_id: opinion.inventario_id,
            parent_id: opinion.id,
            autor_nombre: profile?.nombre_negocio || "Tienda",
            comentario: text,
            rating: null,
            es_respuesta_owner: true,
        });

        if (error) {
            toast.error("No se pudo guardar la respuesta");
        } else {
            toast.success("Respuesta publicada");
            setReplyByOpinion(current => ({ ...current, [opinion.id]: "" }));
            await loadOpinions(opinion.negocio_id);
        }

        setSendingReplyId(null);
    };

    if (loading) {
        return (
            <div className="h-screen bg-background flex items-center justify-center">
                <Loader2 className="w-10 h-10 animate-spin text-brand" />
            </div>
        );
    }

    if (!profile) {
        return (
            <div className="min-h-screen bg-background text-foreground font-sans flex flex-col md:flex-row">
                <MobileHeader profile={profile} />
                <Sidebar profile={profile} user={user} />

                <main className="flex-1 overflow-y-auto p-6 md:p-12 mb-20 md:mb-0">
                    <div className="max-w-4xl mx-auto">
                        <div className="rounded-[2rem] border border-brand/20 bg-brand/5 p-6 md:p-8">
                            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand/10 border border-brand/20 text-[10px] font-black uppercase tracking-widest text-brand mb-4">
                                <MessageSquare className="w-3 h-3" /> Opiniones sin negocio
                            </div>
                            <h1 className="text-4xl font-black tracking-tighter italic uppercase">Configura tu negocio primero</h1>
                            <p className="text-gray-500 dark:text-white/60 font-medium mt-3 max-w-2xl">
                                Todavía no encontramos un perfil de negocio para esta sesión. Completa tu configuración en el dashboard para poder leer y responder opiniones.
                            </p>
                            <Link href="/dashboard" className="inline-flex items-center gap-2 mt-6 px-5 py-3 rounded-2xl bg-brand text-black font-black uppercase tracking-widest text-xs">
                                Ir al dashboard
                            </Link>
                        </div>
                    </div>

                    <MobileNavbar />
                </main>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-background text-foreground font-sans flex flex-col md:flex-row">
            <MobileHeader profile={profile} />
            <Sidebar profile={profile} user={user} />

            <main className="flex-1 overflow-y-auto p-6 md:p-12 mb-20 md:mb-0">
                <div className="max-w-4xl mx-auto">
                    <header className="mb-10">
                        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand/10 border border-brand/20 text-[10px] font-black uppercase tracking-widest text-brand mb-3">
                            <MessageSquare className="w-3 h-3" /> Gestión de Opiniones
                        </div>
                        <h1 className="text-5xl font-black tracking-tighter italic uppercase">Opiniones y <span className="text-brand">Respuestas</span></h1>
                        <p className="text-gray-500 dark:text-white/55 font-medium mt-2">Responde reseñas de la tienda y de productos.</p>
                    </header>

                    {topLevel.length === 0 ? (
                        <div className="text-center py-20 border border-gray-200 dark:border-white/10 rounded-3xl bg-gray-100 dark:bg-white/5">
                            <p className="text-sm text-gray-600 dark:text-white/65 font-bold">Aún no hay opiniones.</p>
                        </div>
                    ) : (
                        <div className="space-y-5">
                            {topLevel.map(opinion => {
                                const productName = opinion.inventario_ia?.metadata_ia?.nombre_producto || "Tienda";
                                const productSlug = opinion.inventario_ia?.landing_page_slug;

                                return (
                                    <article key={opinion.id} className="rounded-3xl border border-gray-200 dark:border-white/10 bg-gray-100 dark:bg-white/5 p-5 space-y-4">
                                        <div className="flex items-center justify-between gap-4 flex-wrap">
                                            <div>
                                                <p className="text-sm font-black uppercase tracking-wider">{opinion.autor_nombre}</p>
                                                <p className="text-xs text-gray-500 dark:text-white/50 font-bold mt-1">
                                                    {opinion.inventario_id && productSlug ? (
                                                        <>
                                                            Producto: <Link href={`/p/${productSlug}`} className="text-brand">{productName}</Link>
                                                        </>
                                                    ) : (
                                                        <>Opinión general de tienda</>
                                                    )}
                                                </p>
                                            </div>
                                            <div className="flex items-center gap-1 text-marketing">
                                                {Array.from({ length: opinion.rating || 0 }).map((_, index) => (
                                                    <Star key={index} className="w-4 h-4 fill-current" />
                                                ))}
                                            </div>
                                        </div>

                                        <p className="text-gray-800 dark:text-white/90">{opinion.comentario}</p>

                                        {(repliesByParent[opinion.id] || []).map(reply => (
                                            <div key={reply.id} className="ml-4 rounded-xl border border-brand/30 bg-brand/10 p-3">
                                                <p className="text-[10px] font-black uppercase tracking-widest text-brand mb-1">Tu respuesta</p>
                                                <p className="text-sm text-foreground">{reply.comentario}</p>
                                            </div>
                                        ))}

                                        <div className="pt-2 space-y-3">
                                            <textarea
                                                value={replyByOpinion[opinion.id] || ""}
                                                onChange={event => setReplyByOpinion(current => ({ ...current, [opinion.id]: event.target.value }))}
                                                placeholder="Escribe una respuesta oficial de la tienda"
                                                className="w-full h-24 bg-gray-100 dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-2xl p-4 text-sm text-foreground outline-none resize-none"
                                            />
                                            <button
                                                onClick={() => sendReply(opinion)}
                                                disabled={sendingReplyId === opinion.id}
                                                className="px-4 py-3 rounded-xl bg-brand text-black text-[10px] font-black uppercase tracking-widest flex items-center gap-2 disabled:opacity-60"
                                            >
                                                <Send className="w-4 h-4" /> {sendingReplyId === opinion.id ? "Enviando..." : "Responder"}
                                            </button>
                                        </div>
                                    </article>
                                );
                            })}
                        </div>
                    )}
                </div>

                <MobileNavbar />
            </main>
        </div>
    );
}
