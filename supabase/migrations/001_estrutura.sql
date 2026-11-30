-- =====================================================================
-- GRUPO SERRA MODA — 001 ESTRUTURA (tabelas)
-- Projeto Supabase: EasyAPP - Fábrica  |  Pasta (schema): serramoda
-- Rodar uma única vez, na ordem: 001, 002, 003, 004, 005.
-- =====================================================================


-- =====================================================================
-- BLOCO 01 — PASTA E PERMISSÕES BÁSICAS
-- =====================================================================
create schema if not exists serramoda;
grant usage on schema serramoda to anon, authenticated, service_role;


-- =====================================================================
-- BLOCO 02 — FUNÇÕES AUXILIARES DE TABELA
-- =====================================================================
-- Atualiza a coluna "atualizado_em" sozinha em toda alteração
create or replace function serramoda.tocar_atualizado()
returns trigger language plpgsql as $$
begin
  new.atualizado_em := now();
  return new;
end $$;

-- Deixa só os números (CNPJ, CPF, CEP, WhatsApp)
create or replace function serramoda.so_digitos(p text)
returns text language sql immutable as $$
  select nullif(regexp_replace(coalesce(p, ''), '\D', '', 'g'), '')
$$;


-- =====================================================================
-- BLOCO 03 — ADMINISTRADORES DO SHOPPING
-- =====================================================================
create table serramoda.plataforma_admins (
  email      text primary key,
  nome       text,
  criado_em  timestamptz not null default now()
);


-- =====================================================================
-- BLOCO 04 — FORNECEDORES (confecções/malharias do shopping)
-- =====================================================================
create table serramoda.fornecedores (
  id                   uuid primary key default gen_random_uuid(),
  nome_fantasia        text not null,
  razao_social         text,
  cnpj                 text unique,
  localizacao          text,                 -- box/loja dentro do shopping
  whatsapp             text,
  email                text,
  instagram            text,
  logo_url             text,
  descricao            text,
  pedido_minimo_valor  numeric(12,2) not null default 0 check (pedido_minimo_valor >= 0),
  pedido_minimo_pecas  integer       not null default 0 check (pedido_minimo_pecas >= 0),
  comissao_pct         numeric(5,2)  not null default 3 check (comissao_pct between 0 and 100),
  situacao             text not null default 'pendente'
                       check (situacao in ('pendente','ativo','suspenso')),
  criado_em            timestamptz not null default now(),
  atualizado_em        timestamptz not null default now()
);


-- =====================================================================
-- BLOCO 05 — AFILIADOS (os antigos guias)
-- =====================================================================
create table serramoda.afiliados (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid unique references auth.users(id) on delete set null,
  nome           text not null,
  cpf_cnpj       text unique,
  whatsapp       text,
  email          text,
  codigo         text not null unique,       -- código que o lojista informa no cadastro
  comissao_pct   numeric(5,2) not null default 2 check (comissao_pct between 0 and 100),
  situacao       text not null default 'ativo' check (situacao in ('ativo','suspenso')),
  criado_em      timestamptz not null default now(),
  atualizado_em  timestamptz not null default now()
);


-- =====================================================================
-- BLOCO 06 — LOJISTAS (compradores de ponta)
-- =====================================================================
create table serramoda.lojistas (
  id                  uuid primary key default gen_random_uuid(),
  nome_fantasia       text not null,
  razao_social        text,
  cnpj                text unique,
  inscricao_estadual  text,
  whatsapp            text,
  email               text,
  cep                 text,
  endereco            text,
  numero              text,
  complemento         text,
  bairro              text,
  cidade              text,
  uf                  char(2),
  afiliado_id         uuid references serramoda.afiliados(id) on delete set null,
  limite_credito      numeric(12,2) not null default 0 check (limite_credito >= 0),
  situacao            text not null default 'pendente'
                      check (situacao in ('pendente','aprovado','bloqueado','recusado')),
  motivo_situacao     text,
  criado_em           timestamptz not null default now(),
  atualizado_em       timestamptz not null default now()
);


-- =====================================================================
-- BLOCO 07 — MEMBROS (quais pessoas acessam cada fornecedor/lojista)
-- =====================================================================
create table serramoda.membros (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null references auth.users(id) on delete cascade,
  fornecedor_id  uuid references serramoda.fornecedores(id) on delete cascade,
  lojista_id     uuid references serramoda.lojistas(id) on delete cascade,
  papel          text not null default 'equipe' check (papel in ('dono','equipe')),
  criado_em      timestamptz not null default now(),
  check (num_nonnulls(fornecedor_id, lojista_id) = 1),
  unique (user_id, fornecedor_id),
  unique (user_id, lojista_id)
);
create index on serramoda.membros (fornecedor_id);
create index on serramoda.membros (lojista_id);


-- =====================================================================
-- BLOCO 08 — CATÁLOGO: CATEGORIAS, PRODUTOS, FOTOS E VARIAÇÕES
-- =====================================================================
create table serramoda.categorias (
  id      uuid primary key default gen_random_uuid(),
  nome    text not null unique,
  ordem   integer not null default 0,
  ativo   boolean not null default true
);

create table serramoda.produtos (
  id                 uuid primary key default gen_random_uuid(),
  fornecedor_id      uuid not null references serramoda.fornecedores(id) on delete cascade,
  categoria_id       uuid references serramoda.categorias(id) on delete set null,
  referencia         text,
  nome               text not null,
  descricao          text,
  composicao         text,                  -- ex.: 95% viscose 5% elastano
  preco              numeric(12,2) not null check (preco >= 0),
  preco_promocional  numeric(12,2) check (preco_promocional >= 0),
  ativo              boolean not null default true,
  destaque           boolean not null default false,
  criado_em          timestamptz not null default now(),
  atualizado_em      timestamptz not null default now(),
  unique (fornecedor_id, referencia)
);
create index on serramoda.produtos (fornecedor_id);
create index on serramoda.produtos (categoria_id);

create table serramoda.produto_fotos (
  id          uuid primary key default gen_random_uuid(),
  produto_id  uuid not null references serramoda.produtos(id) on delete cascade,
  url         text not null,
  cor         text,
  ordem       integer not null default 0
);
create index on serramoda.produto_fotos (produto_id);

-- Venda por peça avulsa: cada combinação cor × tamanho é uma variação.
-- estoque vazio (null) = "sob consulta" (não controla estoque)
create table serramoda.produto_variacoes (
  id          uuid primary key default gen_random_uuid(),
  produto_id  uuid not null references serramoda.produtos(id) on delete cascade,
  cor         text not null default 'Única',
  tamanho     text not null default 'U',
  sku         text,
  estoque     integer check (estoque is null or estoque >= 0),
  ativo       boolean not null default true,
  unique (produto_id, cor, tamanho)
);
create index on serramoda.produto_variacoes (produto_id);


-- =====================================================================
-- BLOCO 09 — CONDIÇÕES DE PAGAMENTO (por fornecedor, e opcionalmente por lojista)
-- =====================================================================
-- lojista_id vazio  = vale para todos os lojistas
-- prazos            = dias separados por barra. "0" = à vista; "30/60/90" = 3 parcelas
create table serramoda.condicoes_pagamento (
  id             uuid primary key default gen_random_uuid(),
  fornecedor_id  uuid not null references serramoda.fornecedores(id) on delete cascade,
  lojista_id     uuid references serramoda.lojistas(id) on delete cascade,
  forma          text not null
                 check (forma in ('pix','cartao','boleto','cheque','deposito','dinheiro','outro')),
  prazos         text not null default '0' check (prazos ~ '^\s*\d+(\s*/\s*\d+)*\s*$'),
  descricao      text,
  ativo          boolean not null default true,
  criado_em      timestamptz not null default now()
);
create index on serramoda.condicoes_pagamento (fornecedor_id);


-- =====================================================================
-- BLOCO 10 — CARRINHO E FAVORITOS DO LOJISTA
-- =====================================================================
create table serramoda.carrinho_itens (
  lojista_id     uuid not null references serramoda.lojistas(id) on delete cascade,
  variacao_id    uuid not null references serramoda.produto_variacoes(id) on delete cascade,
  quantidade     integer not null check (quantidade > 0),
  atualizado_em  timestamptz not null default now(),
  primary key (lojista_id, variacao_id)
);

create table serramoda.favoritos (
  lojista_id  uuid not null references serramoda.lojistas(id) on delete cascade,
  produto_id  uuid not null references serramoda.produtos(id) on delete cascade,
  criado_em   timestamptz not null default now(),
  primary key (lojista_id, produto_id)
);


-- =====================================================================
-- BLOCO 11 — PEDIDOS (um pedido por fornecedor; o "grupo" junta o carrinho)
-- =====================================================================
create table serramoda.pedido_grupos (
  id          uuid primary key default gen_random_uuid(),
  lojista_id  uuid not null references serramoda.lojistas(id) on delete cascade,
  total       numeric(12,2) not null default 0,
  criado_por  uuid,
  criado_em   timestamptz not null default now()
);

create table serramoda.pedidos (
  id                     uuid primary key default gen_random_uuid(),
  numero                 bigint generated always as identity unique,
  grupo_id               uuid references serramoda.pedido_grupos(id) on delete set null,
  lojista_id             uuid not null references serramoda.lojistas(id) on delete restrict,
  fornecedor_id          uuid not null references serramoda.fornecedores(id) on delete restrict,
  afiliado_id            uuid references serramoda.afiliados(id) on delete set null,
  origem                 text not null default 'plataforma' check (origem in ('plataforma','presencial')),
  status                 text not null default 'novo'
                         check (status in ('novo','confirmado','em_separacao','enviado','entregue','cancelado')),
  forma_pagamento        text not null,
  prazos                 text not null default '0',
  subtotal               numeric(12,2) not null default 0 check (subtotal >= 0),
  desconto               numeric(12,2) not null default 0 check (desconto >= 0),
  frete                  numeric(12,2) not null default 0 check (frete >= 0),
  total                  numeric(12,2) generated always as (subtotal - desconto + frete) stored,
  comissao_shopping_pct  numeric(5,2) not null default 0,
  comissao_afiliado_pct  numeric(5,2) not null default 0,
  excede_credito         boolean not null default false,  -- venda a prazo acima do limite (venda presencial)
  transportadora         text,
  codigo_rastreio        text,
  observacao_lojista     text,
  observacao_fornecedor  text,
  motivo_cancelamento    text,
  criado_por             uuid,
  criado_em              timestamptz not null default now(),
  atualizado_em          timestamptz not null default now(),
  confirmado_em          timestamptz,
  enviado_em             timestamptz,
  entregue_em            timestamptz,
  cancelado_em           timestamptz,
  check (desconto <= subtotal)
);
create index on serramoda.pedidos (lojista_id);
create index on serramoda.pedidos (fornecedor_id);
create index on serramoda.pedidos (afiliado_id);
create index on serramoda.pedidos (status);

create table serramoda.pedido_itens (
  id              uuid primary key default gen_random_uuid(),
  pedido_id       uuid not null references serramoda.pedidos(id) on delete cascade,
  produto_id      uuid references serramoda.produtos(id) on delete set null,
  variacao_id     uuid references serramoda.produto_variacoes(id) on delete set null,
  referencia      text,
  nome            text not null,
  cor             text,
  tamanho         text,
  quantidade      integer not null check (quantidade > 0),
  preco_unitario  numeric(12,2) not null check (preco_unitario >= 0),
  total           numeric(12,2) generated always as (quantidade * preco_unitario) stored
);
create index on serramoda.pedido_itens (pedido_id);

create table serramoda.pedido_historico (
  id          bigint generated always as identity primary key,
  pedido_id   uuid not null references serramoda.pedidos(id) on delete cascade,
  status      text not null,
  observacao  text,
  criado_por  uuid default auth.uid(),
  criado_em   timestamptz not null default now()
);
create index on serramoda.pedido_historico (pedido_id);


-- =====================================================================
-- BLOCO 12 — TÍTULOS (contas a pagar do lojista / a receber do fornecedor)
-- =====================================================================
create table serramoda.titulos (
  id              uuid primary key default gen_random_uuid(),
  pedido_id       uuid not null references serramoda.pedidos(id) on delete cascade,
  lojista_id      uuid not null references serramoda.lojistas(id) on delete restrict,
  fornecedor_id   uuid not null references serramoda.fornecedores(id) on delete restrict,
  parcela         integer not null default 1,
  total_parcelas  integer not null default 1,
  forma           text not null,
  a_prazo         boolean not null default false,
  valor           numeric(12,2) not null check (valor >= 0),
  vencimento      date not null,
  pago_em         date,
  valor_pago      numeric(12,2),
  status          text not null default 'aberto'
                  check (status in ('aberto','pago','inadimplente','coberto','cancelado')),
  criado_em       timestamptz not null default now(),
  atualizado_em   timestamptz not null default now()
);
create index on serramoda.titulos (lojista_id);
create index on serramoda.titulos (fornecedor_id);
create index on serramoda.titulos (pedido_id);
create index on serramoda.titulos (status, vencimento);


-- =====================================================================
-- BLOCO 13 — INADIMPLÊNCIA (garantia do shopping)
-- =====================================================================
create table serramoda.inadimplencias (
  id              uuid primary key default gen_random_uuid(),
  titulo_id       uuid not null unique references serramoda.titulos(id) on delete cascade,
  observacao      text,
  registrada_por  uuid default auth.uid(),
  registrada_em   timestamptz not null default now(),
  status          text not null default 'em_analise'
                  check (status in ('em_analise','coberta','recusada','recuperada')),
  valor_coberto   numeric(12,2),
  decisao         text,
  decidida_por    uuid,
  decidida_em     timestamptz
);


-- =====================================================================
-- BLOCO 14 — PROMOÇÕES
-- =====================================================================
-- fornecedor_id vazio = campanha do shopping (só o admin cria)
create table serramoda.promocoes (
  id             uuid primary key default gen_random_uuid(),
  fornecedor_id  uuid references serramoda.fornecedores(id) on delete cascade,
  titulo         text not null,
  descricao      text,
  banner_url     text,
  desconto_pct   numeric(5,2) check (desconto_pct between 0 and 100),
  inicio         timestamptz not null default now(),
  fim            timestamptz,
  ativo          boolean not null default true,
  criado_em      timestamptz not null default now()
);

create table serramoda.promocao_produtos (
  promocao_id  uuid not null references serramoda.promocoes(id) on delete cascade,
  produto_id   uuid not null references serramoda.produtos(id) on delete cascade,
  primary key (promocao_id, produto_id)
);


-- =====================================================================
-- BLOCO 15 — ATUALIZAÇÃO AUTOMÁTICA DE DATAS E LIMPEZA DE DOCUMENTOS
-- =====================================================================
create trigger t_atualizado before update on serramoda.fornecedores
  for each row execute function serramoda.tocar_atualizado();
create trigger t_atualizado before update on serramoda.afiliados
  for each row execute function serramoda.tocar_atualizado();
create trigger t_atualizado before update on serramoda.lojistas
  for each row execute function serramoda.tocar_atualizado();
create trigger t_atualizado before update on serramoda.produtos
  for each row execute function serramoda.tocar_atualizado();
create trigger t_atualizado before update on serramoda.carrinho_itens
  for each row execute function serramoda.tocar_atualizado();
create trigger t_atualizado before update on serramoda.pedidos
  for each row execute function serramoda.tocar_atualizado();
create trigger t_atualizado before update on serramoda.titulos
  for each row execute function serramoda.tocar_atualizado();

-- Guarda CNPJ/CPF só com números, para a busca funcionar sempre
create or replace function serramoda.limpar_documentos()
returns trigger language plpgsql as $$
begin
  if tg_table_name = 'afiliados' then
    new.cpf_cnpj := serramoda.so_digitos(new.cpf_cnpj);
    new.codigo   := upper(trim(new.codigo));
  else
    new.cnpj := serramoda.so_digitos(new.cnpj);
  end if;
  return new;
end $$;

create trigger t_documentos before insert or update on serramoda.fornecedores
  for each row execute function serramoda.limpar_documentos();
create trigger t_documentos before insert or update on serramoda.lojistas
  for each row execute function serramoda.limpar_documentos();
create trigger t_documentos before insert or update on serramoda.afiliados
  for each row execute function serramoda.limpar_documentos();
