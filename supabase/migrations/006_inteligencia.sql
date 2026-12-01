-- =====================================================================
-- GRUPO SERRA MODA — 006 INTELIGÊNCIA E NOVAS FRENTES DE RECEITA
-- Painéis, ranking de mais vendidos, reposição inteligente, Serra Pontos,
-- produtos impulsionados (mídia paga) e agenda de visitas ao shopping.
-- =====================================================================


-- =====================================================================
-- BLOCO 01 — NOVOS CAMPOS
-- =====================================================================
alter table serramoda.fornecedores add column if not exists plano text not null default 'basico'
  check (plano in ('basico','premium'));
alter table serramoda.fornecedores add column if not exists cor text;          -- cor da marca (#rrggbb)
alter table serramoda.fornecedores add column if not exists capa_url text;     -- imagem de capa da loja
alter table serramoda.lojistas     add column if not exists markup_padrao numeric(4,2) not null default 2.2
  check (markup_padrao between 1 and 10);
alter table serramoda.produtos     add column if not exists colecao text;


-- =====================================================================
-- BLOCO 02 — PRODUTOS IMPULSIONADOS (mídia paga dentro do app)
-- =====================================================================
create table if not exists serramoda.impulsionamentos (
  id             uuid primary key default gen_random_uuid(),
  fornecedor_id  uuid not null references serramoda.fornecedores(id) on delete cascade,
  produto_id     uuid not null references serramoda.produtos(id) on delete cascade,
  inicio         date not null default current_date,
  fim            date not null,
  valor_diario   numeric(10,2) not null default 15 check (valor_diario >= 0),
  status         text not null default 'pendente' check (status in ('pendente','ativo','recusado','encerrado')),
  impressoes     integer not null default 0,
  cliques        integer not null default 0,
  criado_em      timestamptz not null default now(),
  check (fim >= inicio)
);
create index if not exists impuls_ativos on serramoda.impulsionamentos (status, inicio, fim);

alter table serramoda.impulsionamentos enable row level security;
create policy sm_imp_ler on serramoda.impulsionamentos for select to authenticated
  using (status = 'ativo' or serramoda.eh_fornecedor(fornecedor_id) or serramoda.eh_admin());
create policy sm_imp_inserir on serramoda.impulsionamentos for insert to authenticated
  with check ((serramoda.eh_fornecedor(fornecedor_id) and status = 'pendente') or serramoda.eh_admin());
create policy sm_imp_admin on serramoda.impulsionamentos for all to authenticated
  using (serramoda.eh_admin()) with check (serramoda.eh_admin());

-- Conta visualizações e cliques dos anúncios (chamado pela vitrine do lojista)
create or replace function serramoda.registrar_impulsionamento(p_ids uuid[], p_tipo text)
returns void language sql security definer set search_path = serramoda, public as $$
  update serramoda.impulsionamentos
     set impressoes = impressoes + case when p_tipo = 'impressao' then 1 else 0 end,
         cliques    = cliques    + case when p_tipo = 'clique'    then 1 else 0 end
   where id = any(p_ids) and status = 'ativo'
$$;


-- =====================================================================
-- BLOCO 03 — AGENDA DE VISITAS AO SHOPPING (mantém o guia/afiliado no jogo)
-- =====================================================================
create table if not exists serramoda.visitas (
  id           uuid primary key default gen_random_uuid(),
  lojista_id   uuid not null references serramoda.lojistas(id) on delete cascade,
  afiliado_id  uuid references serramoda.afiliados(id) on delete set null,
  data         date not null,
  pessoas      integer not null default 1 check (pessoas > 0),
  observacao   text,
  status       text not null default 'solicitada' check (status in ('solicitada','confirmada','realizada','cancelada')),
  criado_em    timestamptz not null default now()
);
alter table serramoda.visitas enable row level security;
create policy sm_vis_lojista on serramoda.visitas for all to authenticated
  using (serramoda.eh_lojista(lojista_id) or serramoda.eh_admin()
         or (afiliado_id is not null and afiliado_id = serramoda.meu_afiliado()))
  with check (serramoda.eh_lojista(lojista_id) or serramoda.eh_admin());

grant select, insert, update, delete on serramoda.impulsionamentos, serramoda.visitas to authenticated;


-- =====================================================================
-- BLOCO 04 — MAIS VENDIDOS DO SHOPPING (ranking que todo lojista pode ver)
-- =====================================================================
create or replace function serramoda.mais_vendidos(p_dias integer default 30, p_limite integer default 12)
returns table (produto_id uuid, quantidade bigint, lojas bigint)
language sql stable security definer set search_path = serramoda, public as $$
  select i.produto_id, sum(i.quantidade), count(distinct p.lojista_id)
    from serramoda.pedido_itens i
    join serramoda.pedidos p on p.id = i.pedido_id
    join serramoda.produtos pr on pr.id = i.produto_id and pr.ativo
   where p.status <> 'cancelado' and p.criado_em >= now() - make_interval(days => p_dias)
   group by i.produto_id
   order by 2 desc
   limit p_limite
$$;


-- =====================================================================
-- BLOCO 05 — REPOSIÇÃO INTELIGENTE (o que este lojista costuma comprar)
-- =====================================================================
create or replace function serramoda.sugestoes_reposicao(p_lojista uuid, p_limite integer default 12)
returns table (produto_id uuid, quantidade bigint, pedidos bigint, ultima_compra timestamptz, dias_desde integer)
language plpgsql stable security definer set search_path = serramoda, public as $$
begin
  if not serramoda.eh_lojista(p_lojista) then raise exception 'Sem acesso.'; end if;
  return query
    select i.produto_id, sum(i.quantidade)::bigint, count(distinct p.id)::bigint, max(p.criado_em),
           (current_date - max(p.criado_em)::date)::integer
      from serramoda.pedido_itens i
      join serramoda.pedidos p on p.id = i.pedido_id
      join serramoda.produtos pr on pr.id = i.produto_id and pr.ativo
     where p.lojista_id = p_lojista and p.status <> 'cancelado'
     group by i.produto_id
     order by count(distinct p.id) desc, max(p.criado_em) asc
     limit p_limite;
end $$;


-- =====================================================================
-- BLOCO 06 — SERRA PONTOS (cashback de fidelidade: 1% das compras entregues)
-- =====================================================================
create or replace function serramoda.serra_pontos(p_lojista uuid)
returns jsonb language plpgsql stable security definer set search_path = serramoda, public as $$
declare
  v_total numeric;
  v_12m   numeric;
begin
  if not (serramoda.eh_lojista(p_lojista) or serramoda.eh_admin()) then raise exception 'Sem acesso.'; end if;
  select coalesce(sum(total), 0) into v_total from serramoda.pedidos
   where lojista_id = p_lojista and status = 'entregue';
  select coalesce(sum(total), 0) into v_12m from serramoda.pedidos
   where lojista_id = p_lojista and status <> 'cancelado' and criado_em >= now() - interval '12 months';
  return jsonb_build_object(
    'saldo', round(v_total * 0.01, 2),
    'compras_12m', v_12m,
    'nivel', case when v_12m >= 50000 then 'Ouro' when v_12m >= 15000 then 'Prata' else 'Bronze' end,
    'proximo', case when v_12m >= 50000 then null when v_12m >= 15000 then 50000 else 15000 end);
end $$;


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
        'vendas_mes',        coalesce(sum(total) filter (where dia >= v_mes), 0),
        'vendas_mes_ant',    coalesce(sum(total) filter (where dia >= v_mes - interval '1 month' and dia < v_mes), 0),
        'pedidos_mes',       count(*) filter (where dia >= v_mes),
        'ticket_medio',      coalesce(round(avg(total) filter (where dia >= v_mes - interval '90 days'), 2), 0),
        'clientes_90d',      count(distinct lojista_id) filter (where dia >= v_hoje - 90),
        'comissao_mes',      coalesce(round(sum(total * comissao_shopping_pct / 100) filter (where dia >= v_mes), 2), 0),
        'presencial_mes',    coalesce(sum(total) filter (where dia >= v_mes and origem = 'presencial'), 0))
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
        'gmv_mes',          coalesce(sum(total) filter (where dia >= v_mes), 0),
        'gmv_mes_ant',      coalesce(sum(total) filter (where dia >= v_mes - interval '1 month' and dia < v_mes), 0),
        'gmv_12m',          coalesce(sum(total) filter (where dia >= v_hoje - 365), 0),
        'comissao_mes',     coalesce(round(sum(total * comissao_shopping_pct / 100) filter (where dia >= v_mes), 2), 0),
        'comissao_12m',     coalesce(round(sum(total * comissao_shopping_pct / 100) filter (where dia >= v_hoje - 365), 2), 0),
        'afiliados_12m',    coalesce(round(sum(total * comissao_afiliado_pct / 100) filter (where dia >= v_hoje - 365), 2), 0),
        'pedidos_mes',      count(*) filter (where dia >= v_mes),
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
        'receita_mes', coalesce(sum(valor_diario * greatest(0, least(fim, v_hoje) - greatest(inicio, v_mes) + 1))
                                filter (where status in ('ativo','encerrado') and fim >= v_mes and inicio <= v_hoje), 0),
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


-- =====================================================================
-- BLOCO 09 — PERMISSÕES DAS FUNÇÕES NOVAS
-- =====================================================================
revoke execute on function serramoda.registrar_impulsionamento(uuid[], text), serramoda.mais_vendidos(integer, integer),
  serramoda.sugestoes_reposicao(uuid, integer), serramoda.serra_pontos(uuid), serramoda.painel_fornecedor(uuid),
  serramoda.painel_shopping() from public, anon;
grant execute on function serramoda.registrar_impulsionamento(uuid[], text), serramoda.mais_vendidos(integer, integer),
  serramoda.sugestoes_reposicao(uuid, integer), serramoda.serra_pontos(uuid), serramoda.painel_fornecedor(uuid),
  serramoda.painel_shopping() to authenticated;
