-- =====================================================================
-- GRUPO SERRA MODA — 013 FORMAS DE PAGAMENTO ABERTAS, NOVA REGRA DE
-- LIBERAÇÃO E CONFIGURAÇÕES POR CLIENTE
-- • Formas de pagamento viram um cadastro: o shopping cria qualquer forma
--   (ex.: "Cartão BNDES", "Duplicata", "Crediário") e define a regra de cada uma:
--     aprovacao = 'nunca'         → nunca passa pelo shopping
--                 'acima_limite'  → só passa se estourar o limite pré-aprovado
--                 'sempre'        → toda venda passa pelo shopping
--     garantia  = a venda tem (ou não) a garantia do shopping
--   O fornecedor também cria formas próprias (só valem para a marca dele,
--   sem garantia do shopping) direto na tela de venda.
-- • NOVA REGRA: CHEQUE sempre vai para a liberação do shopping. BOLETO não
--   precisa, desde que caiba no limite pré-aprovado do lojista (e ele não
--   tenha atraso). Boleto acima do limite vai para a liberação.
-- • Configurações da marca para cada cliente: desconto padrão, cashback
--   próprio, só à vista, bloqueio e observação.
-- • Configurações do shopping no lojista: suspender compras a prazo e
--   observação interna.
-- =====================================================================


-- =====================================================================
-- BLOCO 01 — CADASTRO DE FORMAS DE PAGAMENTO
-- =====================================================================
create table if not exists serramoda.formas_pagamento (
  codigo         text primary key check (codigo ~ '^[a-z0-9_]{2,40}$'),
  nome           text not null,
  descricao      text,
  aprovacao      text not null default 'nunca' check (aprovacao in ('nunca','acima_limite','sempre')),
  garantia       boolean not null default false,
  fornecedor_id  uuid references serramoda.fornecedores(id) on delete cascade,  -- vazio = do shopping (vale para todos)
  ativo          boolean not null default true,
  ordem          integer not null default 100,
  criado_em      timestamptz not null default now()
);

insert into serramoda.formas_pagamento (codigo, nome, aprovacao, garantia, ordem) values
  ('pix',      'Pix',      'nunca',        false, 1),
  ('cartao',   'Cartão',   'nunca',        false, 2),
  ('boleto',   'Boleto',   'acima_limite', true,  3),
  ('cheque',   'Cheque',   'sempre',       true,  4),
  ('deposito', 'Depósito', 'nunca',        false, 5),
  ('dinheiro', 'Dinheiro', 'nunca',        false, 6),
  ('outro',    'Outro',    'nunca',        false, 99)
on conflict (codigo) do update set aprovacao = excluded.aprovacao, garantia = excluded.garantia;

alter table serramoda.formas_pagamento enable row level security;
drop policy if exists sm_formas_ler on serramoda.formas_pagamento;
create policy sm_formas_ler on serramoda.formas_pagamento for select to authenticated using (true);
grant select on serramoda.formas_pagamento to authenticated;

-- As formas usadas em condições, pedidos e parcelas passam a vir do cadastro
alter table serramoda.condicoes_pagamento drop constraint if exists condicoes_pagamento_forma_check;
alter table serramoda.condicoes_pagamento drop constraint if exists condicoes_pagamento_forma_fk;
alter table serramoda.condicoes_pagamento add constraint condicoes_pagamento_forma_fk
  foreign key (forma) references serramoda.formas_pagamento(codigo) on update cascade;
alter table serramoda.pedidos drop constraint if exists pedidos_forma_fk;
alter table serramoda.pedidos add constraint pedidos_forma_fk
  foreign key (forma_pagamento) references serramoda.formas_pagamento(codigo) on update cascade;
alter table serramoda.titulos drop constraint if exists titulos_forma_fk;
alter table serramoda.titulos add constraint titulos_forma_fk
  foreign key (forma) references serramoda.formas_pagamento(codigo) on update cascade;

-- A forma pode ser usada por esta marca? (do shopping ou dela própria, e ativa)
create or replace function serramoda.forma_disponivel(p_forma text, p_fornecedor uuid)
returns boolean language sql stable security definer set search_path = serramoda, public as $$
  select exists (select 1 from serramoda.formas_pagamento
                  where codigo = p_forma and ativo
                    and (fornecedor_id is null or fornecedor_id = p_fornecedor))
$$;

-- Criar ou alterar uma forma de pagamento (shopping: qualquer uma; marca: as dela, sem garantia)
create or replace function serramoda.salvar_forma_pagamento(p_dados jsonb)
returns text language plpgsql security definer set search_path = serramoda, public as $$
declare
  v_admin  boolean := serramoda.eh_admin();
  v_cod    text    := nullif(trim(p_dados->>'codigo'), '');
  v_nome   text    := nullif(trim(p_dados->>'nome'), '');
  v_forn   uuid    := nullif(p_dados->>'fornecedor_id', '')::uuid;
  v_atual  serramoda.formas_pagamento%rowtype;
  v_base   text;
  v_n      integer := 1;
begin
  if v_cod is not null then
    select * into v_atual from serramoda.formas_pagamento where codigo = v_cod for update;
    if not found then raise exception 'Forma de pagamento não encontrada.'; end if;
    if not (v_admin or (v_atual.fornecedor_id is not null and serramoda.eh_fornecedor(v_atual.fornecedor_id))) then
      raise exception 'Só o shopping altera esta forma de pagamento.';
    end if;
    update serramoda.formas_pagamento set
      nome      = coalesce(v_nome, nome),
      descricao = case when p_dados ? 'descricao' then nullif(trim(p_dados->>'descricao'), '') else descricao end,
      aprovacao = case when v_admin and p_dados ? 'aprovacao' then p_dados->>'aprovacao' else aprovacao end,
      garantia  = case when v_admin and p_dados ? 'garantia' then (p_dados->>'garantia')::boolean else garantia end,
      ativo     = case when p_dados ? 'ativo' then (p_dados->>'ativo')::boolean else ativo end,
      ordem     = case when v_admin and p_dados ? 'ordem' then (p_dados->>'ordem')::int else ordem end
    where codigo = v_cod;
    return v_cod;
  end if;

  if v_nome is null then raise exception 'Informe o nome da forma de pagamento.'; end if;
  if v_admin then
    v_forn := v_forn;                                   -- shopping pode criar global (vazio) ou para uma marca
  elsif v_forn is null or not serramoda.eh_fornecedor(v_forn) then
    raise exception 'Sem acesso para criar forma de pagamento.';
  end if;
  if exists (select 1 from serramoda.formas_pagamento
              where lower(nome) = lower(v_nome) and ativo and (fornecedor_id is null or fornecedor_id = v_forn)) then
    select codigo into v_cod from serramoda.formas_pagamento
     where lower(nome) = lower(v_nome) and ativo and (fornecedor_id is null or fornecedor_id = v_forn) limit 1;
    return v_cod;                                       -- já existe: reaproveita
  end if;

  v_base := trim(both '_' from regexp_replace(
              translate(lower(v_nome), 'áàâãäéèêëíìîïóòôõöúùûüç', 'aaaaaeeeeiiiiooooouuuuc'), '[^a-z0-9]+', '_', 'g'));
  v_base := left(coalesce(nullif(v_base, ''), 'forma'), 30);
  if length(v_base) < 2 then v_base := 'forma_' || v_base; end if;
  v_cod := v_base;
  while exists (select 1 from serramoda.formas_pagamento where codigo = v_cod) loop
    v_n := v_n + 1; v_cod := v_base || '_' || v_n;
  end loop;

  insert into serramoda.formas_pagamento (codigo, nome, descricao, aprovacao, garantia, fornecedor_id, ordem)
  values (v_cod, v_nome, nullif(trim(p_dados->>'descricao'), ''),
          case when v_admin then coalesce(nullif(p_dados->>'aprovacao', ''), 'nunca') else 'nunca' end,
          case when v_admin then coalesce((p_dados->>'garantia')::boolean, false) else false end,
          v_forn, 50);
  return v_cod;
end $$;


-- =====================================================================
-- BLOCO 02 — CONFIGURAÇÕES DO SHOPPING NO LOJISTA
-- =====================================================================
alter table serramoda.lojistas
  add column if not exists bloqueio_prazo     boolean not null default false,  -- compras a prazo suspensas
  add column if not exists observacao_interna text;                            -- só o shopping vê

-- O lojista não altera essas configurações (só o shopping)
create or replace function serramoda.proteger_campos()
returns trigger language plpgsql as $$
begin
  if serramoda.eh_admin() or current_user not in ('authenticated','anon') then
    return new;
  end if;
  if tg_table_name = 'fornecedores' then
    new.comissao_pct := old.comissao_pct;
    new.situacao     := old.situacao;
    new.plano        := old.plano;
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
-- BLOCO 03 — CONFIGURAÇÕES DA MARCA PARA CADA CLIENTE
-- =====================================================================
create table if not exists serramoda.cliente_condicoes (
  fornecedor_id  uuid not null references serramoda.fornecedores(id) on delete cascade,
  lojista_id     uuid not null references serramoda.lojistas(id) on delete cascade,
  desconto_pct   numeric(5,2) not null default 0 check (desconto_pct between 0 and 50),
  cashback_pct   numeric(4,2) check (cashback_pct between 0 and 10),   -- vazio = o % da marca
  so_a_vista     boolean not null default false,
  bloqueado      boolean not null default false,
  observacao     text,
  atualizado_em  timestamptz not null default now(),
  primary key (fornecedor_id, lojista_id)
);
alter table serramoda.cliente_condicoes enable row level security;
drop policy if exists sm_clicond_ler on serramoda.cliente_condicoes;
create policy sm_clicond_ler on serramoda.cliente_condicoes for select to authenticated
  using (serramoda.eh_fornecedor(fornecedor_id) or serramoda.eh_admin() or serramoda.eh_lojista(lojista_id));
drop policy if exists sm_clicond_gravar on serramoda.cliente_condicoes;
create policy sm_clicond_gravar on serramoda.cliente_condicoes for all to authenticated
  using (serramoda.eh_fornecedor(fornecedor_id) or serramoda.eh_admin())
  with check (serramoda.eh_fornecedor(fornecedor_id) or serramoda.eh_admin());
grant select, insert, update, delete on serramoda.cliente_condicoes to authenticated;
drop trigger if exists t_tocar on serramoda.cliente_condicoes;
create trigger t_tocar before update on serramoda.cliente_condicoes
  for each row execute function serramoda.tocar_atualizado();

-- Cashback do pedido: o % especial do cliente, se houver; senão o da marca
create or replace function serramoda.pedido_cashback_pct()
returns trigger language plpgsql security definer set search_path = serramoda, public as $$
begin
  if new.cashback_pct is null then
    select cc.cashback_pct into new.cashback_pct from serramoda.cliente_condicoes cc
     where cc.fornecedor_id = new.fornecedor_id and cc.lojista_id = new.lojista_id;
  end if;
  if new.cashback_pct is null then
    select cashback_pct into new.cashback_pct from serramoda.fornecedores where id = new.fornecedor_id;
  end if;
  return new;
end $$;


-- =====================================================================
-- BLOCO 04 — A VENDA PRECISA DA LIBERAÇÃO DO SHOPPING?
-- Resultado: 'nao_se_aplica' (forma sem garantia), 'aprovada' (garantida
-- automaticamente) ou 'pendente' (vai para "Liberar vendas").
-- p_pedido: ao editar um pedido, desconta o que ele mesmo já usa do limite.
-- =====================================================================
create or replace function serramoda.garantia_necessaria(p_lojista uuid, p_forma text, p_prazos text,
                                                         p_total numeric, p_pedido uuid default null)
returns text language plpgsql stable security definer set search_path = serramoda, public as $$
declare
  f        serramoda.formas_pagamento%rowtype;
  l        serramoda.lojistas%rowtype;
  v_proprio numeric := 0;
begin
  select * into f from serramoda.formas_pagamento where codigo = p_forma;
  if not found or not f.garantia then return 'nao_se_aplica'; end if;
  if f.aprovacao = 'sempre' then return 'pendente'; end if;
  if f.aprovacao = 'nunca'  then return 'aprovada'; end if;

  -- 'acima_limite' (ex.: boleto)
  select * into l from serramoda.lojistas where id = p_lojista;
  if l.situacao is distinct from 'aprovado' or l.bloqueio_prazo or serramoda.tem_pendencia(p_lojista) then
    return 'pendente';
  end if;
  if not serramoda.eh_a_prazo(p_prazos) then return 'aprovada'; end if;
  if p_pedido is not null then
    v_proprio := coalesce((select sum(valor) from serramoda.titulos
                            where pedido_id = p_pedido and a_prazo and status in ('aberto','inadimplente','coberto')), 0)
               + coalesce((select total from serramoda.pedidos
                            where id = p_pedido and status = 'novo' and serramoda.eh_a_prazo(prazos)), 0);
  end if;
  return case when coalesce(p_total, 0) <= l.limite_credito - (serramoda.credito_usado(p_lojista) - v_proprio)
              then 'aprovada' else 'pendente' end;
end $$;

-- Mantida por compatibilidade: a forma PODE precisar de liberação?
create or replace function serramoda.precisa_aprovar_garantia(p_forma text)
returns boolean language sql stable security definer set search_path = serramoda, public as $$
  select exists (select 1 from serramoda.formas_pagamento
                  where codigo = p_forma and garantia and aprovacao <> 'nunca')
$$;

-- Todo pedido novo já nasce com a situação certa
create or replace function serramoda.pedido_garantia_inicial()
returns trigger language plpgsql security definer set search_path = serramoda, public as $$
begin
  new.garantia_status := serramoda.garantia_necessaria(new.lojista_id, new.forma_pagamento, new.prazos,
                                                       new.subtotal - new.desconto + new.frete);
  new.garantia_observacao   := case when new.garantia_status = 'aprovada' then 'Automática: dentro do limite pré-aprovado' end;
  new.garantia_decidida_por := null;
  new.garantia_decidida_em  := case when new.garantia_status = 'aprovada' then now() end;
  return new;
end $$;



-- =====================================================================
-- BLOCO 05 — FECHAR O CARRINHO (configurações do cliente e nova regra)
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
  v_cc         serramoda.cliente_condicoes%rowtype;
  v_fp         serramoda.formas_pagamento%rowtype;
  v_desc       numeric;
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

    -- Configurações da marca para este cliente
    select * into v_cc from serramoda.cliente_condicoes where fornecedor_id = v_forn.id and lojista_id = p_lojista;
    if v_cc.bloqueado then
      raise exception '% não está atendendo pedidos da sua loja pelo app no momento. Fale com a marca.', v_forn.nome_fantasia;
    end if;
    select * into v_fp from serramoda.formas_pagamento where codigo = v_cond.forma;
    if not v_fp.ativo then raise exception 'A forma de pagamento escolhida para % não está mais disponível.', v_forn.nome_fantasia; end if;

    -- Compra a prazo: sem pendência e dentro do limite. Acima do limite, só nas
    -- formas que passam pela liberação do shopping (ex.: boleto, cheque).
    if serramoda.eh_a_prazo(v_cond.prazos) then
      if coalesce(v_cc.so_a_vista, false) then
        raise exception 'Com % sua loja compra só à vista. Escolha uma condição à vista.', v_forn.nome_fantasia;
      end if;
      if v_loj.bloqueio_prazo then
        raise exception 'As compras a prazo da sua loja estão suspensas pelo shopping. Use uma forma à vista.';
      end if;
      if serramoda.tem_pendencia(p_lojista) then
        raise exception 'Compra a prazo bloqueada: existe título em inadimplência. Use Pix ou cartão.';
      end if;
      v_disp := serramoda.credito_disponivel(p_lojista);
      if v_disp < v_forn.subtotal and not (v_fp.garantia and v_fp.aprovacao <> 'nunca') then
        raise exception 'Limite de crédito insuficiente para comprar a prazo de % (disponível: R$ %).',
          v_forn.nome_fantasia, replace(to_char(v_disp, 'FM9999999990.00'), '.', ',');
      end if;
    end if;
    v_desc := round(v_forn.subtotal * coalesce(v_cc.desconto_pct, 0) / 100, 2);

    insert into serramoda.pedidos (grupo_id, lojista_id, fornecedor_id, afiliado_id, origem,
                                   forma_pagamento, prazos, subtotal,
                                   comissao_shopping_pct, comissao_afiliado_pct,
                                   observacao_lojista, criado_por)
    values (v_grupo, p_lojista, v_forn.id, case when v_afil_pct > 0 then v_loj.afiliado_id end, 'plataforma',
            v_cond.forma, regexp_replace(v_cond.prazos, '\s', '', 'g'), v_forn.subtotal,
            v_forn.comissao_pct, v_afil_pct, p_observacao, auth.uid())
    returning id into v_pedido;

    -- Desconto especial do cliente nesta marca
    if v_desc > 0 then
      update serramoda.pedidos set desconto = v_desc where id = v_pedido;
      v_total := v_total - v_desc;
    end if;

    -- Cashback desta marca (pago pela própria marca): vira desconto neste pedido
    if exists (select 1 from jsonb_array_elements(coalesce(p_pagamentos, '[]'::jsonb)) e
                where (e->>'fornecedor_id')::uuid = v_forn.id and coalesce((e->>'usar_cashback')::boolean, false)) then
      v_cash := least(serramoda.saldo_cashback(p_lojista, v_forn.id), v_forn.subtotal - v_desc);
      if v_cash > 0 then
        update serramoda.pedidos set desconto = v_desc + v_cash where id = v_pedido;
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
    values (v_pedido, 'novo', 'Pedido feito pela plataforma'
            || case when v_desc > 0 then ' • desconto especial de ' || serramoda.brl(v_desc) else '' end);

    v_total := v_total + v_forn.subtotal;
  end loop;

  update serramoda.pedido_grupos set total = v_total where id = v_grupo;
  delete from serramoda.carrinho_itens where lojista_id = p_lojista;
  return v_grupo;
end $$;

-- =====================================================================
-- BLOCO 06 — LIBERAR / RECUSAR (texto com o nome da forma)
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
      'Pagamento em ' || coalesce((select lower(nome) from serramoda.formas_pagamento where codigo = v.forma_pagamento), v.forma_pagamento)
      || ' não liberado pelo shopping' || coalesce(': ' || v_obs, '') || '. Refaça o pedido com outra forma de pagamento.');
  end if;
end $$;

-- =====================================================================
-- BLOCO 07 — VENDA NO BALCÃO (formas do cadastro e nova regra)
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
  v_aguarda  boolean := false;   -- espera a liberação do shopping?
  v_cc       serramoda.cliente_condicoes%rowtype;
begin
  if not (serramoda.eh_fornecedor(p_fornecedor) or serramoda.eh_admin()) then
    raise exception 'Sem acesso a este fornecedor.';
  end if;
  select * into v_forn from serramoda.fornecedores where id = p_fornecedor;
  select * into v_loj  from serramoda.lojistas where id = p_lojista;
  if not found then raise exception 'Lojista não encontrado.'; end if;
  if v_loj.situacao = 'recusado' then raise exception 'Este lojista foi recusado pelo shopping.'; end if;
  if not serramoda.forma_disponivel(p_forma, p_fornecedor) then
    raise exception 'Forma de pagamento inválida ou inativa.';
  end if;
  select * into v_cc from serramoda.cliente_condicoes where fornecedor_id = p_fornecedor and lojista_id = p_lojista;
  if v_cc.bloqueado then raise exception 'Este cliente está bloqueado nas suas configurações (Clientes › configurações).'; end if;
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
  if serramoda.eh_a_prazo(p_prazos) and coalesce(v_cc.so_a_vista, false) then
    raise exception 'Este cliente está configurado para comprar só à vista.';
  end if;
  v_aguarda := serramoda.garantia_necessaria(p_lojista, p_forma, p_prazos, v_subtotal) = 'pendente';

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

  -- Precisa do shopping: a venda fica aguardando a liberação do shopping (sem parcelas ainda)
  if v_aguarda then
    insert into serramoda.pedido_historico (pedido_id, status, observacao, criado_em)
    values (v_pedido, 'novo', 'Venda no balcão registrada — aguardando liberação do shopping'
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
-- BLOCO 08 — EDITAR PEDIDO (formas do cadastro e nova regra)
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
  if not serramoda.forma_disponivel(v_forma, v.fornecedor_id) then
    raise exception 'Forma de pagamento inválida ou inativa.';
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
  v_garant := serramoda.garantia_necessaria(v.lojista_id, v_forma, v_prazos, v_total, p_pedido);
  if v_garant <> 'nao_se_aplica' and v.garantia_status = 'aprovada'
     and v_forma = v.forma_pagamento and v_total <= v.total then
    v_garant := 'aprovada';      -- já liberado e o valor não subiu: continua liberado
  end if;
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
    garantia_observacao   = case when v_garant = garantia_status then garantia_observacao
                                 when v_garant = 'aprovada' then 'Automática: dentro do limite pré-aprovado' end,
    garantia_decidida_por = case when v_garant = garantia_status then garantia_decidida_por end,
    garantia_decidida_em  = case when v_garant = garantia_status then garantia_decidida_em
                                 when v_garant = 'aprovada' then now() end,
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
-- BLOCO 09 — EDITAR PARCELA (formas do cadastro)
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
  if p_forma is not null and not serramoda.forma_disponivel(p_forma, v.fornecedor_id) then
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
-- BLOCO 10 — PEDIDOS QUE JÁ ESTAVAM NA FILA
-- Boletos que cabem no limite saem da fila sozinhos (venda no balcão já
-- fica confirmada, com as parcelas a partir do dia da venda).
-- =====================================================================
do $$
declare r record;
begin
  for r in
    select p.id, p.origem, p.status, p.criado_em
      from serramoda.pedidos p join serramoda.formas_pagamento f on f.codigo = p.forma_pagamento
     where p.garantia_status = 'pendente' and p.status <> 'cancelado' and f.aprovacao <> 'sempre'
     order by p.criado_em
  loop
    if serramoda.garantia_necessaria((select lojista_id from serramoda.pedidos where id = r.id),
         (select forma_pagamento from serramoda.pedidos where id = r.id),
         (select prazos from serramoda.pedidos where id = r.id),
         (select total from serramoda.pedidos where id = r.id), r.id) = 'aprovada' then
      update serramoda.pedidos
         set garantia_status = 'aprovada', garantia_decidida_em = now(),
             garantia_observacao = 'Automática: boleto dentro do limite pré-aprovado (nova regra)'
       where id = r.id;
      insert into serramoda.pedido_historico (pedido_id, status, observacao)
      values (r.id, r.status, 'Liberado automaticamente: boleto dentro do limite pré-aprovado');
      if r.origem = 'presencial' and r.status = 'novo' then
        update serramoda.pedidos set status = 'confirmado', confirmado_em = r.criado_em, atualizado_em = now() where id = r.id;
        insert into serramoda.pedido_historico (pedido_id, status, observacao)
        values (r.id, 'confirmado', 'Venda no balcão confirmada');
        perform serramoda.gerar_titulos(r.id);
      end if;
    end if;
  end loop;
end $$;


-- =====================================================================
-- BLOCO 11 — PERMISSÕES
-- =====================================================================
revoke execute on function serramoda.salvar_forma_pagamento(jsonb),
  serramoda.forma_disponivel(text, uuid),
  serramoda.garantia_necessaria(uuid, text, text, numeric, uuid) from public, anon;
grant execute on function serramoda.salvar_forma_pagamento(jsonb),
  serramoda.forma_disponivel(text, uuid),
  serramoda.garantia_necessaria(uuid, text, text, numeric, uuid) to authenticated;
