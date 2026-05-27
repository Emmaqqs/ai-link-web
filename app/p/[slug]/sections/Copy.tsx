import { Clock, MapPin } from "lucide-react";
import type { SectionCtx } from "./types";

const MODALIDAD_LABELS: Record<string, string> = {
  presencial: 'Presencial',
  domicilio: 'A domicilio',
  online: 'Online',
  mixto: 'Mixto',
};

export function Copy({ product }: Pick<SectionCtx, "product">) {
  const isService = product.tipo === 'servicio';
  const duration = product.metadata_ia?.duracion_min;
  const modalidad = product.metadata_ia?.modalidad;

  return (
    <>
      <h1 className="text-xl font-medium italic tracking-tight mb-4 leading-relaxed font-serif text-foreground/70">
        &ldquo;{product.copy_generado}&rdquo;
      </h1>
      {isService && (duration || modalidad) && (
        <div className="flex flex-wrap gap-2 mb-8">
          {duration && (
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest px-3 py-1.5 rounded-full bg-foreground/5 border border-foreground/10 text-foreground/70">
              <Clock className="w-3 h-3" />{duration} min
            </span>
          )}
          {modalidad && (
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest px-3 py-1.5 rounded-full bg-foreground/5 border border-foreground/10 text-foreground/70">
              <MapPin className="w-3 h-3" />{MODALIDAD_LABELS[modalidad] || modalidad}
            </span>
          )}
        </div>
      )}
    </>
  );
}
