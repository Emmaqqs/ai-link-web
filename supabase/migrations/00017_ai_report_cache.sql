-- Cache persistente de reportes IA para diagnóstico e insights (7 días)

create table if not exists public.ai_report_cache (
  id uuid default uuid_generate_v4() primary key,
  feature text not null check (feature in ('diagnostico_ventas', 'smart_insights')),
  negocio_id uuid references public.perfiles_negocio(id) on delete cascade not null,
  request_hash text not null,
  request_payload jsonb not null,
  request_summary jsonb not null,
  response_markdown text not null,
  comparison_summary text,
  previous_cache_id uuid references public.ai_report_cache(id) on delete set null,
  generated_at timestamptz default now() not null,
  expires_at timestamptz default (now() + interval '7 days') not null
);

create index if not exists ai_report_cache_lookup_idx
  on public.ai_report_cache(feature, negocio_id, request_hash, expires_at desc);

create index if not exists ai_report_cache_latest_idx
  on public.ai_report_cache(feature, negocio_id, generated_at desc);

alter table public.ai_report_cache enable row level security;

drop policy if exists "tenant_ai_report_cache_select" on public.ai_report_cache;
create policy "tenant_ai_report_cache_select" on public.ai_report_cache
  for select
  using (negocio_id in (select id from public.perfiles_negocio where owner_id = auth.uid()));

drop policy if exists "tenant_ai_report_cache_write" on public.ai_report_cache;
create policy "tenant_ai_report_cache_write" on public.ai_report_cache
  for all
  using (negocio_id in (select id from public.perfiles_negocio where owner_id = auth.uid()))
  with check (negocio_id in (select id from public.perfiles_negocio where owner_id = auth.uid()));
