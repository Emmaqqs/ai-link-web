"use client";

import { useEffect, useState } from "react";
import { Timer } from "lucide-react";

export default function FlashSaleCountdown({ expiresAt, discountPercent }: { expiresAt: string, discountPercent: number }) {
    const [timeLeft, setTimeLeft] = useState<{ hours: number, minutes: number, seconds: number } | null>(null);

    useEffect(() => {
        const interval = setInterval(() => {
            const now = new Date();
            const expiration = new Date(expiresAt);
            const diffMs = expiration.getTime() - now.getTime();

            if (diffMs <= 0) {
                setTimeLeft({ hours: 0, minutes: 0, seconds: 0 });
                clearInterval(interval);
            } else {
                const hours = Math.floor(diffMs / (1000 * 60 * 60));
                const minutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
                const seconds = Math.floor((diffMs % (1000 * 60)) / 1000);
                setTimeLeft({ hours, minutes, seconds });
            }
        }, 1000);

        return () => clearInterval(interval);
    }, [expiresAt]);

    if (!timeLeft) return null;

    if (timeLeft.hours === 0 && timeLeft.minutes === 0 && timeLeft.seconds === 0) {
        return (
            <div className="flex items-center gap-2 text-gray-500 dark:text-white/50 bg-gray-100 dark:bg-white/5 border border-gray-200 dark:border-white/10 px-3 py-1.5 rounded-full w-fit">
                <span className="text-xs font-bold uppercase">Venta Flash Terminada</span>
            </div>
        );
    }

    return (
        <div className="flex items-center gap-2 text-red-500 bg-red-500/10 border border-red-500/20 px-3 py-1.5 rounded-full w-fit animate-pulse">
            <Timer className="w-4 h-4" />
            <span className="text-xs font-bold tracking-widest uppercase flex items-center gap-2">
                Venta Flash (-{discountPercent}%)
            </span>
            <span className="text-xs font-mono font-bold ml-1">
                {String(timeLeft.hours).padStart(2, '0')}:{String(timeLeft.minutes).padStart(2, '0')}:{String(timeLeft.seconds).padStart(2, '0')}
            </span>
        </div>
    );
}
