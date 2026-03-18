-- Tabla para guardar leads/mensajes del formulario de contacto de tienda
create table public.leads (
  id uuid default uuid_generate_v4() primary key,
  negocio_id uuid references public.perfiles_negocio(id) on delete cascade not null,
  nombre text not null,
  whatsapp text not null,
  mensaje text not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.leads enable row level security;

-- Cualquier visitante puede enviar un mensaje (inserción pública)
create policy "Público puede enviar leads" on public.leads
  for insert to public with check (true);

-- Solo el dueño del negocio puede leer sus leads
create policy "Dueño ve sus leads" on public.leads
  for select using (
    negocio_id in (
      select id from public.perfiles_negocio where owner_id = auth.uid()
    )
  );
