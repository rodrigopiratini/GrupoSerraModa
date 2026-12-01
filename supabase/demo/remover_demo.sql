-- =====================================================================
-- GRUPO SERRA MODA — REMOVER A BASE DE DEMONSTRAÇÃO
-- Apaga marcas, lojistas, afiliados, pedidos, títulos e campanhas fictícios
-- (todos têm identificador começando com "de"). Não mexe em dados reais.
-- =====================================================================

-- BLOCO 01 — APAGAR
begin;
delete from serramoda.titulos  where fornecedor_id::text like 'de0%' or lojista_id::text like 'de3%'
   or lojista_id in (select id from serramoda.lojistas where cnpj = '90000000000199');
delete from serramoda.pedidos  where fornecedor_id::text like 'de0%' or lojista_id::text like 'de3%'
   or lojista_id in (select id from serramoda.lojistas where cnpj = '90000000000199');
delete from serramoda.pedido_grupos where not exists (select 1 from serramoda.pedidos p where p.grupo_id = pedido_grupos.id);
delete from serramoda.promocoes where id::text like 'de2%';
delete from serramoda.fornecedores where id::text like 'de0%';
delete from serramoda.lojistas where id::text like 'de3%' or cnpj = '90000000000199';
delete from serramoda.afiliados where id::text like 'de4%';
commit;
