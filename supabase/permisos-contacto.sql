-- Ejecutar solamente en el proyecto kaliptra-leads.
-- El navegador nunca habla directamente con esta tabla.
begin;
alter table public.solicitudes_contacto enable row level security;
revoke all privileges on table public.solicitudes_contacto from public, anon, authenticated;
grant insert on table public.solicitudes_contacto to service_role;
commit;
