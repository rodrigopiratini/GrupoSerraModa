/* =====================================================================
   GRUPO SERRA MODA — USUÁRIOS E ACESSOS (equipe da loja ou da marca)
   Como funciona:
   1) o responsável convida pelo e-mail (e escolhe o perfil);
   2) se a pessoa já tem conta no app, o acesso é liberado na hora;
   3) se não tem, ela recebe o convite (WhatsApp ou e-mail copiado),
      cria a conta com aquele e-mail e senha própria, e o acesso entra sozinho.
   Não existe token nem senha provisória: cada pessoa cria a sua senha.
   ===================================================================== */


/* =====================================================================
   BLOCO 01 — PERFIS E TEXTO DO CONVITE
   ===================================================================== */
SM.perfis = {
  dono: ['Responsável', 'Tudo: dados da empresa, financeiro, configurações e equipe'],
  equipe: ['Equipe', 'Uso do dia a dia: pedidos, vendas, catálogo. Não mexe na equipe nem nos dados da empresa'],
};

SM.textoConvite = (empresa, nome, email) =>
  `Olá${nome ? ', ' + nome : ''}! Você foi convidado(a) para acessar *${empresa}* no app Serra Moda.\n\n`
  + `1) Abra: ${SM.cfg.endereco}\n`
  + `2) Toque em "Criar conta" e use este e-mail: ${email}\n`
  + '3) Crie a sua senha. Pronto: o acesso aparece sozinho.\n\n'
  + 'Se você já tem conta no app com este e-mail, é só entrar.';

// Janela com o convite pronto para enviar
SM.janelaConvite = (empresa, nome, email, jaLiberado = false) => {
  const txt = SM.textoConvite(empresa, nome, email);
  const fundo = document.createElement('div');
  fundo.className = 'janela-fundo';
  fundo.innerHTML = `<div class="janela">
    <h2>${jaLiberado ? 'Acesso liberado' : 'Convite criado'}</h2>
    <p class="suave" style="margin-top:0">${jaLiberado
      ? `<b>${SM.esc(email)}</b> já tinha conta no app: o acesso já está ativo. Avise a pessoa:`
      : `Envie o convite para <b>${SM.esc(email)}</b>. Quando a pessoa criar a conta com este e-mail, o acesso entra sozinho.`}</p>
    <pre class="convite-texto">${SM.esc(txt)}</pre>
    <div class="linha-flex"><button class="botao secundario" data-r="copiar">Copiar texto</button>
      <a class="botao secundario" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(txt)}">Enviar pelo WhatsApp</a>
      <a class="botao secundario" href="mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent('Seu acesso ao app Serra Moda')}&body=${encodeURIComponent(txt)}">Enviar por e-mail</a>
      <span class="espaco"></span><button class="botao" data-r="ok">Pronto</button></div></div>`;
  document.body.appendChild(fundo);
  fundo.addEventListener('click', async (ev) => {
    const r = ev.target.dataset.r;
    if (r === 'copiar') { try { await navigator.clipboard.writeText(txt); SM.aviso('Convite copiado!', 'ok'); } catch { SM.aviso('Não deu para copiar: selecione o texto.'); } return; }
    if (r === 'ok' || ev.target === fundo) fundo.remove();
  });
};


/* =====================================================================
   BLOCO 02 — PAINEL DE USUÁRIOS (vai dentro da tela Conta / Minha loja)
   alvo: { fornecedor } ou { lojista }   empresa: nome mostrado no convite
   ===================================================================== */
SM.gestaoEquipe = async (el, alvo, empresa) => {
  const args = { p_fornecedor: alvo.fornecedor || null, p_lojista: alvo.lojista || null };
  const dados = await SM.q(SM.db.rpc('listar_equipe', args));
  const { membros, convites } = dados;
  const quando = (d) => {
    if (!d) return '<span class="suave">nunca entrou</span>';
    const dias = Math.floor((Date.now() - new Date(d)) / 86400000);
    return dias <= 0 ? 'hoje' : dias === 1 ? 'ontem' : `há ${dias} dias`;
  };

  el.innerHTML = `
    <div class="kpis">
      <div class="kpi"><small>Pessoas com acesso</small><b>${membros.length}</b><span>${membros.filter((m) => m.papel === 'dono').length} responsável(is)</span></div>
      <div class="kpi ${convites.length ? 'alerta' : ''}"><small>Convites esperando</small><b>${convites.length}</b><span>ainda não criaram a conta</span></div>
      <div class="kpi"><small>Ativos nos últimos 7 dias</small><b>${membros.filter((m) => m.ultimo_acesso && Date.now() - new Date(m.ultimo_acesso) < 7 * 86400000).length}</b><span>entraram no app</span></div>
    </div>
    <div class="grade-painel">
      <form class="cartao c4" id="f-convite"><h2>Convidar pessoa</h2>
        <div class="campo"><label>Nome</label><input name="nome" placeholder="Ex.: Ana (vendas)"></div>
        <div class="campo"><label>E-mail</label><input name="email" type="email" required placeholder="pessoa@email.com"></div>
        <div class="campo"><label>Perfil</label><div class="seletor-situacao">${Object.entries(SM.perfis).map(([k, [n]]) =>
          `<label><input type="radio" name="papel" value="${k}" ${k === 'equipe' ? 'checked' : ''}><span>${n}</span></label>`).join('')}</div>
          <span class="pequeno suave" id="desc-perfil">${SM.perfis.equipe[1]}</span></div>
        <button class="botao largo">Convidar</button>
        <ol class="passos-convite">
          <li>Você convida pelo e-mail.</li>
          <li>A pessoa recebe o convite (WhatsApp ou e-mail) e cria a conta com <b>esse e-mail</b> e a senha dela.</li>
          <li>O acesso aparece sozinho. Para tirar, é só remover aqui.</li></ol>
      </form>
      <div class="cartao c8 rolagem"><h2>Usuários <span class="espaco"></span><span class="info-h">clique no título da coluna para ordenar</span></h2>
        <table class="tabela compacta"><thead><tr><th>Pessoa</th><th>Perfil</th><th>Desde</th><th>Último acesso</th><th></th></tr></thead>
        <tbody>${membros.map((m) => `<tr>
          <td><div class="celula-nome"><span class="monograma">${SM.esc(SM.iniciais(m.nome))}</span>
            <div><b>${SM.esc(m.nome)}</b>${m.eu ? ' <span class="etiqueta">você</span>' : ''}<span class="sub">${SM.esc(m.email)}</span></div></div></td>
          <td><select data-papel="${m.id}" class="entrada" style="width:150px" ${m.eu ? 'disabled' : ''}>${Object.entries(SM.perfis).map(([k, [n]]) =>
            `<option value="${k}" ${k === m.papel ? 'selected' : ''}>${n}</option>`).join('')}</select></td>
          <td data-ordem="${new Date(m.desde).getTime()}">${SM.data(m.desde)}</td>
          <td data-ordem="${m.ultimo_acesso ? new Date(m.ultimo_acesso).getTime() : 0}">${quando(m.ultimo_acesso)}</td>
          <td class="acoes">${m.eu ? '' : `<button class="botao perigo pequeno" data-remover="${m.id}" data-nome="${SM.esc(m.nome)}">Remover</button>`}</td></tr>`).join('')}
        ${convites.map((c) => `<tr class="convite-linha">
          <td><div class="celula-nome"><span class="monograma vazio">✉</span>
            <div><b>${SM.esc(c.nome || c.email)}</b> <span class="etiqueta alerta">convite enviado</span><span class="sub">${SM.esc(c.email)}</span></div></div></td>
          <td>${SM.perfis[c.papel][0]}</td><td data-ordem="${new Date(c.criado_em).getTime()}">${SM.data(c.criado_em)}</td><td><span class="suave">aguardando criar a conta</span></td>
          <td class="acoes"><button class="botao secundario pequeno" data-reenviar="${SM.esc(c.email)}" data-nome="${SM.esc(c.nome || '')}">Reenviar</button>
            <button class="botao perigo pequeno" data-cancelar="${c.id}">Cancelar</button></td></tr>`).join('')}
        </tbody></table></div>
    </div>`;

  const recarregar = () => SM.gestaoEquipe(el, alvo, empresa);
  const fc = SM.$('#f-convite', el);
  fc.addEventListener('change', () => { SM.$('#desc-perfil', el).textContent = SM.perfis[fc.papel.value][1]; });
  fc.addEventListener('submit', (ev) => {
    ev.preventDefault();
    const email = fc.email.value.trim(), nome = fc.nome.value.trim();
    SM.ocupado(SM.$('button', fc), async () => {
      try {
        const r = await SM.q(SM.db.rpc('convidar_membro', { p_email: email, p_nome: nome || null, ...args, p_papel: fc.papel.value }));
        SM.janelaConvite(empresa, nome, email, r === 'liberado');
        recarregar();
      } catch (e) { SM.erro(e); }
    });
  });
  SM.$$('[data-papel]', el).forEach((s) => s.addEventListener('change', async () => {
    try { await SM.q(SM.db.rpc('alterar_membro', { p_membro: s.dataset.papel, p_papel: s.value })); SM.aviso('Perfil alterado.', 'ok'); }
    catch (e) { SM.erro(e); recarregar(); }
  }));
  SM.$$('[data-remover]', el).forEach((b) => b.addEventListener('click', async () => {
    if (!(await SM.confirmar(`Remover o acesso de ${b.dataset.nome}?`, 'A pessoa deixa de ver esta empresa no app na hora. A conta dela continua existindo.', { botao: 'Remover acesso', perigo: true }))) return;
    try { await SM.q(SM.db.rpc('remover_membro', { p_membro: b.dataset.remover })); SM.aviso('Acesso removido.', 'ok'); recarregar(); }
    catch (e) { SM.erro(e); }
  }));
  SM.$$('[data-cancelar]', el).forEach((b) => b.addEventListener('click', async () => {
    try { await SM.q(SM.db.rpc('cancelar_convite', { p_convite: b.dataset.cancelar })); SM.aviso('Convite cancelado.', 'ok'); recarregar(); }
    catch (e) { SM.erro(e); }
  }));
  SM.$$('[data-reenviar]', el).forEach((b) => b.addEventListener('click', () => SM.janelaConvite(empresa, b.dataset.nome, b.dataset.reenviar)));
};
