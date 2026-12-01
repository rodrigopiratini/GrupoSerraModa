/* =====================================================================
   GRUPO SERRA MODA — ACESSO (entrar, criar conta, cadastro da loja)
   ===================================================================== */


/* =====================================================================
   BLOCO 01 — MOSTRA/ESCONDE O TOPO E OS MENUS
   ===================================================================== */
SM.modoTelaCheia = (ligado) => {
  document.body.classList.toggle('sem-menu', ligado);
  SM.$('#topo').hidden = ligado;
  SM.$('#menu-baixo').hidden = ligado;
  if (ligado) { SM.$('#faixa').hidden = true; delete document.body.dataset.portal; }
};


/* =====================================================================
   BLOCO 02 — CARREGA QUEM É A PESSOA, SUA LOJA E SEU FORNECEDOR
   ===================================================================== */
SM.carregarAcesso = async () => {
  SM.estado.acesso = await SM.q(SM.db.rpc('meu_acesso'));
  const lojas = SM.estado.acesso.lojistas || [];
  const forns = SM.estado.acesso.fornecedores || [];
  const loja = lojas.find((l) => l.id === localStorage.getItem('serramoda-loja')) || lojas[0];
  const forn = forns.find((f) => f.id === localStorage.getItem('serramoda-forn')) || forns[0];

  const [lojista, fornecedor] = await Promise.all([
    loja ? SM.q(SM.db.from('lojistas').select('*').eq('id', loja.id).single()) : null,
    forn ? SM.q(SM.db.from('fornecedores').select('*').eq('id', forn.id).single()) : null,
  ]);
  SM.estado.lojista = lojista ? { ...lojista, papel: loja.papel } : null;
  SM.estado.fornecedor = fornecedor ? { ...fornecedor, papel: forn.papel } : null;
  if (loja) localStorage.setItem('serramoda-loja', loja.id);
  if (forn) localStorage.setItem('serramoda-forn', forn.id);
  delete document.body.dataset.portal;   // força remontar os menus
  SM.atualizarCarrinhoQtd();
};

SM.atualizarFaixa = (portal = 'lojista') => {
  const faixa = SM.$('#faixa');
  const l = SM.estado.lojista;
  faixa.className = 'faixa';
  faixa.hidden = true;
  if (portal !== 'lojista' || !l) return;
  if (l.situacao === 'pendente') {
    faixa.textContent = 'Seu cadastro está em análise pelo shopping. Você já pode ver o catálogo e montar o carrinho; '
      + 'a finalização do pedido é liberada após a aprovação.';
    faixa.hidden = false;
  } else if (l.situacao === 'bloqueado' || l.situacao === 'recusado') {
    faixa.className = 'faixa erro';
    faixa.textContent = `Cadastro ${l.situacao}. ${l.motivo_situacao || 'Fale com a administração do shopping.'}`;
    faixa.hidden = false;
  }
};


/* =====================================================================
   BLOCO 03 — TELA DE ENTRADA (entrar / criar conta / esqueci a senha)
   ===================================================================== */
SM.telaEntrada = (tela, modo = 'entrar') => {
  SM.modoTelaCheia(true);
  const textos = {
    entrar: ['Entrar', 'Entrar'],
    criar: ['Criar conta', 'Criar conta'],
    esqueci: ['Recuperar senha', 'Enviar link'],
    nova: ['Nova senha', 'Salvar nova senha'],
  };
  tela.innerHTML = `
  <div class="entrada-pagina">
    <section class="entrada-lado">
      <img src="img/logo-512.png" alt="Moda Serra Atacado" style="width:132px;height:132px;margin-bottom:1.25rem">
      <small style="letter-spacing:.14em;color:#bfb8ba;font-weight:600">GRUPO SERRA MODA • FARROUPILHA/RS</small>
      <h1>O atacado da Serra Gaúcha, na palma da mão.</h1>
      <p>Todas as marcas do shopping num só app — com compra garantida, crédito a prazo e entrega em todo o Brasil.</p>
      <ul>
        <li><b>Lojista:</b> compre de várias marcas num só carrinho, repita pedidos e controle suas contas</li>
        <li><b>Fornecedor:</b> receba pedidos, registre vendas do balcão, acompanhe clientes e recebíveis</li>
        <li><b>Shopping:</b> painel executivo, crédito garantido, afiliados e mídia no app</li>
      </ul>
      <div class="selo-grupo">
        <small>Uma plataforma do Grupo Serra Moda</small>
        <div class="linha-flex">
          <img src="img/grupo-serramoda.png" alt="Grupo Serra Moda">
          <img src="img/shopping-585.jpg" alt="Shopping de Atacado 585">
          <img src="img/farroupilhas-center.jpg" alt="Shopping de Atacado Farroupilha's Center">
        </div>
      </div>
    </section>
    <section class="entrada-form">
      <div class="cartao">
        ${modo === 'entrar' || modo === 'criar' ? `
        <div class="abas">
          <button type="button" data-modo="entrar" class="${modo === 'entrar' ? 'ativo' : ''}">Entrar</button>
          <button type="button" data-modo="criar" class="${modo === 'criar' ? 'ativo' : ''}">Criar conta</button>
        </div>` : `<h2>${textos[modo][0]}</h2>`}
        <form id="form-entrada">
          ${modo !== 'nova' ? `
          <div class="campo"><label>E-mail</label>
            <input type="email" name="email" required autocomplete="email"></div>` : ''}
          ${modo !== 'esqueci' ? `
          <div class="campo"><label>${modo === 'nova' ? 'Nova senha' : 'Senha'}</label>
            <input type="password" name="senha" required minlength="6"
                   autocomplete="${modo === 'entrar' ? 'current-password' : 'new-password'}"></div>` : ''}
          <button class="botao largo" type="submit">${textos[modo][1]}</button>
        </form>
        <p class="centro pequeno mt">
          ${modo === 'entrar' ? '<button class="link" data-modo="esqueci">Esqueci minha senha</button>' : ''}
          ${modo === 'esqueci' ? '<button class="link" data-modo="entrar">Voltar para entrar</button>' : ''}
        </p>
        <div id="msg-entrada" class="pequeno suave centro"></div>
        ${modo === 'entrar' ? `<div class="margem-box centro pequeno" style="margin-bottom:0">
          Quer conhecer antes? <b>Entre na demonstração</b> e navegue pelos três portais.<br>
          <button type="button" class="botao secundario pequeno mt" id="entrar-demo">Entrar na demonstração</button></div>` : ''}
      </div>
    </section>
  </div>`;

  SM.$$('[data-modo]', tela).forEach((b) =>
    b.addEventListener('click', () => SM.telaEntrada(tela, b.dataset.modo)));
  SM.$('#entrar-demo')?.addEventListener('click', () => {
    const f = SM.$('#form-entrada');
    f.email.value = 'lojista.demo@example.com';
    f.senha.value = 'demo-serramoda-26';
    f.requestSubmit();
  });

  SM.$('#form-entrada').addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const f = ev.target;
    const email = f.email ? f.email.value.trim() : null;
    const senha = f.senha ? f.senha.value : null;
    const msg = SM.$('#msg-entrada');
    await SM.ocupado(SM.$('button[type=submit]', f), async () => {
      try {
        if (modo === 'entrar') {
          const { error } = await SM.db.auth.signInWithPassword({ email, password: senha });
          if (error) throw new Error(/Invalid login/i.test(error.message) ? 'E-mail ou senha incorretos.'
            : /not confirmed/i.test(error.message) ? 'Confirme seu e-mail antes de entrar (veja sua caixa de entrada).'
            : error.message);
        } else if (modo === 'criar') {
          const { data, error } = await SM.db.auth.signUp({
            email, password: senha, options: { emailRedirectTo: SM.cfg.endereco } });
          if (error) throw error;
          if (!data.session) {
            msg.innerHTML = '<b>Quase lá!</b> Enviamos um link de confirmação para o seu e-mail. '
              + 'Clique nele e depois volte aqui para entrar.';
            f.reset();
          }
        } else if (modo === 'esqueci') {
          const { error } = await SM.db.auth.resetPasswordForEmail(email, { redirectTo: SM.cfg.endereco });
          if (error) throw error;
          msg.textContent = 'Se o e-mail estiver cadastrado, você vai receber um link para criar uma nova senha.';
        } else if (modo === 'nova') {
          const { error } = await SM.db.auth.updateUser({ password: senha });
          if (error) throw error;
          SM.aviso('Senha alterada!', 'ok');
          location.hash = '#/inicio';
          await SM.aoEntrar();
        }
      } catch (e) { SM.erro(e); }
    });
  });
};


/* =====================================================================
   BLOCO 04 — CADASTRO DA LOJA (primeiro acesso)
   ===================================================================== */
SM.telaCadastroLoja = (tela) => {
  SM.modoTelaCheia(true);
  const codigo = localStorage.getItem('serramoda-indicacao') || '';
  tela.innerHTML = `
  <div class="tela" style="max-width:760px;padding-bottom:3rem">
    <div class="titulo-tela"><img src="img/logo-192.png" alt="Moda Serra" style="width:56px;height:56px">
      <div><h1>Cadastre sua loja</h1>
      <p class="suave" style="margin:0">Venda no atacado é exclusiva para lojistas com CNPJ.
      O shopping analisa o cadastro e libera a compra.</p></div></div>
    <form id="form-loja" class="cartao">
      <div class="grade-campos">
        <div class="campo"><label>Nome da loja *</label><input name="nome_fantasia" required></div>
        <div class="campo"><label>Razão social</label><input name="razao_social"></div>
        <div class="campo"><label>CNPJ *</label><input name="cnpj" required inputmode="numeric" placeholder="00.000.000/0000-00"></div>
        <div class="campo"><label>Inscrição estadual</label><input name="inscricao_estadual"></div>
        <div class="campo"><label>WhatsApp *</label><input name="whatsapp" required inputmode="tel" placeholder="(00) 00000-0000"></div>
        <div class="campo"><label>E-mail</label><input name="email" type="email" value="${SM.esc(SM.estado.usuario.email)}"></div>
        <div class="campo"><label>CEP</label><input name="cep" inputmode="numeric" placeholder="00000-000"></div>
        <div class="campo"><label>Endereço</label><input name="endereco"></div>
        <div class="campo"><label>Número</label><input name="numero"></div>
        <div class="campo"><label>Complemento</label><input name="complemento"></div>
        <div class="campo"><label>Bairro</label><input name="bairro"></div>
        <div class="campo"><label>Cidade *</label><input name="cidade" required></div>
        <div class="campo"><label>UF *</label><input name="uf" required maxlength="2" style="text-transform:uppercase"></div>
        <div class="campo"><label>Código de quem indicou (opcional)</label>
          <input name="codigo" value="${SM.esc(codigo)}" style="text-transform:uppercase" placeholder="Ex.: JOAO10"></div>
      </div>
      <div class="linha-flex mt">
        <button type="button" class="botao secundario" id="sair-cadastro">Sair</button>
        <span class="espaco"></span>
        <button class="botao" type="submit">Enviar cadastro</button>
      </div>
    </form>
  </div>`;

  const f = SM.$('#form-loja');
  f.cnpj.addEventListener('input', () => { f.cnpj.value = SM.mascaraCnpj(f.cnpj.value); });
  f.whatsapp.addEventListener('input', () => { f.whatsapp.value = SM.mascaraFone(f.whatsapp.value); });
  f.cep.addEventListener('blur', () => SM.buscarCep(f));
  SM.$('#sair-cadastro').addEventListener('click', SM.sair);

  f.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const dados = Object.fromEntries(new FormData(f));
    const codigoInd = dados.codigo; delete dados.codigo;
    dados.uf = (dados.uf || '').toUpperCase();
    await SM.ocupado(SM.$('button[type=submit]', f), async () => {
      try {
        await SM.q(SM.db.rpc('cadastrar_lojista', { p_dados: dados, p_codigo_afiliado: codigoInd || null }));
        localStorage.removeItem('serramoda-indicacao');
        SM.aviso('Cadastro enviado! O shopping vai analisar.', 'ok');
        await SM.aoEntrar();
      } catch (e) { SM.erro(e); }
    });
  });
};

// Preenche o endereço pelo CEP (serviço público ViaCEP)
SM.buscarCep = async (f) => {
  const cep = SM.digitos(f.cep.value);
  if (cep.length !== 8) return;
  try {
    const r = await fetch(`https://viacep.com.br/ws/${cep}/json/`).then((x) => x.json());
    if (r.erro) return;
    f.endereco.value = f.endereco.value || r.logradouro || '';
    f.bairro.value = f.bairro.value || r.bairro || '';
    f.cidade.value = r.localidade || f.cidade.value;
    f.uf.value = r.uf || f.uf.value;
  } catch { /* sem internet ou serviço fora: o lojista digita */ }
};


/* =====================================================================
   BLOCO 05 — ENTRAR E SAIR
   ===================================================================== */
SM.aoEntrar = async () => {
  try {
    await SM.carregarAcesso();
  } catch (e) { SM.erro(e); }
  // Sem endereço definido: abre o último portal usado (ou o primeiro disponível)
  if (!location.hash || location.hash === '#/' || location.hash.includes('access_token')) {
    const portais = SM.meusPortais();
    const p = portais.includes(localStorage.getItem('serramoda-portal')) ? localStorage.getItem('serramoda-portal') : portais[0];
    if (p) { location.hash = `#/${SM.portais[p].prefixo}${SM.portais[p].inicio}`; return; }
  }
  SM.mostrarTela();
};

SM.sair = async () => {
  await SM.db.auth.signOut();
  SM.estado.usuario = null;
  SM.estado.lojista = null;
  SM.estado.fornecedor = null;
  SM.estado.acesso = null;
  location.hash = '';
  SM.mostrarTela();
};
