"use client";

import { MessageCircle, Loader2 } from "lucide-react";
import { useState } from "react";

// NOTE: @supabase/supabase-js removed from this file.
// Analytics are now tracked server-side via POST /api/track-click,
// which keeps ~90KB of Supabase JS out of the public product page bundle.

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
        if (disabled) return;

        setLoading(true);

        // 1. UI Effect — load confetti on demand (stays out of initial bundle)
        try {
            const { default: confetti } = await import("canvas-confetti");
            confetti({
                particleCount: 100,
                spread: 70,
                origin: { y: 0.6 },
                colors: ["#25D366", "#128C7E", "#ffffff"],
            });
        } catch (e) {
            console.warn("Confetti effect unavailable:", e);
        }

        // 2. Track click via server-side API (fire-and-forget)
        //    keepalive: true ensures the request completes even if user navigates away.
        try {
            const canal = new URLSearchParams(window.location.search).get("ref") ?? "qr_directo";
            fetch("/api/track-click", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ inventarioId, canal }),
                keepalive: true,
            });
        } catch {
            // Analytics errors must never affect the purchase flow
        }

        // 3. Open WhatsApp after brief UX delay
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
