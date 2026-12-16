"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Send, Star, StarHalf } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { toast } from "sonner";

interface Opinion {
    id: string;
    parent_id: string | null;
    autor_nombre: string;
    comentario: string;
    rating: number | null;
    es_respuesta_owner: boolean;
}

export default function ProductOpinions({
    negocioId,
    inventarioId,
    brandColor,
}: {
    negocioId: string;
    inventarioId: string;
    brandColor: string;
}) {
    const [opinions, setOpinions] = useState<Opinion[]>([]);
    const [loading, setLoading] = useState(true);
    const [sending, setSending] = useState(false);
    const [name, setName] = useState("");
    const [comment, setComment] = useState("");
    const [rating, setRating] = useState(5);

    const loadOpinions = useCallback(async () => {
        setLoading(true);
        const { data, error } = await supabase
            .from("opiniones")
            .select("id,parent_id,autor_nombre,comentario,rating,es_respuesta_owner")
            .eq("negocio_id", negocioId)
            .eq("inventario_id", inventarioId)
            .order("created_at", { ascending: false });

        if (error) {
            toast.error("No se pudieron cargar las opiniones");
        } else {
            setOpinions((data || []) as Opinion[]);
        }
        setLoading(false);
    }, [negocioId, inventarioId]);

    useEffect(() => {
        loadOpinions();
    }, [loadOpinions]);

    const topLevel = useMemo(
        () => opinions.filter(op => !op.parent_id && !op.es_respuesta_owner),
        [opinions]
    );

    const repliesByParent = useMemo(() => {
        return opinions.reduce<Record<string, Opinion[]>>((acc, op) => {
            if (op.parent_id && op.es_respuesta_owner) {
                if (!acc[op.parent_id]) acc[op.parent_id] = [];
                acc[op.parent_id].push(op);
            }
            return acc;
        }, {});
    }, [opinions]);

    const ratedOpinions = useMemo(
        () => topLevel.filter(op => typeof op.rating === "number"),
        [topLevel]
    );

    const averageRating = useMemo(() => {
        if (ratedOpinions.length === 0) return 0;
        const total = ratedOpinions.reduce((sum, op) => sum + (op.rating || 0), 0);
        return total / ratedOpinions.length;
    }, [ratedOpinions]);

    const ratingDistribution = useMemo(() => {
        return [5, 4, 3, 2, 1].map(star => {
            const count = ratedOpinions.filter(op => {
                const r = op.rating || 0;
                return r >= star - 0.5 && r < star + 0.5;
            }).length;
            return {
                star,
                count,
                pct: ratedOpinions.length > 0 ? (count / ratedOpinions.length) * 100 : 0,
            };
        });
    }, [ratedOpinions]);

    const submitOpinion = async () => {
        if (!name.trim() || !comment.trim()) {
            toast.error("Escribe tu nombre y comentario");
            return;
        }

        setSending(true);
        const { error } = await supabase.from("opiniones").insert({
            negocio_id: negocioId,
            inventario_id: inventarioId,
            parent_id: null,
            autor_nombre: name.trim(),
            comentario: comment.trim(),
            rating,
            es_respuesta_owner: false,
        });

        if (error) {
            toast.error("No se pudo enviar tu opinión");
        } else {
            setName("");
            setComment("");
            setRating(5);
            toast.success("Opinión publicada");
            await loadOpinions();
        }
        setSending(false);
    };

    return (
        <section className="border-t border-gray-200 dark:border-white/10 p-6 space-y-5  dark:bg-white/[0.04]">
            <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                    <h3 className="text-lg font-black uppercase tracking-widest">Opiniones de este producto</h3>
                    <p className="text-sm text-gray-500 dark:text-white/50 font-medium">Experiencias reales verificadas</p>
                </div>
                <div className="rounded-2xl border border-gray-200 dark:border-white/10  dark:bg-white/[0.04] px-4 py-3 min-w-44">
                    <p className="text-[10px] font-black uppercase tracking-widest text-gray-500 dark:text-white/45 mb-1">Calificación promedio</p>
                    <div className="flex items-center gap-3">
                        <p className="text-3xl font-black tracking-tight">{averageRating.toFixed(1)}</p>
                        <div>
                            <StarRatingDisplay value={averageRating} />
                            <p className="text-xs text-gray-500 dark:text-white/50 font-bold mt-1">{ratedOpinions.length} reseñas</p>
                        </div>
                    </div>
                </div>
            </div>

            <div className="grid md:grid-cols-2 gap-5">
                <div className="rounded-2xl border border-gray-200 dark:border-white/10 bg-gray-100 dark:bg-white/5 p-4 space-y-3">
                    {ratingDistribution.map(item => (
                        <div key={item.star} className="flex items-center gap-3">
                            <div className="w-12 shrink-0 text-xs font-black text-gray-600 dark:text-white/75">{item.star}.0</div>
                            <div className="flex-1 h-2 rounded-full bg-gray-100 dark:bg-white/10 overflow-hidden">
                                <div className="h-full rounded-full" style={{ width: `${item.pct}%`, backgroundColor: brandColor }} />
                            </div>
                            <div className="w-8 text-right text-xs font-bold text-gray-500 dark:text-white/50">{item.count}</div>
                        </div>
                    ))}
                </div>

                <div className="rounded-2xl border border-gray-200 dark:border-white/10 bg-gray-100 dark:bg-white/5 p-4 space-y-3">
                    <p className="text-[10px] font-black uppercase tracking-widest text-gray-500 dark:text-white/45">Deja tu reseña</p>
                    <input
                        value={name}
                        onChange={event => setName(event.target.value)}
                        placeholder="Tu nombre"
                        className="w-full  dark:bg-white/[0.08] border border-gray-200 dark:border-white/15 rounded-2xl px-4 py-3 text-sm text-foreground font-bold outline-none"
                    />
                    <StarRatingInput value={rating} onChange={setRating} />
                    <textarea
                        value={comment}
                        onChange={event => setComment(event.target.value)}
                        placeholder="Comparte tu experiencia"
                        className="w-full h-24  dark:bg-white/[0.08] border border-gray-200 dark:border-white/15 rounded-2xl p-4 text-sm text-foreground outline-none resize-none"
                    />
                    <button
                        onClick={submitOpinion}
                        disabled={sending}
                        className="px-4 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest text-[var(--brand-contrast,#0A0A0A)] flex items-center gap-2 disabled:opacity-60"
                        style={{ backgroundColor: brandColor }}
                    >
                        <Send className="w-4 h-4" /> {sending ? "Enviando..." : "Publicar opinión"}
                    </button>
                </div>
            </div>

            {loading ? (
                <p className="text-sm text-gray-500 dark:text-white/55">Cargando opiniones...</p>
            ) : topLevel.length === 0 ? (
                <p className="text-sm text-gray-500 dark:text-white/55">Aún no hay opiniones para este producto.</p>
            ) : (
                <div className="space-y-3">
                    {topLevel.map(opinion => (
                        <article key={opinion.id} className="rounded-xl border border-gray-200 dark:border-white/10  dark:bg-white/[0.04] p-4 space-y-3">
                            <div className="flex items-center justify-between gap-3">
                                <div className="flex items-center gap-3">
                                    <div className="w-9 h-9 rounded-lg bg-gray-100 dark:bg-white/10 border border-gray-200 dark:border-white/15 flex items-center justify-center text-xs font-black uppercase">
                                        {opinion.autor_nombre.slice(0, 1)}
                                    </div>
                                    <div>
                                        <p className="text-sm font-black uppercase tracking-wider">{opinion.autor_nombre}</p>
                                    </div>
                                </div>
                                <div className="text-right">
                                    <StarRatingDisplay value={opinion.rating || 0} />
                                    <p className="text-[11px] text-gray-500 dark:text-white/50 font-bold mt-1">{(opinion.rating || 0).toFixed(1)}</p>
                                </div>
                            </div>
                            <p className="text-sm text-gray-600 dark:text-white/75">{opinion.comentario}</p>

                            {(repliesByParent[opinion.id] || []).map(reply => (
                                <div key={reply.id} className="ml-4 rounded-lg border p-3" style={{ borderColor: `${brandColor}66`, backgroundColor: `${brandColor}22` }}>
                                    <p className="text-[10px] font-black uppercase tracking-widest mb-1" style={{ color: brandColor }}>
                                        Respuesta de la tienda
                                    </p>
                                    <p className="text-sm text-gray-800 dark:text-white/90">{reply.comentario}</p>
                                </div>
                            ))}
                        </article>
                    ))}
                </div>
            )}
        </section>
    );
}

function StarRatingDisplay({ value }: { value: number }) {
    const clamped = Math.max(0, Math.min(5, value));
    return (
        <div className="flex items-center gap-1 text-marketing">
            {Array.from({ length: 5 }).map((_, index) => {
                const step = index + 1;
                if (clamped >= step) return <Star key={index} className="w-4 h-4 fill-current" />;
                if (clamped >= step - 0.5) return <StarHalf key={index} className="w-4 h-4 fill-current" />;
                return <Star key={index} className="w-4 h-4 text-gray-400 dark:text-white/25" />;
            })}
        </div>
    );
}

function StarRatingInput({ value, onChange }: { value: number; onChange: (value: number) => void }) {
    return (
        <div className="rounded-xl border border-gray-200 dark:border-white/10 bg-gray-100 dark:bg-white/5 px-3 py-2">
            <div className="flex items-center gap-1">
                {Array.from({ length: 5 }).map((_, index) => {
                    const base = index + 1;
                    return (
                        <div key={base} className="relative w-8 h-8">
                            <button
                                type="button"
                                onClick={() => onChange(base - 0.5)}
                                className="absolute left-0 top-0 w-1/2 h-full z-10"
                                title={`${base - 0.5} estrellas`}
                            />
                            <button
                                type="button"
                                onClick={() => onChange(base)}
                                className="absolute right-0 top-0 w-1/2 h-full z-10"
                                title={`${base} estrellas`}
                            />
                            {value >= base ? (
                                <Star className="w-5 h-5 mt-1 mx-auto text-marketing fill-current" />
                            ) : value >= base - 0.5 ? (
                                <StarHalf className="w-5 h-5 mt-1 mx-auto text-marketing fill-current" />
                            ) : (
                                <Star className="w-5 h-5 mt-1 mx-auto text-gray-400 dark:text-white/25" />
                            )}
                        </div>
                    );
                })}
                <span className="text-xs font-black text-gray-600 dark:text-white/70 ml-1">{value.toFixed(1)}</span>
            </div>
        </div>
    );
}
