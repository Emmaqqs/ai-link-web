-- 00003_add_marketing_strategies.sql

create table if not exists public.estrategias_marketing (
  id uuid default uuid_generate_v4() primary key,
  owner_id uuid references auth.users(id) on delete cascade not null,
  plan_json jsonb not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Habilitar RLS
alter table public.estrategias_marketing enable row level security;

-- Políticas
create policy "Usuarios ven sus propias estrategias" on public.estrategias_marketing
  for select using (auth.uid() = owner_id);

create policy "Usuarios insertan sus propias estrategias" on public.estrategias_marketing
  for insert with check (auth.uid() = owner_id);

create policy "Usuarios actualizan sus propias estrategias" on public.estrategias_marketing
  for update using (auth.uid() = owner_id);
