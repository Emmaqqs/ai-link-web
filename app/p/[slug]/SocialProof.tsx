"use client";

import { useState, useEffect } from "react";
import { ShieldCheck, TrendingUp } from "lucide-react";

// Framer Motion removed — CSS transitions achieve the same effect at zero bundle cost.
export default function SocialProof() {
    const [views, setViews] = useState(0);
    const [isVisible, setIsVisible] = useState(false);

    useEffect(() => {
        const today = new Date().toISOString().split('T')[0];
        const seed = today.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
        setViews(Math.floor((seed % 50) + 12));

        const timer = setTimeout(() => setIsVisible(true), 1500);
        return () => clearTimeout(timer);
    }, []);

    return (
        <div
            className="flex flex-col sm:flex-row gap-3 mt-6 w-full transition-all duration-500"
            style={{
                opacity: isVisible ? 1 : 0,
                transform: isVisible ? 'translateY(0) scale(1)' : 'translateY(10px) scale(0.96)',
            }}
        >
            <div className="flex-1 dark:bg-white/[0.04] border border-gray-200 dark:border-white/10 rounded-2xl p-4 flex items-center gap-4 group hover:dark:bg-white/[0.07] transition-colors">
                <div className="w-10 h-10 rounded-xl bg-brand/10 flex items-center justify-center text-brand group-hover:scale-110 transition-transform">
                    <TrendingUp className="w-5 h-5" />
                </div>
                <div>
                    <p className="text-foreground font-bold text-sm tracking-tight">{views} personas</p>
                    <p className="text-gray-500 dark:text-white/50 text-[10px] uppercase font-bold tracking-widest">vieron esto hoy</p>
                </div>
            </div>

            <div className="flex-1 dark:bg-white/[0.04] border border-gray-200 dark:border-white/10 rounded-2xl p-4 flex items-center gap-4 group hover:dark:bg-white/[0.07] transition-colors">
                <div className="w-10 h-10 rounded-xl bg-marketing/10 flex items-center justify-center text-marketing group-hover:scale-110 transition-transform">
                    <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                    <p className="text-foreground font-bold text-sm tracking-tight">Verificado</p>
                    <p className="text-gray-500 dark:text-white/50 text-[10px] uppercase font-bold tracking-widest">Vendedor AI-Link</p>
                </div>
            </div>
        </div>
    );
}
