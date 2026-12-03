-- =====================================================================
-- GRUPO SERRA MODA — 015 APROVAÇÃO DE CAMPANHAS (ajuste)
-- Campanha criada pela marca SEMPRE passa pelo shopping, mesmo quando a
-- pessoa também é administradora (ex.: usuário de demonstração).
-- O administrador aprova/recusa mudando só a aprovação.
-- =====================================================================
create or replace function serramoda.promocao_aprovacao()
returns trigger language plpgsql security definer
set search_path = serramoda, public as $$
declare
  v_marca boolean := new.fornecedor_id is not null and serramoda.eh_fornecedor(new.fornecedor_id);
  v_arte boolean;
begin
  -- Campanha do próprio shopping, ou admin agindo sem ser da marca
  if new.fornecedor_id is null or (serramoda.eh_admin() and not v_marca) then
    if tg_op = 'INSERT' and new.fornecedor_id is null then new.aprovacao := 'aprovada'; end if;
    if tg_op = 'UPDATE' and new.aprovacao is distinct from old.aprovacao then new.decidida_em := now(); end if;
    return new;
  end if;
  if tg_op = 'INSERT' then
    new.aprovacao := 'pendente'; new.motivo_recusa := null; new.decidida_em := null;
    return new;
  end if;
  v_arte := (new.titulo, new.descricao, new.subtitulo, new.chamada, new.banner_url, new.cor_fundo, new.cor_texto, new.desconto_pct)
        is distinct from (old.titulo, old.descricao, old.subtitulo, old.chamada, old.banner_url, old.cor_fundo, old.cor_texto, old.desconto_pct);
  if v_arte or (old.aprovacao = 'recusada' and new.aprovacao is not distinct from old.aprovacao) then
    new.aprovacao := 'pendente'; new.motivo_recusa := null; new.decidida_em := null;
  elsif new.aprovacao is distinct from old.aprovacao and serramoda.eh_admin() then
    new.decidida_em := now();                       -- decisão do shopping
  else
    new.aprovacao := old.aprovacao; new.motivo_recusa := old.motivo_recusa; new.decidida_em := old.decidida_em;
  end if;
  return new;
end $$;
