-- Public store username, payment settings, and reviews module.

alter table public.perfiles_negocio
  add column if not exists store_username text,
  add column if not exists metodos_pago jsonb default '{"efectivo": true, "transferencia": false, "clabe_interbancaria": null, "pago_online": false, "carrito_habilitado": true}'::jsonb,
  add column if not exists metodos_envio jsonb default '{"retiro_tienda": true, "envio_local": false, "rappi": false, "didi_food": false, "uber_eats": false, "rappi_url": null, "didi_food_url": null, "uber_eats_url": null}'::jsonb,
  add column if not exists stripe_config jsonb default '{"enabled": false, "publishable_key": null, "account_id": null, "price_id": null, "webhook_configured": false}'::jsonb;

update public.perfiles_negocio
set metodos_pago = coalesce(metodos_pago, '{}'::jsonb) || '{"carrito_habilitado": true}'::jsonb
where not (coalesce(metodos_pago, '{}'::jsonb) ? 'carrito_habilitado');

-- Generate deterministic usernames for existing stores.
update public.perfiles_negocio
set store_username =
  case
    when coalesce(trim(store_username), '') <> '' then store_username
    else
      concat(
        coalesce(nullif(trim(regexp_replace(lower(nombre_negocio), '[^a-z0-9]+', '-', 'g')), ''), 'tienda'),
        '-',
        substr(id::text, 1, 4)
      )
  end;

-- Normalize username and keep URL-safe format.
update public.perfiles_negocio
set store_username = regexp_replace(lower(store_username), '[^a-z0-9_-]', '', 'g')
where store_username is not null;

alter table public.perfiles_negocio
  alter column store_username set not null;

alter table public.perfiles_negocio
  add constraint perfiles_negocio_store_username_format_ck
  check (store_username ~ '^[a-z0-9][a-z0-9_-]{2,29}$');

create unique index if not exists perfiles_negocio_store_username_key
  on public.perfiles_negocio (store_username);

comment on column public.perfiles_negocio.store_username is 'Username público único para URL de tienda. Solo minúsculas, números, guion y guion bajo.';
comment on column public.perfiles_negocio.metodos_pago is 'Métodos de pago aceptados por el negocio. Incluye transferencia, CLABE interbancaria y carrito local.';
comment on column public.perfiles_negocio.metodos_envio is 'Métodos de envío/reparto del negocio e integraciones con plataformas.';
comment on column public.perfiles_negocio.stripe_config is 'Configuración pública/operativa para pagos online con Stripe.';

create table if not exists public.opiniones (
  id uuid default uuid_generate_v4() primary key,
  negocio_id uuid references public.perfiles_negocio(id) on delete cascade not null,
  inventario_id uuid references public.inventario_ia(id) on delete cascade,
  parent_id uuid references public.opiniones(id) on delete cascade,
  autor_nombre text not null,
  autor_contacto text,
  rating numeric(2,1),
  comentario text not null,
  es_respuesta_owner boolean not null default false,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  constraint opiniones_tipo_ck check (
    (
      es_respuesta_owner = false
      and parent_id is null
      and rating between 0.5 and 5
      and mod((rating * 10)::int, 5) = 0
    )
    or
    (
      es_respuesta_owner = true
      and parent_id is not null
      and rating is null
    )
  )
);

create index if not exists opiniones_negocio_created_at_idx
  on public.opiniones(negocio_id, created_at desc);

create index if not exists opiniones_inventario_created_at_idx
  on public.opiniones(inventario_id, created_at desc)
  where inventario_id is not null;

alter table public.opiniones enable row level security;

create policy "Public can read opinions" on public.opiniones
  for select using (true);

create policy "Public can create root opinions" on public.opiniones
  for insert to public
  with check (
    es_respuesta_owner = false
    and parent_id is null
    and length(trim(autor_nombre)) >= 2
    and length(trim(comentario)) >= 3
  );

create policy "Owners can reply opinions" on public.opiniones
  for insert to authenticated
  with check (
    es_respuesta_owner = true
    and parent_id is not null
    and negocio_id in (
      select id from public.perfiles_negocio where owner_id = auth.uid()
    )
  );

create policy "Owners can moderate opinions" on public.opiniones
  for delete to authenticated
  using (
    negocio_id in (
      select id from public.perfiles_negocio where owner_id = auth.uid()
    )
  );
