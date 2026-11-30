-- =====================================================================
-- GRUPO SERRA MODA — 002 SEGURANÇA (quem vê e quem altera o quê)
-- Cada tabela tem "regras de linha" (RLS): o banco só devolve
-- as linhas que aquela pessoa tem direito de ver.
-- =====================================================================


-- =====================================================================
-- BLOCO 01 — FUNÇÕES "QUEM SOU EU"
-- =====================================================================
create or replace function serramoda.eh_admin()
returns boolean language sql stable security definer
set search_path = serramoda, public as $$
  select coalesce((auth.jwt()->>'is_anonymous')::boolean, false) = false
     and exists (select 1 from serramoda.plataforma_admins
                  where lower(email) = lower(auth.jwt()->>'email'))
$$;

create or replace function serramoda.eh_fornecedor(p_fornecedor uuid)
returns boolean language sql stable security definer
set search_path = serramoda, public as $$
  select exists (select 1 from serramoda.membros
                  where user_id = auth.uid() and fornecedor_id = p_fornecedor)
$$;

create or replace function serramoda.eh_dono_fornecedor(p_fornecedor uuid)
returns boolean language sql stable security definer
set search_path = serramoda, public as $$
  select exists (select 1 from serramoda.membros
                  where user_id = auth.uid() and fornecedor_id = p_fornecedor and papel = 'dono')
$$;

create or replace function serramoda.eh_lojista(p_lojista uuid)
returns boolean language sql stable security definer
set search_path = serramoda, public as $$
  select exists (select 1 from serramoda.membros
                  where user_id = auth.uid() and lojista_id = p_lojista)
$$;

create or replace function serramoda.eh_dono_lojista(p_lojista uuid)
returns boolean language sql stable security definer
set search_path = serramoda, public as $$
  select exists (select 1 from serramoda.membros
                  where user_id = auth.uid() and lojista_id = p_lojista and papel = 'dono')
$$;

create or replace function serramoda.meu_afiliado()
returns uuid language sql stable security definer
set search_path = serramoda, public as $$
  select id from serramoda.afiliados where user_id = auth.uid()
$$;

-- O fornecedor pode ver o cadastro de um lojista que já comprou dele
create or replace function serramoda.fornecedor_atende_lojista(p_lojista uuid)
returns boolean language sql stable security definer
set search_path = serramoda, public as $$
  select exists (select 1 from serramoda.pedidos p
                   join serramoda.membros m on m.fornecedor_id = p.fornecedor_id
                  where m.user_id = auth.uid() and p.lojista_id = p_lojista)
$$;


-- =====================================================================
-- BLOCO 02 — LIGA AS REGRAS DE LINHA EM TODAS AS TABELAS
-- =====================================================================
alter table serramoda.plataforma_admins    enable row level security;
alter table serramoda.fornecedores         enable row level security;
alter table serramoda.afiliados            enable row level security;
alter table serramoda.lojistas             enable row level security;
alter table serramoda.membros              enable row level security;
alter table serramoda.categorias           enable row level security;
alter table serramoda.produtos             enable row level security;
alter table serramoda.produto_fotos        enable row level security;
alter table serramoda.produto_variacoes    enable row level security;
alter table serramoda.condicoes_pagamento  enable row level security;
alter table serramoda.carrinho_itens       enable row level security;
alter table serramoda.favoritos            enable row level security;
alter table serramoda.pedido_grupos        enable row level security;
alter table serramoda.pedidos              enable row level security;
alter table serramoda.pedido_itens         enable row level security;
alter table serramoda.pedido_historico     enable row level security;
alter table serramoda.titulos              enable row level security;
alter table serramoda.inadimplencias       enable row level security;
alter table serramoda.promocoes            enable row level security;
alter table serramoda.promocao_produtos    enable row level security;


-- =====================================================================
-- BLOCO 03 — ADMINS, FORNECEDORES, AFILIADOS, LOJISTAS, MEMBROS
-- =====================================================================
create policy sm_admins_ler on serramoda.plataforma_admins
  for select to authenticated using (serramoda.eh_admin());
create policy sm_admins_gravar on serramoda.plataforma_admins
  for all to authenticated using (serramoda.eh_admin()) with check (serramoda.eh_admin());

-- Fornecedores ativos aparecem para todos (vitrine); o resto só para o próprio e o admin
create policy sm_forn_ler on serramoda.fornecedores
  for select to anon, authenticated
  using (situacao = 'ativo' or serramoda.eh_fornecedor(id) or serramoda.eh_admin());
create policy sm_forn_alterar on serramoda.fornecedores
  for update to authenticated
  using (serramoda.eh_dono_fornecedor(id) or serramoda.eh_admin())
  with check (serramoda.eh_dono_fornecedor(id) or serramoda.eh_admin());
create policy sm_forn_admin on serramoda.fornecedores
  for all to authenticated using (serramoda.eh_admin()) with check (serramoda.eh_admin());

create policy sm_afil_ler on serramoda.afiliados
  for select to authenticated using (user_id = auth.uid() or serramoda.eh_admin());
create policy sm_afil_admin on serramoda.afiliados
  for all to authenticated using (serramoda.eh_admin()) with check (serramoda.eh_admin());

create policy sm_loj_ler on serramoda.lojistas
  for select to authenticated
  using (serramoda.eh_lojista(id) or serramoda.eh_admin()
         or serramoda.fornecedor_atende_lojista(id)
         or (afiliado_id is not null and afiliado_id = serramoda.meu_afiliado()));
create policy sm_loj_alterar on serramoda.lojistas
  for update to authenticated
  using (serramoda.eh_dono_lojista(id) or serramoda.eh_admin())
  with check (serramoda.eh_dono_lojista(id) or serramoda.eh_admin());
create policy sm_loj_admin on serramoda.lojistas
  for all to authenticated using (serramoda.eh_admin()) with check (serramoda.eh_admin());

create policy sm_memb_ler on serramoda.membros
  for select to authenticated
  using (user_id = auth.uid() or serramoda.eh_admin()
         or (fornecedor_id is not null and serramoda.eh_dono_fornecedor(fornecedor_id))
         or (lojista_id is not null and serramoda.eh_dono_lojista(lojista_id)));
create policy sm_memb_apagar on serramoda.membros
  for delete to authenticated
  using (serramoda.eh_admin()
         or (papel = 'equipe' and fornecedor_id is not null and serramoda.eh_dono_fornecedor(fornecedor_id))
         or (papel = 'equipe' and lojista_id is not null and serramoda.eh_dono_lojista(lojista_id)));
create policy sm_memb_admin on serramoda.membros
  for all to authenticated using (serramoda.eh_admin()) with check (serramoda.eh_admin());


-- =====================================================================
-- BLOCO 04 — CATÁLOGO (categorias, produtos, fotos, variações)
-- =====================================================================
create policy sm_cat_ler on serramoda.categorias
  for select to anon, authenticated using (true);
create policy sm_cat_admin on serramoda.categorias
  for all to authenticated using (serramoda.eh_admin()) with check (serramoda.eh_admin());

-- Produtos (com preço) só para quem está logado
create policy sm_prod_ler on serramoda.produtos
  for select to authenticated
  using ((ativo and exists (select 1 from serramoda.fornecedores f
                             where f.id = fornecedor_id and f.situacao = 'ativo'))
         or serramoda.eh_fornecedor(fornecedor_id) or serramoda.eh_admin());
create policy sm_prod_gravar on serramoda.produtos
  for all to authenticated
  using (serramoda.eh_fornecedor(fornecedor_id) or serramoda.eh_admin())
  with check (serramoda.eh_fornecedor(fornecedor_id) or serramoda.eh_admin());

create policy sm_foto_ler on serramoda.produto_fotos
  for select to authenticated
  using (exists (select 1 from serramoda.produtos p where p.id = produto_id));
create policy sm_foto_gravar on serramoda.produto_fotos
  for all to authenticated
  using (exists (select 1 from serramoda.produtos p where p.id = produto_id
                  and (serramoda.eh_fornecedor(p.fornecedor_id) or serramoda.eh_admin())))
  with check (exists (select 1 from serramoda.produtos p where p.id = produto_id
                  and (serramoda.eh_fornecedor(p.fornecedor_id) or serramoda.eh_admin())));

create policy sm_var_ler on serramoda.produto_variacoes
  for select to authenticated
  using (exists (select 1 from serramoda.produtos p where p.id = produto_id));
create policy sm_var_gravar on serramoda.produto_variacoes
  for all to authenticated
  using (exists (select 1 from serramoda.produtos p where p.id = produto_id
                  and (serramoda.eh_fornecedor(p.fornecedor_id) or serramoda.eh_admin())))
  with check (exists (select 1 from serramoda.produtos p where p.id = produto_id
                  and (serramoda.eh_fornecedor(p.fornecedor_id) or serramoda.eh_admin())));


-- =====================================================================
-- BLOCO 05 — CONDIÇÕES DE PAGAMENTO
-- =====================================================================
create policy sm_cond_ler on serramoda.condicoes_pagamento
  for select to authenticated
  using (serramoda.eh_fornecedor(fornecedor_id) or serramoda.eh_admin()
         or (ativo and (lojista_id is null or serramoda.eh_lojista(lojista_id))));
create policy sm_cond_gravar on serramoda.condicoes_pagamento
  for all to authenticated
  using (serramoda.eh_fornecedor(fornecedor_id) or serramoda.eh_admin())
  with check (serramoda.eh_fornecedor(fornecedor_id) or serramoda.eh_admin());


-- =====================================================================
-- BLOCO 06 — CARRINHO E FAVORITOS (só o próprio lojista)
-- =====================================================================
create policy sm_carr on serramoda.carrinho_itens
  for all to authenticated
  using (serramoda.eh_lojista(lojista_id)) with check (serramoda.eh_lojista(lojista_id));

create policy sm_fav on serramoda.favoritos
  for all to authenticated
  using (serramoda.eh_lojista(lojista_id)) with check (serramoda.eh_lojista(lojista_id));


-- =====================================================================
-- BLOCO 07 — PEDIDOS (leitura; gravação só pelas funções do arquivo 003)
-- =====================================================================
create policy sm_grupo_ler on serramoda.pedido_grupos
  for select to authenticated
  using (serramoda.eh_lojista(lojista_id) or serramoda.eh_admin());

create policy sm_ped_ler on serramoda.pedidos
  for select to authenticated
  using (serramoda.eh_lojista(lojista_id) or serramoda.eh_fornecedor(fornecedor_id)
         or serramoda.eh_admin()
         or (afiliado_id is not null and afiliado_id = serramoda.meu_afiliado()));

create policy sm_item_ler on serramoda.pedido_itens
  for select to authenticated
  using (exists (select 1 from serramoda.pedidos p where p.id = pedido_id));

create policy sm_hist_ler on serramoda.pedido_historico
  for select to authenticated
  using (exists (select 1 from serramoda.pedidos p where p.id = pedido_id));


-- =====================================================================
-- BLOCO 08 — TÍTULOS E INADIMPLÊNCIA (leitura; gravação pelas funções)
-- =====================================================================
create policy sm_tit_ler on serramoda.titulos
  for select to authenticated
  using (serramoda.eh_lojista(lojista_id) or serramoda.eh_fornecedor(fornecedor_id)
         or serramoda.eh_admin());

create policy sm_inad_ler on serramoda.inadimplencias
  for select to authenticated
  using (exists (select 1 from serramoda.titulos t where t.id = titulo_id));


-- =====================================================================
-- BLOCO 09 — PROMOÇÕES
-- =====================================================================
create policy sm_promo_ler on serramoda.promocoes
  for select to anon, authenticated
  using ((ativo and inicio <= now() and (fim is null or fim >= now()))
         or (fornecedor_id is not null and serramoda.eh_fornecedor(fornecedor_id))
         or serramoda.eh_admin());
create policy sm_promo_gravar on serramoda.promocoes
  for all to authenticated
  using ((fornecedor_id is not null and serramoda.eh_fornecedor(fornecedor_id)) or serramoda.eh_admin())
  with check ((fornecedor_id is not null and serramoda.eh_fornecedor(fornecedor_id)) or serramoda.eh_admin());

create policy sm_promoprod_ler on serramoda.promocao_produtos
  for select to authenticated
  using (exists (select 1 from serramoda.promocoes pr where pr.id = promocao_id));
create policy sm_promoprod_gravar on serramoda.promocao_produtos
  for all to authenticated
  using (exists (select 1 from serramoda.promocoes pr where pr.id = promocao_id
                  and ((pr.fornecedor_id is not null and serramoda.eh_fornecedor(pr.fornecedor_id))
                       or serramoda.eh_admin())))
  with check (exists (select 1 from serramoda.promocoes pr where pr.id = promocao_id
                  and ((pr.fornecedor_id is not null and serramoda.eh_fornecedor(pr.fornecedor_id))
                       or serramoda.eh_admin())));


-- =====================================================================
-- BLOCO 10 — CAMPOS QUE SÓ O SHOPPING (ADMIN) PODE MUDAR
-- =====================================================================
-- Se outra pessoa tentar mudar, o valor antigo é mantido sem erro.
-- (As funções internas do sistema, que já conferem as regras, passam direto.)
create or replace function serramoda.proteger_campos()
returns trigger language plpgsql as $$
begin
  if serramoda.eh_admin() or current_user not in ('authenticated','anon') then
    return new;
  end if;
  if tg_table_name = 'fornecedores' then
    new.comissao_pct := old.comissao_pct;
    new.situacao     := old.situacao;
  elsif tg_table_name = 'lojistas' then
    new.limite_credito  := old.limite_credito;
    new.situacao        := old.situacao;
    new.motivo_situacao := old.motivo_situacao;
    new.afiliado_id     := old.afiliado_id;
    new.cnpj            := old.cnpj;
  end if;
  return new;
end $$;

create trigger t_proteger before update on serramoda.fornecedores
  for each row execute function serramoda.proteger_campos();
create trigger t_proteger before update on serramoda.lojistas
  for each row execute function serramoda.proteger_campos();


-- =====================================================================
-- BLOCO 11 — PERMISSÕES DE ACESSO PELA API (as regras acima filtram as linhas)
-- =====================================================================
grant select, insert, update, delete on all tables in schema serramoda to authenticated;
grant select on serramoda.fornecedores, serramoda.categorias, serramoda.promocoes to anon;
grant all on all tables in schema serramoda to service_role;
grant usage, select on all sequences in schema serramoda to authenticated, service_role;
