-- Feature: rubro del negocio y configuración de layout generada por IA
-- rubro valores UI: comida, ropa, belleza, artesania, servicios, tecnologia, salud, hogar, otro
-- layout_config shape:
--   {
--     sections: string[],
--     accent: string|null,
--     emphasis: 'price'|'copy'|'image',
--     density: 'compact'|'spacious',
--     rubro: text,
--     generated_at: timestamptz
--   }

alter table public.perfiles_negocio
  add column if not exists rubro text,
  add column if not exists layout_config jsonb;

-- override opcional por producto (sobreescribe el default del negocio)
alter table public.inventario_ia
  add column if not exists layout_config jsonb;
