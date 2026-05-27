"use client";

import { HelpCircle, X } from "lucide-react";
import { useState } from "react";

interface ToolHelpButtonProps {
  title: string;
  description: string;
  steps?: string[];
}

export function ToolHelpButton({ title, description, steps = [] }: ToolHelpButtonProps) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={`Ayuda: ${title}`}
        title={`Ayuda: ${title}`}
        className="touch-target inline-flex items-center justify-center rounded-2xl border border-foreground/10 bg-foreground/5 text-foreground/60 transition-colors hover:bg-foreground/10 hover:text-brand"
      >
        <HelpCircle className="w-5 h-5" />
      </button>

      {open && (
        <div className="fixed inset-0 z-[90] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-3xl border border-foreground/10 bg-card text-card-foreground shadow-2xl p-6">
            <div className="flex items-start justify-between gap-4 mb-5">
              <div>
                <p className="text-[10px] font-black uppercase tracking-widest text-brand mb-2">Ayuda rápida</p>
                <h2 className="text-2xl font-black uppercase italic tracking-tighter">{title}</h2>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="touch-target rounded-2xl border border-foreground/10 bg-foreground/5 text-foreground/60 flex items-center justify-center hover:text-foreground"
                aria-label="Cerrar ayuda"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-sm text-foreground/65 font-medium leading-relaxed">{description}</p>
            {steps.length > 0 && (
              <div className="mt-5 space-y-3">
                {steps.map((step) => (
                  <div key={step} className="rounded-2xl border border-foreground/10 bg-foreground/5 p-4 text-sm text-foreground/70 font-medium">
                    {step}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
