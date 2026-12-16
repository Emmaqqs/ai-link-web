"use client";

import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import {
    Send,
    ArrowLeft,
    Sparkles,
    CheckCircle2,
    Loader2,
    Clock
} from "lucide-react";
import Link from "next/link";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { useParams } from "next/navigation";

const WHATSAPP_REGEX = /^\+?[1-9]\d{6,14}$/;

function checkBusinessOpen(horarios: Record<string, { open: string; close: string } | null>): boolean {
    const now = new Date();
    const days = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
    const dayKey = days[now.getDay()];
    const schedule = horarios?.[dayKey];
    if (!schedule) return false;
    const [openH, openM] = schedule.open.split(":").map(Number);
    const [closeH, closeM] = schedule.close.split(":").map(Number);
    const open = new Date(now); open.setHours(openH, openM, 0);
    const close = new Date(now); close.setHours(closeH, closeM, 0);
    return now >= open && now <= close;
}

export default function ContactForm() {
    const params = useParams();
    const [business, setBusiness] = useState<any>(null);
    const [storePath, setStorePath] = useState("");
    const [businessId, setBusinessId] = useState("");
    const [isOpen, setIsOpen] = useState(false);
    const [loading, setLoading] = useState(true);
    const [sending, setSending] = useState(false);
    const [sent, setSent] = useState(false);

    const [nome, setNome] = useState("");
    const [whatsapp, setWhatsapp] = useState("");
    const [mensaje, setMensaje] = useState("");
    const [whatsappError, setWhatsappError] = useState("");

    useEffect(() => {
        loadBusiness();
    }, [params.id]);

    const loadBusiness = async () => {
        const identifier = String(params.id || "");
        const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(identifier);
        const query = supabase.from("perfiles_negocio").select("*").limit(1);
        const { data } = isUuid
            ? await query.eq("id", identifier).single()
            : await query.eq("store_username", identifier).single();
        if (data) {
            setBusiness(data);
            setBusinessId(data.id);
            setStorePath(`/store/${data.store_username || data.id}`);
            setIsOpen(checkBusinessOpen(data.horarios_atencion || {}));
        }
        setLoading(false);
    };

    const validateWhatsapp = (value: string) => {
        const clean = value.replace(/\s/g, "");
        if (!clean) { setWhatsappError(""); return; }
        if (!WHATSAPP_REGEX.test(clean)) {
            setWhatsappError("Formato inválido. Ej: +5500000000");
        } else {
            setWhatsappError("");
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        const cleanWA = whatsapp.replace(/\s/g, "");
        if (!WHATSAPP_REGEX.test(cleanWA)) {
            setWhatsappError("Número inválido. Ej: +5500000000");
            return;
        }

        setSending(true);
        try {
            const { error } = await supabase.from("leads").insert({
                negocio_id: businessId,
                nombre: nome,
                whatsapp: cleanWA,
                mensaje,
            });
            if (error) throw error;

            // Notificar al dueño en segundo plano (no bloqueante)
            fetch("/api/notify-lead", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    negocioId: businessId,
                    nombre: nome,
                    whatsapp: cleanWA,
                    mensaje,
                }),
            }).catch(() => {/* silencioso si falla la notificación */ });

            setSent(true);
            toast.success("Mensaje enviado. Te contactaremos pronto.");
        } catch (err) {
            console.error("Error saving lead:", err);
            toast.error("Error al enviar el mensaje. Intenta de nuevo.");
        } finally {
            setSending(false);
        }
    };

    if (loading) return (
        <div className="h-screen bg-background flex items-center justify-center">
            <Loader2 className="w-10 h-10 animate-spin text-brand" />
        </div>
    );

    return (
        <div className="min-h-screen bg-background text-foreground p-6 md:p-12 flex flex-col items-center">
            <div className="w-full max-w-md">
                <Link href={storePath || `/store/${params.id}`} className="inline-flex items-center gap-2 text-gray-500 dark:text-white/50 hover:text-gray-900 dark:hover:text-white mb-12 text-xs font-black uppercase tracking-widest transition-colors">
                    <ArrowLeft className="w-4 h-4" /> Volver a la tienda
                </Link>

                {!sent ? (
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="space-y-8"
                    >
                        <div className="space-y-4">
                            {!isOpen && (
                                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand/10 border border-brand/20 text-[10px] font-black uppercase tracking-widest text-brand">
                                    <Clock className="w-3 h-3" /> Estamos fuera del horario
                                </div>
                            )}
                            <h1 className="text-4xl font-black italic uppercase tracking-tighter">
                                Déjanos un <span className="text-brand">Mensaje</span>
                            </h1>
                            <p className="text-gray-500 dark:text-white/50 font-medium">
                                {isOpen
                                    ? "Estamos disponibles. Te responderemos en breve."
                                    : "No te preocupes, atenderemos tu pedido en cuanto abramos."}
                            </p>
                        </div>

                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div className="space-y-2">
                                <label className="text-[10px] font-black text-gray-500 dark:text-white/50 uppercase tracking-[0.2em]">Tu Nombre</label>
                                <input
                                    required
                                    value={nome}
                                    onChange={e => setNome(e.target.value)}
                                    className="w-full bg-gray-100 dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-2xl py-4 px-6 text-foreground outline-none focus:border-brand transition-colors"
                                    placeholder="Juan Pérez"
                                />
                            </div>
                            <div className="space-y-2">
                                <label className="text-[10px] font-black text-gray-500 dark:text-white/50 uppercase tracking-[0.2em]">WhatsApp</label>
                                <input
                                    required
                                    value={whatsapp}
                                    onChange={e => { setWhatsapp(e.target.value); validateWhatsapp(e.target.value); }}
                                    className={`w-full bg-gray-100 dark:bg-white/5 border rounded-2xl py-4 px-6 text-foreground outline-none transition-colors ${whatsappError ? "border-red-500" : "border-gray-200 dark:border-white/10 focus:border-brand"}`}
                                    placeholder="+5500000000"
                                />
                                {whatsappError && (
                                    <p className="text-red-400 text-[10px] font-bold">{whatsappError}</p>
                                )}
                            </div>
                            <div className="space-y-2">
                                <label className="text-[10px] font-black text-gray-500 dark:text-white/50 uppercase tracking-[0.2em]">¿Qué necesitas?</label>
                                <textarea
                                    required
                                    value={mensaje}
                                    onChange={e => setMensaje(e.target.value)}
                                    className="w-full bg-gray-100 dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-3xl p-6 text-foreground h-32 outline-none focus:border-brand transition-colors resize-none"
                                    placeholder="Hola, me interesa el producto..."
                                />
                            </div>

                            <button
                                type="submit"
                                disabled={sending || !!whatsappError}
                                className="w-full py-5 rounded-2xl bg-brand text-black font-black uppercase tracking-widest text-xs flex items-center justify-center gap-3 shadow-xl shadow-brand/20 hover:scale-[1.02] active:scale-95 transition-all disabled:opacity-50"
                            >
                                {sending ? <Loader2 className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5" />}
                                Enviar Mensaje
                            </button>
                        </form>
                    </motion.div>
                ) : (
                    <motion.div
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className="premium-card p-12 text-center space-y-6"
                    >
                        <div className="w-20 h-20 bg-success/10 rounded-full flex items-center justify-center mx-auto border border-success/20">
                            <CheckCircle2 className="w-10 h-10 text-success" />
                        </div>
                        <h2 className="text-2xl font-black italic uppercase tracking-tighter">¡Recibido!</h2>
                        <p className="text-gray-500 dark:text-white/50 font-medium">Hemos guardado tu interés. {business?.nombre_negocio} te contactará por WhatsApp en breve.</p>

                        <Link
                            href={storePath || `/store/${params.id}`}
                            className="inline-block pt-6 text-[10px] font-black text-brand uppercase tracking-[0.3em] hover:scale-105 transition-transform"
                        >
                            Volver al catálogo
                        </Link>
                    </motion.div>
                )}
            </div>

            <div className="mt-24 text-center opacity-20">
                <div className="flex justify-center gap-2 mb-2">
                    <Sparkles className="w-4 h-4 text-brand" />
                    <span className="text-[10px] font-black uppercase tracking-widest italic text-gray-500 dark:text-white/50">AI-Link Marketing</span>
                </div>
            </div>
        </div>
    );
}
