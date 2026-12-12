create table public.kaliptra_prospectos_preview (
  id uuid primary key,
  referencia text not null unique,
  propiedad_id text not null,
  creado_en timestamptz not null default now()
);
alter table public.kaliptra_prospectos_preview enable row level security;
revoke all on public.kaliptra_prospectos_preview from public, anon, authenticated, service_role;
grant select, insert on public.kaliptra_prospectos_preview to service_role;
