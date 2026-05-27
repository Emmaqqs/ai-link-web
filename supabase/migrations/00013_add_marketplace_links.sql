-- Feature: enlaces a marketplaces externos por producto
-- Shape: [{platform: 'mercado_libre'|'amazon'|'shopee'|'otro', url: text, label?: text}]

alter table public.inventario_ia
  add column if not exists marketplace_links jsonb default '[]'::jsonb;

create index if not exists inventario_ia_marketplace_idx
  on public.inventario_ia using gin (marketplace_links);
