-- =====================================================================
-- GRUPO SERRA MODA — 014: GESTÃO DE USUÁRIOS (EQUIPE) E CAMPANHAS COM APROVAÇÃO
-- =====================================================================


-- =====================================================================
-- BLOCO 01 — NOME DE CADA PESSOA DA EQUIPE E CONVITES PENDENTES
-- Convite: o responsável informa o e-mail. Se a pessoa já tem conta, o
-- acesso é liberado na hora; se não tem, fica um convite esperando — e
-- quando ela cria a conta com aquele e-mail, o acesso entra sozinho.
-- =====================================================================
alter table serramoda.membros add column if not exists nome text;
alter table serramoda.membros add column if not exists convidado_por uuid references auth.users(id) on delete set null;

create table if not exists serramoda.convites (
  id             uuid primary key default gen_random_uuid(),
  email          text not null,
  nome           text,
  fornecedor_id  uuid references serramoda.fornecedores(id) on delete cascade,
  lojista_id     uuid references serramoda.lojistas(id) on delete cascade,
  papel          text not null default 'equipe' check (papel in ('dono','equipe')),
  criado_por     uuid references auth.users(id) on delete set null,
  criado_em      timestamptz not null default now(),
  aceito_em      timestamptz,
  check (num_nonnulls(fornecedor_id, lojista_id) = 1)
);
create unique index if not exists convites_unico_forn on serramoda.convites (lower(email), fornecedor_id) where aceito_em is null and fornecedor_id is not null;
create unique index if not exists convites_unico_loj on serramoda.convites (lower(email), lojista_id) where aceito_em is null and lojista_id is not null;
alter table serramoda.convites enable row level security;
drop policy if exists sm_conv_ler on serramoda.convites;
create policy sm_conv_ler on serramoda.convites for select to authenticated
  using (serramoda.eh_admin()
         or (fornecedor_id is not null and serramoda.eh_dono_fornecedor(fornecedor_id))
         or (lojista_id is not null and serramoda.eh_dono_lojista(lojista_id)));


-- =====================================================================
-- BLOCO 02 — QUEM PODE MEXER NA EQUIPE (responsável da empresa ou shopping)
-- =====================================================================
create or replace function serramoda.pode_gerir_equipe(p_fornecedor uuid, p_lojista uuid)
returns boolean language sql stable security definer
set search_path = serramoda, public as $$
  select serramoda.eh_admin()
      or (p_fornecedor is not null and serramoda.eh_dono_fornecedor(p_fornecedor))
      or (p_lojista is not null and serramoda.eh_dono_lojista(p_lojista))
$$;


-- =====================================================================
-- BLOCO 03 — CONVIDAR (libera na hora ou deixa o convite esperando)
-- Devolve 'liberado' ou 'convidado'.
-- =====================================================================
create or replace function serramoda.convidar_membro(p_email text, p_nome text default null,
  p_fornecedor uuid default null, p_lojista uuid default null, p_papel text default 'equipe')
returns text language plpgsql security definer
set search_path = serramoda, public as $$
declare
  v_email text := lower(trim(p_email));
  v_user  uuid;
begin
  if num_nonnulls(p_fornecedor, p_lojista) <> 1 then raise exception 'Informe a empresa.'; end if;
  if p_papel not in ('dono','equipe') then raise exception 'Perfil inválido.'; end if;
  if v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'E-mail inválido.'; end if;
  if not serramoda.pode_gerir_equipe(p_fornecedor, p_lojista) then
    raise exception 'Só o responsável pela empresa pode convidar pessoas.';
  end if;

  select id into v_user from auth.users where lower(email) = v_email;
  if v_user is not null then
    if exists (select 1 from serramoda.membros where user_id = v_user
                and (fornecedor_id = p_fornecedor or lojista_id = p_lojista)) then
      raise exception 'Essa pessoa já tem acesso.';
    end if;
    insert into serramoda.membros (user_id, fornecedor_id, lojista_id, papel, nome, convidado_por)
    values (v_user, p_fornecedor, p_lojista, p_papel, nullif(trim(p_nome), ''), auth.uid());
    return 'liberado';
  end if;

  delete from serramoda.convites where lower(email) = v_email and aceito_em is null
     and (fornecedor_id = p_fornecedor or lojista_id = p_lojista);
  insert into serramoda.convites (email, nome, fornecedor_id, lojista_id, papel, criado_por)
  values (v_email, nullif(trim(p_nome), ''), p_fornecedor, p_lojista, p_papel, auth.uid());
  return 'convidado';
end $$;


-- =====================================================================
-- BLOCO 04 — ACEITAR CONVITES (roda sozinho quando a pessoa entra no app)
-- =====================================================================
create or replace function serramoda.aceitar_convites()
returns integer language plpgsql security definer
set search_path = serramoda, public as $$
declare
  v_email text := lower(coalesce(auth.jwt()->>'email', ''));
  v_n integer := 0;
  r record;
begin
  if auth.uid() is null or v_email = '' then return 0; end if;
  for r in select * from serramoda.convites where lower(email) = v_email and aceito_em is null loop
    insert into serramoda.membros (user_id, fornecedor_id, lojista_id, papel, nome, convidado_por)
    values (auth.uid(), r.fornecedor_id, r.lojista_id, r.papel, r.nome, r.criado_por)
    on conflict do nothing;
    update serramoda.convites set aceito_em = now() where id = r.id;
    v_n := v_n + 1;
  end loop;
  return v_n;
end $$;


-- =====================================================================
-- BLOCO 05 — LISTA DA EQUIPE (pessoas com acesso + convites esperando)
-- =====================================================================
create or replace function serramoda.listar_equipe(p_fornecedor uuid default null, p_lojista uuid default null)
returns jsonb language plpgsql stable security definer
set search_path = serramoda, public as $$
begin
  if not serramoda.pode_gerir_equipe(p_fornecedor, p_lojista) then
    raise exception 'Só o responsável pela empresa vê a equipe.';
  end if;
  return jsonb_build_object(
    'membros', coalesce((select jsonb_agg(jsonb_build_object(
        'id', m.id, 'email', u.email, 'nome', coalesce(m.nome, u.raw_user_meta_data->>'nome', split_part(u.email, '@', 1)),
        'papel', m.papel, 'desde', m.criado_em, 'ultimo_acesso', u.last_sign_in_at, 'eu', m.user_id = auth.uid())
        order by (m.papel = 'dono') desc, m.criado_em)
      from serramoda.membros m join auth.users u on u.id = m.user_id
     where (p_fornecedor is not null and m.fornecedor_id = p_fornecedor)
        or (p_lojista is not null and m.lojista_id = p_lojista)), '[]'::jsonb),
    'convites', coalesce((select jsonb_agg(jsonb_build_object(
        'id', c.id, 'email', c.email, 'nome', c.nome, 'papel', c.papel, 'criado_em', c.criado_em) order by c.criado_em desc)
      from serramoda.convites c
     where c.aceito_em is null
       and ((p_fornecedor is not null and c.fornecedor_id = p_fornecedor)
         or (p_lojista is not null and c.lojista_id = p_lojista))), '[]'::jsonb));
end $$;


-- =====================================================================
-- BLOCO 06 — ALTERAR PERFIL, RENOMEAR, REMOVER ACESSO, CANCELAR CONVITE
-- Regra: a empresa nunca fica sem nenhum responsável.
-- =====================================================================
create or replace function serramoda.alterar_membro(p_membro uuid, p_papel text default null, p_nome text default null)
returns void language plpgsql security definer
set search_path = serramoda, public as $$
declare v serramoda.membros%rowtype;
begin
  select * into v from serramoda.membros where id = p_membro;
  if not found then raise exception 'Pessoa não encontrada.'; end if;
  if not serramoda.pode_gerir_equipe(v.fornecedor_id, v.lojista_id) then raise exception 'Sem permissão.'; end if;
  if p_papel is not null and p_papel not in ('dono','equipe') then raise exception 'Perfil inválido.'; end if;
  if v.papel = 'dono' and p_papel = 'equipe' and (select count(*) from serramoda.membros
       where papel = 'dono' and (fornecedor_id = v.fornecedor_id or lojista_id = v.lojista_id)) <= 1 then
    raise exception 'A empresa precisa de pelo menos um responsável.';
  end if;
  update serramoda.membros set papel = coalesce(p_papel, papel),
         nome = case when p_nome is null then nome else nullif(trim(p_nome), '') end
   where id = p_membro;
end $$;

create or replace function serramoda.remover_membro(p_membro uuid)
returns void language plpgsql security definer
set search_path = serramoda, public as $$
declare v serramoda.membros%rowtype;
begin
  select * into v from serramoda.membros where id = p_membro;
  if not found then return; end if;
  if not serramoda.pode_gerir_equipe(v.fornecedor_id, v.lojista_id) then raise exception 'Sem permissão.'; end if;
  if v.papel = 'dono' and (select count(*) from serramoda.membros
       where papel = 'dono' and (fornecedor_id = v.fornecedor_id or lojista_id = v.lojista_id)) <= 1 then
    raise exception 'A empresa precisa de pelo menos um responsável.';
  end if;
  delete from serramoda.membros where id = p_membro;
end $$;

create or replace function serramoda.cancelar_convite(p_convite uuid)
returns void language plpgsql security definer
set search_path = serramoda, public as $$
declare v serramoda.convites%rowtype;
begin
  select * into v from serramoda.convites where id = p_convite;
  if not found then return; end if;
  if not serramoda.pode_gerir_equipe(v.fornecedor_id, v.lojista_id) then raise exception 'Sem permissão.'; end if;
  delete from serramoda.convites where id = p_convite;
end $$;


-- =====================================================================
-- BLOCO 07 — CAMPANHAS (PROMOÇÕES) COM ARTE E APROVAÇÃO DO SHOPPING
-- Campos da arte do cartão: subtítulo, chamada do botão, cores e foto.
-- Promoção criada (ou alterada na arte) pela marca fica "pendente" até
-- o shopping aprovar; só as aprovadas aparecem para os lojistas.
-- =====================================================================
alter table serramoda.promocoes add column if not exists subtitulo text;
alter table serramoda.promocoes add column if not exists chamada text;
alter table serramoda.promocoes add column if not exists cor_fundo text default '#0b0a0b';
alter table serramoda.promocoes add column if not exists cor_texto text default '#ffffff';
alter table serramoda.promocoes add column if not exists aprovacao text not null default 'aprovada';
alter table serramoda.promocoes add column if not exists motivo_recusa text;
alter table serramoda.promocoes add column if not exists decidida_em timestamptz;
do $$ begin
  alter table serramoda.promocoes add constraint promocoes_aprovacao_chk check (aprovacao in ('pendente','aprovada','recusada'));
exception when duplicate_object then null; end $$;

create or replace function serramoda.promocao_aprovacao()
returns trigger language plpgsql security definer
set search_path = serramoda, public as $$
begin
  if serramoda.eh_admin() then
    if tg_op = 'UPDATE' and new.aprovacao is distinct from old.aprovacao then new.decidida_em := now(); end if;
    return new;
  end if;
  -- A marca não aprova a si mesma
  if tg_op = 'INSERT' then
    new.aprovacao := 'pendente'; new.motivo_recusa := null; new.decidida_em := null;
  elsif (new.titulo, new.descricao, new.subtitulo, new.chamada, new.banner_url, new.cor_fundo, new.cor_texto, new.desconto_pct)
        is distinct from (old.titulo, old.descricao, old.subtitulo, old.chamada, old.banner_url, old.cor_fundo, old.cor_texto, old.desconto_pct)
        or old.aprovacao = 'recusada' then
    new.aprovacao := 'pendente'; new.motivo_recusa := null; new.decidida_em := null;
  else
    new.aprovacao := old.aprovacao; new.motivo_recusa := old.motivo_recusa; new.decidida_em := old.decidida_em;
  end if;
  return new;
end $$;
drop trigger if exists promocao_aprovacao on serramoda.promocoes;
create trigger promocao_aprovacao before insert or update on serramoda.promocoes
  for each row execute function serramoda.promocao_aprovacao();

drop policy if exists sm_promo_ler on serramoda.promocoes;
create policy sm_promo_ler on serramoda.promocoes
  for select to anon, authenticated
  using ((ativo and aprovacao = 'aprovada' and inicio <= now() and (fim is null or fim >= now()))
         or (fornecedor_id is not null and serramoda.eh_fornecedor(fornecedor_id))
         or serramoda.eh_admin());


-- =====================================================================
-- BLOCO 08 — PERMISSÕES
-- =====================================================================
revoke execute on function serramoda.pode_gerir_equipe(uuid, uuid), serramoda.convidar_membro(text, text, uuid, uuid, text),
  serramoda.aceitar_convites(), serramoda.listar_equipe(uuid, uuid), serramoda.alterar_membro(uuid, text, text),
  serramoda.remover_membro(uuid), serramoda.cancelar_convite(uuid) from public, anon;
grant execute on function serramoda.pode_gerir_equipe(uuid, uuid), serramoda.convidar_membro(text, text, uuid, uuid, text),
  serramoda.aceitar_convites(), serramoda.listar_equipe(uuid, uuid), serramoda.alterar_membro(uuid, text, text),
  serramoda.remover_membro(uuid), serramoda.cancelar_convite(uuid) to authenticated;
grant select on serramoda.convites to authenticated;
