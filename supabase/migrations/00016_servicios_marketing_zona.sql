-- Feature: tipo producto/servicio en inventario, Cerebro IA estructurado, cache de análisis de zona.
-- Notas:
--  * `rubro` ya existe en perfiles_negocio (00014). Se reusa; no se crea `giro`.
--  * `contexto_ia` legacy se conserva. El código nuevo lee de los campos estructurados;
--    helper buildBrainContext hace fallback al split por ' | ' si los nuevos están vacíos.

-- 1) Tipo en inventario
alter table public.inventario_ia
  add column if not exists tipo text not null default 'producto'
    check (tipo in ('producto','servicio'));

create index if not exists inventario_ia_tipo_idx
  on public.inventario_ia(tipo);

-- 2) Cerebro IA estructurado
alter table public.perfiles_negocio
  add column if not exists ofrece_productos boolean default true,
  add column if not exists ofrece_servicios boolean default false,
  add column if not exists propuesta_valor text,
  add column if not exists publico_objetivo text,
  add column if not exists tono_marca text
    check (tono_marca is null or tono_marca in ('casual','profesional','divertido','premium')),
  add column if not exists zona_cobertura text,
  add column if not exists radio_cobertura_km numeric default 5;

-- 3) Cache de análisis de zona (Google Places es costoso — cachear 7 días)
create table if not exists public.analisis_zona (
  id uuid default uuid_generate_v4() primary key,
  negocio_id uuid references public.perfiles_negocio(id) on delete cascade not null,
  lat numeric not null,
  lng numeric not null,
  radio_metros integer not null,
  rubro_buscado text,
  raw_places jsonb not null,
  resumen_ia text,
  competidores_resumen jsonb,
  generado_at timestamptz default now() not null,
  expira_at timestamptz default (now() + interval '7 days') not null
);

create index if not exists analisis_zona_negocio_expira_idx
  on public.analisis_zona(negocio_id, expira_at desc);

alter table public.analisis_zona enable row level security;

drop policy if exists "tenant_analisis_select" on public.analisis_zona;
create policy "tenant_analisis_select" on public.analisis_zona
  for select
  using (negocio_id in (select id from public.perfiles_negocio where owner_id = auth.uid()));

drop policy if exists "tenant_analisis_write" on public.analisis_zona;
create policy "tenant_analisis_write" on public.analisis_zona
  for all
  using (negocio_id in (select id from public.perfiles_negocio where owner_id = auth.uid()))
  with check (negocio_id in (select id from public.perfiles_negocio where owner_id = auth.uid()));
