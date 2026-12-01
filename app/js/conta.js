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
        <div class="campo"><label>Markup padrão da loja (preço de venda ÷ custo)</label>
          <input name="markup_padrao" type="number" step="0.1" min="1" max="10" value="${Number(l.markup_padrao || 2.2)}"></div>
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


/* =====================================================================
   BLOCO 02 — AGENDAR VISITA AO SHOPPING (com o consultor/afiliado)
   ===================================================================== */
SM.rota('visita', async (tela) => {
  const l = SM.estado.lojista;
  const visitas = await SM.q(SM.db.from('visitas').select('*').eq('lojista_id', l.id).order('data', { ascending: false }));
  const amanha = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
  const nomes = { solicitada: ['Aguardando confirmação', 'alerta'], confirmada: ['Confirmada', 'ok'],
                  realizada: ['Realizada', 'info'], cancelada: ['Cancelada', 'erro'] };
  tela.innerHTML = `${SM.cabecalho('Visitar o shopping', 'Quer ver as peças de perto? Agende sua visita e um consultor do Grupo Serra Moda recebe você.')}
    <div class="grade-painel">
      <form id="form-visita" class="cartao c6">
        <h2>Nova visita</h2>
        <div class="grade-campos">
          <div class="campo"><label>Data</label><input type="date" name="data" required min="${amanha}" value="${amanha}"></div>
          <div class="campo"><label>Quantas pessoas</label><input type="number" name="pessoas" min="1" max="60" value="2"></div>
          <div class="campo inteiro"><label>O que você procura?</label>
            <textarea name="observacao" rows="3" placeholder="Ex.: tricô feminino e jeans, quero conhecer as marcas novas"></textarea></div>
        </div>
        <button class="botao" type="submit">Solicitar visita</button>
        <p class="pequeno suave">Seus pedidos feitos na visita entram no app automaticamente — com a garantia do shopping.</p>
      </form>
      <div class="cartao c6"><h2>Minhas visitas</h2>
        ${visitas.length ? `<div class="lista">${visitas.map((v) => `<div class="linha-flex"><b>${SM.data(v.data)}</b>
          <span class="suave pequeno">${v.pessoas} pessoa(s)</span><span class="espaco"></span>
          <span class="etiqueta ${nomes[v.status][1]}">${nomes[v.status][0]}</span></div>`).join('')}</div>`
          : '<p class="suave">Nenhuma visita agendada ainda.</p>'}
      </div>
    </div>`;
  SM.$('#form-visita').addEventListener('submit', (ev) => {
    ev.preventDefault();
    const d = Object.fromEntries(new FormData(ev.target));
    SM.ocupado(SM.$('button', ev.target), async () => {
      try {
        await SM.q(SM.db.from('visitas').insert({ lojista_id: l.id, afiliado_id: l.afiliado_id, data: d.data,
          pessoas: Number(d.pessoas) || 1, observacao: d.observacao || null }));
        SM.aviso('Visita solicitada! O shopping vai confirmar pelo WhatsApp.', 'ok');
        SM.mostrarTela();
      } catch (e) { SM.erro(e); }
    });
  });
});
