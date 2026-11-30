-- =====================================================================
-- GRUPO SERRA MODA — 004 ARQUIVOS (fotos de produtos, logos, banners)
-- Pasta de arquivos: "serramoda" (pública para leitura)
-- Cada fornecedor grava só dentro da própria subpasta: <id do fornecedor>/...
-- O shopping (admin) grava em qualquer lugar (ex.: banners/...).
-- =====================================================================


-- =====================================================================
-- BLOCO 01 — CRIA A PASTA DE ARQUIVOS
-- =====================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('serramoda', 'serramoda', true, 5242880,
        array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;


-- =====================================================================
-- BLOCO 02 — QUEM PODE GRAVAR NESTE CAMINHO
-- =====================================================================
create or replace function serramoda.pode_gravar_arquivo(p_nome text)
returns boolean language plpgsql stable security definer
set search_path = serramoda, public as $$
declare
  v_pasta text := split_part(p_nome, '/', 1);
begin
  if serramoda.eh_admin() then return true; end if;
  if v_pasta !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then return false; end if;
  return serramoda.eh_fornecedor(v_pasta::uuid);
end $$;


-- =====================================================================
-- BLOCO 03 — REGRAS DE GRAVAÇÃO
-- =====================================================================
create policy sm_arquivos_inserir on storage.objects
  for insert to authenticated
  with check (bucket_id = 'serramoda' and serramoda.pode_gravar_arquivo(name));

create policy sm_arquivos_alterar on storage.objects
  for update to authenticated
  using (bucket_id = 'serramoda' and serramoda.pode_gravar_arquivo(name));

create policy sm_arquivos_apagar on storage.objects
  for delete to authenticated
  using (bucket_id = 'serramoda' and serramoda.pode_gravar_arquivo(name));
