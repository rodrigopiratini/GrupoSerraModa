-- =====================================================================
-- GRUPO SERRA MODA — 003 FUNÇÕES DO NEGÓCIO
-- Tudo que mexe em pedido, título, crédito e inadimplência passa por
-- estas funções, que conferem as regras antes de gravar.
-- =====================================================================


-- =====================================================================
-- BLOCO 01 — "QUEM SOU EU" PARA O APP (define quais portais mostrar)
-- =====================================================================
create or replace function serramoda.meu_acesso()
returns jsonb language sql stable security definer
set search_path = serramoda, public as $$
  select jsonb_build_object(
    'admin', serramoda.eh_admin(),
    'fornecedores', coalesce((
        select jsonb_agg(jsonb_build_object('id', f.id, 'nome', f.nome_fantasia,
                                            'papel', m.papel, 'situacao', f.situacao)
                         order by f.nome_fantasia)
          from serramoda.membros m join serramoda.fornecedores f on f.id = m.fornecedor_id
         where m.user_id = auth.uid()), '[]'::jsonb),
    'lojistas', coalesce((
        select jsonb_agg(jsonb_build_object('id', l.id, 'nome', l.nome_fantasia,
                                            'papel', m.papel, 'situacao', l.situacao)
                         order by l.nome_fantasia)
          from serramoda.membros m join serramoda.lojistas l on l.id = m.lojista_id
         where m.user_id = auth.uid()), '[]'::jsonb),
    'afiliado', (select jsonb_build_object('id', a.id, 'nome', a.nome, 'codigo', a.codigo)
                   from serramoda.afiliados a where a.user_id = auth.uid())
  )
$$;


-- =====================================================================
-- BLOCO 02 — CRÉDITO DO LOJISTA (o shopping garante, então o shopping limita)
-- =====================================================================
-- "0" = à vista; qualquer prazo maior que zero = a prazo
create or replace function serramoda.eh_a_prazo(p_prazos text)
returns boolean language sql immutable as $$
  select exists (select 1 from unnest(string_to_array(coalesce(p_prazos, '0'), '/')) d
                  where trim(d) <> '' and trim(d)::int > 0)
$$;

-- Quanto do limite já está comprometido (títulos a prazo em aberto + pedidos a prazo aguardando)
create or replace function serramoda.credito_usado(p_lojista uuid)
returns numeric language sql stable security definer
set search_path = serramoda, public as $$
  select coalesce((select sum(valor) from serramoda.titulos
                    where lojista_id = p_lojista and a_prazo
                      and status in ('aberto','inadimplente','coberto')), 0)
       + coalesce((select sum(total) from serramoda.pedidos
                    where lojista_id = p_lojista and status = 'novo'
                      and serramoda.eh_a_prazo(prazos)), 0)
$$;

create or replace function serramoda.credito_disponivel(p_lojista uuid)
returns numeric language sql stable security definer
set search_path = serramoda, public as $$
  select greatest(0, l.limite_credito - serramoda.credito_usado(l.id))
    from serramoda.lojistas l where l.id = p_lojista
$$;

-- Tem inadimplência registrada (ou dívida coberta pelo shopping ainda não paga)?
create or replace function serramoda.tem_pendencia(p_lojista uuid)
returns boolean language sql stable security definer
set search_path = serramoda, public as $$
  select exists (select 1 from serramoda.titulos
                  where lojista_id = p_lojista and status in ('inadimplente','coberto'))
$$;

-- Resumo do crédito para mostrar na tela do lojista / do fornecedor
create or replace function serramoda.resumo_credito(p_lojista uuid)
returns jsonb language plpgsql stable security definer
set search_path = serramoda, public as $$
begin
  if not (serramoda.eh_lojista(p_lojista) or serramoda.eh_admin()
          or serramoda.fornecedor_atende_lojista(p_lojista)
          or exists (select 1 from serramoda.membros where user_id = auth.uid() and fornecedor_id is not null)) then
    raise exception 'Sem acesso a este lojista.';
  end if;
  return (select jsonb_build_object(
            'limite',      l.limite_credito,
            'usado',       serramoda.credito_usado(l.id),
            'disponivel',  serramoda.credito_disponivel(l.id),
            'pendencia',   serramoda.tem_pendencia(l.id),
            'situacao',    l.situacao)
            from serramoda.lojistas l where l.id = p_lojista);
end $$;


-- =====================================================================
-- BLOCO 03 — CADASTROS
-- =====================================================================
-- 3.1 Lojista se cadastra sozinho pelo app (fica "pendente" até o shopping aprovar).
--     Se o CNPJ já foi pré-cadastrado por um fornecedor e ninguém o assumiu, ele assume.
create or replace function serramoda.cadastrar_lojista(p_dados jsonb, p_codigo_afiliado text default null)
returns uuid language plpgsql security definer
set search_path = serramoda, public as $$
declare
  v_cnpj     text := serramoda.so_digitos(p_dados->>'cnpj');
  v_id       uuid;
  v_afiliado uuid;
begin
  if auth.uid() is null then raise exception 'Faça login primeiro.'; end if;
  if coalesce(trim(p_dados->>'nome_fantasia'), '') = '' then raise exception 'Informe o nome da loja.'; end if;
  if v_cnpj is null or length(v_cnpj) <> 14 then raise exception 'CNPJ inválido.'; end if;

  if nullif(trim(p_codigo_afiliado), '') is not null then
    select id into v_afiliado from serramoda.afiliados
     where codigo = upper(trim(p_codigo_afiliado)) and situacao = 'ativo';
    if v_afiliado is null then raise exception 'Código de afiliado não encontrado.'; end if;
  end if;

  select id into v_id from serramoda.lojistas where cnpj = v_cnpj;
  if v_id is not null then
    if exists (select 1 from serramoda.membros where lojista_id = v_id) then
      raise exception 'Este CNPJ já está cadastrado. Peça acesso ao responsável pela loja.';
    end if;
    update serramoda.lojistas set
      nome_fantasia      = p_dados->>'nome_fantasia',
      razao_social       = coalesce(p_dados->>'razao_social', razao_social),
      inscricao_estadual = coalesce(p_dados->>'inscricao_estadual', inscricao_estadual),
      whatsapp           = coalesce(p_dados->>'whatsapp', whatsapp),
      email              = coalesce(p_dados->>'email', email),
      cep                = coalesce(p_dados->>'cep', cep),
      endereco           = coalesce(p_dados->>'endereco', endereco),
      numero             = coalesce(p_dados->>'numero', numero),
      complemento        = coalesce(p_dados->>'complemento', complemento),
      bairro             = coalesce(p_dados->>'bairro', bairro),
      cidade             = coalesce(p_dados->>'cidade', cidade),
      uf                 = coalesce(upper(p_dados->>'uf'), uf),
      afiliado_id        = coalesce(afiliado_id, v_afiliado)
    where id = v_id;
  else
    insert into serramoda.lojistas (nome_fantasia, razao_social, cnpj, inscricao_estadual, whatsapp, email,
                                    cep, endereco, numero, complemento, bairro, cidade, uf, afiliado_id)
    values (p_dados->>'nome_fantasia', p_dados->>'razao_social', v_cnpj, p_dados->>'inscricao_estadual',
            p_dados->>'whatsapp', p_dados->>'email', p_dados->>'cep', p_dados->>'endereco',
            p_dados->>'numero', p_dados->>'complemento', p_dados->>'bairro', p_dados->>'cidade',
            upper(p_dados->>'uf'), v_afiliado)
    returning id into v_id;
  end if;

  insert into serramoda.membros (user_id, lojista_id, papel) values (auth.uid(), v_id, 'dono');
  return v_id;
end $$;

-- 3.2 Fornecedor procura um lojista pelo CNPJ (para registrar venda presencial)
create or replace function serramoda.buscar_lojista(p_fornecedor uuid, p_cnpj text)
returns table (id uuid, nome_fantasia text, razao_social text, cidade text, uf char(2), situacao text)
language plpgsql stable security definer
set search_path = serramoda, public as $$
begin
  if not (serramoda.eh_fornecedor(p_fornecedor) or serramoda.eh_admin()) then
    raise exception 'Sem acesso a este fornecedor.';
  end if;
  return query
    select l.id, l.nome_fantasia, l.razao_social, l.cidade, l.uf, l.situacao
      from serramoda.lojistas l where l.cnpj = serramoda.so_digitos(p_cnpj);
end $$;

-- 3.3 Fornecedor pré-cadastra um lojista que ainda não está no sistema
create or replace function serramoda.pre_cadastrar_lojista(p_fornecedor uuid, p_dados jsonb)
returns uuid language plpgsql security definer
set search_path = serramoda, public as $$
declare
  v_cnpj text := serramoda.so_digitos(p_dados->>'cnpj');
  v_id   uuid;
begin
  if not (serramoda.eh_fornecedor(p_fornecedor) or serramoda.eh_admin()) then
    raise exception 'Sem acesso a este fornecedor.';
  end if;
  if v_cnpj is null or length(v_cnpj) <> 14 then raise exception 'CNPJ inválido.'; end if;
  select id into v_id from serramoda.lojistas where cnpj = v_cnpj;
  if v_id is not null then return v_id; end if;
  insert into serramoda.lojistas (nome_fantasia, razao_social, cnpj, whatsapp, email, cidade, uf)
  values (coalesce(nullif(trim(p_dados->>'nome_fantasia'), ''), p_dados->>'razao_social', v_cnpj),
          p_dados->>'razao_social', v_cnpj, p_dados->>'whatsapp', p_dados->>'email',
          p_dados->>'cidade', upper(p_dados->>'uf'))
  returning id into v_id;
  return v_id;
end $$;

-- 3.4 Dar acesso a uma pessoa (o admin para qualquer um; o dono para a própria equipe)
create or replace function serramoda.vincular_membro(p_email text, p_fornecedor uuid default null,
                                                     p_lojista uuid default null, p_papel text default 'equipe')
returns uuid language plpgsql security definer
set search_path = serramoda, public as $$
declare
  v_user uuid;
  v_id   uuid;
begin
  if num_nonnulls(p_fornecedor, p_lojista) <> 1 then
    raise exception 'Informe um fornecedor OU um lojista.';
  end if;
  if p_papel not in ('dono','equipe') then raise exception 'Papel inválido.'; end if;
  if not (serramoda.eh_admin()
          or (p_papel = 'equipe' and p_fornecedor is not null and serramoda.eh_dono_fornecedor(p_fornecedor))
          or (p_papel = 'equipe' and p_lojista is not null and serramoda.eh_dono_lojista(p_lojista))) then
    raise exception 'Sem permissão para dar este acesso.';
  end if;
  select id into v_user from auth.users where lower(email) = lower(trim(p_email));
  if v_user is null then
    raise exception 'Essa pessoa ainda não criou conta no app. Peça para ela entrar uma vez com este e-mail.';
  end if;
  insert into serramoda.membros (user_id, fornecedor_id, lojista_id, papel)
  values (v_user, p_fornecedor, p_lojista, p_papel)
  on conflict do nothing
  returning id into v_id;
  return v_id;
end $$;


-- =====================================================================
-- BLOCO 04 — FINALIZAR CARRINHO (gera um pedido por fornecedor)
-- =====================================================================
-- p_pagamentos = [{"fornecedor_id": "...", "condicao_id": "..."}, ...]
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
-- BLOCO 05 — REPETIR PEDIDO (joga os itens de um pedido antigo no carrinho)
-- =====================================================================
create or replace function serramoda.repetir_pedido(p_pedido uuid)
returns integer language plpgsql security definer
set search_path = serramoda, public as $$
declare
  v_lojista uuid;
  v_qtd     integer;
begin
  select lojista_id into v_lojista from serramoda.pedidos where id = p_pedido;
  if v_lojista is null or not serramoda.eh_lojista(v_lojista) then
    raise exception 'Pedido não encontrado.';
  end if;

  insert into serramoda.carrinho_itens (lojista_id, variacao_id, quantidade)
  select v_lojista, i.variacao_id, sum(i.quantidade)
    from serramoda.pedido_itens i
    join serramoda.produto_variacoes v on v.id = i.variacao_id and v.ativo
    join serramoda.produtos p on p.id = v.produto_id and p.ativo
   where i.pedido_id = p_pedido
   group by i.variacao_id
  on conflict (lojista_id, variacao_id)
  do update set quantidade = serramoda.carrinho_itens.quantidade + excluded.quantidade;

  get diagnostics v_qtd = row_count;
  return v_qtd;   -- quantos produtos voltaram ao carrinho (os que saíram de linha ficam de fora)
end $$;


-- =====================================================================
-- BLOCO 06 — GERAR TÍTULOS (parcelas) DE UM PEDIDO CONFIRMADO
-- =====================================================================
create or replace function serramoda.gerar_titulos(p_pedido uuid)
returns void language plpgsql security definer
set search_path = serramoda, public as $$
declare
  v      serramoda.pedidos%rowtype;
  v_dias integer[];
  v_n    integer;
  v_parc numeric;
  v_acum numeric := 0;
begin
  select * into v from serramoda.pedidos where id = p_pedido;
  delete from serramoda.titulos where pedido_id = p_pedido and status = 'aberto';

  select array_agg(trim(d)::int order by ord) into v_dias
    from unnest(string_to_array(coalesce(nullif(trim(v.prazos), ''), '0'), '/')) with ordinality t(d, ord)
   where trim(d) <> '';
  if v_dias is null then v_dias := array[0]; end if;
  v_n := array_length(v_dias, 1);

  for i in 1..v_n loop
    if i < v_n then v_parc := round(v.total / v_n, 2); else v_parc := v.total - v_acum; end if;
    v_acum := v_acum + v_parc;
    insert into serramoda.titulos (pedido_id, lojista_id, fornecedor_id, parcela, total_parcelas,
                                   forma, a_prazo, valor, vencimento)
    values (v.id, v.lojista_id, v.fornecedor_id, i, v_n, v.forma_pagamento,
            serramoda.eh_a_prazo(v.prazos), v_parc,
            (coalesce(v.confirmado_em, now()) at time zone 'America/Sao_Paulo')::date + v_dias[i]);
  end loop;
end $$;


-- =====================================================================
-- BLOCO 07 — ANDAMENTO DO PEDIDO (confirmar, separar, enviar, entregar, cancelar)
-- =====================================================================
-- Caminho: novo → confirmado → em_separacao → enviado → entregue
-- Cancelar: o fornecedor até antes de enviar; o lojista só enquanto "novo".
-- Frete e desconto só podem ser ajustados na confirmação.
create or replace function serramoda.atualizar_pedido(p_pedido uuid, p_status text,
                                                      p_observacao text default null,
                                                      p_transportadora text default null,
                                                      p_rastreio text default null,
                                                      p_frete numeric default null,
                                                      p_desconto numeric default null)
returns void language plpgsql security definer
set search_path = serramoda, public as $$
declare
  v       serramoda.pedidos%rowtype;
  v_admin boolean := serramoda.eh_admin();
  v_forn  boolean;
  v_loj   boolean;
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
    confirmado_em         = case when p_status = 'confirmado' and confirmado_em is null then now() else confirmado_em end,
    enviado_em            = case when p_status = 'enviado'    and enviado_em    is null then now() else enviado_em end,
    entregue_em           = case when p_status = 'entregue'   and entregue_em   is null then now() else entregue_em end,
    cancelado_em          = case when p_status = 'cancelado'  then now() else cancelado_em end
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
    insert into serramoda.pedido_historico (pedido_id, status, observacao)
    values (p_pedido, p_status, p_observacao);
  end if;
end $$;


-- =====================================================================
-- BLOCO 08 — VENDA PRESENCIAL (o fornecedor registra a venda feita no balcão)
-- =====================================================================
-- Regra do shopping: venda registrada = venda garantida contra inadimplência.
-- p_itens = [{"variacao_id": "...", "quantidade": 3, "preco_unitario": 49.90}]
--        ou [{"nome": "Blusa ref 123", "cor": "Preto", "tamanho": "M", "quantidade": 3, "preco_unitario": 49.90}]
-- Não bloqueia a venda, mas marca "excede_credito" se passar do limite do lojista.
create or replace function serramoda.registrar_venda_presencial(p_fornecedor uuid, p_lojista uuid,
                                                                p_itens jsonb, p_forma text,
                                                                p_prazos text default '0',
                                                                p_observacao text default null)
returns uuid language plpgsql security definer
set search_path = serramoda, public as $$
declare
  v_loj      serramoda.lojistas%rowtype;
  v_forn     serramoda.fornecedores%rowtype;
  v_pedido   uuid;
  v_subtotal numeric;
  v_afil_pct numeric := 0;
  v_excede   boolean := false;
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

  if v_loj.afiliado_id is not null then
    select comissao_pct into v_afil_pct from serramoda.afiliados
     where id = v_loj.afiliado_id and situacao = 'ativo';
    v_afil_pct := coalesce(v_afil_pct, 0);
  end if;

  insert into serramoda.pedidos (lojista_id, fornecedor_id, afiliado_id, origem, status,
                                 forma_pagamento, prazos, subtotal,
                                 comissao_shopping_pct, comissao_afiliado_pct, excede_credito,
                                 observacao_fornecedor, criado_por, confirmado_em)
  values (p_lojista, p_fornecedor, case when v_afil_pct > 0 then v_loj.afiliado_id end, 'presencial', 'confirmado',
          p_forma, p_prazos, v_subtotal, v_forn.comissao_pct, v_afil_pct, v_excede,
          p_observacao, auth.uid(), now())
  returning id into v_pedido;

  insert into serramoda.pedido_itens (pedido_id, produto_id, variacao_id, referencia, nome,
                                      cor, tamanho, quantidade, preco_unitario)
  select v_pedido, produto_id, variacao_id, referencia, nome, cor, tamanho, quantidade, preco_unitario
    from _itens;

  update serramoda.produto_variacoes pv
     set estoque = greatest(0, pv.estoque - i.quantidade)
    from _itens i
   where i.variacao_id = pv.id and pv.estoque is not null;

  insert into serramoda.pedido_historico (pedido_id, status, observacao)
  values (v_pedido, 'confirmado', 'Venda presencial registrada pelo fornecedor');

  perform serramoda.gerar_titulos(v_pedido);
  return v_pedido;
end $$;


-- =====================================================================
-- BLOCO 09 — TÍTULOS: DAR BAIXA E REGISTRAR INADIMPLÊNCIA
-- =====================================================================
-- 9.1 Fornecedor (ou admin) marca o título como pago.
--     Título "coberto" (o shopping já pagou o fornecedor) só o admin baixa.
create or replace function serramoda.baixar_titulo(p_titulo uuid, p_pago_em date default null,
                                                   p_valor numeric default null)
returns void language plpgsql security definer
set search_path = serramoda, public as $$
declare
  v       serramoda.titulos%rowtype;
  v_admin boolean := serramoda.eh_admin();
begin
  select * into v from serramoda.titulos where id = p_titulo for update;
  if not found then raise exception 'Título não encontrado.'; end if;
  if not (v_admin or serramoda.eh_fornecedor(v.fornecedor_id)) then
    raise exception 'Sem acesso a este título.';
  end if;
  if v.status = 'coberto' and not v_admin then
    raise exception 'Este título já foi coberto pelo shopping; a baixa é feita pelo shopping.';
  end if;
  if v.status not in ('aberto','inadimplente','coberto') then
    raise exception 'Este título não está em aberto.';
  end if;

  update serramoda.titulos
     set status = 'pago',
         pago_em = coalesce(p_pago_em, (now() at time zone 'America/Sao_Paulo')::date),
         valor_pago = coalesce(p_valor, valor)
   where id = p_titulo;

  update serramoda.inadimplencias
     set status = 'recuperada', decidida_em = now(), decidida_por = auth.uid(),
         decisao = coalesce(decisao, 'Lojista pagou')
   where titulo_id = p_titulo and status in ('em_analise','coberta');
end $$;

-- 9.2 Fornecedor avisa o shopping que o lojista não pagou (aciona a garantia)
create or replace function serramoda.registrar_inadimplencia(p_titulo uuid, p_observacao text default null)
returns uuid language plpgsql security definer
set search_path = serramoda, public as $$
declare
  v    serramoda.titulos%rowtype;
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

-- 9.3 Shopping decide: cobre, recusa (ex.: venda irregular) ou marca como recuperada
create or replace function serramoda.decidir_inadimplencia(p_inadimplencia uuid, p_decisao text,
                                                           p_valor numeric default null,
                                                           p_observacao text default null)
returns void language plpgsql security definer
set search_path = serramoda, public as $$
declare
  v serramoda.inadimplencias%rowtype;
  t serramoda.titulos%rowtype;
begin
  if not serramoda.eh_admin() then raise exception 'Somente o shopping pode decidir.'; end if;
  if p_decisao not in ('coberta','recusada','recuperada') then raise exception 'Decisão inválida.'; end if;
  select * into v from serramoda.inadimplencias where id = p_inadimplencia for update;
  if not found then raise exception 'Registro não encontrado.'; end if;
  select * into t from serramoda.titulos where id = v.titulo_id for update;

  update serramoda.inadimplencias
     set status = p_decisao,
         valor_coberto = case when p_decisao = 'coberta' then coalesce(p_valor, t.valor) end,
         decisao = p_observacao, decidida_por = auth.uid(), decidida_em = now()
   where id = p_inadimplencia;

  update serramoda.titulos
     set status = case p_decisao when 'coberta'    then 'coberto'
                                 when 'recuperada' then 'pago'
                                 else 'inadimplente' end,
         pago_em    = case when p_decisao = 'recuperada' then (now() at time zone 'America/Sao_Paulo')::date else pago_em end,
         valor_pago = case when p_decisao = 'recuperada' then t.valor else valor_pago end
   where id = v.titulo_id;
end $$;


-- =====================================================================
-- BLOCO 10 — VISÕES PRONTAS PARA AS TELAS (respeitam as regras de linha)
-- =====================================================================
-- 10.1 Contas a pagar / a receber, já com "vencido" e dias de atraso
create or replace view serramoda.v_titulos with (security_invoker = true) as
select t.*,
       p.numero as pedido_numero,
       f.nome_fantasia as fornecedor_nome,
       l.nome_fantasia as lojista_nome,
       case when t.status = 'aberto' and t.vencimento < (now() at time zone 'America/Sao_Paulo')::date
            then 'vencido' else t.status end as situacao,
       case when t.status in ('aberto','inadimplente','coberto')
            then greatest(0, (now() at time zone 'America/Sao_Paulo')::date - t.vencimento) else 0 end as dias_atraso
  from serramoda.titulos t
  join serramoda.pedidos p on p.id = t.pedido_id
  join serramoda.fornecedores f on f.id = t.fornecedor_id
  join serramoda.lojistas l on l.id = t.lojista_id;

-- 10.2 Comissão do shopping por fornecedor e mês (pedidos confirmados em diante)
create or replace view serramoda.v_comissoes_shopping with (security_invoker = true) as
select p.fornecedor_id,
       f.nome_fantasia as fornecedor_nome,
       date_trunc('month', p.confirmado_em at time zone 'America/Sao_Paulo')::date as competencia,
       count(*)                                                      as pedidos,
       sum(p.total)                                                  as vendas,
       round(sum(p.total * p.comissao_shopping_pct / 100), 2)        as comissao
  from serramoda.pedidos p
  join serramoda.fornecedores f on f.id = p.fornecedor_id
 where p.status in ('confirmado','em_separacao','enviado','entregue')
 group by 1, 2, 3;

-- 10.3 Comissão de cada afiliado por fornecedor e mês
create or replace view serramoda.v_comissoes_afiliados with (security_invoker = true) as
select p.afiliado_id,
       a.nome as afiliado_nome,
       p.fornecedor_id,
       f.nome_fantasia as fornecedor_nome,
       date_trunc('month', p.confirmado_em at time zone 'America/Sao_Paulo')::date as competencia,
       count(*)                                                      as pedidos,
       sum(p.total)                                                  as vendas,
       round(sum(p.total * p.comissao_afiliado_pct / 100), 2)        as comissao
  from serramoda.pedidos p
  join serramoda.afiliados a on a.id = p.afiliado_id
  join serramoda.fornecedores f on f.id = p.fornecedor_id
 where p.status in ('confirmado','em_separacao','enviado','entregue')
 group by 1, 2, 3, 4, 5;

grant select on serramoda.v_titulos, serramoda.v_comissoes_shopping,
                serramoda.v_comissoes_afiliados to authenticated;


-- =====================================================================
-- BLOCO 11 — QUEM PODE CHAMAR AS FUNÇÕES
-- =====================================================================
-- Funções que gravam: só quem está logado (cada uma confere a permissão por dentro)
revoke execute on function
  serramoda.meu_acesso(),
  serramoda.resumo_credito(uuid),
  serramoda.cadastrar_lojista(jsonb, text),
  serramoda.buscar_lojista(uuid, text),
  serramoda.pre_cadastrar_lojista(uuid, jsonb),
  serramoda.vincular_membro(text, uuid, uuid, text),
  serramoda.finalizar_carrinho(uuid, jsonb, text),
  serramoda.repetir_pedido(uuid),
  serramoda.gerar_titulos(uuid),
  serramoda.atualizar_pedido(uuid, text, text, text, text, numeric, numeric),
  serramoda.registrar_venda_presencial(uuid, uuid, jsonb, text, text, text),
  serramoda.baixar_titulo(uuid, date, numeric),
  serramoda.registrar_inadimplencia(uuid, text),
  serramoda.decidir_inadimplencia(uuid, text, numeric, text),
  serramoda.credito_usado(uuid),
  serramoda.credito_disponivel(uuid),
  serramoda.tem_pendencia(uuid)
from public, anon;

grant execute on function
  serramoda.meu_acesso(),
  serramoda.resumo_credito(uuid),
  serramoda.cadastrar_lojista(jsonb, text),
  serramoda.buscar_lojista(uuid, text),
  serramoda.pre_cadastrar_lojista(uuid, jsonb),
  serramoda.vincular_membro(text, uuid, uuid, text),
  serramoda.finalizar_carrinho(uuid, jsonb, text),
  serramoda.repetir_pedido(uuid),
  serramoda.atualizar_pedido(uuid, text, text, text, text, numeric, numeric),
  serramoda.registrar_venda_presencial(uuid, uuid, jsonb, text, text, text),
  serramoda.baixar_titulo(uuid, date, numeric),
  serramoda.registrar_inadimplencia(uuid, text),
  serramoda.decidir_inadimplencia(uuid, text, numeric, text)
to authenticated;

-- gerar_titulos e as contas de crédito são internas (chamadas pelas funções acima)
revoke execute on function serramoda.gerar_titulos(uuid) from authenticated;
