-- =====================================================================
-- GRUPO SERRA MODA — 008 KANBAN COM DATA, BALCÃO ENTREGUE E GUIA PRESENCIAL
-- 1. Cada movimentação do pedido pode ter a data em que aconteceu.
-- 2. Venda no balcão já nasce "entregue" (ou "confirmada", se for despachar).
-- 3. Guia/afiliado que acompanha o lojista na loja física: comissão presencial
--    própria (padrão 10%, como hoje), separada da comissão pelo app.
-- =====================================================================


-- =====================================================================
-- BLOCO 01 — COMISSÃO PRESENCIAL DO AFILIADO
-- =====================================================================
alter table serramoda.afiliados add column if not exists comissao_presencial_pct numeric(5,2) not null default 10
  check (comissao_presencial_pct between 0 and 100);

-- Lista de afiliados ativos para o fornecedor escolher no balcão
create or replace function serramoda.listar_afiliados()
returns table (id uuid, nome text, codigo text, comissao_pct numeric, comissao_presencial_pct numeric)
language plpgsql stable security definer set search_path = serramoda, public as $$
begin
  if not (serramoda.eh_admin() or exists (select 1 from serramoda.membros m
                                           where m.user_id = auth.uid() and m.fornecedor_id is not null)) then
    raise exception 'Sem acesso.';
  end if;
  return query select a.id, a.nome, a.codigo, a.comissao_pct, a.comissao_presencial_pct
                 from serramoda.afiliados a where a.situacao = 'ativo' order by a.nome;
end $$;


-- =====================================================================
-- BLOCO 02 — ANDAMENTO DO PEDIDO COM DATA DA MOVIMENTAÇÃO
-- p_data: quando a movimentação aconteceu (vazio = agora).
-- =====================================================================
drop function if exists serramoda.atualizar_pedido(uuid, text, text, text, text, numeric, numeric);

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
  end if;

  if p_status <> v.status or p_observacao is not null then
    insert into serramoda.pedido_historico (pedido_id, status, observacao, criado_em)
    values (p_pedido, p_status, p_observacao, v_quando);
  end if;
end $$;


-- =====================================================================
-- BLOCO 03 — VENDA NO BALCÃO: ENTREGUE NA HORA, DATA E GUIA PRESENCIAL
-- p_entregue: true = cliente levou a mercadoria (status "entregue");
--             false = será despachada depois (status "confirmado").
-- p_data:     dia da venda (vazio = hoje). As parcelas vencem a partir dele.
-- p_afiliado: guia que acompanhou o lojista na loja (usa a comissão presencial).
--             Sem guia presente, vale o afiliado vinculado ao lojista (comissão do app).
-- =====================================================================
drop function if exists serramoda.registrar_venda_presencial(uuid, uuid, jsonb, text, text, text);

create or replace function serramoda.registrar_venda_presencial(p_fornecedor uuid, p_lojista uuid,
                                                                p_itens jsonb, p_forma text,
                                                                p_prazos text default '0',
                                                                p_observacao text default null,
                                                                p_entregue boolean default true,
                                                                p_data date default null,
                                                                p_afiliado uuid default null)
returns uuid language plpgsql security definer
set search_path = serramoda, public as $$
declare
  v_loj      serramoda.lojistas%rowtype;
  v_forn     serramoda.fornecedores%rowtype;
  v_pedido   uuid;
  v_subtotal numeric;
  v_afil     uuid;
  v_afil_pct numeric := 0;
  v_excede   boolean := false;
  v_quando   timestamptz;
  v_hoje     date := (now() at time zone 'America/Sao_Paulo')::date;
begin
  if not (serramoda.eh_fornecedor(p_fornecedor) or serramoda.eh_admin()) then
    raise exception 'Sem acesso a este fornecedor.';
  end if;
  select * into v_forn from serramoda.fornecedores where id = p_fornecedor;
  select * into v_loj  from serramoda.lojistas where id = p_lojista;
  if not found then raise exception 'Lojista não encontrado.'; end if;
  if v_loj.situacao = 'recusado' then raise exception 'Este lojista foi recusado pelo shopping.'; end if;
  if p_forma not in ('pix','cartao','boleto','cheque','deposito','dinheiro','outro') then
    raise exception 'Forma de pagamento inválida.';
  end if;
  if p_data is not null and p_data > v_hoje then raise exception 'A data da venda não pode ser no futuro.'; end if;
  if p_data is not null and p_data < v_hoje - 60 then raise exception 'A data da venda pode ser de no máximo 60 dias atrás.'; end if;
  v_quando := case when p_data is null or p_data = v_hoje then now()
                   else (p_data + time '12:00') at time zone 'America/Sao_Paulo' end;
  p_prazos := regexp_replace(coalesce(nullif(trim(p_prazos), ''), '0'), '\s', '', 'g');
  if p_prazos !~ '^\d+(/\d+)*$' then raise exception 'Prazos inválidos. Use o formato 30/60/90.'; end if;
  if jsonb_typeof(p_itens) <> 'array' or jsonb_array_length(p_itens) = 0 then
    raise exception 'Informe os itens da venda.';
  end if;

  -- Itens: com variação do catálogo ou digitados livremente
  set local client_min_messages = warning;
  drop table if exists _itens;
  create temp table _itens on commit drop as
  select (e->>'variacao_id')::uuid               as variacao_id,
         p.id                                    as produto_id,
         coalesce(p.referencia, e->>'referencia') as referencia,
         coalesce(p.nome, e->>'nome')            as nome,
         coalesce(v.cor, e->>'cor')              as cor,
         coalesce(v.tamanho, e->>'tamanho')      as tamanho,
         (e->>'quantidade')::int                 as quantidade,
         coalesce((e->>'preco_unitario')::numeric, p.preco_promocional, p.preco) as preco_unitario,
         p.fornecedor_id                         as forn_produto
    from jsonb_array_elements(p_itens) e
    left join serramoda.produto_variacoes v on v.id = (e->>'variacao_id')::uuid
    left join serramoda.produtos p on p.id = v.produto_id;

  if exists (select 1 from _itens where variacao_id is not null and forn_produto is distinct from p_fornecedor) then
    raise exception 'Há itens que não pertencem a este fornecedor.';
  end if;
  if exists (select 1 from _itens where nome is null or quantidade is null or quantidade <= 0
                                     or preco_unitario is null or preco_unitario < 0) then
    raise exception 'Confira os itens: nome, quantidade e preço são obrigatórios.';
  end if;

  select sum(quantidade * preco_unitario) into v_subtotal from _itens;

  if serramoda.eh_a_prazo(p_prazos) then
    v_excede := serramoda.tem_pendencia(p_lojista)
             or v_loj.situacao <> 'aprovado'
             or serramoda.credito_disponivel(p_lojista) < v_subtotal;
  end if;

  -- Comissão do afiliado: guia presente na loja (presencial) ou afiliado vinculado (app)
  if p_afiliado is not null then
    select id, comissao_presencial_pct into v_afil, v_afil_pct from serramoda.afiliados
     where id = p_afiliado and situacao = 'ativo';
    if v_afil is null then raise exception 'Afiliado não encontrado ou inativo.'; end if;
  elsif v_loj.afiliado_id is not null then
    select id, comissao_pct into v_afil, v_afil_pct from serramoda.afiliados
     where id = v_loj.afiliado_id and situacao = 'ativo';
  end if;
  v_afil_pct := coalesce(v_afil_pct, 0);

  insert into serramoda.pedidos (lojista_id, fornecedor_id, afiliado_id, origem, status,
                                 forma_pagamento, prazos, subtotal,
                                 comissao_shopping_pct, comissao_afiliado_pct, excede_credito,
                                 observacao_fornecedor, criado_por, criado_em, confirmado_em, entregue_em)
  values (p_lojista, p_fornecedor, case when v_afil_pct > 0 then v_afil end, 'presencial',
          case when p_entregue then 'entregue' else 'confirmado' end,
          p_forma, p_prazos, v_subtotal, v_forn.comissao_pct, v_afil_pct, v_excede,
          p_observacao, auth.uid(), v_quando, v_quando, case when p_entregue then v_quando end)
  returning id into v_pedido;

  insert into serramoda.pedido_itens (pedido_id, produto_id, variacao_id, referencia, nome,
                                      cor, tamanho, quantidade, preco_unitario)
  select v_pedido, produto_id, variacao_id, referencia, nome, cor, tamanho, quantidade, preco_unitario
    from _itens;

  update serramoda.produto_variacoes pv
     set estoque = greatest(0, pv.estoque - i.quantidade)
    from _itens i
   where i.variacao_id = pv.id and pv.estoque is not null;

  insert into serramoda.pedido_historico (pedido_id, status, observacao, criado_em)
  values (v_pedido, 'confirmado', 'Venda no balcão registrada pelo fornecedor'
          || case when p_afiliado is not null then ' (lojista acompanhado por guia)' else '' end, v_quando);
  if p_entregue then
    insert into serramoda.pedido_historico (pedido_id, status, observacao, criado_em)
    values (v_pedido, 'entregue', 'Mercadoria entregue no balcão', v_quando + interval '1 second');
  end if;

  perform serramoda.gerar_titulos(v_pedido);
  return v_pedido;
end $$;


-- =====================================================================
-- BLOCO 04 — PERMISSÕES
-- =====================================================================
revoke execute on function serramoda.listar_afiliados(),
  serramoda.atualizar_pedido(uuid, text, text, text, text, numeric, numeric, timestamptz),
  serramoda.registrar_venda_presencial(uuid, uuid, jsonb, text, text, text, boolean, date, uuid)
  from public, anon;
grant execute on function serramoda.listar_afiliados(),
  serramoda.atualizar_pedido(uuid, text, text, text, text, numeric, numeric, timestamptz),
  serramoda.registrar_venda_presencial(uuid, uuid, jsonb, text, text, text, boolean, date, uuid)
  to authenticated;
