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
  if (ligado) SM.$('#faixa').hidden = true;
};


/* =====================================================================
   BLOCO 02 — CARREGA QUEM É A PESSOA E QUAL LOJA ELA USA
   ===================================================================== */
SM.carregarAcesso = async () => {
  SM.estado.acesso = await SM.q(SM.db.rpc('meu_acesso'));
  const lojas = SM.estado.acesso.lojistas || [];
  const escolhida = localStorage.getItem('serramoda-loja');
  const loja = lojas.find((l) => l.id === escolhida) || lojas[0];

  SM.estado.lojista = loja
    ? await SM.q(SM.db.from('lojistas').select('*').eq('id', loja.id).single())
    : null;
  if (SM.estado.lojista) {
    SM.estado.lojista.papel = loja.papel;
    localStorage.setItem('serramoda-loja', loja.id);
  }
  SM.atualizarFaixa();
  SM.atualizarCarrinhoQtd();
};

SM.atualizarFaixa = () => {
  const faixa = SM.$('#faixa');
  const l = SM.estado.lojista;
  faixa.className = 'faixa';
  faixa.hidden = true;
  if (!l) return;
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
      <img src="icone.svg" alt="" style="width:56px;margin-bottom:1rem">
      <h1>Serra Moda Atacado</h1>
      <p>Todas as confecções e malharias do shopping, sem sair da sua loja.</p>
      <ul>
        <li>Compre de vários fornecedores num só carrinho</li>
        <li>Repita pedidos e reponha estoque em poucos cliques</li>
        <li>Acompanhe entregas e contas a pagar num só lugar</li>
      </ul>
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
      </div>
    </section>
  </div>`;

  SM.$$('[data-modo]', tela).forEach((b) =>
    b.addEventListener('click', () => SM.telaEntrada(tela, b.dataset.modo)));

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
    <div class="titulo-tela"><img src="icone.svg" alt="" style="width:40px">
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
    SM.modoTelaCheia(!SM.estado.lojista);
    if (SM.estado.lojista) SM.atualizarFaixa();
  } catch (e) { SM.erro(e); }
  SM.mostrarTela();
};

SM.sair = async () => {
  await SM.db.auth.signOut();
  SM.estado.usuario = null;
  SM.estado.lojista = null;
  location.hash = '';
  SM.mostrarTela();
};
