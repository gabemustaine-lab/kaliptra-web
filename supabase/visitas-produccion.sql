begin;
create table if not exists public.kaliptra_visitas (
  inicio timestamptz primary key,
  folio uuid not null unique,
  propiedad_id text not null,
  creada_en timestamptz not null default now()
);
alter table public.kaliptra_visitas enable row level security;
revoke all on public.kaliptra_visitas from public, anon, authenticated;
grant select, insert, delete on public.kaliptra_visitas to service_role;
commit;
