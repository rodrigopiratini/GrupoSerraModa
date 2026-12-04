-- =====================================================================
-- GRUPO SERRA MODA — 017 ACERTO DO GUIA E TAXAS EM UM SÓ LUGAR
-- Regras:
--  1) Quando o shopping cobre uma inadimplência, ele paga a LOJA na hora.
--     Esse valor NÃO sai do fechamento da loja: ele fica registrado como
--     desconto do GUIA e aparece no próximo acerto da visita dele.
--  2) Acerto da visita do guia = comissões ainda não pagas a ele
--     − inadimplências cobertas ainda não descontadas.
--     Se o desconto for maior que a comissão, o guia fica devendo a diferença.
--  3) O shopping altera a taxa de cada forma de pagamento (3%, 1,5%...).
-- =====================================================================


-- =====================================================================
-- BLOCO 01 — TABELA DE ACERTOS DO GUIA
-- =====================================================================
create table if not exists serramoda.acertos_guia (
  id           uuid primary key default gen_random_uuid(),
  afiliado_id  uuid not null references serramoda.afiliados(id) on delete cascade,
  data         date not null default (now() at time zone 'America/Sao_Paulo')::date,
  comissao     numeric(12,2) not null default 0,   -- comissões pagas ao guia neste acerto
  descontos    numeric(12,2) not null default 0,   -- inadimplências cobertas descontadas
  liquido      numeric(12,2) not null default 0,   -- comissao − descontos (negativo = guia deve)
  pedidos      integer not null default 0,
  observacao   text,
  criado_por   uuid,
  criado_em    timestamptz not null default now()
);
alter table serramoda.acertos_guia enable row level security;
drop policy if exists sm_acerto_ler on serramoda.acertos_guia;
create policy sm_acerto_ler on serramoda.acertos_guia for select to authenticated using (serramoda.eh_admin());
grant select on serramoda.acertos_guia to authenticated;

alter table serramoda.pedidos        add column if not exists acerto_guia_id uuid references serramoda.acertos_guia(id) on delete set null;
alter table serramoda.inadimplencias add column if not exists acerto_guia_id uuid references serramoda.acertos_guia(id) on delete set null;
create index if not exists pedidos_acerto_guia_idx on serramoda.pedidos (afiliado_id) where acerto_guia_id is null;


-- =====================================================================
-- BLOCO 02 — O QUE ESTÁ PENDENTE PARA CADA GUIA
-- =====================================================================
create or replace function serramoda.acerto_guia_pendente(p_afiliado uuid default null)
returns jsonb language plpgsql stable security definer set search_path = serramoda, public as $$
declare v_res jsonb;
begin
  if not serramoda.eh_admin() then raise exception 'Somente o shopping.'; end if;
  with com as (
    select p.afiliado_id, count(*) as pedidos, round(sum(p.total * p.comissao_afiliado_pct / 100), 2) as comissao,
           jsonb_agg(jsonb_build_object('id', p.id, 'numero', p.numero, 'data', p.confirmado_em, 'origem', p.origem,
             'loja', f.nome_fantasia, 'lojista', l.nome_fantasia, 'total', p.total, 'pct', p.comissao_afiliado_pct,
             'comissao', round(p.total * p.comissao_afiliado_pct / 100, 2)) order by p.confirmado_em) as lista
      from serramoda.pedidos p
      join serramoda.fornecedores f on f.id = p.fornecedor_id
      join serramoda.lojistas l on l.id = p.lojista_id
     where p.afiliado_id is not null and p.acerto_guia_id is null and coalesce(p.comissao_afiliado_pct, 0) > 0
       and p.status in ('confirmado','em_separacao','enviado','entregue')
     group by 1),
  des as (
    select p.afiliado_id, round(sum(i.valor_coberto), 2) as descontos,
           jsonb_agg(jsonb_build_object('id', i.id, 'numero', p.numero, 'loja', f.nome_fantasia, 'lojista', l.nome_fantasia,
             'vencimento', t.vencimento, 'coberto_em', i.decidida_em, 'valor', i.valor_coberto) order by i.decidida_em) as lista
      from serramoda.inadimplencias i
      join serramoda.titulos t on t.id = i.titulo_id
      join serramoda.pedidos p on p.id = t.pedido_id
      join serramoda.fornecedores f on f.id = p.fornecedor_id
      join serramoda.lojistas l on l.id = p.lojista_id
     where i.status = 'coberta' and i.descontado_guia_em is null and p.afiliado_id is not null
     group by 1)
  select coalesce(jsonb_agg(x order by x.liquido desc), '[]'::jsonb) into v_res from (
    select a.id as afiliado_id, a.nome, a.whatsapp, a.comissao_pct, a.comissao_presencial_pct,
           coalesce(com.pedidos, 0) as pedidos, coalesce(com.comissao, 0) as comissao,
           coalesce(des.descontos, 0) as descontos,
           coalesce(com.comissao, 0) - coalesce(des.descontos, 0) as liquido,
           coalesce(com.lista, '[]'::jsonb) as lista_pedidos, coalesce(des.lista, '[]'::jsonb) as lista_descontos,
           (select max(g.data) from serramoda.acertos_guia g where g.afiliado_id = a.id) as ultimo_acerto
      from serramoda.afiliados a
      left join com on com.afiliado_id = a.id
      left join des on des.afiliado_id = a.id
     where (p_afiliado is null or a.id = p_afiliado)) x;
  return v_res;
end $$;
revoke execute on function serramoda.acerto_guia_pendente(uuid) from public, anon;
grant execute on function serramoda.acerto_guia_pendente(uuid) to authenticated;


-- =====================================================================
-- BLOCO 03 — REGISTRAR (E DESFAZER) O ACERTO DA VISITA
-- =====================================================================
create or replace function serramoda.registrar_acerto_guia(p_afiliado uuid, p_observacao text default null)
returns uuid language plpgsql security definer set search_path = serramoda, public as $$
declare a jsonb; v_id uuid;
begin
  if not serramoda.eh_admin() then raise exception 'Somente o shopping.'; end if;
  a := serramoda.acerto_guia_pendente(p_afiliado) -> 0;
  if a is null then raise exception 'Guia não encontrado.'; end if;
  if (a->>'pedidos')::int = 0 and jsonb_array_length(a->'lista_descontos') = 0 then
    raise exception 'Nada pendente para este guia.';
  end if;
  insert into serramoda.acertos_guia (afiliado_id, comissao, descontos, liquido, pedidos, observacao, criado_por)
  values (p_afiliado, (a->>'comissao')::numeric, (a->>'descontos')::numeric, (a->>'liquido')::numeric,
          (a->>'pedidos')::int, nullif(trim(p_observacao), ''), auth.uid())
  returning id into v_id;
  update serramoda.pedidos set acerto_guia_id = v_id
   where id in (select (e->>'id')::uuid from jsonb_array_elements(a->'lista_pedidos') e);
  update serramoda.inadimplencias set acerto_guia_id = v_id, descontado_guia_em = now(), descontado_por = auth.uid()
   where id in (select (e->>'id')::uuid from jsonb_array_elements(a->'lista_descontos') e);
  return v_id;
end $$;

create or replace function serramoda.desfazer_acerto_guia(p_acerto uuid)
returns void language plpgsql security definer set search_path = serramoda, public as $$
begin
  if not serramoda.eh_admin() then raise exception 'Somente o shopping.'; end if;
  update serramoda.pedidos set acerto_guia_id = null where acerto_guia_id = p_acerto;
  update serramoda.inadimplencias set acerto_guia_id = null, descontado_guia_em = null, descontado_por = null where acerto_guia_id = p_acerto;
  delete from serramoda.acertos_guia where id = p_acerto;
end $$;
revoke execute on function serramoda.registrar_acerto_guia(uuid, text) from public, anon;
revoke execute on function serramoda.desfazer_acerto_guia(uuid) from public, anon;
grant execute on function serramoda.registrar_acerto_guia(uuid, text) to authenticated;
grant execute on function serramoda.desfazer_acerto_guia(uuid) to authenticated;


-- =====================================================================
-- BLOCO 04 — FECHAMENTO DA LOJA SEM ABATER INADIMPLÊNCIA
-- (o shopping já pagou a loja na hora e recupera do guia)
-- =====================================================================
create or replace function serramoda.apuracao_mes(p_mes date, p_fornecedor uuid default null)
returns jsonb language plpgsql stable security definer set search_path = serramoda, public as $$
declare
  v_ini date := date_trunc('month', p_mes)::date;
  v_fim date := (date_trunc('month', p_mes) + interval '1 month')::date;
  v_res jsonb;
begin
  if not serramoda.eh_admin() and (p_fornecedor is null or not serramoda.eh_fornecedor(p_fornecedor)) then
    raise exception 'Sem acesso.';
  end if;
  with ped as (
    select p.fornecedor_id,
           sum(p.total) filter (where coalesce(fp.garantia, false))     as vendas_risco,
           sum(p.total) filter (where not coalesce(fp.garantia, false)) as vendas_outras,
           count(*) as pedidos,
           round(sum(p.total * p.comissao_shopping_pct / 100), 2)      as comissao_shopping,
           round(sum(p.total * p.comissao_shopping_pct / 100) filter (where coalesce(fp.garantia, false)), 2) as comissao_risco,
           round(sum(p.total * p.comissao_afiliado_pct / 100), 2)      as comissao_guias,
           round(sum(p.total * p.comissao_afiliado_pct / 100) filter (where p.origem = 'presencial'), 2) as guias_presencial
      from serramoda.pedidos p
      left join serramoda.formas_pagamento fp on fp.codigo = p.forma_pagamento
     where p.status in ('confirmado','em_separacao','enviado','entregue')
       and (p.confirmado_em at time zone 'America/Sao_Paulo')::date >= v_ini
       and (p.confirmado_em at time zone 'America/Sao_Paulo')::date <  v_fim
     group by 1)
  select coalesce(jsonb_agg(x order by x.total desc), '[]'::jsonb) into v_res from (
    select f.id as fornecedor_id, f.nome_fantasia as nome, f.cor, f.whatsapp,
           f.aluguel_mensal as aluguel,
           coalesce(ped.pedidos, 0) as pedidos,
           coalesce(ped.vendas_risco, 0) as vendas_risco, coalesce(ped.vendas_outras, 0) as vendas_outras,
           coalesce(ped.comissao_shopping, 0) as comissao_shopping,
           coalesce(ped.comissao_risco, 0) as comissao_risco,
           coalesce(ped.comissao_shopping, 0) - coalesce(ped.comissao_risco, 0) as comissao_outras,
           coalesce(ped.comissao_guias, 0) as comissao_guias, coalesce(ped.guias_presencial, 0) as guias_presencial,
           0::numeric as garantias,
           f.aluguel_mensal + coalesce(ped.comissao_shopping, 0) + coalesce(ped.comissao_guias, 0) as total,
           fe.id as fechamento_id, fe.status, fe.pago_em, fe.total as total_fechado
      from serramoda.fornecedores f
      left join ped on ped.fornecedor_id = f.id
      left join serramoda.fechamentos fe on fe.fornecedor_id = f.id and fe.competencia = v_ini
     where (p_fornecedor is null or f.id = p_fornecedor)
       and (f.situacao = 'ativo' or ped.pedidos is not null or fe.id is not null)) x;
  return v_res;
end $$;


-- =====================================================================
-- BLOCO 05 — SHOPPING ALTERA A TAXA DE UMA FORMA DE PAGAMENTO
-- Vale para os pedidos novos (os antigos guardam a taxa do dia).
-- =====================================================================
create or replace function serramoda.salvar_taxa_forma(p_codigo text, p_pct numeric)
returns void language plpgsql security definer set search_path = serramoda, public as $$
begin
  if not serramoda.eh_admin() then raise exception 'Somente o shopping.'; end if;
  if p_pct is null or p_pct < 0 or p_pct > 20 then raise exception 'Informe um percentual entre 0 e 20.'; end if;
  update serramoda.formas_pagamento set comissao_pct = p_pct where codigo = p_codigo;
  if not found then raise exception 'Forma de pagamento não encontrada.'; end if;
end $$;
revoke execute on function serramoda.salvar_taxa_forma(text, numeric) from public, anon;
grant execute on function serramoda.salvar_taxa_forma(text, numeric) to authenticated;
