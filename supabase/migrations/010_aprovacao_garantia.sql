-- =====================================================================
-- GRUPO SERRA MODA — 010 APROVAÇÃO DA GARANTIA NAS VENDAS EM CHEQUE/BOLETO
-- Regra: o shopping continua dando um limite pré-aprovado para cada
-- lojista. Além disso, TODA venda em cheque ou boleto (pelo app ou no
-- balcão) precisa ser aprovada pelo shopping, uma a uma. Só a venda
-- aprovada tem direito à garantia em caso de inadimplência.
-- A venda segue normalmente (o fornecedor pode confirmar e enviar);
-- o que depende da aprovação é a cobertura do shopping.
-- Pix, cartão e dinheiro não passam por aprovação (não há risco).
-- =====================================================================


-- =====================================================================
-- BLOCO 01 — SITUAÇÃO DA GARANTIA EM CADA PEDIDO
-- =====================================================================
-- nao_se_aplica = Pix, cartão, dinheiro etc.
-- pendente      = cheque/boleto aguardando o shopping
-- aprovada      = coberta pela garantia
-- recusada      = sem garantia (a venda continua valendo entre as partes)
alter table serramoda.pedidos
  add column if not exists garantia_status text not null default 'nao_se_aplica'
      check (garantia_status in ('nao_se_aplica','pendente','aprovada','recusada')),
  add column if not exists garantia_observacao  text,
  add column if not exists garantia_decidida_por uuid,
  add column if not exists garantia_decidida_em  timestamptz;

create index if not exists pedidos_garantia_pendente on serramoda.pedidos (criado_em)
  where garantia_status = 'pendente';

-- Função que diz se a forma de pagamento precisa da aprovação do shopping
create or replace function serramoda.precisa_aprovar_garantia(p_forma text)
returns boolean language sql immutable as $$
  select coalesce(p_forma, '') in ('cheque','boleto')
$$;


-- =====================================================================
-- BLOCO 02 — TODO PEDIDO NOVO EM CHEQUE/BOLETO NASCE "PENDENTE"
-- =====================================================================
create or replace function serramoda.pedido_garantia_inicial()
returns trigger language plpgsql as $$
begin
  new.garantia_status       := case when serramoda.precisa_aprovar_garantia(new.forma_pagamento)
                                    then 'pendente' else 'nao_se_aplica' end;
  new.garantia_observacao   := null;
  new.garantia_decidida_por := null;
  new.garantia_decidida_em  := null;
  return new;
end $$;

drop trigger if exists t_pedido_garantia on serramoda.pedidos;
create trigger t_pedido_garantia before insert on serramoda.pedidos
  for each row execute function serramoda.pedido_garantia_inicial();


-- =====================================================================
-- BLOCO 03 — VENDAS JÁ EXISTENTES
-- =====================================================================
-- Vendas em cheque/boleto que já andaram (confirmadas em diante) ficam
-- aprovadas; as que ainda aguardam confirmação entram na fila do shopping.
update serramoda.pedidos
   set garantia_status = case when status = 'novo' then 'pendente' else 'aprovada' end,
       garantia_observacao = case when status = 'novo' then null else 'Aprovada na implantação da regra' end,
       garantia_decidida_em = case when status = 'novo' then null else now() end
 where serramoda.precisa_aprovar_garantia(forma_pagamento)
   and status <> 'cancelado'
   and garantia_status = 'nao_se_aplica';


-- =====================================================================
-- BLOCO 04 — O SHOPPING APROVA OU RECUSA A GARANTIA DA VENDA
-- =====================================================================
create or replace function serramoda.decidir_garantia_venda(p_pedido uuid, p_decisao text,
                                                            p_observacao text default null)
returns void language plpgsql security definer
set search_path = serramoda, public as $$
declare
  v serramoda.pedidos%rowtype;
begin
  if not serramoda.eh_admin() then raise exception 'Somente o shopping pode aprovar a garantia.'; end if;
  if p_decisao not in ('aprovada','recusada') then raise exception 'Decisão inválida.'; end if;

  select * into v from serramoda.pedidos where id = p_pedido for update;
  if not found then raise exception 'Pedido não encontrado.'; end if;
  if v.garantia_status = 'nao_se_aplica' then
    raise exception 'Este pedido não é em cheque ou boleto; não precisa de aprovação.';
  end if;
  if v.status = 'cancelado' then raise exception 'Este pedido foi cancelado.'; end if;
  if exists (select 1 from serramoda.inadimplencias i join serramoda.titulos t on t.id = i.titulo_id
              where t.pedido_id = p_pedido and i.status in ('em_analise','coberta')) then
    raise exception 'Já existe acionamento de garantia neste pedido; decida pela fila de acionamentos.';
  end if;

  update serramoda.pedidos
     set garantia_status       = p_decisao,
         garantia_observacao   = nullif(trim(coalesce(p_observacao, '')), ''),
         garantia_decidida_por = auth.uid(),
         garantia_decidida_em  = now()
   where id = p_pedido;

  insert into serramoda.pedido_historico (pedido_id, status, observacao)
  values (p_pedido, v.status,
          case when p_decisao = 'aprovada' then 'Garantia do shopping aprovada'
               else 'Garantia do shopping recusada' end
          || coalesce(': ' || nullif(trim(coalesce(p_observacao, '')), ''), ''));
end $$;


-- =====================================================================
-- BLOCO 05 — ACIONAR A GARANTIA SÓ VALE PARA VENDA APROVADA
-- =====================================================================
create or replace function serramoda.registrar_inadimplencia(p_titulo uuid, p_observacao text default null)
returns uuid language plpgsql security definer
set search_path = serramoda, public as $$
declare
  v    serramoda.titulos%rowtype;
  v_gs text;
  v_id uuid;
begin
  select * into v from serramoda.titulos where id = p_titulo for update;
  if not found then raise exception 'Título não encontrado.'; end if;
  if not (serramoda.eh_fornecedor(v.fornecedor_id) or serramoda.eh_admin()) then
    raise exception 'Sem acesso a este título.';
  end if;
  if v.status <> 'aberto' then raise exception 'Só títulos em aberto podem ser registrados como inadimplentes.'; end if;
  if v.vencimento >= (now() at time zone 'America/Sao_Paulo')::date then
    raise exception 'O título ainda não venceu.';
  end if;

  select garantia_status into v_gs from serramoda.pedidos where id = v.pedido_id;
  if v_gs = 'pendente' then
    raise exception 'Esta venda ainda aguarda a aprovação do shopping, por isso não tem garantia.';
  elsif v_gs = 'recusada' then
    raise exception 'O shopping não aprovou esta venda, por isso ela não tem garantia.';
  end if;

  update serramoda.titulos set status = 'inadimplente' where id = p_titulo;
  insert into serramoda.inadimplencias (titulo_id, observacao)
  values (p_titulo, p_observacao)
  on conflict (titulo_id) do update
    set status = 'em_analise', observacao = excluded.observacao, registrada_em = now(),
        registrada_por = auth.uid(), decisao = null, decidida_por = null, decidida_em = null,
        valor_coberto = null
  returning id into v_id;
  return v_id;
end $$;


-- =====================================================================
-- BLOCO 06 — TÍTULOS COM A SITUAÇÃO DA GARANTIA DA VENDA
-- =====================================================================
create or replace view serramoda.v_titulos with (security_invoker = true) as
select t.*,
       p.numero as pedido_numero,
       f.nome_fantasia as fornecedor_nome,
       l.nome_fantasia as lojista_nome,
       case when t.status = 'aberto' and t.vencimento < (now() at time zone 'America/Sao_Paulo')::date
            then 'vencido' else t.status end as situacao,
       case when t.status in ('aberto','inadimplente','coberto')
            then greatest(0, (now() at time zone 'America/Sao_Paulo')::date - t.vencimento) else 0 end as dias_atraso,
       p.garantia_status
  from serramoda.titulos t
  join serramoda.pedidos p on p.id = t.pedido_id
  join serramoda.fornecedores f on f.id = t.fornecedor_id
  join serramoda.lojistas l on l.id = t.lojista_id;

grant select on serramoda.v_titulos to authenticated;


-- =====================================================================
-- BLOCO 07 — PAINEL DO SHOPPING: CONTA AS VENDAS A APROVAR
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
        'vendas_garantia', (select count(*) from serramoda.pedidos where garantia_status = 'pendente' and status <> 'cancelado'),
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
-- BLOCO 08 — PERMISSÕES
-- =====================================================================
revoke execute on function serramoda.decidir_garantia_venda(uuid, text, text) from public, anon;
grant execute on function serramoda.decidir_garantia_venda(uuid, text, text) to authenticated;
