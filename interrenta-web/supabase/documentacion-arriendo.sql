-- ════════════════════════════════════════════════════════════════════════════
-- Portal de documentos: enlaces de ARRIENDO (arrendatario y deudor solidario).
-- Correr UNA VEZ en Supabase → SQL Editor, después de documentacion.sql.
-- Solo amplía los tipos de persona permitidos; no toca datos.
-- ════════════════════════════════════════════════════════════════════════════
alter table public.doc_links drop constraint if exists doc_links_role_check;
alter table public.doc_links add constraint doc_links_role_check
  check (role in ('vendedor', 'comprador', 'arrendatario', 'deudor'));
