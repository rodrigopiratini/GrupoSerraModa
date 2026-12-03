-- =====================================================================
-- GRUPO SERRA MODA — 011 CHEQUE/BOLETO: O SHOPPING LIBERA ANTES DO FORNECEDOR
-- Ajuste da regra da 010 (pedido do usuário em 03/12/2026):
--   1. Pedido em cheque ou boleto fica TRAVADO até o shopping liberar:
--      o fornecedor não consegue confirmar, separar, enviar nem entregar.
--      (Cancelar continua possível: lojista desiste / fornecedor recusa.)
--   2. Shopping APROVA  -> pedido liberado e com garantia.
--      Shopping RECUSA  -> pedido CANCELADO automaticamente (estoque volta,
--                          cashback usado volta) e o lojista vê o motivo.
--   3. Venda no balcão em cheque/boleto também espera: entra como
--      "aguardando liberação", sem parcelas. Quando o shopping aprova, ela
--      é confirmada sozinha (parcelas contadas a partir do dia da venda) e
--      o fornecedor só marca a entrega.
-- =====================================================================


-- =====================================================================
-- BLOCO 01 — TRAVA: PEDIDO AGUARDANDO O SHOPPING NÃO ANDA
-- =====================================================================
create or replace function serramoda.travar_pedido_sem_liberacao()
returns trigger language plpgsql as $$
begin
  if old.garantia_status = 'pendente' and new.garantia_status = 'pendente'
     and new.status is distinct from old.status and new.status <> 'cancelado' then
    raise exception 'Este pedido é em % e aguarda a liberação do shopping. Assim que o shopping aprovar, ele é liberado para você.',
      case old.forma_pagamento when 'cheque' then 'cheque' else 'boleto' end;
  end if;
  return new;
end $$;

drop trigger if exists t_travar_sem_liberacao on serramoda.pedidos;
create trigger t_travar_sem_liberacao before update of status on serramoda.pedidos
  for each row execute function serramoda.travar_pedido_sem_liberacao();


-- =====================================================================
-- BLOCO 02 — O SHOPPING LIBERA (APROVA) OU RECUSA (CANCELA) O PEDIDO
-- =====================================================================
create or replace function serramoda.decidir_garantia_venda(p_pedido uuid, p_decisao text,
                                                            p_observacao text default null)
returns void language plpgsql security definer
set search_path = serramoda, public as $$
declare
  v     serramoda.pedidos%rowtype;
  v_obs text := nullif(trim(coalesce(p_observacao, '')), '');
begin
  if not serramoda.eh_admin() then raise exception 'Somente o shopping pode liberar a venda.'; end if;
  if p_decisao not in ('aprovada','recusada') then raise exception 'Decisão inválida.'; end if;

  select * into v from serramoda.pedidos where id = p_pedido for update;
  if not found then raise exception 'Pedido não encontrado.'; end if;
  if v.garantia_status <> 'pendente' then
    raise exception 'Este pedido não está aguardando liberação do shopping.';
  end if;
  if v.status = 'cancelado' then raise exception 'Este pedido já foi cancelado.'; end if;

  update serramoda.pedidos
     set garantia_status       = p_decisao,
         garantia_observacao   = v_obs,
         garantia_decidida_por = auth.uid(),
         garantia_decidida_em  = now()
   where id = p_pedido;

  if p_decisao = 'aprovada' then
    insert into serramoda.pedido_historico (pedido_id, status, observacao)
    values (p_pedido, v.status, 'Liberado pelo shopping (com garantia)' || coalesce(': ' || v_obs, ''));
    -- Venda no balcão: já foi feita, então é confirmada na hora (parcelas a partir do dia da venda)
    if v.origem = 'presencial' and v.status = 'novo' then
      perform serramoda.atualizar_pedido(p_pedido, 'confirmado', 'Venda no balcão confirmada após a liberação',
                                         null, null, null, null, v.criado_em);
    end if;
  else
    perform serramoda.atualizar_pedido(p_pedido, 'cancelado',
      'Pagamento em ' || case v.forma_pagamento when 'cheque' then 'cheque' else 'boleto' end
      || ' não liberado pelo shopping' || coalesce(': ' || v_obs, '') || '. Refaça o pedido com Pix ou cartão.');
  end if;
end $$;


-- =====================================================================
-- BLOCO 03 — VENDA NO BALCÃO EM CHEQUE/BOLETO ESPERA A LIBERAÇÃO
-- =====================================================================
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
  v_aguarda  boolean := serramoda.precisa_aprovar_garantia(p_forma);  -- cheque/boleto: espera o shopping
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
          case when v_aguarda then 'novo' when p_entregue then 'entregue' else 'confirmado' end,
          p_forma, p_prazos, v_subtotal, v_forn.comissao_pct, v_afil_pct, v_excede,
          p_observacao, auth.uid(), v_quando,
          case when v_aguarda then null else v_quando end,
          case when p_entregue and not v_aguarda then v_quando end)
  returning id into v_pedido;

  insert into serramoda.pedido_itens (pedido_id, produto_id, variacao_id, referencia, nome,
                                      cor, tamanho, quantidade, preco_unitario)
  select v_pedido, produto_id, variacao_id, referencia, nome, cor, tamanho, quantidade, preco_unitario
    from _itens;

  update serramoda.produto_variacoes pv
     set estoque = greatest(0, pv.estoque - i.quantidade)
    from _itens i
   where i.variacao_id = pv.id and pv.estoque is not null;

  -- Cheque/boleto: a venda fica aguardando a liberação do shopping (sem parcelas ainda)
  if v_aguarda then
    insert into serramoda.pedido_historico (pedido_id, status, observacao, criado_em)
    values (v_pedido, 'novo', 'Venda no balcão registrada — aguardando liberação do shopping (cheque/boleto)'
            || case when p_afiliado is not null then ' (lojista acompanhado por guia)' else '' end, v_quando);
    return v_pedido;
  end if;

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
revoke execute on function serramoda.decidir_garantia_venda(uuid, text, text),
  serramoda.registrar_venda_presencial(uuid, uuid, jsonb, text, text, text, boolean, date, uuid) from public, anon;
grant execute on function serramoda.decidir_garantia_venda(uuid, text, text),
  serramoda.registrar_venda_presencial(uuid, uuid, jsonb, text, text, text, boolean, date, uuid) to authenticated;
