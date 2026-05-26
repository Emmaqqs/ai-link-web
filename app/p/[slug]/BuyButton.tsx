"use client";

import { MessageCircle, Loader2 } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useState } from "react";
import confetti from "canvas-confetti";

export default function BuyButton({
    inventarioId,
    whatsappUrl,
    disabled = false,
    disabledMessage = "La tienda no está disponible en este momento.",
}: {
    inventarioId: string;
    whatsappUrl: string;
    disabled?: boolean;
    disabledMessage?: string;
}) {
    const [loading, setLoading] = useState(false);

    const handleTrackClick = async () => {
        if (disabled) {
            return;
        }

        // 1. UI Effects (safe try-catch for confetti)
        setLoading(true);
        try {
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
        <button
            onClick={handleTrackClick}
            disabled={loading || disabled}
            className="w-full bg-[#25D366] text-white rounded-2xl py-5 font-bold text-lg flex items-center justify-center gap-3 hover:bg-[#128C7E] transition-all duration-300 shadow-lg shadow-green-500/20 hover:shadow-green-500/40 hover:scale-[1.02] active:scale-[0.98] disabled:opacity-80 disabled:cursor-not-allowed"
            title={disabled ? disabledMessage : undefined}
        >
            {loading ? (
                <Loader2 className="w-6 h-6 animate-spin" />
            ) : (
                <MessageCircle className="w-6 h-6" />
            )}
            {disabled ? "No disponible ahora" : loading ? "Conectando seguro..." : "Comprar por WhatsApp"}
        </button>
    );
}
