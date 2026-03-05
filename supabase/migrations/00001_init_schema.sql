-- 1. EXTENSIONES
create extension if not exists "uuid-ossp";

-- 2. TABLA DE NEGOCIOS (Multi-tenant B2B)
create table public.perfiles_negocio (
  id uuid default uuid_generate_v4() primary key,
  owner_id uuid references auth.users(id) on delete cascade not null,
  nombre_negocio text not null,
  whatsapp_contacto text,
  logo_url text,
  color_marca text default '#000000',
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Habilitar RLS en perfiles_negocio
alter table public.perfiles_negocio enable row level security;

-- Política: Un usuario solo puede ver y editar su propio negocio
create policy "Usuarios ven su propio negocio" on public.perfiles_negocio
  for select using (auth.uid() = owner_id);

create policy "Usuarios editan su propio negocio" on public.perfiles_negocio
  for update using (auth.uid() = owner_id);

create policy "Usuarios insertan su propio negocio" on public.perfiles_negocio
  for insert with check (auth.uid() = owner_id);


-- 3. TABLA DE INVENTARIO E IA (El core visual)
create table public.inventario_ia (
  id uuid default uuid_generate_v4() primary key,
  negocio_id uuid references public.perfiles_negocio(id) on delete cascade not null,
  
  -- Datos Originales
  imagen_original_url text not null,
  precio_original numeric(10,2) not null,
  
  -- Resultados IA (Caché y Metadata)
  hash_imagen text unique, -- SHA-256 para evitar reprocesos
  copy_generado text,
  metadata_ia jsonb default '{}'::jsonb, -- Etiquetas, colores, categorías que vio Gemini
  
  -- Assets Generados
  asset_renderizado_url text, -- Creado por Cloudinary
  landing_page_slug text unique, -- Para el QR dinámico
  
  -- Estado
  estado text default 'procesando' check (estado in ('procesando', 'completado', 'error')),
  
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Habilitar RLS en inventario_ia
alter table public.inventario_ia enable row level security;

-- Política: Aislamiento estricto por Negocio (Solo ven y editan lo de su negocio)
create policy "Aislamiento por Negocio Select" on public.inventario_ia
  for select using (negocio_id in (select id from public.perfiles_negocio where owner_id = auth.uid()));

create policy "Aislamiento por Negocio Insert" on public.inventario_ia
  for insert with check (negocio_id in (select id from public.perfiles_negocio where owner_id = auth.uid()));

create policy "Aislamiento por Negocio Update" on public.inventario_ia
  for update using (negocio_id in (select id from public.perfiles_negocio where owner_id = auth.uid()));

-- Política temporal para MVP (Permitir lectura y escritura ANÓNIMA)
-- NOTA: EN PRODUCCIÓN SE DEBEN BORRAR ESTAS POLÍTICAS ANONIMAS
create policy "MVP_Temp_Select_Inventario" on public.inventario_ia for select to public using (true);
create policy "MVP_Temp_Insert_Inventario" on public.inventario_ia for insert to public with check (true);


-- 4. TABLA DE ANALÍTICA (Métricas de Marketing)
create table public.metricas_clicks (
  id uuid default uuid_generate_v4() primary key,
  inventario_id uuid references public.inventario_ia(id) on delete cascade not null,
  
  -- Huella del usuario final (consumidor)
  ip_address text,
  pais text,
  ciudad text,
  navegador text,
  canal_origen text default 'desconocido', -- ej. 'facebook', 'instagram', 'qr_fisico'
  
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Habilitar RLS en metricas (Solo inserción pública, lectura privada)
alter table public.metricas_clicks enable row level security;

-- Permitir que cualquier persona que visite la Landing registre un click (Insert público)
create policy "Público puede registrar clicks" on public.metricas_clicks
  for insert to public with check (true);

-- Solo el dueño del negocio puede leer las analíticas de sus productos
create policy "Dueño ve sus analíticas" on public.metricas_clicks
  for select using (
    inventario_id in (
      select id from public.inventario_ia where negocio_id in (
        select id from public.perfiles_negocio where owner_id = auth.uid()
      )
    )
  );


-- 5. CONFIGURACIÓN DEL STORAGE (Bucket para las imágenes)
insert into storage.buckets (id, name, public)
values ('products', 'products', true)
on conflict (id) do nothing; -- Evita error si ya existe

-- Políticas de Storage para el bucket 'products'
create policy "Fotos publicas" on storage.objects for select to public using (bucket_id = 'products');

-- Temporal para el MVP (Permitir subida anónima)
create policy "Subida libre MVP" on storage.objects for insert to public with check (bucket_id = 'products');
