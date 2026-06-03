"use client";

import { MessageCircle, Loader2 } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useState } from "react";

// canvas-confetti is loaded on-demand (only when user clicks) — keeps it out of the initial bundle.

export default function BuyButton({
    inventarioId,
    whatsappUrl,
    disabled = false,
    disabledMessage = "La tienda no está disponible en este momento.",
    isService = false,
}: {
    inventarioId: string;
    whatsappUrl: string;
    disabled?: boolean;
    disabledMessage?: string;
    isService?: boolean;
}) {
    const [loading, setLoading] = useState(false);

    const handleTrackClick = async () => {
        if (disabled) {
            return;
        }

        // 1. UI Effects — load confetti on demand so it stays out of the initial bundle
        setLoading(true);
        try {
            const { default: confetti } = await import("canvas-confetti");
            confetti({
                particleCount: 100,
                spread: 70,
                origin: { y: 0.6 },
                colors: ['#25D366', '#128C7E', '#ffffff']
            });
        } catch (e) {
            console.warn("Confetti effect unavailable (Safari/iOS compatibility):", e);
        }

        try {
            // 2. Track Origin
            const params = new URLSearchParams(window.location.search);
            const canal = params.get('ref') || 'qr_directo';

            // 3. Save to DB
            await supabase.from("metricas_clicks").insert([
                {
                    inventario_id: inventarioId,
                    navegador: navigator?.userAgent || 'unknown',
                    canal_origen: canal,
                    ip_address: 'IP protegida',
                    pais: 'Detectando...',
                    ciudad: 'Desconocida'
                }
            ]);
        } catch (e) {
            console.error("Error al registrar analítica:", e);
        }

        // 4. Redirect after small artificially perceived delay for UX
        setTimeout(() => {
            setLoading(false);
            window.open(whatsappUrl, "_blank");
        }, 600);
    };

    return (
        <div className="w-full">
            <button
                onClick={handleTrackClick}
                disabled={loading || disabled}
                aria-label={disabled ? disabledMessage : (isService ? "Reservar por WhatsApp" : "Comprar por WhatsApp")}
                className="touch-target w-full bg-[#25D366] text-black rounded-2xl py-5 font-bold text-lg flex items-center justify-center gap-3 hover:bg-[#128C7E] hover:text-white transition-all duration-300 shadow-lg shadow-green-500/20 hover:shadow-green-500/40 hover:scale-[1.02] active:scale-[0.98] disabled:opacity-80 disabled:cursor-not-allowed"
                title={disabled ? disabledMessage : undefined}
            >
                {loading ? (
                    <Loader2 className="w-6 h-6 animate-spin" />
                ) : (
                    <MessageCircle className="w-6 h-6" />
                )}
                {disabled ? "No disponible ahora" : loading ? "Abriendo WhatsApp…" : (isService ? "Reservar por WhatsApp" : "Comprar por WhatsApp")}
            </button>
            {!disabled && (
                <p className="text-xs text-center mt-2 text-gray-500 dark:text-white/55">
                    Te abriremos WhatsApp con el mensaje listo para enviar.
                </p>
            )}
        </div>
    );
}
