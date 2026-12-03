-- =====================================================================
-- GRUPO SERRA MODA — 012 GESTÃO COMPLETA: EDITAR PEDIDO E PARCELAS
-- O fornecedor ajusta o pedido direto do quadro (kanban):
--   itens (quantidade, preço, incluir/remover), forma de pagamento, prazos,
--   frete, desconto, observação, transportadora e rastreio.
-- E ajusta o financeiro: vencimento, valor e forma da parcela, estorno de baixa.
-- Regras:
--   • Itens só mudam até "em separação" (depois a mercadoria já saiu).
--   • Valores e pagamento mudam em qualquer etapa, desde que nenhuma parcela
--     esteja paga ou em garantia (aí o ajuste é feito parcela a parcela).
--   • Pedido já confirmado tem as parcelas refeitas automaticamente.
--   • Cheque/boleto: se mudar a forma ou subir o valor, volta para a
--     liberação do shopping (regra da 011).
-- =====================================================================


-- =====================================================================
-- BLOCO 00 — VALOR EM REAIS NO TEXTO DO HISTÓRICO (ex.: R$ 1.234,50)
-- =====================================================================
create or replace function serramoda.brl(p numeric)
returns text language sql immutable as $$
  select 'R$ ' || translate(to_char(coalesce(p, 0), 'FM999G999G990D00'), ',.', '.,')
$$;


-- =====================================================================
-- BLOCO 01 — EDITAR PEDIDO
-- =====================================================================
create or replace function serramoda.editar_pedido(p_pedido uuid, p_dados jsonb)
returns void language plpgsql security definer
set search_path = serramoda, public as $$
declare
  v         serramoda.pedidos%rowtype;
  v_forma   text;
  v_prazos  text;
  v_frete   numeric;
  v_desc    numeric;
  v_sub     numeric;
  v_total   numeric;
  v_itens   boolean := p_dados ? 'itens';
  v_mudou   text[] := '{}';
  v_garant  text;
begin
  select * into v from serramoda.pedidos where id = p_pedido for update;
  if not found then raise exception 'Pedido não encontrado.'; end if;
  if not (serramoda.eh_fornecedor(v.fornecedor_id) or serramoda.eh_admin()) then
    raise exception 'Sem acesso a este pedido.';
  end if;
  if v.status = 'cancelado' then raise exception 'Pedido cancelado não pode ser editado.'; end if;

  v_forma  := coalesce(nullif(p_dados->>'forma_pagamento', ''), v.forma_pagamento);
  if v_forma not in ('pix','cartao','boleto','cheque','deposito','dinheiro','outro') then
    raise exception 'Forma de pagamento inválida.';
  end if;
  v_prazos := regexp_replace(coalesce(nullif(trim(p_dados->>'prazos'), ''), v.prazos), '\s', '', 'g');
  if v_prazos !~ '^\d+(/\d+)*$' then raise exception 'Prazos inválidos. Use o formato 30/60/90 (0 = à vista).'; end if;
  v_frete := coalesce((p_dados->>'frete')::numeric, v.frete);
  v_desc  := coalesce((p_dados->>'desconto')::numeric, v.desconto);
  if v_frete < 0 or v_desc < 0 then raise exception 'Frete e desconto não podem ser negativos.'; end if;

  -- 1.1 Itens (substitui a lista inteira)
  if v_itens then
    if v.status not in ('novo','confirmado','em_separacao') then
      raise exception 'Os itens só podem ser alterados até a separação.';
    end if;
    if jsonb_typeof(p_dados->'itens') <> 'array' or jsonb_array_length(p_dados->'itens') = 0 then
      raise exception 'O pedido precisa ter ao menos um item.';
    end if;

    set local client_min_messages = warning;
    drop table if exists _novos;
    create temp table _novos on commit drop as
    select (e->>'variacao_id')::uuid                            as variacao_id,
           coalesce(p.id, (e->>'produto_id')::uuid)             as produto_id,
           coalesce(nullif(e->>'referencia', ''), p.referencia) as referencia,
           coalesce(nullif(e->>'nome', ''), p.nome)             as nome,
           coalesce(nullif(e->>'cor', ''), vr.cor)              as cor,
           coalesce(nullif(e->>'tamanho', ''), vr.tamanho)      as tamanho,
           (e->>'quantidade')::int                              as quantidade,
           coalesce((e->>'preco_unitario')::numeric, p.preco_promocional, p.preco) as preco_unitario,
           p.fornecedor_id                                      as forn_produto
      from jsonb_array_elements(p_dados->'itens') e
      left join serramoda.produto_variacoes vr on vr.id = (e->>'variacao_id')::uuid
      left join serramoda.produtos p on p.id = vr.produto_id;

    if exists (select 1 from _novos where variacao_id is not null and forn_produto is distinct from v.fornecedor_id) then
      raise exception 'Há itens que não pertencem a esta marca.';
    end if;
    if exists (select 1 from _novos where nome is null or quantidade is null or quantidade <= 0
                                       or preco_unitario is null or preco_unitario < 0) then
      raise exception 'Confira os itens: nome, quantidade (maior que zero) e preço são obrigatórios.';
    end if;

    -- devolve o estoque dos itens antigos e baixa o dos novos
    update serramoda.produto_variacoes pv set estoque = pv.estoque + i.quantidade
      from serramoda.pedido_itens i
     where i.pedido_id = p_pedido and i.variacao_id = pv.id and pv.estoque is not null;
    delete from serramoda.pedido_itens where pedido_id = p_pedido;
    insert into serramoda.pedido_itens (pedido_id, produto_id, variacao_id, referencia, nome, cor, tamanho, quantidade, preco_unitario)
    select p_pedido, produto_id, variacao_id, referencia, nome, cor, tamanho, quantidade, preco_unitario from _novos;
    update serramoda.produto_variacoes pv set estoque = greatest(0, pv.estoque - n.quantidade)
      from (select variacao_id, sum(quantidade) quantidade from _novos where variacao_id is not null group by 1) n
     where n.variacao_id = pv.id and pv.estoque is not null;

    select sum(quantidade * preco_unitario) into v_sub from _novos;
    if v_sub <> v.subtotal then v_mudou := v_mudou || ('itens (produtos ' || serramoda.brl(v.subtotal) || ' → ' || serramoda.brl(v_sub) || ')');
    else v_mudou := v_mudou || 'itens'::text; end if;
  else
    v_sub := v.subtotal;
  end if;

  if v_desc > v_sub then raise exception 'O desconto não pode ser maior que o valor dos produtos.'; end if;
  v_total := v_sub - v_desc + v_frete;

  if v_forma  <> v.forma_pagamento then v_mudou := v_mudou || ('forma ' || v.forma_pagamento || ' → ' || v_forma); end if;
  if v_prazos <> v.prazos          then v_mudou := v_mudou || ('prazos ' || v.prazos || ' → ' || v_prazos); end if;
  if v_frete  <> v.frete           then v_mudou := v_mudou || ('frete ' || serramoda.brl(v.frete) || ' → ' || serramoda.brl(v_frete)); end if;
  if v_desc   <> v.desconto        then v_mudou := v_mudou || ('desconto ' || serramoda.brl(v.desconto) || ' → ' || serramoda.brl(v_desc)); end if;

  -- 1.2 Parcelas: só refaz se nenhuma estiver paga ou em garantia
  if v.status <> 'novo' and (v_itens or v_forma <> v.forma_pagamento or v_prazos <> v.prazos
                             or v_frete <> v.frete or v_desc <> v.desconto)
     and exists (select 1 from serramoda.titulos where pedido_id = p_pedido and status in ('pago','inadimplente','coberto')) then
    raise exception 'Este pedido já tem parcela paga ou em garantia. Ajuste as parcelas no Financeiro.';
  end if;

  -- 1.3 Garantia (cheque/boleto volta para a liberação se mudar forma ou subir o valor)
  v_garant := case
    when not serramoda.precisa_aprovar_garantia(v_forma) then 'nao_se_aplica'
    when v.garantia_status = 'aprovada' and v_forma = v.forma_pagamento and v_total <= v.total then 'aprovada'
    when v.garantia_status = 'pendente' then 'pendente'
    else 'pendente' end;
  if v_garant = 'pendente' and v.garantia_status <> 'pendente' then
    v_mudou := v_mudou || 'volta para a liberação do shopping'::text;
  end if;

  update serramoda.pedidos set
    forma_pagamento       = v_forma,
    prazos                = v_prazos,
    subtotal              = v_sub,
    frete                 = v_frete,
    desconto              = v_desc,
    observacao_fornecedor = case when p_dados ? 'observacao_fornecedor' then nullif(trim(p_dados->>'observacao_fornecedor'), '') else observacao_fornecedor end,
    transportadora        = case when p_dados ? 'transportadora' then nullif(trim(p_dados->>'transportadora'), '') else transportadora end,
    codigo_rastreio       = case when p_dados ? 'codigo_rastreio' then nullif(trim(p_dados->>'codigo_rastreio'), '') else codigo_rastreio end,
    garantia_status       = v_garant,
    garantia_observacao   = case when v_garant = garantia_status then garantia_observacao end,
    garantia_decidida_por = case when v_garant = garantia_status then garantia_decidida_por end,
    garantia_decidida_em  = case when v_garant = garantia_status then garantia_decidida_em end,
    atualizado_em         = now()
  where id = p_pedido;

  if v.status <> 'novo' and (v_itens or v_forma <> v.forma_pagamento or v_prazos <> v.prazos
                             or v_frete <> v.frete or v_desc <> v.desconto) then
    perform serramoda.gerar_titulos(p_pedido);
    v_mudou := v_mudou || 'parcelas refeitas'::text;
  end if;

  if p_dados ? 'transportadora' and coalesce(nullif(trim(p_dados->>'transportadora'), ''), '') <> coalesce(v.transportadora, '')
     or p_dados ? 'codigo_rastreio' and coalesce(nullif(trim(p_dados->>'codigo_rastreio'), ''), '') <> coalesce(v.codigo_rastreio, '') then
    v_mudou := v_mudou || 'dados de envio'::text;
  end if;

  if array_length(v_mudou, 1) > 0 then
    insert into serramoda.pedido_historico (pedido_id, status, observacao)
    values (p_pedido, v.status, 'Pedido ajustado: ' || array_to_string(v_mudou, '; '));
  end if;
end $$;


-- =====================================================================
-- BLOCO 02 — EDITAR PARCELA (vencimento, valor e forma)
-- =====================================================================
create or replace function serramoda.editar_titulo(p_titulo uuid, p_vencimento date default null,
                                                   p_valor numeric default null, p_forma text default null)
returns void language plpgsql security definer
set search_path = serramoda, public as $$
declare
  v serramoda.titulos%rowtype;
begin
  select * into v from serramoda.titulos where id = p_titulo for update;
  if not found then raise exception 'Parcela não encontrada.'; end if;
  if not (serramoda.eh_fornecedor(v.fornecedor_id) or serramoda.eh_admin()) then raise exception 'Sem acesso a esta parcela.'; end if;
  if v.status <> 'aberto' then raise exception 'Só parcelas em aberto podem ser alteradas. Se já foi paga, estorne a baixa primeiro.'; end if;
  if p_valor is not null and p_valor <= 0 then raise exception 'O valor precisa ser maior que zero.'; end if;
  if p_forma is not null and p_forma not in ('pix','cartao','boleto','cheque','deposito','dinheiro','outro') then
    raise exception 'Forma de pagamento inválida.';
  end if;

  update serramoda.titulos
     set vencimento = coalesce(p_vencimento, vencimento),
         valor      = coalesce(p_valor, valor),
         forma      = coalesce(p_forma, forma),
         atualizado_em = now()
   where id = p_titulo;

  insert into serramoda.pedido_historico (pedido_id, status, observacao)
  select v.pedido_id, p.status,
         'Parcela ' || v.parcela || '/' || v.total_parcelas || ' ajustada'
         || case when p_vencimento is not null and p_vencimento <> v.vencimento then ': vence ' || to_char(p_vencimento, 'DD/MM/YYYY') else '' end
         || case when p_valor is not null and p_valor <> v.valor then ' • valor ' || serramoda.brl(p_valor) else '' end
    from serramoda.pedidos p where p.id = v.pedido_id;
end $$;


-- =====================================================================
-- BLOCO 03 — ESTORNAR BAIXA (parcela marcada como paga por engano)
-- =====================================================================
create or replace function serramoda.estornar_baixa(p_titulo uuid)
returns void language plpgsql security definer
set search_path = serramoda, public as $$
declare
  v serramoda.titulos%rowtype;
begin
  select * into v from serramoda.titulos where id = p_titulo for update;
  if not found then raise exception 'Parcela não encontrada.'; end if;
  if not (serramoda.eh_fornecedor(v.fornecedor_id) or serramoda.eh_admin()) then raise exception 'Sem acesso a esta parcela.'; end if;
  if v.status <> 'pago' then raise exception 'Só parcelas pagas podem ter a baixa estornada.'; end if;
  if exists (select 1 from serramoda.inadimplencias where titulo_id = p_titulo and status = 'recuperada') and not serramoda.eh_admin() then
    raise exception 'Esta parcela foi recuperada pela garantia do shopping; só o shopping pode estornar.';
  end if;

  update serramoda.titulos set status = 'aberto', pago_em = null, valor_pago = null, atualizado_em = now() where id = p_titulo;

  insert into serramoda.pedido_historico (pedido_id, status, observacao)
  select v.pedido_id, p.status, 'Baixa da parcela ' || v.parcela || '/' || v.total_parcelas || ' estornada'
    from serramoda.pedidos p where p.id = v.pedido_id;
end $$;


-- =====================================================================
-- BLOCO 04 — PERMISSÕES
-- =====================================================================
revoke execute on function serramoda.editar_pedido(uuid, jsonb),
  serramoda.editar_titulo(uuid, date, numeric, text),
  serramoda.estornar_baixa(uuid) from public, anon;
grant execute on function serramoda.editar_pedido(uuid, jsonb),
  serramoda.editar_titulo(uuid, date, numeric, text),
  serramoda.estornar_baixa(uuid) to authenticated;
