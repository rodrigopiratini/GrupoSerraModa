-- =====================================================================
-- SIMULADOR DE 12 MESES DE OPERAÇÃO (usado pelo gerador da demonstração)
-- =====================================================================

-- 8.1 Função temporária que cria um pedido completo
create or replace function serramoda._demo_pedido(p_loj uuid, p_forn uuid, p_idade double precision, p_status text default null)
returns uuid language plpgsql as $$
declare
  v_loj  serramoda.lojistas%rowtype;
  v_forn serramoda.fornecedores%rowtype;
  v_prod record; v_var record;
  v_ped uuid; v_d timestamptz; v_st text; v_forma text; v_prazos text; v_orig text; v_r numeric; v_afil numeric := 0;
begin
  select * into v_loj from serramoda.lojistas where id = p_loj;
  select * into v_forn from serramoda.fornecedores where id = p_forn;
  v_d := now() - make_interval(secs => (p_idade * 86400)::int);

  -- status conforme a idade do pedido
  v_r := random();
  v_st := coalesce(p_status, case
    when p_idade > 25 then case when v_r < 0.04 then 'cancelado' else 'entregue' end
    when p_idade > 10 then case when v_r < 0.65 then 'entregue' else 'enviado' end
    when p_idade > 4  then case when v_r < 0.4 then 'enviado' when v_r < 0.75 then 'em_separacao' else 'confirmado' end
    else case when v_r < 0.55 then 'novo' else 'confirmado' end end);

  -- canal: a participação online cresce de ~35% para ~85% ao longo do ano
  v_orig := case when random() < 0.35 + 0.5 * (1 - least(p_idade, 365) / 365.0) then 'plataforma' else 'presencial' end;

  v_r := random();
  if v_r < 0.33 then v_forma := 'pix'; v_prazos := '0';
  elsif v_r < 0.48 then v_forma := 'cartao'; v_prazos := '0';
  elsif v_r < 0.9 then v_forma := 'boleto'; v_prazos := (array['30/60/90','30/60','28/56/84'])[1 + floor(random() * 3)::int];
  else v_forma := 'cheque'; v_prazos := '30/60/90'; end if;

  if v_loj.afiliado_id is not null then
    select comissao_pct into v_afil from serramoda.afiliados where id = v_loj.afiliado_id;
  end if;

  insert into serramoda.pedidos (lojista_id, fornecedor_id, afiliado_id, origem, status, forma_pagamento, prazos, subtotal,
                                 comissao_shopping_pct, comissao_afiliado_pct, criado_em, atualizado_em,
                                 confirmado_em, enviado_em, entregue_em, cancelado_em, transportadora, codigo_rastreio)
  values (p_loj, p_forn, v_loj.afiliado_id, v_orig, v_st, v_forma, v_prazos, 0, v_forn.comissao_pct, coalesce(v_afil, 0), v_d, v_d,
          case when v_st not in ('novo','cancelado') then v_d + interval '5 hours' end,
          case when v_st in ('enviado','entregue') then v_d + interval '2 days' end,
          case when v_st = 'entregue' then v_d + interval '7 days' end,
          case when v_st = 'cancelado' then v_d + interval '1 day' end,
          case when v_st in ('enviado','entregue') then (array['Correios','Jamef','Braspress','Rodonaves'])[1 + floor(random() * 4)::int] end,
          case when v_st in ('enviado','entregue') then 'BR' || (100000000 + floor(random() * 899999999))::bigint end)
  returning id into v_ped;

  for v_prod in select * from serramoda.produtos where fornecedor_id = p_forn and ativo order by random() limit 2 + floor(random() * 4)::int loop
    for v_var in select * from serramoda.produto_variacoes where produto_id = v_prod.id order by random() limit 1 + floor(random() * 3)::int loop
      insert into serramoda.pedido_itens (pedido_id, produto_id, variacao_id, referencia, nome, cor, tamanho, quantidade, preco_unitario)
      values (v_ped, v_prod.id, v_var.id, v_prod.referencia, v_prod.nome, v_var.cor, v_var.tamanho,
              (array[2,3,4,4,5,6,6,8,10,12])[1 + floor(random() * 10)::int], coalesce(v_prod.preco_promocional, v_prod.preco));
    end loop;
  end loop;

  update serramoda.pedidos set
    subtotal = (select coalesce(sum(total), 0) from serramoda.pedido_itens where pedido_id = v_ped),
    frete = case when v_st not in ('novo','cancelado') then round((15 + random() * 55)::numeric, 0) else 0 end
  where id = v_ped;

  insert into serramoda.pedido_historico (pedido_id, status, observacao, criado_em, criado_por)
  values (v_ped, 'novo', case when v_orig = 'plataforma' then 'Pedido feito pelo app' else 'Venda presencial registrada' end, v_d, null);
  if v_st not in ('novo','cancelado') then
    insert into serramoda.pedido_historico (pedido_id, status, criado_em, criado_por) values (v_ped, 'confirmado', v_d + interval '5 hours', null);
    perform serramoda.gerar_titulos(v_ped);
  end if;
  if v_st in ('em_separacao','enviado','entregue') then
    insert into serramoda.pedido_historico (pedido_id, status, criado_em, criado_por) values (v_ped, 'em_separacao', v_d + interval '1 day', null); end if;
  if v_st in ('enviado','entregue') then
    insert into serramoda.pedido_historico (pedido_id, status, observacao, criado_em, criado_por) values (v_ped, 'enviado', 'Mercadoria despachada', v_d + interval '2 days', null); end if;
  if v_st = 'entregue' then
    insert into serramoda.pedido_historico (pedido_id, status, criado_em, criado_por) values (v_ped, 'entregue', v_d + interval '7 days', null); end if;
  if v_st = 'cancelado' then
    update serramoda.pedidos set motivo_cancelamento = 'Lojista desistiu da compra' where id = v_ped;
    insert into serramoda.pedido_historico (pedido_id, status, observacao, criado_em, criado_por) values (v_ped, 'cancelado', 'Lojista desistiu da compra', v_d + interval '1 day', null); end if;
  return v_ped;
end $$;

-- 8.2 Gera os pedidos
do $$
declare
  v_lojas uuid[]; v_forns uuid[]; v_demo uuid; v_la uuid; i int; v_idade double precision;
begin
  perform setseed(0.27);
  select array_agg(id order by nome_fantasia) into v_lojas from serramoda.lojistas where id::text like 'de3%' and situacao = 'aprovado';
  select array_agg(id order by nome_fantasia) into v_forns from serramoda.fornecedores where id::text like 'de0%';
  select id into v_demo from serramoda.lojistas where cnpj = '90000000000199';
  select id into v_la from serramoda.fornecedores where nome_fantasia = 'Lã & Lume';

  -- ~700 pedidos no ano, com mais volume nos meses recentes (crescimento)
  for i in 1..700 loop
    v_idade := 365 * power(random(), 1.5);
    perform serramoda._demo_pedido(v_lojas[1 + floor(random() * array_length(v_lojas, 1))::int],
                                   v_forns[1 + floor(random() * array_length(v_forns, 1))::int], v_idade);
  end loop;
  -- Histórico da Boutique Demo (a loja do login de demonstração)
  for i in 1..22 loop
    perform serramoda._demo_pedido(v_demo, v_forns[1 + floor(random() * array_length(v_forns, 1))::int], 6 + random() * 300);
  end loop;
  perform serramoda._demo_pedido(v_demo, v_la, 1.5, 'novo');
  perform serramoda._demo_pedido(v_demo, v_forns[3], 6, 'enviado');
  -- Pedidos novos e para enviar na Lã & Lume (o fornecedor do login de demonstração)
  for i in 1..4 loop perform serramoda._demo_pedido(v_lojas[2 + i * 3], v_la, random() * 2, 'novo'); end loop;
  for i in 1..3 loop perform serramoda._demo_pedido(v_lojas[3 + i * 4], v_la, 2 + random() * 3, 'confirmado'); end loop;
end $$;

-- 8.3 Pagamentos: quase tudo que venceu foi pago; sobram alguns atrasos
update serramoda.titulos set status = 'pago', valor_pago = valor,
       pago_em = vencimento + (floor(random() * 6) - 2)::int
 where status = 'aberto' and vencimento < current_date - 1
   and (random() < 0.995 or lojista_id = (select id from serramoda.lojistas where cnpj = '90000000000199'));

-- 8.4 Garantia do shopping: 2 inadimplências em análise e 1 já coberta
with v as (select t.id, row_number() over (order by t.vencimento) n from serramoda.titulos t
            where t.status = 'aberto' and t.vencimento < current_date - 10
              and t.lojista_id <> (select id from serramoda.lojistas where cnpj = '90000000000199') limit 3)
update serramoda.titulos t set status = case when v.n = 3 then 'coberto' else 'inadimplente' end from v where v.id = t.id;
insert into serramoda.inadimplencias (titulo_id, observacao, registrada_em, status, valor_coberto, decisao, decidida_em)
select id, 'Boleto não pago e cliente sem retorno no WhatsApp', now() - interval '3 days',
       case when status = 'coberto' then 'coberta' else 'em_analise' end,
       case when status = 'coberto' then valor end,
       case when status = 'coberto' then 'Garantia acionada — venda registrada no sistema' end,
       case when status = 'coberto' then now() - interval '1 day' end
  from serramoda.titulos where status in ('inadimplente','coberto') and fornecedor_id::text like 'de0%';

-- 8.5 Visitas agendadas ao shopping
insert into serramoda.visitas (lojista_id, afiliado_id, data, pessoas, observacao, status)
select id, afiliado_id, current_date + (row_number() over (order by nome_fantasia))::int * 3, 2, 'Excursão de compras de inverno',
       case when random() < 0.5 then 'confirmada' else 'solicitada' end
  from serramoda.lojistas where id::text like 'de3%' and afiliado_id is not null and situacao = 'aprovado' limit 5;

-- 8.6 Carrinho e favoritos da Boutique Demo
insert into serramoda.favoritos (lojista_id, produto_id)
select (select id from serramoda.lojistas where cnpj = '90000000000199'), id from serramoda.produtos
 where referencia in ('LL-201','GC-005','AV-101','CJ-310','FV-915');

-- 8.7 Cashback dos pedidos entregues (pago por cada marca, regra da migração 009)
insert into serramoda.cashback_movimentos (lojista_id, fornecedor_id, pedido_id, tipo, valor, descricao, criado_em)
select p.lojista_id, p.fornecedor_id, p.id, 'credito', round((p.subtotal - p.desconto) * coalesce(p.cashback_pct, f.cashback_pct) / 100, 2),
       'Cashback do pedido nº ' || p.numero, coalesce(p.entregue_em, p.criado_em)
  from serramoda.pedidos p join serramoda.fornecedores f on f.id = p.fornecedor_id
 where p.status = 'entregue' and p.fornecedor_id::text like 'de0%'
   and round((p.subtotal - p.desconto) * coalesce(p.cashback_pct, f.cashback_pct) / 100, 2) > 0
on conflict do nothing;

-- 8.8 Garantia das vendas em cheque/boleto (regra da migração 010):
--     as que já andaram ficam aprovadas; as novas ficam na fila do shopping
update serramoda.pedidos
   set garantia_status = case when status = 'novo' then 'pendente' else 'aprovada' end,
       garantia_observacao = case when status = 'novo' then null else 'Aprovada pelo shopping' end,
       garantia_decidida_em = case when status = 'novo' then null else coalesce(confirmado_em, criado_em) end
 where fornecedor_id::text like 'de0%' and serramoda.precisa_aprovar_garantia(forma_pagamento) and status <> 'cancelado';

drop function serramoda._demo_pedido(uuid, uuid, double precision, text);
