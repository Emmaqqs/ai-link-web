-- Índice para consultas de negocios cercanos en /mapa
-- El admin client bypasea RLS; no se requieren cambios de políticas.

create index if not exists perfiles_negocio_geo_idx
  on public.perfiles_negocio (latitude, longitude)
  where latitude is not null and longitude is not null;
