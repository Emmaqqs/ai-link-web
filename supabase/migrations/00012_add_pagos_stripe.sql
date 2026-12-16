-- Migration 00012: Add Stripe Payments

create table if not exists public.pagos_stripe (
  id uuid default gen_random_uuid() primary key,
  negocio_id uuid references public.perfiles_negocio(id) on delete cascade not null,
  pedido_id uuid references public.pedidos(id) on delete set null,
  stripe_session_id text not null,
  amount numeric(10, 2) not null,
  currency text not null default 'mxn',
  status text not null default 'pending', -- pending, paid, failed
  customer_email text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

create index if not exists pagos_stripe_negocio_idx on public.pagos_stripe(negocio_id);
create index if not exists pagos_stripe_session_idx on public.pagos_stripe(stripe_session_id);

alter table public.pagos_stripe enable row level security;

create policy "Owners can view their stripe payments" on public.pagos_stripe
  for select to authenticated
  using (
    negocio_id in (
      select id from public.perfiles_negocio where owner_id = auth.uid()
    )
  );
