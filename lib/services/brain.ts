// Helper para construir el "Cerebro IA" del negocio en un único objeto.
// Reemplaza el patrón legacy de splittear contexto_ia por ' | '.
// Lee de los campos estructurados nuevos y hace fallback al string legacy si están vacíos.

export type TonoMarca = 'casual' | 'profesional' | 'divertido' | 'premium';

export interface BrainContext {
  business: string;
  rubro: string | null;
  ofreceProductos: boolean;
  ofreceServicios: boolean;
  valueProp: string;
  audience: string;
  tone: TonoMarca | null;
  zone: {
    text: string;
    lat: number | null;
    lng: number | null;
    radiusKm: number;
  };
  legacyContext: string;
}

interface NegocioProfile {
  nombre_negocio?: string | null;
  rubro?: string | null;
  ofrece_productos?: boolean | null;
  ofrece_servicios?: boolean | null;
  propuesta_valor?: string | null;
  publico_objetivo?: string | null;
  tono_marca?: string | null;
  zona_cobertura?: string | null;
  radio_cobertura_km?: number | string | null;
  ubicacion?: string | null;
  latitude?: number | string | null;
  longitude?: number | string | null;
  contexto_ia?: string | null;
}

function numOrNull(v: any): number | null {
  if (v === null || v === undefined || v === '') return null;
  const n = typeof v === 'number' ? v : parseFloat(v);
  return Number.isFinite(n) ? n : null;
}

export function buildBrainContext(profile: NegocioProfile | null | undefined): BrainContext {
  const p = profile || {};
  const legacy = p.contexto_ia || '';
  const [legacyAdn, legacyPersona] = legacy.split(' | ').map(s => (s || '').trim());

  const valueProp = (p.propuesta_valor || legacyAdn || '').trim();
  const audience = (p.publico_objetivo || legacyPersona || '').trim();

  const radiusKm = numOrNull(p.radio_cobertura_km) ?? 5;

  return {
    business: (p.nombre_negocio || '').trim(),
    rubro: p.rubro || null,
    ofreceProductos: p.ofrece_productos ?? true,
    ofreceServicios: p.ofrece_servicios ?? false,
    valueProp,
    audience,
    tone: (p.tono_marca as TonoMarca) || null,
    zone: {
      text: (p.zona_cobertura || p.ubicacion || '').trim(),
      lat: numOrNull(p.latitude),
      lng: numOrNull(p.longitude),
      radiusKm,
    },
    legacyContext: legacy,
  };
}

/** Renderiza el Cerebro IA como bloque de prompt humano-legible.
 * Si el campo está vacío, se omite la línea (no genera ruido). */
export function brainToPrompt(b: BrainContext): string {
  const lines: string[] = [];
  if (b.business) lines.push(`Negocio: ${b.business}`);
  if (b.rubro) lines.push(`Rubro: ${b.rubro}`);
  const ofrece: string[] = [];
  if (b.ofreceProductos) ofrece.push('productos');
  if (b.ofreceServicios) ofrece.push('servicios');
  if (ofrece.length) lines.push(`Ofrece: ${ofrece.join(' y ')}`);
  if (b.valueProp) lines.push(`Propuesta de valor: ${b.valueProp}`);
  if (b.audience) lines.push(`Público objetivo: ${b.audience}`);
  if (b.tone) lines.push(`Tono de marca: ${b.tone}`);
  if (b.zone.text) lines.push(`Zona de cobertura: ${b.zone.text} (radio ~${b.zone.radiusKm}km)`);
  return lines.join('\n');
}

/** Compatibilidad hacia atrás con prompts que esperan `contexto | persona`. */
export function brainToLegacyAiContext(b: BrainContext): string {
  if (!b.valueProp && !b.audience) return b.legacyContext || '';
  return `${b.valueProp} | ${b.audience}`;
}

/** Construye BrainContext desde un payload de API route. Acepta:
 *  - { brain: BrainContext } (preferido — nuevo)
 *  - { businessName, location, aiContext, rubro } (legacy)
 *  Las claves legacy permiten que callers viejos sigan funcionando sin tocarlos. */
export function brainFromPayload(payload: any): BrainContext {
  if (payload?.brain) return payload.brain as BrainContext;
  return buildBrainContext({
    nombre_negocio: payload?.businessName,
    ubicacion: payload?.location,
    zona_cobertura: payload?.location,
    contexto_ia: payload?.aiContext,
    rubro: payload?.rubro,
    latitude: payload?.latitude,
    longitude: payload?.longitude,
  });
}
