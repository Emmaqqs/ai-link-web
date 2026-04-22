-- WhatsApp Business API integration

-- Columna para vincular un negocio con su número de WhatsApp Business (Meta phone_number_id)
alter table public.perfiles_negocio
  add column if not exists wa_phone_number_id text;

-- Tabla de historial de conversaciones de WhatsApp
create table public.whatsapp_conversaciones (
  id          uuid default uuid_generate_v4() primary key,
  negocio_id  uuid references public.perfiles_negocio(id) on delete cascade not null,
  wa_from     text not null,  -- número del cliente (ej. "5500000000")
  role        text not null check (role in ('user', 'bot')),
  contenido   text not null,
  created_at  timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Índice para recuperar historial por conversación rápidamente
create index whatsapp_conversaciones_lookup
  on public.whatsapp_conversaciones(negocio_id, wa_from, created_at);

alter table public.whatsapp_conversaciones enable row level security;

-- Solo el dueño del negocio puede leer las conversaciones de WhatsApp
create policy "Dueño ve conversaciones WA" on public.whatsapp_conversaciones
  for select using (
    negocio_id in (
      select id from public.perfiles_negocio where owner_id = auth.uid()
    )
  );
