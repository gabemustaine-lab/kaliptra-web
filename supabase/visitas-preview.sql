-- Solo pruebas: no usa ni modifica solicitudes_contacto.
create table public.kaliptra_visitas_preview (
  inicio timestamptz primary key,
  folio uuid not null unique,
  propiedad_id text not null,
  creado_en timestamptz not null default now()
);
alter table public.kaliptra_visitas_preview enable row level security;
revoke all on public.kaliptra_visitas_preview from public, anon, authenticated, service_role;
grant select, insert, delete on public.kaliptra_visitas_preview to service_role;
