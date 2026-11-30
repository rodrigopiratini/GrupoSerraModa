/* =====================================================================
   GRUPO SERRA MODA — CONTA (dados da loja, equipe, sair)
   ===================================================================== */


/* =====================================================================
   BLOCO 01 — TELA CONTA
   ===================================================================== */
SM.rota('conta', async (tela) => {
  const l = SM.estado.lojista;
  const dono = l.papel === 'dono';
  const lojas = SM.estado.acesso.lojistas || [];
  const equipe = dono ? await SM.q(SM.db.from('membros').select('id,user_id,papel,criado_em').eq('lojista_id', l.id)) : [];
  const situacao = { pendente: ['Em análise', 'alerta'], aprovado: ['Aprovado', 'ok'],
                     bloqueado: ['Bloqueado', 'erro'], recusado: ['Recusado', 'erro'] }[l.situacao];

  tela.innerHTML = `
    <div class="titulo-tela"><h1>Minha conta</h1>
      <span class="etiqueta ${situacao[1]}">${situacao[0]}</span></div>

    <div class="linha-flex mb">
      <a class="botao secundario" href="#/favoritos">Favoritos</a>
      ${lojas.length > 1 ? `<select class="entrada" id="trocar-loja" style="width:auto">
        ${lojas.map((x) => `<option value="${x.id}" ${x.id === l.id ? 'selected' : ''}>${SM.esc(x.nome)}</option>`).join('')}
      </select>` : ''}
      <span class="espaco"></span>
      <button class="botao secundario" id="sair">Sair</button>
    </div>

    <form id="form-conta" class="cartao">
      <h2>Dados da loja</h2>
      <p class="pequeno suave">CNPJ ${SM.esc(SM.mascaraCnpj(l.cnpj))} • Entrou como ${SM.esc(SM.estado.usuario.email)}</p>
      <div class="grade-campos">
        <div class="campo"><label>Nome da loja</label><input name="nome_fantasia" required value="${SM.esc(l.nome_fantasia)}"></div>
        <div class="campo"><label>Razão social</label><input name="razao_social" value="${SM.esc(l.razao_social)}"></div>
        <div class="campo"><label>Inscrição estadual</label><input name="inscricao_estadual" value="${SM.esc(l.inscricao_estadual)}"></div>
        <div class="campo"><label>WhatsApp</label><input name="whatsapp" value="${SM.esc(SM.mascaraFone(l.whatsapp))}"></div>
        <div class="campo"><label>E-mail</label><input name="email" type="email" value="${SM.esc(l.email)}"></div>
        <div class="campo"><label>CEP</label><input name="cep" value="${SM.esc(l.cep)}"></div>
        <div class="campo"><label>Endereço</label><input name="endereco" value="${SM.esc(l.endereco)}"></div>
        <div class="campo"><label>Número</label><input name="numero" value="${SM.esc(l.numero)}"></div>
        <div class="campo"><label>Complemento</label><input name="complemento" value="${SM.esc(l.complemento)}"></div>
        <div class="campo"><label>Bairro</label><input name="bairro" value="${SM.esc(l.bairro)}"></div>
        <div class="campo"><label>Cidade</label><input name="cidade" value="${SM.esc(l.cidade)}"></div>
        <div class="campo"><label>UF</label><input name="uf" maxlength="2" value="${SM.esc(l.uf)}" style="text-transform:uppercase"></div>
      </div>
      ${dono ? '<button class="botao" type="submit">Salvar alterações</button>'
        : '<p class="pequeno suave">Só o responsável pela loja pode alterar estes dados.</p>'}
    </form>

    ${dono ? `<section class="cartao">
      <h2>Equipe</h2>
      <p class="pequeno suave">Dê acesso a funcionários da sua loja. A pessoa precisa criar a conta no app antes,
        com o e-mail que você vai informar.</p>
      <p>${equipe.length} pessoa(s) com acesso.</p>
      <form id="form-equipe" class="linha-flex">
        <input class="entrada" name="email" type="email" required placeholder="E-mail da pessoa" style="flex:1;min-width:220px">
        <button class="botao" type="submit">Dar acesso</button>
      </form>
    </section>` : ''}`;

  const f = SM.$('#form-conta');
  f.whatsapp.addEventListener('input', () => { f.whatsapp.value = SM.mascaraFone(f.whatsapp.value); });
  f.cep.addEventListener('blur', () => SM.buscarCep(f));
  SM.$('#sair').addEventListener('click', SM.sair);
  SM.$('#trocar-loja')?.addEventListener('change', async (ev) => {
    localStorage.setItem('serramoda-loja', ev.target.value);
    await SM.aoEntrar();
  });

  f.addEventListener('submit', (ev) => {
    ev.preventDefault();
    if (!dono) return;
    const dados = Object.fromEntries(new FormData(f));
    dados.uf = (dados.uf || '').toUpperCase() || null;
    dados.whatsapp = SM.digitos(dados.whatsapp) || null;
    SM.ocupado(SM.$('button[type=submit]', f), async () => {
      try {
        SM.estado.lojista = { ...(await SM.q(SM.db.from('lojistas').update(dados).eq('id', l.id).select().single())), papel: l.papel };
        SM.aviso('Dados salvos!', 'ok');
      } catch (e) { SM.erro(e); }
    });
  });

  SM.$('#form-equipe')?.addEventListener('submit', (ev) => {
    ev.preventDefault();
    const email = ev.target.email.value.trim();
    SM.ocupado(SM.$('button', ev.target), async () => {
      try {
        await SM.q(SM.db.rpc('vincular_membro', { p_email: email, p_lojista: l.id, p_papel: 'equipe' }));
        SM.aviso(`Acesso liberado para ${email}.`, 'ok');
        SM.mostrarTela();
      } catch (e) { SM.erro(e); }
    });
  });
});
