-- =====================================================================
-- GRUPO SERRA MODA — 007 PAINÉIS EM "ÚLTIMOS 30 DIAS"
-- Os indicadores de "mês" passam a olhar os últimos 30 dias contra os 30
-- anteriores: assim não zeram no dia 1º de cada mês. Os gráficos mensais
-- (12 meses) continuam por mês do calendário.
-- =====================================================================


-- =====================================================================
-- BLOCO 07 — PAINEL DO FORNECEDOR
-- =====================================================================
create or replace function serramoda.painel_fornecedor(p_fornecedor uuid)
returns jsonb language plpgsql stable security definer set search_path = serramoda, public as $$
declare
  v_mes  date := date_trunc('month', now() at time zone 'America/Sao_Paulo')::date;
  v_hoje date := (now() at time zone 'America/Sao_Paulo')::date;
  r jsonb;
begin
  if not (serramoda.eh_fornecedor(p_fornecedor) or serramoda.eh_admin()) then raise exception 'Sem acesso.'; end if;

  with v as (  -- vendas válidas (confirmadas em diante)
    select p.*, (coalesce(p.confirmado_em, p.criado_em) at time zone 'America/Sao_Paulo')::date as dia
      from serramoda.pedidos p
     where p.fornecedor_id = p_fornecedor and p.status in ('confirmado','em_separacao','enviado','entregue'))
  select jsonb_build_object(
    'kpis', (select jsonb_build_object(
        'vendas_mes',        coalesce(sum(total) filter (where dia > v_hoje - 30), 0),
        'vendas_mes_ant',    coalesce(sum(total) filter (where dia > v_hoje - 60 and dia <= v_hoje - 30), 0),
        'pedidos_mes',       count(*) filter (where dia > v_hoje - 30),
        'ticket_medio',      coalesce(round(avg(total) filter (where dia >= v_mes - interval '90 days'), 2), 0),
        'clientes_90d',      count(distinct lojista_id) filter (where dia >= v_hoje - 90),
        'comissao_mes',      coalesce(round(sum(total * comissao_shopping_pct / 100) filter (where dia > v_hoje - 30), 2), 0),
        'presencial_mes',    coalesce(sum(total) filter (where dia > v_hoje - 30 and origem = 'presencial'), 0))
      from v),
    'pedidos_novos', (select count(*) from serramoda.pedidos where fornecedor_id = p_fornecedor and status = 'novo'),
    'para_enviar',   (select count(*) from serramoda.pedidos where fornecedor_id = p_fornecedor and status in ('confirmado','em_separacao')),
    'receber', (select jsonb_build_object(
        'aberto',   coalesce(sum(valor) filter (where status = 'aberto' and vencimento >= v_hoje), 0),
        'vencido',  coalesce(sum(valor) filter (where (status = 'aberto' and vencimento < v_hoje) or status = 'inadimplente'), 0),
        'prox30',   coalesce(sum(valor) filter (where status = 'aberto' and vencimento between v_hoje and v_hoje + 30), 0),
        'coberto',  coalesce(sum(valor) filter (where status = 'coberto'), 0))
      from serramoda.titulos where fornecedor_id = p_fornecedor),
    'serie', (select coalesce(jsonb_agg(jsonb_build_object('mes', to_char(m, 'YYYY-MM'), 'vendas', coalesce(x.vendas, 0),
                                                           'pedidos', coalesce(x.pedidos, 0)) order by m), '[]')
        from generate_series(v_mes - interval '11 months', v_mes, interval '1 month') m
        left join (select date_trunc('month', dia)::date mm, sum(total) vendas, count(*) pedidos from v group by 1) x on x.mm = m::date),
    'top_produtos', (select coalesce(jsonb_agg(t order by t.qtd desc), '[]') from (
        select pr.id, pr.nome, pr.referencia, sum(i.quantidade) qtd, sum(i.total) valor,
               (select url from serramoda.produto_fotos f where f.produto_id = pr.id order by ordem limit 1) foto
          from v join serramoda.pedido_itens i on i.pedido_id = v.id join serramoda.produtos pr on pr.id = i.produto_id
         where v.dia >= v_hoje - 90 group by pr.id order by qtd desc limit 6) t),
    'top_clientes', (select coalesce(jsonb_agg(t order by t.valor desc), '[]') from (
        select l.id, l.nome_fantasia nome, l.cidade, l.uf, sum(v.total) valor, count(*) pedidos, max(v.dia) ultima
          from v join serramoda.lojistas l on l.id = v.lojista_id
         where v.dia >= v_hoje - 365 group by l.id order by valor desc limit 8) t),
    'clientes_sumidos', (select coalesce(jsonb_agg(t order by t.valor desc), '[]') from (
        select l.id, l.nome_fantasia nome, l.cidade, l.uf, l.whatsapp, sum(v.total) valor, count(*) pedidos,
               max(v.dia) ultima, v_hoje - max(v.dia) dias
          from v join serramoda.lojistas l on l.id = v.lojista_id
         group by l.id having max(v.dia) < v_hoje - 60 and count(*) >= 2 order by valor desc limit 8) t),
    'por_uf', (select coalesce(jsonb_agg(t order by t.valor desc), '[]') from (
        select coalesce(l.uf, '—') uf, sum(v.total) valor
          from v join serramoda.lojistas l on l.id = v.lojista_id where v.dia >= v_hoje - 365 group by 1) t),
    'produtos_parados', (select coalesce(jsonb_agg(t), '[]') from (
        select pr.id, pr.nome, pr.referencia from serramoda.produtos pr
         where pr.fornecedor_id = p_fornecedor and pr.ativo
           and not exists (select 1 from serramoda.pedido_itens i join v on v.id = i.pedido_id
                            where i.produto_id = pr.id and v.dia >= v_hoje - 60)
         limit 6) t)
  ) into r;
  return r;
end $$;


-- =====================================================================
-- BLOCO 08 — PAINEL DO SHOPPING (visão executiva)
-- =====================================================================
create or replace function serramoda.painel_shopping()
returns jsonb language plpgsql stable security definer set search_path = serramoda, public as $$
declare
  v_mes  date := date_trunc('month', now() at time zone 'America/Sao_Paulo')::date;
  v_hoje date := (now() at time zone 'America/Sao_Paulo')::date;
  r jsonb;
begin
  if not serramoda.eh_admin() then raise exception 'Somente o shopping.'; end if;

  with v as (
    select p.*, (coalesce(p.confirmado_em, p.criado_em) at time zone 'America/Sao_Paulo')::date as dia
      from serramoda.pedidos p where p.status in ('confirmado','em_separacao','enviado','entregue'))
  select jsonb_build_object(
    'kpis', (select jsonb_build_object(
        'gmv_mes',          coalesce(sum(total) filter (where dia > v_hoje - 30), 0),
        'gmv_mes_ant',      coalesce(sum(total) filter (where dia > v_hoje - 60 and dia <= v_hoje - 30), 0),
        'gmv_12m',          coalesce(sum(total) filter (where dia >= v_hoje - 365), 0),
        'comissao_mes',     coalesce(round(sum(total * comissao_shopping_pct / 100) filter (where dia > v_hoje - 30), 2), 0),
        'comissao_12m',     coalesce(round(sum(total * comissao_shopping_pct / 100) filter (where dia >= v_hoje - 365), 2), 0),
        'afiliados_12m',    coalesce(round(sum(total * comissao_afiliado_pct / 100) filter (where dia >= v_hoje - 365), 2), 0),
        'pedidos_mes',      count(*) filter (where dia > v_hoje - 30),
        'ticket_medio',     coalesce(round(avg(total) filter (where dia >= v_hoje - 90), 2), 0),
        'lojistas_ativos',  count(distinct lojista_id) filter (where dia >= v_hoje - 90),
        'online_pct',       coalesce(round(100.0 * sum(total) filter (where origem = 'plataforma' and dia >= v_hoje - 90)
                                     / nullif(sum(total) filter (where dia >= v_hoje - 90), 0), 1), 0))
      from v),
    'base', jsonb_build_object(
        'lojistas',          (select count(*) from serramoda.lojistas where situacao = 'aprovado'),
        'lojistas_novos_mes',(select count(*) from serramoda.lojistas where criado_em >= v_mes),
        'fornecedores',      (select count(*) from serramoda.fornecedores where situacao = 'ativo'),
        'premium',           (select count(*) from serramoda.fornecedores where situacao = 'ativo' and plano = 'premium'),
        'produtos',          (select count(*) from serramoda.produtos where ativo),
        'afiliados',         (select count(*) from serramoda.afiliados where situacao = 'ativo')),
    'credito', (select jsonb_build_object(
        'exposicao',   coalesce(sum(valor) filter (where a_prazo and status in ('aberto','inadimplente','coberto')), 0),
        'atraso',      coalesce(sum(valor) filter (where (status = 'aberto' and vencimento < v_hoje) or status in ('inadimplente','coberto')), 0),
        'coberto',     coalesce(sum(valor) filter (where status = 'coberto'), 0),
        'limite_total',(select coalesce(sum(limite_credito), 0) from serramoda.lojistas where situacao = 'aprovado'))
      from serramoda.titulos),
    'midia', (select jsonb_build_object(
        'ativos',      count(*) filter (where status = 'ativo' and v_hoje between inicio and fim),
        'receita_mes', coalesce(sum(valor_diario * greatest(0, least(fim, v_hoje) - greatest(inicio, v_hoje - 29) + 1))
                                filter (where status in ('ativo','encerrado') and fim >= v_hoje - 29 and inicio <= v_hoje), 0),
        'impressoes',  coalesce(sum(impressoes), 0),
        'cliques',     coalesce(sum(cliques), 0))
      from serramoda.impulsionamentos),
    'pendencias', jsonb_build_object(
        'cadastros',       (select count(*) from serramoda.lojistas where situacao = 'pendente'),
        'inadimplencias',  (select count(*) from serramoda.inadimplencias where status = 'em_analise'),
        'impulsionamentos',(select count(*) from serramoda.impulsionamentos where status = 'pendente'),
        'visitas',         (select count(*) from serramoda.visitas where status = 'solicitada' and data >= v_hoje)),
    'serie', (select coalesce(jsonb_agg(jsonb_build_object('mes', to_char(m, 'YYYY-MM'), 'gmv', coalesce(x.gmv, 0),
                    'comissao', coalesce(x.com, 0), 'pedidos', coalesce(x.ped, 0), 'online', coalesce(x.onl, 0)) order by m), '[]')
        from generate_series(v_mes - interval '11 months', v_mes, interval '1 month') m
        left join (select date_trunc('month', dia)::date mm, sum(total) gmv, round(sum(total * comissao_shopping_pct / 100), 2) com,
                          count(*) ped, sum(total) filter (where origem = 'plataforma') onl
                     from v group by 1) x on x.mm = m::date),
    'top_fornecedores', (select coalesce(jsonb_agg(t order by t.valor desc), '[]') from (
        select f.id, f.nome_fantasia nome, f.logo_url logo, f.cor, sum(v.total) valor, count(*) pedidos,
               count(distinct v.lojista_id) clientes
          from v join serramoda.fornecedores f on f.id = v.fornecedor_id
         where v.dia >= v_hoje - 90 group by f.id order by valor desc limit 10) t),
    'top_lojistas', (select coalesce(jsonb_agg(t order by t.valor desc), '[]') from (
        select l.id, l.nome_fantasia nome, l.cidade, l.uf, sum(v.total) valor, count(*) pedidos
          from v join serramoda.lojistas l on l.id = v.lojista_id
         where v.dia >= v_hoje - 90 group by l.id order by valor desc limit 8) t),
    'por_uf', (select coalesce(jsonb_agg(t order by t.valor desc), '[]') from (
        select coalesce(l.uf, '—') uf, sum(v.total) valor, count(distinct l.id) lojistas
          from v join serramoda.lojistas l on l.id = v.lojista_id where v.dia >= v_hoje - 365 group by 1) t),
    'por_categoria', (select coalesce(jsonb_agg(t order by t.valor desc), '[]') from (
        select coalesce(c.nome, 'Outros') categoria, sum(i.total) valor
          from v join serramoda.pedido_itens i on i.pedido_id = v.id
          left join serramoda.produtos pr on pr.id = i.produto_id
          left join serramoda.categorias c on c.id = pr.categoria_id
         where v.dia >= v_hoje - 90 group by 1 order by 2 desc limit 8) t),
    'afiliados', (select coalesce(jsonb_agg(t order by t.vendas desc), '[]') from (
        select a.id, a.nome, a.codigo, a.comissao_pct,
               (select count(*) from serramoda.lojistas l where l.afiliado_id = a.id) lojistas,
               coalesce(sum(v.total), 0) vendas, coalesce(round(sum(v.total * v.comissao_afiliado_pct / 100), 2), 0) comissao
          from serramoda.afiliados a left join v on v.afiliado_id = a.id and v.dia >= v_hoje - 365
         group by a.id) t)
  ) into r;
  return r;
end $$;


