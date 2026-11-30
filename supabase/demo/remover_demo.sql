-- =====================================================================
-- GRUPO SERRA MODA — REMOVER DADOS DE DEMONSTRAÇÃO
-- Apaga os fornecedores "(demo)", seus produtos, pedidos e títulos,
-- a promoção demo e a loja de teste.
-- =====================================================================

-- BLOCO 01 — APAGAR
begin;
delete from serramoda.titulos  where fornecedor_id::text like 'de0%';
delete from serramoda.pedidos  where fornecedor_id::text like 'de0%';
delete from serramoda.pedido_grupos where not exists (select 1 from serramoda.pedidos p where p.grupo_id = pedido_grupos.id);
delete from serramoda.promocoes where id::text like 'de2%';
delete from serramoda.fornecedores where id::text like 'de0%';
delete from serramoda.lojistas where cnpj = '90000000000199';
commit;
