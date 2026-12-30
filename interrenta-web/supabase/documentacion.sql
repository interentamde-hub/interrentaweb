-- ════════════════════════════════════════════════════════════════════════════
-- Portal de documentación (documentacion.interrenta.com)
-- Correr UNA VEZ en Supabase → SQL Editor → New query → Run.
--
-- doc_links : un enlace único por inmueble y por tipo de persona
--             (vendedor / comprador). Guarda lo que la persona escribe.
-- doc_files : cada archivo que la persona sube (el archivo vive en Google Drive).
--
-- Seguridad: nadie del público lee estas tablas. El portal entra solo por
-- /api/docs (con la llave de servicio, en el servidor) y el admin con su sesión.
-- ════════════════════════════════════════════════════════════════════════════

create table if not exists public.doc_links (
  id              uuid primary key default gen_random_uuid(),
  token           text not null unique default replace(gen_random_uuid()::text, '-', ''),
  property_id     uuid not null references public.properties(id) on delete cascade,
  role            text not null check (role in ('vendedor', 'comprador')),
  active          boolean not null default true,
  answers         jsonb not null default '{}'::jsonb,
  drive_folder_id text,
  drive_doc_id    text,
  submitted_at    timestamptz,
  updated_at      timestamptz,
  created_at      timestamptz not null default now()
);

-- Un solo enlace ACTIVO por inmueble y tipo de persona (al regenerar, el viejo se desactiva).
create unique index if not exists doc_links_one_active
  on public.doc_links (property_id, role) where active;

create table if not exists public.doc_files (
  id            uuid primary key default gen_random_uuid(),
  link_id       uuid not null references public.doc_links(id) on delete cascade,
  item          text not null,
  name          text not null,
  mime          text,
  size          bigint,
  drive_file_id text not null,
  created_at    timestamptz not null default now()
);
create index if not exists doc_files_link on public.doc_files (link_id);

alter table public.doc_links enable row level security;
alter table public.doc_files enable row level security;

drop policy if exists "admin doc_links" on public.doc_links;
create policy "admin doc_links" on public.doc_links
  for all to authenticated
  using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'))
  with check (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'));

drop policy if exists "admin doc_files" on public.doc_files;
create policy "admin doc_files" on public.doc_files
  for all to authenticated
  using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'))
  with check (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'));
