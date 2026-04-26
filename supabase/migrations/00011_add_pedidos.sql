-- Migration 00011: Add Pedidos table

create table if not exists public.pedidos (
  id uuid default gen_random_uuid() primary key,
  negocio_id uuid references public.perfiles_negocio(id) on delete cascade not null,
  cliente_nombre text,
  cliente_contacto text,
  items jsonb not null default '[]'::jsonb,
  total numeric(10, 2) not null default 0,
  estado text not null default 'pendiente', -- pendiente, pagado, completado, cancelado
  metodo_pago text,
  metodo_envio text,
  notas text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

create index if not exists pedidos_negocio_created_at_idx
  on public.pedidos(negocio_id, created_at desc);

alter table public.pedidos enable row level security;

create policy "Public can insert pedidos" on public.pedidos
  for insert to public
  with check (true);

create policy "Owners can view their pedidos" on public.pedidos
  for select to authenticated
  using (
    negocio_id in (
      select id from public.perfiles_negocio where owner_id = auth.uid()
    )
  );

create policy "Owners can update their pedidos" on public.pedidos
  for update to authenticated
  using (
    negocio_id in (
      select id from public.perfiles_negocio where owner_id = auth.uid()
    )
  );
