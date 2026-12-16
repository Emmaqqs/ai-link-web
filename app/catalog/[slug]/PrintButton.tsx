"use client";

import { Printer } from "lucide-react";

export function PrintButton() {
    return (
        <button onClick={() => window.print()} className="px-4 py-3 rounded-2xl bg-slate-950 text-white text-[10px] font-black uppercase tracking-widest flex items-center gap-2">
            <Printer className="w-4 h-4" /> Imprimir
        </button>
    );
}
