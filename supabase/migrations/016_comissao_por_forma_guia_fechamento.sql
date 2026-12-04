-- =====================================================================
-- GRUPO SERRA MODA — 016 COMISSÃO POR FORMA, GUIA E FECHAMENTO DO MÊS
-- Regras:
--  1) O shopping cobra 3% nas vendas com risco (cheque e boleto) e 1,5%
--     nas demais (Pix, cartão, dinheiro...). O % fica em cada forma.
--  2) Quem paga a inadimplência é o GUIA: o shopping cobre a loja (fluxo de
--     caixa) e desconta do guia na próxima visita. Por isso venda com risco
--     (cheque/boleto) só existe se o pedido tiver um guia.
--  3) No fim do mês a loja repassa ao shopping: aluguel + comissão dos guias
--     (que o shopping já pagou na visita) + 1,5% ou 3% das vendas.
-- =====================================================================


-- =====================================================================
-- BLOCO 01 — % DO SHOPPING EM CADA FORMA DE PAGAMENTO
-- =====================================================================
alter table serramoda.formas_pagamento add column if not exists comissao_pct numeric(5,2);
update serramoda.formas_pagamento set comissao_pct = case when garantia then 3 else 1.5 end where comissao_pct is null;

-- Forma nova: 3% se tem risco (garantia), 1,5% se não tem
create or replace function serramoda.forma_comissao_padrao()
returns trigger language plpgsql as $$
begin
  if new.comissao_pct is null then new.comissao_pct := case when new.garantia then 3 else 1.5 end; end if;
  return new;
end $$;
drop trigger if exists t_forma_comissao on serramoda.formas_pagamento;
create trigger t_forma_comissao before insert on serramoda.formas_pagamento
  for each row execute function serramoda.forma_comissao_padrao();


-- =====================================================================
-- BLOCO 02 — REGRAS DA FORMA NO PEDIDO (comissão e guia obrigatório)
-- Vale para app, balcão e edição do pedido.
-- =====================================================================
create or replace function serramoda.pedido_regras_forma()
returns trigger language plpgsql security definer set search_path = serramoda, public as $$
declare
  f serramoda.formas_pagamento%rowtype;
begin
  if tg_op = 'UPDATE' and new.forma_pagamento is not distinct from old.forma_pagamento
     and new.afiliado_id is not distinct from old.afiliado_id then
    return new;
  end if;
  select * into f from serramoda.formas_pagamento where codigo = new.forma_pagamento;
  if found then
    new.comissao_shopping_pct := coalesce(f.comissao_pct, case when f.garantia then 3 else 1.5 end);
    if f.garantia and new.afiliado_id is null then
      raise exception '% é venda com risco e só pode ser feita com guia (é ele quem responde pela inadimplência). Escolha o guia ou use Pix, cartão ou dinheiro.', f.nome;
    end if;
  end if;
  return new;
end $$;
drop trigger if exists t_pedido_regras_forma on serramoda.pedidos;
create trigger t_pedido_regras_forma before insert or update of forma_pagamento, afiliado_id on serramoda.pedidos
  for each row execute function serramoda.pedido_regras_forma();

-- Recalcula a comissão dos pedidos já existentes pela nova regra
begin;
set local session_replication_role = replica;
update serramoda.pedidos p set comissao_shopping_pct = coalesce(f.comissao_pct, 1.5)
  from serramoda.formas_pagamento f where f.codigo = p.forma_pagamento;
commit;

-- O lojista pode comprar com risco? (tem guia ativo vinculado)
create or replace function serramoda.pode_comprar_com_risco(p_lojista uuid)
returns boolean language sql stable security definer set search_path = serramoda, public as $$
  select exists (select 1 from serramoda.lojistas l join serramoda.afiliados a on a.id = l.afiliado_id
                  where l.id = p_lojista and a.situacao = 'ativo')
$$;
grant execute on function serramoda.pode_comprar_com_risco(uuid) to authenticated;


-- =====================================================================
-- BLOCO 03 — GARANTIA COBERTA = DESCONTO DO GUIA NA PRÓXIMA VISITA
-- =====================================================================
alter table serramoda.inadimplencias
  add column if not exists descontado_guia_em timestamptz,
  add column if not exists descontado_por uuid;

create or replace view serramoda.v_guia_descontos with (security_invoker = true) as
select i.id, i.titulo_id, i.status, i.valor_coberto, i.decidida_em, i.descontado_guia_em,
       p.afiliado_id, a.nome as afiliado_nome, p.numero as pedido_numero, p.fornecedor_id,
       f.nome_fantasia as fornecedor_nome, l.nome_fantasia as lojista_nome, t.vencimento, t.valor
  from serramoda.inadimplencias i
  join serramoda.titulos t on t.id = i.titulo_id
  join serramoda.pedidos p on p.id = t.pedido_id
  left join serramoda.afiliados a on a.id = p.afiliado_id
  join serramoda.fornecedores f on f.id = p.fornecedor_id
  join serramoda.lojistas l on l.id = p.lojista_id
 where i.status = 'coberta';
grant select on serramoda.v_guia_descontos to authenticated;

create or replace function serramoda.descontar_guia(p_inadimplencia uuid, p_desfazer boolean default false)
returns void language plpgsql security definer set search_path = serramoda, public as $$
begin
  if not serramoda.eh_admin() then raise exception 'Somente o shopping.'; end if;
  update serramoda.inadimplencias
     set descontado_guia_em = case when p_desfazer then null else now() end,
         descontado_por     = case when p_desfazer then null else auth.uid() end
   where id = p_inadimplencia and status = 'coberta';
end $$;
revoke execute on function serramoda.descontar_guia(uuid, boolean) from public, anon;
grant execute on function serramoda.descontar_guia(uuid, boolean) to authenticated;


-- =====================================================================
-- BLOCO 04 — ALUGUEL DA LOJA
-- =====================================================================
alter table serramoda.fornecedores add column if not exists aluguel_mensal numeric(12,2) not null default 0;

create or replace function serramoda.proteger_campos()
returns trigger language plpgsql as $$
begin
  if serramoda.eh_admin() or current_user not in ('authenticated','anon') then
    return new;
  end if;
  if tg_table_name = 'fornecedores' then
    new.comissao_pct   := old.comissao_pct;
    new.situacao       := old.situacao;
    new.plano          := old.plano;
    new.aluguel_mensal := old.aluguel_mensal;
  elsif tg_table_name = 'lojistas' then
    new.limite_credito     := old.limite_credito;
    new.situacao           := old.situacao;
    new.motivo_situacao    := old.motivo_situacao;
    new.afiliado_id        := old.afiliado_id;
    new.cnpj               := old.cnpj;
    new.bloqueio_prazo     := old.bloqueio_prazo;
    new.observacao_interna := old.observacao_interna;
  end if;
  return new;
end $$;


-- =====================================================================
-- BLOCO 05 — FECHAMENTO DO MÊS COM AS LOJAS
-- =====================================================================
create table if not exists serramoda.fechamentos (
  id               uuid primary key default gen_random_uuid(),
  fornecedor_id    uuid not null references serramoda.fornecedores(id) on delete cascade,
  competencia      date not null,                 -- 1º dia do mês
  aluguel          numeric(12,2) not null default 0,
  vendas_risco     numeric(14,2) not null default 0,
  vendas_outras    numeric(14,2) not null default 0,
  comissao_shopping numeric(12,2) not null default 0,
  comissao_guias   numeric(12,2) not null default 0,
  garantias        numeric(12,2) not null default 0,   -- abatido: o shopping cobriu calotes desta loja
  total            numeric(12,2) not null default 0,
  status           text not null default 'cobrado' check (status in ('cobrado','pago')),
  pago_em          date,
  observacao       text,
  criado_por       uuid,
  criado_em        timestamptz not null default now(),
  atualizado_em    timestamptz not null default now(),
  unique (fornecedor_id, competencia)
);
alter table serramoda.fechamentos enable row level security;
drop policy if exists sm_fech_ler on serramoda.fechamentos;
create policy sm_fech_ler on serramoda.fechamentos for select to authenticated
  using (serramoda.eh_admin() or serramoda.eh_fornecedor(fornecedor_id));
grant select on serramoda.fechamentos to authenticated;

-- Apuração do mês (todas as lojas para o shopping; só a própria para a marca)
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
           round(sum(p.total * p.comissao_afiliado_pct / 100), 2)      as comissao_guias,
           round(sum(p.total * p.comissao_afiliado_pct / 100) filter (where p.origem = 'presencial'), 2) as guias_presencial
      from serramoda.pedidos p
      left join serramoda.formas_pagamento fp on fp.codigo = p.forma_pagamento
     where p.status in ('confirmado','em_separacao','enviado','entregue')
       and (p.confirmado_em at time zone 'America/Sao_Paulo')::date >= v_ini
       and (p.confirmado_em at time zone 'America/Sao_Paulo')::date <  v_fim
     group by 1),
  gar as (
    select t.fornecedor_id, sum(i.valor_coberto) as garantias
      from serramoda.inadimplencias i join serramoda.titulos t on t.id = i.titulo_id
     where i.status = 'coberta' and i.decidida_em >= v_ini and i.decidida_em < v_fim
     group by 1)
  select coalesce(jsonb_agg(x order by x.total desc), '[]'::jsonb) into v_res from (
    select f.id as fornecedor_id, f.nome_fantasia as nome, f.cor, f.whatsapp,
           f.aluguel_mensal as aluguel,
           coalesce(ped.pedidos, 0) as pedidos,
           coalesce(ped.vendas_risco, 0) as vendas_risco, coalesce(ped.vendas_outras, 0) as vendas_outras,
           coalesce(ped.comissao_shopping, 0) as comissao_shopping,
           coalesce(ped.comissao_guias, 0) as comissao_guias, coalesce(ped.guias_presencial, 0) as guias_presencial,
           coalesce(gar.garantias, 0) as garantias,
           f.aluguel_mensal + coalesce(ped.comissao_shopping, 0) + coalesce(ped.comissao_guias, 0) - coalesce(gar.garantias, 0) as total,
           fe.id as fechamento_id, fe.status, fe.pago_em, fe.total as total_fechado
      from serramoda.fornecedores f
      left join ped on ped.fornecedor_id = f.id
      left join gar on gar.fornecedor_id = f.id
      left join serramoda.fechamentos fe on fe.fornecedor_id = f.id and fe.competencia = v_ini
     where (p_fornecedor is null or f.id = p_fornecedor)
       and (f.situacao = 'ativo' or ped.pedidos is not null or fe.id is not null)) x;
  return v_res;
end $$;
revoke execute on function serramoda.apuracao_mes(date, uuid) from public, anon;
grant execute on function serramoda.apuracao_mes(date, uuid) to authenticated;

-- Fechar (gera a cobrança com os valores do momento), marcar pago ou reabrir
create or replace function serramoda.fechar_mes(p_mes date, p_fornecedor uuid, p_acao text default 'cobrar')
returns void language plpgsql security definer set search_path = serramoda, public as $$
declare
  v_ini date := date_trunc('month', p_mes)::date;
  a jsonb;
begin
  if not serramoda.eh_admin() then raise exception 'Somente o shopping.'; end if;
  if p_acao = 'reabrir' then
    delete from serramoda.fechamentos where fornecedor_id = p_fornecedor and competencia = v_ini; return;
  end if;
  if p_acao = 'pago' then
    if not exists (select 1 from serramoda.fechamentos where fornecedor_id = p_fornecedor and competencia = v_ini) then
      perform serramoda.fechar_mes(p_mes, p_fornecedor, 'cobrar');
    end if;
    update serramoda.fechamentos set status = 'pago', pago_em = (now() at time zone 'America/Sao_Paulo')::date, atualizado_em = now()
     where fornecedor_id = p_fornecedor and competencia = v_ini;
    return;
  end if;
  a := serramoda.apuracao_mes(v_ini, p_fornecedor) -> 0;
  if a is null then raise exception 'Loja não encontrada.'; end if;
  insert into serramoda.fechamentos (fornecedor_id, competencia, aluguel, vendas_risco, vendas_outras, comissao_shopping,
                                     comissao_guias, garantias, total, status, criado_por)
  values (p_fornecedor, v_ini, (a->>'aluguel')::numeric, (a->>'vendas_risco')::numeric, (a->>'vendas_outras')::numeric,
          (a->>'comissao_shopping')::numeric, (a->>'comissao_guias')::numeric, (a->>'garantias')::numeric,
          (a->>'total')::numeric, 'cobrado', auth.uid())
  on conflict (fornecedor_id, competencia) do update
     set aluguel = excluded.aluguel, vendas_risco = excluded.vendas_risco, vendas_outras = excluded.vendas_outras,
         comissao_shopping = excluded.comissao_shopping, comissao_guias = excluded.comissao_guias,
         garantias = excluded.garantias, total = excluded.total, status = 'cobrado', pago_em = null, atualizado_em = now();
end $$;
revoke execute on function serramoda.fechar_mes(date, uuid, text) from public, anon;
grant execute on function serramoda.fechar_mes(date, uuid, text) to authenticated;
