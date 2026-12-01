-- =====================================================================
-- GRUPO SERRA MODA — 009 CASHBACK POR MARCA (pago pelo fornecedor)
-- Regra: cada marca define seu % de cashback. Quando um pedido dela é
-- ENTREGUE, o lojista ganha cashback DAQUELA marca (sobre os produtos,
-- sem frete). O saldo só pode ser usado em compras da mesma marca, como
-- desconto no pedido. Pedido cancelado devolve o cashback usado.
-- =====================================================================


-- =====================================================================
-- BLOCO 01 — PERCENTUAL POR MARCA E "FOTO" DO PERCENTUAL NO PEDIDO
-- =====================================================================
alter table serramoda.fornecedores add column if not exists cashback_pct numeric(4,2) not null default 1
  check (cashback_pct between 0 and 10);
alter table serramoda.pedidos add column if not exists cashback_pct numeric(4,2);

-- Guarda no pedido o % da marca no momento da compra
create or replace function serramoda.pedido_cashback_pct()
returns trigger language plpgsql security definer set search_path = serramoda, public as $$
begin
  if new.cashback_pct is null then
    select cashback_pct into new.cashback_pct from serramoda.fornecedores where id = new.fornecedor_id;
  end if;
  return new;
end $$;
drop trigger if exists t_cashback_pct on serramoda.pedidos;
create trigger t_cashback_pct before insert on serramoda.pedidos
  for each row execute function serramoda.pedido_cashback_pct();


-- =====================================================================
-- BLOCO 02 — EXTRATO DO CASHBACK (créditos, usos e estornos)
-- valor positivo = entra no saldo; negativo = sai do saldo
-- =====================================================================
create table if not exists serramoda.cashback_movimentos (
  id             uuid primary key default gen_random_uuid(),
  lojista_id     uuid not null references serramoda.lojistas(id) on delete cascade,
  fornecedor_id  uuid not null references serramoda.fornecedores(id) on delete cascade,
  pedido_id      uuid references serramoda.pedidos(id) on delete set null,
  tipo           text not null check (tipo in ('credito','uso','estorno','ajuste')),
  valor          numeric(12,2) not null,
  descricao      text,
  criado_em      timestamptz not null default now()
);
create index if not exists cashback_saldo on serramoda.cashback_movimentos (lojista_id, fornecedor_id);
create unique index if not exists cashback_um_credito_por_pedido on serramoda.cashback_movimentos (pedido_id) where tipo = 'credito';

alter table serramoda.cashback_movimentos enable row level security;
drop policy if exists sm_cash_ler on serramoda.cashback_movimentos;
create policy sm_cash_ler on serramoda.cashback_movimentos for select to authenticated
  using (serramoda.eh_lojista(lojista_id) or serramoda.eh_fornecedor(fornecedor_id) or serramoda.eh_admin());
grant select on serramoda.cashback_movimentos to authenticated;

-- Saldo de um lojista numa marca
create or replace function serramoda.saldo_cashback(p_lojista uuid, p_fornecedor uuid)
returns numeric language sql stable security definer set search_path = serramoda, public as $$
  select greatest(0, coalesce(sum(valor), 0)) from serramoda.cashback_movimentos
   where lojista_id = p_lojista and fornecedor_id = p_fornecedor
$$;

-- Saldos por lojista e marca (respeita quem pode ver)
create or replace view serramoda.v_cashback_saldos with (security_invoker = true) as
select m.lojista_id, l.nome_fantasia as lojista_nome, m.fornecedor_id, f.nome_fantasia as fornecedor_nome, f.logo_url,
       greatest(0, sum(m.valor)) as saldo,
       sum(m.valor) filter (where m.tipo = 'credito') as ganho,
       -sum(m.valor) filter (where m.tipo in ('uso','estorno')) as usado,
       max(m.criado_em) as ultimo_movimento
  from serramoda.cashback_movimentos m
  join serramoda.lojistas l on l.id = m.lojista_id
  join serramoda.fornecedores f on f.id = m.fornecedor_id
 group by m.lojista_id, l.nome_fantasia, m.fornecedor_id, f.nome_fantasia, f.logo_url;
grant select on serramoda.v_cashback_saldos to authenticated;


-- =====================================================================
-- BLOCO 03 — CRÉDITO AUTOMÁTICO QUANDO O PEDIDO É ENTREGUE
-- =====================================================================
create or replace function serramoda.creditar_cashback()
returns trigger language plpgsql security definer set search_path = serramoda, public as $$
declare v_valor numeric;
begin
  if new.status = 'entregue' and (tg_op = 'INSERT' or old.status is distinct from 'entregue') then
    v_valor := round((new.subtotal - new.desconto) * coalesce(new.cashback_pct, 0) / 100, 2);
    if v_valor > 0 then
      insert into serramoda.cashback_movimentos (lojista_id, fornecedor_id, pedido_id, tipo, valor, descricao, criado_em)
      values (new.lojista_id, new.fornecedor_id, new.id, 'credito', v_valor,
              'Cashback do pedido nº ' || new.numero, coalesce(new.entregue_em, now()))
      on conflict do nothing;
    end if;
  end if;
  return new;
end $$;
drop trigger if exists t_cashback_credito on serramoda.pedidos;
create trigger t_cashback_credito after insert or update of status on serramoda.pedidos
  for each row execute function serramoda.creditar_cashback();


-- =====================================================================
-- BLOCO 04 — SERRA PONTOS: SALDO TOTAL, POR MARCA E NÍVEL DO LOJISTA
-- =====================================================================
create or replace function serramoda.serra_pontos(p_lojista uuid)
returns jsonb language plpgsql stable security definer set search_path = serramoda, public as $$
declare
  v_12m numeric;
begin
  if not (serramoda.eh_lojista(p_lojista) or serramoda.eh_admin()) then raise exception 'Sem acesso.'; end if;
  select coalesce(sum(total), 0) into v_12m from serramoda.pedidos
   where lojista_id = p_lojista and status <> 'cancelado' and criado_em >= now() - interval '12 months';
  return jsonb_build_object(
    'saldo', (select coalesce(sum(saldo), 0) from (select greatest(0, sum(valor)) saldo from serramoda.cashback_movimentos
                                                    where lojista_id = p_lojista group by fornecedor_id) s),
    'marcas', (select count(*) from (select 1 from serramoda.cashback_movimentos where lojista_id = p_lojista
                                       group by fornecedor_id having sum(valor) > 0) s),
    'compras_12m', v_12m,
    'nivel', case when v_12m >= 50000 then 'Ouro' when v_12m >= 15000 then 'Prata' else 'Bronze' end,
    'proximo', case when v_12m >= 50000 then null when v_12m >= 15000 then 50000 else 15000 end);
end $$;


-- =====================================================================
-- BLOCO 05 — FINALIZAR CARRINHO: USAR O CASHBACK DE CADA MARCA
-- p_pagamentos = [{"fornecedor_id": "...", "condicao_id": "...", "usar_cashback": true}]
-- =====================================================================
create or replace function serramoda.finalizar_carrinho(p_lojista uuid, p_pagamentos jsonb,
                                                        p_observacao text default null)
returns uuid language plpgsql security definer
set search_path = serramoda, public as $$
declare
  v_loj        serramoda.lojistas%rowtype;
  v_cond       serramoda.condicoes_pagamento%rowtype;
  v_forn       record;
  v_cond_id    uuid;
  v_grupo      uuid;
  v_pedido     uuid;
  v_afil_pct   numeric := 0;
  v_total      numeric := 0;
  v_disp       numeric;
  v_cash       numeric;
begin
  if not serramoda.eh_lojista(p_lojista) then raise exception 'Sem acesso a este lojista.'; end if;

  select * into v_loj from serramoda.lojistas where id = p_lojista for update;
  if v_loj.situacao <> 'aprovado' then
    raise exception 'Seu cadastro ainda não foi aprovado pelo shopping.';
  end if;
  if not exists (select 1 from serramoda.carrinho_itens where lojista_id = p_lojista) then
    raise exception 'O carrinho está vazio.';
  end if;

  -- Itens que saíram de linha ou fornecedor suspenso
  if exists (select 1 from serramoda.carrinho_itens c
               join serramoda.produto_variacoes v on v.id = c.variacao_id
               join serramoda.produtos p on p.id = v.produto_id
               join serramoda.fornecedores f on f.id = p.fornecedor_id
              where c.lojista_id = p_lojista
                and (not v.ativo or not p.ativo or f.situacao <> 'ativo')) then
    raise exception 'Há itens indisponíveis no carrinho. Revise o carrinho.';
  end if;

  -- Estoque (só para variações que controlam estoque)
  if exists (select 1 from serramoda.carrinho_itens c
               join serramoda.produto_variacoes v on v.id = c.variacao_id
              where c.lojista_id = p_lojista and v.estoque is not null and v.estoque < c.quantidade) then
    raise exception 'Estoque insuficiente para algum item. Revise o carrinho.';
  end if;

  if v_loj.afiliado_id is not null then
    select comissao_pct into v_afil_pct from serramoda.afiliados
     where id = v_loj.afiliado_id and situacao = 'ativo';
    v_afil_pct := coalesce(v_afil_pct, 0);
  end if;

  insert into serramoda.pedido_grupos (lojista_id, criado_por)
  values (p_lojista, auth.uid()) returning id into v_grupo;

  for v_forn in
    select f.id, f.nome_fantasia, f.pedido_minimo_valor, f.pedido_minimo_pecas, f.comissao_pct,
           sum(c.quantidade * coalesce(p.preco_promocional, p.preco)) as subtotal,
           sum(c.quantidade) as pecas
      from serramoda.carrinho_itens c
      join serramoda.produto_variacoes v on v.id = c.variacao_id
      join serramoda.produtos p on p.id = v.produto_id
      join serramoda.fornecedores f on f.id = p.fornecedor_id
     where c.lojista_id = p_lojista
     group by f.id
     order by f.nome_fantasia
  loop
    -- Pedido mínimo do fornecedor
    if v_forn.subtotal < v_forn.pedido_minimo_valor then
      raise exception 'O pedido mínimo de % é R$ %.', v_forn.nome_fantasia,
        replace(to_char(v_forn.pedido_minimo_valor, 'FM9999999990.00'), '.', ',');
    end if;
    if v_forn.pecas < v_forn.pedido_minimo_pecas then
      raise exception 'O pedido mínimo de % é de % peças.', v_forn.nome_fantasia, v_forn.pedido_minimo_pecas;
    end if;

    -- Forma de pagamento escolhida para este fornecedor
    v_cond_id := null;
    select (e->>'condicao_id')::uuid into v_cond_id
      from jsonb_array_elements(coalesce(p_pagamentos, '[]'::jsonb)) e
     where (e->>'fornecedor_id')::uuid = v_forn.id
     limit 1;
    if v_cond_id is null then
      raise exception 'Escolha a forma de pagamento para %.', v_forn.nome_fantasia;
    end if;
    select * into v_cond from serramoda.condicoes_pagamento
     where id = v_cond_id and fornecedor_id = v_forn.id and ativo
       and (lojista_id is null or lojista_id = p_lojista);
    if not found then
      raise exception 'Forma de pagamento inválida para %.', v_forn.nome_fantasia;
    end if;

    -- Compra a prazo: sem pendência e dentro do limite
    if serramoda.eh_a_prazo(v_cond.prazos) then
      if serramoda.tem_pendencia(p_lojista) then
        raise exception 'Compra a prazo bloqueada: existe título em inadimplência. Use Pix ou cartão.';
      end if;
      v_disp := serramoda.credito_disponivel(p_lojista);
      if v_disp < v_forn.subtotal then
        raise exception 'Limite de crédito insuficiente para comprar a prazo de % (disponível: R$ %).',
          v_forn.nome_fantasia, replace(to_char(v_disp, 'FM9999999990.00'), '.', ',');
      end if;
    end if;

    insert into serramoda.pedidos (grupo_id, lojista_id, fornecedor_id, afiliado_id, origem,
                                   forma_pagamento, prazos, subtotal,
                                   comissao_shopping_pct, comissao_afiliado_pct,
                                   observacao_lojista, criado_por)
    values (v_grupo, p_lojista, v_forn.id, case when v_afil_pct > 0 then v_loj.afiliado_id end, 'plataforma',
            v_cond.forma, regexp_replace(v_cond.prazos, '\s', '', 'g'), v_forn.subtotal,
            v_forn.comissao_pct, v_afil_pct, p_observacao, auth.uid())
    returning id into v_pedido;

    -- Cashback desta marca (pago pela própria marca): vira desconto neste pedido
    if exists (select 1 from jsonb_array_elements(coalesce(p_pagamentos, '[]'::jsonb)) e
                where (e->>'fornecedor_id')::uuid = v_forn.id and coalesce((e->>'usar_cashback')::boolean, false)) then
      v_cash := least(serramoda.saldo_cashback(p_lojista, v_forn.id), v_forn.subtotal);
      if v_cash > 0 then
        update serramoda.pedidos set desconto = v_cash where id = v_pedido;
        insert into serramoda.cashback_movimentos (lojista_id, fornecedor_id, pedido_id, tipo, valor, descricao)
        values (p_lojista, v_forn.id, v_pedido, 'uso', -v_cash, 'Usado como desconto no pedido');
        v_total := v_total - v_cash;
      end if;
    end if;

    insert into serramoda.pedido_itens (pedido_id, produto_id, variacao_id, referencia, nome,
                                        cor, tamanho, quantidade, preco_unitario)
    select v_pedido, p.id, v.id, p.referencia, p.nome, v.cor, v.tamanho, c.quantidade,
           coalesce(p.preco_promocional, p.preco)
      from serramoda.carrinho_itens c
      join serramoda.produto_variacoes v on v.id = c.variacao_id
      join serramoda.produtos p on p.id = v.produto_id
     where c.lojista_id = p_lojista and p.fornecedor_id = v_forn.id;

    update serramoda.produto_variacoes v
       set estoque = v.estoque - c.quantidade
      from serramoda.carrinho_itens c, serramoda.produtos p
     where c.lojista_id = p_lojista and c.variacao_id = v.id
       and p.id = v.produto_id and p.fornecedor_id = v_forn.id
       and v.estoque is not null;

    insert into serramoda.pedido_historico (pedido_id, status, observacao)
    values (v_pedido, 'novo', 'Pedido feito pela plataforma');

    v_total := v_total + v_forn.subtotal;
  end loop;

  update serramoda.pedido_grupos set total = v_total where id = v_grupo;
  delete from serramoda.carrinho_itens where lojista_id = p_lojista;
  return v_grupo;
end $$;



-- =====================================================================
-- BLOCO 06 — ANDAMENTO DO PEDIDO: CANCELAR DEVOLVE O CASHBACK USADO
-- =====================================================================
create or replace function serramoda.atualizar_pedido(p_pedido uuid, p_status text,
                                                      p_observacao text default null,
                                                      p_transportadora text default null,
                                                      p_rastreio text default null,
                                                      p_frete numeric default null,
                                                      p_desconto numeric default null,
                                                      p_data timestamptz default null)
returns void language plpgsql security definer
set search_path = serramoda, public as $$
declare
  v       serramoda.pedidos%rowtype;
  v_admin boolean := serramoda.eh_admin();
  v_forn  boolean;
  v_loj   boolean;
  v_quando timestamptz := coalesce(p_data, now());
begin
  select * into v from serramoda.pedidos where id = p_pedido for update;
  if not found then raise exception 'Pedido não encontrado.'; end if;
  v_forn := serramoda.eh_fornecedor(v.fornecedor_id);
  v_loj  := serramoda.eh_lojista(v.lojista_id);

  if not (v_admin or v_forn or v_loj) then raise exception 'Sem acesso a este pedido.'; end if;
  if v_loj and not (v_admin or v_forn) and not (p_status = 'cancelado' and v.status = 'novo') then
    raise exception 'O lojista só pode cancelar pedidos que ainda não foram confirmados.';
  end if;
  if v.status in ('cancelado','entregue') then raise exception 'Este pedido já foi finalizado.'; end if;

  if not (   (v.status = 'novo'         and p_status in ('confirmado','cancelado'))
          or (v.status = 'confirmado'   and p_status in ('em_separacao','enviado','cancelado'))
          or (v.status = 'em_separacao' and p_status in ('enviado','cancelado'))
          or (v.status = 'enviado'      and p_status = 'entregue')
          or (p_status = v.status)) then
    raise exception 'Não é possível passar o pedido de "%" para "%".', v.status, p_status;
  end if;

  if (p_frete is not null or p_desconto is not null) and not (v.status = 'novo' and p_status = 'confirmado') then
    raise exception 'Frete e desconto só podem ser ajustados ao confirmar o pedido.';
  end if;
  if v_quando < v.criado_em - interval '1 minute' then
    raise exception 'A data da movimentação não pode ser anterior à data do pedido (%).', to_char(v.criado_em at time zone 'America/Sao_Paulo', 'DD/MM/YYYY');
  end if;
  if v_quando > now() + interval '1 hour' then
    raise exception 'A data da movimentação não pode ser no futuro.';
  end if;

  update serramoda.pedidos set
    status                = p_status,
    frete                 = coalesce(p_frete, frete),
    desconto              = coalesce(p_desconto, desconto),
    transportadora        = coalesce(p_transportadora, transportadora),
    codigo_rastreio       = coalesce(p_rastreio, codigo_rastreio),
    observacao_fornecedor = case when (v_forn or v_admin) and p_status <> 'cancelado'
                                 then coalesce(p_observacao, observacao_fornecedor)
                                 else observacao_fornecedor end,
    motivo_cancelamento   = case when p_status = 'cancelado' then p_observacao else motivo_cancelamento end,
    confirmado_em         = case when p_status = 'confirmado' and confirmado_em is null then v_quando else confirmado_em end,
    enviado_em            = case when p_status = 'enviado'    and enviado_em    is null then v_quando else enviado_em end,
    entregue_em           = case when p_status = 'entregue'   and entregue_em   is null then v_quando else entregue_em end,
    cancelado_em          = case when p_status = 'cancelado'  then v_quando else cancelado_em end
  where id = p_pedido;

  if p_status = 'confirmado' and v.status = 'novo' then
    perform serramoda.gerar_titulos(p_pedido);
  end if;

  if p_status = 'cancelado' then
    update serramoda.produto_variacoes pv
       set estoque = pv.estoque + i.quantidade
      from serramoda.pedido_itens i
     where i.pedido_id = p_pedido and i.variacao_id = pv.id and pv.estoque is not null;
    update serramoda.titulos set status = 'cancelado'
     where pedido_id = p_pedido and status = 'aberto';
    -- Devolve ao lojista o cashback que ele tinha usado neste pedido
    insert into serramoda.cashback_movimentos (lojista_id, fornecedor_id, pedido_id, tipo, valor, descricao)
    select v.lojista_id, v.fornecedor_id, p_pedido, 'estorno', -sum(m.valor), 'Pedido cancelado: cashback devolvido'
      from serramoda.cashback_movimentos m where m.pedido_id = p_pedido and m.tipo = 'uso'
    having coalesce(sum(m.valor), 0) <> 0;
  end if;

  if p_status <> v.status or p_observacao is not null then
    insert into serramoda.pedido_historico (pedido_id, status, observacao, criado_em)
    values (p_pedido, p_status, p_observacao, v_quando);
  end if;
end $$;


-- =====================================================================
-- BLOCO 07 — CASHBACK DOS PEDIDOS JÁ ENTREGUES (base atual)
-- Credita uma única vez o cashback de pedidos entregues antes desta regra.
-- =====================================================================
update serramoda.pedidos p set cashback_pct = f.cashback_pct
  from serramoda.fornecedores f where f.id = p.fornecedor_id and p.cashback_pct is null;
insert into serramoda.cashback_movimentos (lojista_id, fornecedor_id, pedido_id, tipo, valor, descricao, criado_em)
select p.lojista_id, p.fornecedor_id, p.id, 'credito', round((p.subtotal - p.desconto) * p.cashback_pct / 100, 2),
       'Cashback do pedido nº ' || p.numero, coalesce(p.entregue_em, p.criado_em)
  from serramoda.pedidos p
 where p.status = 'entregue' and round((p.subtotal - p.desconto) * p.cashback_pct / 100, 2) > 0
on conflict do nothing;


-- =====================================================================
-- BLOCO 08 — PERMISSÕES
-- =====================================================================
revoke execute on function serramoda.saldo_cashback(uuid, uuid) from public, anon;
grant execute on function serramoda.saldo_cashback(uuid, uuid) to authenticated;
revoke execute on function serramoda.atualizar_pedido(uuid, text, text, text, text, numeric, numeric, timestamptz),
  serramoda.finalizar_carrinho(uuid, jsonb, text) from public, anon;
grant execute on function serramoda.atualizar_pedido(uuid, text, text, text, text, numeric, numeric, timestamptz),
  serramoda.finalizar_carrinho(uuid, jsonb, text) to authenticated;
