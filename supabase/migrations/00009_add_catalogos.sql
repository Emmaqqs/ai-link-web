-- Catalog builder for digital, printable, and wholesale catalogs.

create table if not exists public.catalogos (
  id uuid default uuid_generate_v4() primary key,
  negocio_id uuid references public.perfiles_negocio(id) on delete cascade not null,
  slug text not null unique,
  titulo text not null,
  tipo text not null check (tipo in ('digital', 'print', 'wholesale')),
  template text not null default 'premium',
  product_ids uuid[] not null default '{}',
  config jsonb not null default '{}'::jsonb,
  is_public boolean not null default true,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

create index if not exists catalogos_negocio_id_idx
  on public.catalogos(negocio_id, created_at desc);

create index if not exists catalogos_public_slug_idx
  on public.catalogos(slug)
  where is_public = true;

alter table public.catalogos enable row level security;

create policy "Public can view published catalogs" on public.catalogos
  for select using (is_public = true);

create policy "Owners view their catalogs" on public.catalogos
  for select using (
    negocio_id in (
      select id from public.perfiles_negocio where owner_id = auth.uid()
    )
  );

create policy "Owners insert their catalogs" on public.catalogos
  for insert with check (
    negocio_id in (
      select id from public.perfiles_negocio where owner_id = auth.uid()
    )
  );

create policy "Owners update their catalogs" on public.catalogos
  for update using (
    negocio_id in (
      select id from public.perfiles_negocio where owner_id = auth.uid()
    )
  );

create policy "Owners delete their catalogs" on public.catalogos
  for delete using (
    negocio_id in (
      select id from public.perfiles_negocio where owner_id = auth.uid()
    )
  );
