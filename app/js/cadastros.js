/* =====================================================================
   GRUPO SERRA MODA — CADASTROS E CONFIGURAÇÕES
   • Formas de pagamento abertas (cadastre qualquer forma, com a regra dela)
   • "+ Nova forma de pagamento" direto no seletor, sem sair da tela
   • Ficha completa do lojista e da marca (portal do Shopping)
   • Configurações da marca para cada cliente (portal do Fornecedor)
   ===================================================================== */


/* =====================================================================
   BLOCO 01 — FORMAS DE PAGAMENTO (carregar, nomes e regras)
   ===================================================================== */
SM.formas = [];
SM.carregarFormas = async () => {
  try {
    SM.formas = await SM.q(SM.db.from('formas_pagamento').select('*').order('ordem').order('nome'));
    SM.nomes.forma = Object.fromEntries(SM.formas.map((f) => [f.codigo, f.nome]));
  } catch (e) { console.warn('formas de pagamento', e); }
};
SM.formaInfo = (cod) => SM.formas.find((f) => f.codigo === cod) || { codigo: cod, nome: SM.nomes.forma[cod] || cod, aprovacao: 'nunca', garantia: false };

SM.regrasForma = {
  nunca: ['Não passa pelo shopping', ''],
  acima_limite: ['Passa pelo shopping só acima do limite pré-aprovado', 'info'],
  sempre: ['Toda venda passa pela liberação do shopping', 'alerta'],
};
SM.etiquetaRegra = (f) => !f.garantia ? '<span class="etiqueta">Sem garantia do shopping</span>'
  : `<span class="etiqueta ${SM.regrasForma[f.aprovacao][1]}">${SM.regrasForma[f.aprovacao][0]}</span>`;

// O que acontece com a venda nesta forma (texto curto para avisos)
SM.avisoForma = (cod) => {
  const f = SM.formaInfo(cod);
  if (!f.garantia) return '';
  if (f.aprovacao === 'sempre') return `🔒 ${f.nome}: a venda passa pela liberação do shopping antes de seguir.`;
  if (f.aprovacao === 'acima_limite') return `${f.nome}: liberado na hora se couber no limite pré-aprovado do cliente; acima disso, passa pelo shopping.`;
  return '';
};

// Seletor pronto, com a opção "+ Nova forma de pagamento…" no fim
SM.selectForma = (nome, atual, fornecedor = SM.fid(), extra = '') => {
  const lista = SM.formas.filter((f) => (f.ativo || f.codigo === atual) && (!f.fornecedor_id || f.fornecedor_id === fornecedor));
  return `<select name="${nome}" data-forma-sel data-forn="${fornecedor || ''}" data-anterior="${SM.esc(atual || lista[0]?.codigo || '')}" ${extra}>
    ${lista.map((f) => `<option value="${f.codigo}" ${f.codigo === atual ? 'selected' : ''}>${SM.esc(f.nome)}${f.fornecedor_id ? ' (da marca)' : ''}</option>`).join('')}
    <option value="__nova">＋ Nova forma de pagamento…</option></select>`;
};

// Janela para criar (ou editar) uma forma. Devolve o código salvo, ou null.
SM.janelaForma = (forma = null, fornecedor = null) => new Promise((resolve) => {
  const admin = !!SM.estado.acesso?.admin && SM.lerEndereco().portal === 'admin';
  const f = forma || { nome: '', descricao: '', aprovacao: 'nunca', garantia: false };
  const fundo = document.createElement('div');
  fundo.className = 'janela-fundo';
  fundo.innerHTML = `<form class="janela">
    <h2>${forma ? 'Editar forma de pagamento' : 'Nova forma de pagamento'}</h2>
    <p class="pequeno suave">${admin ? 'Vale para todas as marcas do shopping.' : 'Forma própria da sua marca. Ela fica disponível na hora, sem garantia do shopping.'}</p>
    <div class="campo"><label>Nome</label><input name="nome" required maxlength="40" value="${SM.esc(f.nome)}" placeholder="Ex.: Duplicata, Cartão BNDES, Crediário"></div>
    <div class="campo"><label>Descrição (opcional)</label><input name="descricao" value="${SM.esc(f.descricao || '')}" placeholder="Ex.: pago na maquininha da loja"></div>
    ${admin ? `<div class="campo"><label>Garantia do shopping</label>
        <label class="check"><input type="checkbox" name="garantia" ${f.garantia ? 'checked' : ''}> O shopping garante esta forma em caso de inadimplência</label></div>
      <div class="campo"><label>Liberação pelo shopping</label><select name="aprovacao">
        ${Object.entries(SM.regrasForma).map(([k, [n]]) => `<option value="${k}" ${k === f.aprovacao ? 'selected' : ''}>${n}</option>`).join('')}</select>
        <span class="pequeno suave">Só vale para formas com garantia.</span></div>
      <div class="campo"><label>Taxa do shopping (%)</label><input name="taxa" type="number" step="0.5" min="0" max="20" value="${forma ? Number(f.comissao_pct ?? (f.garantia ? 3 : 1.5)) : ''}" placeholder="vazio = 3% com garantia, 1,5% sem">
        <span class="pequeno suave">Cobrada da loja no fechamento do mês.</span></div>` : ''}
    <div class="linha-flex"><span class="espaco"></span><button type="button" class="botao secundario" data-fechar>Cancelar</button>
      <button class="botao">${forma ? 'Salvar' : 'Criar forma'}</button></div></form>`;
  document.body.appendChild(fundo);
  const fechar = (v) => { fundo.remove(); resolve(v); };
  SM.$('[data-fechar]', fundo).addEventListener('click', () => fechar(null));
  SM.$('input[name="nome"]', fundo).focus();
  SM.$('form', fundo).addEventListener('submit', (ev) => {
    ev.preventDefault();
    const d = Object.fromEntries(new FormData(ev.target));
    const dados = { nome: d.nome, descricao: d.descricao };
    if (forma) dados.codigo = forma.codigo;
    if (admin) { dados.garantia = !!d.garantia; dados.aprovacao = d.aprovacao; }
    if (!admin && !forma) dados.fornecedor_id = fornecedor || SM.fid();
    SM.ocupado(SM.$('button:not([type])', fundo), async () => {
      try {
        const cod = await SM.q(SM.db.rpc('salvar_forma_pagamento', { p_dados: dados }));
        if (admin && d.taxa !== '' && d.taxa !== undefined) await SM.q(SM.db.rpc('salvar_taxa_forma', { p_codigo: cod, p_pct: Number(d.taxa) }));
        await SM.carregarFormas();
        SM.aviso(forma ? 'Forma de pagamento salva!' : `“${d.nome}” criada!`, 'ok');
        fechar(cod);
      } catch (e) { SM.erro(e); }
    });
  });
});

// Escolheu "+ Nova forma…" em qualquer seletor: cria e já seleciona, sem sair da tela
document.addEventListener('change', async (ev) => {
  const sel = ev.target;
  if (!sel.matches?.('select[data-forma-sel]')) return;
  if (sel.value !== '__nova') { sel.dataset.anterior = sel.value; return; }
  ev.stopImmediatePropagation();
  sel.value = sel.dataset.anterior;
  const cod = await SM.janelaForma(null, sel.dataset.forn || null);
  if (!cod) return;
  const novo = document.createElement('div');
  novo.innerHTML = SM.selectForma(sel.name, cod, sel.dataset.forn || null);
  sel.innerHTML = novo.firstElementChild.innerHTML;
  sel.value = cod; sel.dataset.anterior = cod;
  sel.dispatchEvent(new Event('change', { bubbles: true }));
}, true);


/* =====================================================================
   BLOCO 02 — ABAS DENTRO DA GAVETA
   Uso: SM.abas('lojista', [['resumo','Visão geral', html], ...]) + SM.ligarAbas(corpo, 'lojista')
   ===================================================================== */
SM.abaAtual = {};
SM.abas = (chave, lista) => {
  const atual = lista.some((a) => a[0] === SM.abaAtual[chave]) ? SM.abaAtual[chave] : lista[0][0];
  return `<nav class="abas" data-abas="${chave}">${lista.map(([id, nome]) => `<button type="button" data-aba="${id}" class="${id === atual ? 'ativo' : ''}">${nome}</button>`).join('')}</nav>
    ${lista.map(([id, , html]) => `<div class="aba-conteudo" data-painel="${id}" ${id === atual ? '' : 'hidden'}>${html}</div>`).join('')}`;
};
SM.ligarAbas = (el, chave) => {
  SM.$$(`[data-abas="${chave}"] [data-aba]`, el).forEach((b) => b.addEventListener('click', () => {
    SM.abaAtual[chave] = b.dataset.aba;
    SM.$$(`[data-abas="${chave}"] [data-aba]`, el).forEach((x) => x.classList.toggle('ativo', x === b));
    SM.$$('[data-painel]', el).forEach((p) => { p.hidden = p.dataset.painel !== b.dataset.aba; });
  }));
};
SM.iniciais = (nome) => String(nome || '?').replace(/[^\p{L}\p{N} ]/gu, '').split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]).join('').toUpperCase() || '•';
SM.chave = (rotulo, campo) => `<label class="chave"><input type="checkbox" name="${campo.nome}" ${campo.valor ? 'checked' : ''}><span class="chave-trilho"></span>
  <span><b>${rotulo}</b>${campo.ajuda ? `<br><span class="pequeno suave">${campo.ajuda}</span>` : ''}</span></label>`;


/* =====================================================================
   BLOCO 03 — SHOPPING: CADASTRO DE FORMAS DE PAGAMENTO
   ===================================================================== */
SM.rota('a/formas', async (tela) => {
  await SM.carregarFormas();
  const [forns, uso] = await Promise.all([
    SM.q(SM.db.from('fornecedores').select('id,nome_fantasia')),
    SM.q(SM.db.from('pedidos').select('forma_pagamento,total').neq('status', 'cancelado').gte('criado_em', new Date(Date.now() - 90 * 86400000).toISOString()).limit(5000)),
  ]);
  const nomeForn = Object.fromEntries(forns.map((f) => [f.id, f.nome_fantasia]));
  const vendas = {};
  uso.forEach((p) => { const v = (vendas[p.forma_pagamento] ||= { n: 0, total: 0 }); v.n += 1; v.total += Number(p.total); });
  const totalGeral = uso.reduce((s, p) => s + Number(p.total), 0) || 1;
  const linha = (f) => `<tr class="${f.ativo ? '' : 'apagada'}" data-forma="${f.codigo}">
    <td><div class="celula-nome"><span class="selo-forma">${SM.esc(SM.iniciais(f.nome))}</span>
      <div><b>${SM.esc(f.nome)}</b>${f.descricao ? `<br><span class="pequeno suave">${SM.esc(f.descricao)}</span>` : ''}</div></div></td>
    <td>${f.fornecedor_id ? `<span class="pequeno">Só ${SM.esc(nomeForn[f.fornecedor_id] || 'uma marca')}</span>` : '<span class="pequeno">Todas as marcas</span>'}</td>
    <td>${SM.etiquetaRegra(f)}</td>
    <td class="num">${vendas[f.codigo] ? `${SM.compacto(vendas[f.codigo].total)}<br><span class="pequeno suave">${Math.round(vendas[f.codigo].total / totalGeral * 100)}% • ${vendas[f.codigo].n} pedidos</span>` : '<span class="suave">—</span>'}</td>
    <td>${f.ativo ? '<span class="etiqueta ok">Ativa</span>' : '<span class="etiqueta">Pausada</span>'}</td>
    <td class="direita nowrap"><button class="botao secundario pequeno" data-editar="${f.codigo}">Editar</button>
      <button class="botao secundario pequeno" data-ativar="${f.codigo}">${f.ativo ? 'Pausar' : 'Ativar'}</button></td></tr>`;

  tela.innerHTML = `${SM.cabecalho('Formas de pagamento', 'Cadastre qualquer forma e defina a regra de cada uma. As marcas também podem criar formas próprias na hora da venda.',
    '<button class="botao" id="nova-forma">＋ Nova forma</button>')}
    <div class="regras-resumo">
      <div><span class="etiqueta alerta">Sempre</span><p>Toda venda passa pela liberação do shopping antes de chegar à marca (ex.: cheque).</p></div>
      <div><span class="etiqueta info">Acima do limite</span><p>Liberada na hora se couber no limite pré-aprovado do lojista; acima disso, passa pelo shopping (ex.: boleto).</p></div>
      <div><span class="etiqueta">Sem garantia</span><p>Não passa pelo shopping e não tem garantia em caso de atraso (ex.: Pix, cartão).</p></div>
    </div>
    <div class="cartao rolagem"><table class="tabela"><thead><tr><th>Forma</th><th>Disponível para</th><th>Regra</th><th class="num">Vendas 90 dias</th><th>Situação</th><th></th></tr></thead>
      <tbody>${SM.formas.map(linha).join('')}</tbody></table></div>`;

  SM.$('#nova-forma').addEventListener('click', async () => { if (await SM.janelaForma()) SM.mostrarTela(); });
  SM.$$('[data-editar]', tela).forEach((b) => b.addEventListener('click', async () => {
    if (await SM.janelaForma(SM.formaInfo(b.dataset.editar))) SM.mostrarTela();
  }));
  SM.$$('[data-ativar]', tela).forEach((b) => b.addEventListener('click', async () => {
    const f = SM.formaInfo(b.dataset.ativar);
    try { await SM.q(SM.db.rpc('salvar_forma_pagamento', { p_dados: { codigo: f.codigo, ativo: !f.ativo } })); SM.mostrarTela(); }
    catch (e) { SM.erro(e); }
  }));
});


/* =====================================================================
   BLOCO 04 — SHOPPING: FICHA DO LOJISTA (dados, crédito, regras, compras)
   ===================================================================== */
SM.situacoesLojista = { pendente: ['Em análise', 'alerta'], aprovado: ['Aprovado', 'ok'], bloqueado: ['Bloqueado', 'erro'], recusado: ['Recusado', 'erro'] };

SM.detalhes.lojista = async (id) => {
  const [l, credito, pedidos, titulos, afiliados, especiais] = await Promise.all([
    SM.q(SM.db.from('lojistas').select('*,afiliados(nome)').eq('id', id).single()),
    SM.q(SM.db.rpc('resumo_credito', { p_lojista: id })),
    SM.q(SM.db.from('pedidos').select('id,numero,status,origem,total,forma_pagamento,prazos,criado_em,confirmado_em,garantia_status,fornecedor_id,fornecedores(nome_fantasia)')
      .eq('lojista_id', id).order('criado_em', { ascending: false }).limit(300)),
    SM.q(SM.db.from('v_titulos').select('*').eq('lojista_id', id).in('status', ['aberto', 'inadimplente', 'coberto']).order('vencimento')),
    SM.q(SM.db.from('afiliados').select('id,nome').order('nome')),
    SM.q(SM.db.from('cliente_condicoes').select('*,fornecedores(nome_fantasia)').eq('lojista_id', id)),
  ]);
  const validos = pedidos.filter((p) => SM.validos.includes(p.status));
  const ano = Date.now() - 365 * 86400000;
  const v12 = validos.filter((p) => new Date(SM.diaVenda(p)) >= ano);
  const soma = (lst) => lst.reduce((s, p) => s + Number(p.total), 0);
  const atraso = titulos.filter((t) => t.dias_atraso > 0).reduce((s, t) => s + Number(t.valor), 0);
  const porMarca = {};
  v12.forEach((p) => { const m = (porMarca[p.fornecedor_id] ||= { nome: p.fornecedores?.nome_fantasia, valor: 0, n: 0 }); m.valor += Number(p.total); m.n += 1; });
  const uso = Number(credito.limite) ? Math.min(100, (Number(credito.usado) / Number(credito.limite)) * 100) : 0;
  const [sitNome, sitCor] = SM.situacoesLojista[l.situacao];
  const campo = (rot, nome, extra = '') => `<div class="campo"><label>${rot}</label><input name="${nome}" value="${SM.esc(l[nome] ?? '')}" ${extra}></div>`;

  const resumo = `
    <div class="indicadores quatro">
      ${SM.indicador('Compras em 12 meses', SM.reais(soma(v12)), `${v12.length} pedidos`, 'destaque')}
      ${SM.indicador('Ticket médio', SM.reais(validos.length ? soma(validos) / validos.length : 0))}
      ${SM.indicador('Crédito usado', SM.reais(credito.usado), `de ${SM.reais(credito.limite)}`)}
      ${SM.indicador('Em atraso', SM.reais(atraso), atraso ? 'há parcelas vencidas' : 'nada em atraso', atraso ? 'erro' : 'ok')}
    </div>
    <div class="cartao"><h3>Limite pré-aprovado</h3>
      <div class="medidor"><span style="width:${uso}%"></span></div>
      <div class="linha-flex pequeno"><span>Usado <b>${SM.reais(credito.usado)}</b></span><span class="espaco"></span><span>Disponível <b>${SM.reais(credito.disponivel)}</b></span></div></div>
    <div class="grade-gaveta">
      <section class="cartao"><h3>Marcas de quem compra</h3>${SM.g.ranking(Object.values(porMarca).sort((a, b) => b.valor - a.valor).slice(0, 8)
        .map((m) => ({ nome: m.nome, valor: m.valor, detalhe: `${m.n} pedidos` })), { formato: SM.compacto })}</section>
      <section class="cartao"><h3>Parcelas em aberto</h3>${SM.tabelaTitulos(titulos, { cliente: false })}</section>
    </div>
    <section class="cartao"><h3>Pedidos <span class="espaco"></span><span class="pequeno suave">${pedidos.length}</span></h3>${SM.tabelaPedidos(pedidos.map((p) => ({ ...p, lojistas: { nome_fantasia: p.fornecedores?.nome_fantasia } })))}</section>`;

  const dados = `<form id="f-loj-dados" class="cartao">
    <div class="grade-campos">
      ${campo('Nome fantasia', 'nome_fantasia', 'required')}${campo('Razão social', 'razao_social')}
      ${campo('CNPJ', 'cnpj')}${campo('Inscrição estadual', 'inscricao_estadual')}
      ${campo('WhatsApp', 'whatsapp')}${campo('E-mail', 'email', 'type="email"')}
      ${campo('CEP', 'cep')}${campo('Endereço', 'endereco')}${campo('Número', 'numero')}${campo('Complemento', 'complemento')}
      ${campo('Bairro', 'bairro')}${campo('Cidade', 'cidade')}${campo('UF', 'uf', 'maxlength="2" style="text-transform:uppercase"')}
      <div class="campo"><label>Indicado por (afiliado)</label><select name="afiliado_id"><option value="">— nenhum —</option>
        ${afiliados.map((a) => `<option value="${a.id}" ${a.id === l.afiliado_id ? 'selected' : ''}>${SM.esc(a.nome)}</option>`).join('')}</select></div>
    </div>
    <div class="linha-flex mt"><span class="espaco"></span><button class="botao">Salvar dados</button></div></form>`;

  const regras = `<form id="f-loj-regras" class="cartao">
    <h3>Situação do cadastro</h3>
    <div class="seletor-situacao">${Object.entries(SM.situacoesLojista).map(([k, [n, c]]) => `<label class="${c}"><input type="radio" name="situacao" value="${k}" ${k === l.situacao ? 'checked' : ''}><span>${n}</span></label>`).join('')}</div>
    <div class="campo mt"><label>Motivo (o lojista vê quando está bloqueado ou recusado)</label><input name="motivo_situacao" value="${SM.esc(l.motivo_situacao || '')}"></div>
    <h3 class="mt">Crédito e compras a prazo</h3>
    <div class="grade-campos">
      <div class="campo"><label>Limite pré-aprovado (R$)</label>${SM.moeda.campo('limite_credito', l.limite_credito)}
        <span class="pequeno suave">Boleto dentro deste limite é liberado na hora; acima dele, passa por você.</span></div>
    </div>
    ${SM.chave('Suspender compras a prazo', { nome: 'bloqueio_prazo', valor: l.bloqueio_prazo, ajuda: 'O lojista só compra à vista. No balcão, vendas a prazo vão para a sua liberação.' })}
    <h3 class="mt">Observação interna</h3>
    <div class="campo"><textarea name="observacao_interna" rows="3" placeholder="Só o shopping vê">${SM.esc(l.observacao_interna || '')}</textarea></div>
    <div class="linha-flex mt"><span class="espaco"></span><button class="botao">Salvar regras</button></div></form>
    ${especiais.length ? `<section class="cartao"><h3>Condições especiais das marcas</h3><div class="rolagem"><table class="tabela"><thead><tr><th>Marca</th><th class="num">Desconto</th><th class="num">Cashback</th><th>Regras</th></tr></thead><tbody>
      ${especiais.map((c) => `<tr><td>${SM.esc(c.fornecedores?.nome_fantasia || '')}</td><td class="num">${Number(c.desconto_pct)}%</td><td class="num">${c.cashback_pct == null ? 'padrão' : Number(c.cashback_pct) + '%'}</td>
        <td>${c.bloqueado ? '<span class="etiqueta erro">bloqueado pela marca</span> ' : ''}${c.so_a_vista ? '<span class="etiqueta alerta">só à vista</span>' : ''}</td></tr>`).join('')}</tbody></table></div></section>` : ''}`;

  const html = `<div class="ficha-topo"><div class="ficha-avatar">${SM.esc(SM.iniciais(l.nome_fantasia))}</div>
      <div><h2>${SM.esc(l.nome_fantasia)}</h2><span class="pequeno suave">${SM.esc(l.razao_social || '')} • CNPJ ${SM.esc(SM.mascaraCnpj(l.cnpj || ''))}<br>
        ${SM.esc(l.cidade || '')}/${l.uf || ''} • cliente desde ${SM.data(l.criado_em)}${l.afiliados?.nome ? ` • indicado por ${SM.esc(l.afiliados.nome)}` : ''}</span></div>
      <span class="espaco"></span><span class="etiqueta ${sitCor}">${sitNome}</span>${l.bloqueio_prazo ? ' <span class="etiqueta alerta">a prazo suspenso</span>' : ''}</div>
    ${SM.abas('lojista', [['resumo', 'Visão geral', resumo], ['regras', 'Crédito e regras', regras], ['dados', 'Dados cadastrais', dados]])}`;

  const ligar = (el) => {
    SM.ligarAbas(el, 'lojista');
    const salvar = (form, montar) => form.addEventListener('submit', (ev) => {
      ev.preventDefault();
      SM.ocupado(SM.$('button.botao', form), async () => {
        try { await SM.q(SM.db.from('lojistas').update(montar(new FormData(form))).eq('id', id)); SM.aviso('Lojista atualizado!', 'ok'); SM.recarregarGaveta(); }
        catch (e) { SM.erro(e); }
      });
    });
    salvar(SM.$('#f-loj-dados', el), (fd) => { const d = Object.fromEntries(fd); d.afiliado_id = d.afiliado_id || null; d.uf = (d.uf || '').toUpperCase() || null;
      d.cnpj = SM.soDigitos ? SM.soDigitos(d.cnpj) : d.cnpj.replace(/\D/g, ''); return d; });
    salvar(SM.$('#f-loj-regras', el), (fd) => ({ situacao: fd.get('situacao'), motivo_situacao: fd.get('motivo_situacao') || null,
      limite_credito: SM.moeda.ler(fd.get('limite_credito')) || 0, bloqueio_prazo: fd.get('bloqueio_prazo') === 'on',
      observacao_interna: fd.get('observacao_interna') || null }));
  };
  return { titulo: l.nome_fantasia, html, ligar };
};


/* =====================================================================
   BLOCO 05 — SHOPPING: FICHA DA MARCA (dados, comercial, pagamentos)
   ===================================================================== */
SM.detalhes.marca = async (id) => {
  const desde = new Date(Date.now() - 90 * 86400000).toISOString();
  const [f, pedidos, conds, nProdutos] = await Promise.all([
    SM.q(SM.db.from('fornecedores').select('*').eq('id', id).single()),
    SM.q(SM.db.from('pedidos').select('id,numero,status,origem,total,forma_pagamento,prazos,criado_em,confirmado_em,garantia_status,lojista_id,lojistas(nome_fantasia,cidade,uf)')
      .eq('fornecedor_id', id).gte('criado_em', desde).order('criado_em', { ascending: false }).limit(1000)),
    SM.q(SM.db.from('condicoes_pagamento').select('*,lojistas(nome_fantasia)').eq('fornecedor_id', id).order('criado_em')),
    SM.db.from('produtos').select('id', { count: 'exact', head: true }).eq('fornecedor_id', id).eq('ativo', true).then((r) => r.count || 0),
  ]);
  const validos = pedidos.filter((p) => SM.validos.includes(p.status));
  const total = validos.reduce((s, p) => s + Number(p.total), 0);
  const clientes = new Set(validos.map((p) => p.lojista_id)).size;
  const proprias = SM.formas.filter((x) => x.fornecedor_id === id);
  const campo = (rot, nome, extra = '') => `<div class="campo"><label>${rot}</label><input name="${nome}" value="${SM.esc(f[nome] ?? '')}" ${extra}></div>`;
  const sit = { pendente: ['Pendente', 'alerta'], ativo: ['Ativa', 'ok'], suspenso: ['Suspensa', 'erro'] };

  const resumo = `<div class="indicadores quatro">
      ${SM.indicador('Vendas em 90 dias', SM.compacto(total), `${validos.length} pedidos`, 'destaque')}
      ${SM.indicador('Receita do shopping', SM.reais(Number(f.aluguel_mensal || 0) * 3 + validos.reduce((s, p) => s + Number(p.total) * (SM.formaInfo(p.forma_pagamento).garantia ? 0.03 : 0.015), 0)), 'aluguel + taxa, 90 dias')}
      ${SM.indicador('Clientes', clientes, 'em 90 dias')}
      ${SM.indicador('Produtos ativos', nProdutos)}
    </div>
    <section class="cartao"><h3>Últimos pedidos</h3>${SM.tabelaPedidos(pedidos.slice(0, 30))}</section>`;

  const comercial = `<form id="f-marca-com" class="cartao">
    <h3>Situação</h3>
    <div class="seletor-situacao">${Object.entries(sit).map(([k, [n, c]]) => `<label class="${c}"><input type="radio" name="situacao" value="${k}" ${k === f.situacao ? 'checked' : ''}><span>${n}</span></label>`).join('')}</div>
    <h3 class="mt">Plano e percentuais</h3>
    <div class="grade-campos">
      <div class="campo"><label>Plano</label><select name="plano"><option value="basico">Básico</option><option value="premium" ${f.plano === 'premium' ? 'selected' : ''}>Premium</option></select></div>
      <div class="campo"><label>Aluguel mensal (R$)</label>${SM.moeda.campo('aluguel_mensal', f.aluguel_mensal)}
        <span class="pequeno suave">Entra no fechamento do mês. A taxa sobre vendas é por forma: 3% cheque/boleto, 1,5% demais.</span></div>
      <div class="campo"><label>Cashback ao lojista (%)</label><input name="cashback_pct" type="number" step="0.5" min="0" max="10" value="${Number(f.cashback_pct ?? 1)}">
        <span class="pequeno suave">Pago pela própria marca.</span></div>
      <div class="campo"><label>Pedido mínimo (R$)</label>${SM.moeda.campo('pedido_minimo_valor', f.pedido_minimo_valor)}</div>
      <div class="campo"><label>Pedido mínimo (peças)</label><input name="pedido_minimo_pecas" type="number" min="0" value="${f.pedido_minimo_pecas}"></div>
    </div>
    <div class="linha-flex mt"><span class="espaco"></span><button class="botao">Salvar</button></div></form>`;

  const pagamentos = `<section class="cartao"><h3>Condições que a marca oferece</h3>
      ${conds.length ? `<div class="rolagem"><table class="tabela"><thead><tr><th>Condição</th><th>Para quem</th><th>Regra</th><th>Situação</th></tr></thead><tbody>
        ${conds.map((c) => `<tr><td><b>${SM.esc(SM.textoCondicao(c.forma, c.prazos))}</b>${c.descricao ? `<br><span class="pequeno suave">${SM.esc(c.descricao)}</span>` : ''}</td>
          <td>${c.lojista_id ? SM.esc(c.lojistas?.nome_fantasia || 'cliente') : 'Todos'}</td><td>${SM.etiquetaRegra(SM.formaInfo(c.forma))}</td>
          <td>${c.ativo ? '<span class="etiqueta ok">Ativa</span>' : '<span class="etiqueta">Pausada</span>'}</td></tr>`).join('')}</tbody></table></div>` : '<p class="suave">Nenhuma condição cadastrada.</p>'}</section>
    <section class="cartao"><h3>Formas próprias da marca</h3>
      ${proprias.length ? proprias.map((x) => `<div class="linha-total"><span><b>${SM.esc(x.nome)}</b> ${x.ativo ? '' : '<span class="etiqueta">pausada</span>'}</span><span>${SM.etiquetaRegra(x)}</span></div>`).join('')
        : '<p class="suave pequeno">A marca ainda não criou formas próprias. Para mudar a regra de uma forma, use o menu “Formas de pagamento”.</p>'}</section>`;

  const dados = `<form id="f-marca-dados" class="cartao"><div class="grade-campos">
      ${campo('Nome da marca', 'nome_fantasia', 'required')}${campo('Razão social', 'razao_social')}${campo('CNPJ', 'cnpj')}
      ${campo('Localização no shopping', 'localizacao')}${campo('WhatsApp', 'whatsapp')}${campo('E-mail', 'email', 'type="email"')}${campo('Instagram', 'instagram')}
      <div class="campo inteiro"><label>Apresentação</label><textarea name="descricao" rows="3">${SM.esc(f.descricao || '')}</textarea></div>
    </div><div class="linha-flex mt"><span class="espaco"></span><button class="botao">Salvar dados</button></div></form>`;

  const html = `<div class="ficha-topo"><div class="ficha-avatar foto">${SM.foto(f.logo_url, f.nome_fantasia)}</div>
      <div><h2>${SM.esc(f.nome_fantasia)}</h2><span class="pequeno suave">${SM.esc(f.razao_social || '')} • ${SM.esc(f.localizacao || '')}</span></div>
      <span class="espaco"></span>${f.plano === 'premium' ? '<span class="etiqueta premium">Premium</span> ' : ''}<span class="etiqueta ${sit[f.situacao][1]}">${sit[f.situacao][0]}</span>
      <a class="botao secundario pequeno" href="#/fornecedor/${f.id}">Vitrine</a></div>
    ${SM.abas('marca', [['resumo', 'Visão geral', resumo], ['comercial', 'Comercial', comercial], ['pagamentos', 'Pagamentos', pagamentos], ['dados', 'Dados cadastrais', dados]])}`;

  const ligar = (el) => {
    SM.ligarAbas(el, 'marca');
    const salvar = (form, montar) => form.addEventListener('submit', (ev) => {
      ev.preventDefault();
      SM.ocupado(SM.$('button.botao', form), async () => {
        try { await SM.q(SM.db.from('fornecedores').update(montar(Object.fromEntries(new FormData(form)))).eq('id', id)); SM.aviso('Marca atualizada!', 'ok'); SM.recarregarGaveta(); }
        catch (e) { SM.erro(e); }
      });
    });
    salvar(SM.$('#f-marca-com', el), (d) => ({ situacao: d.situacao, plano: d.plano, aluguel_mensal: SM.moeda.ler(d.aluguel_mensal) || 0, cashback_pct: Number(d.cashback_pct || 0),
      pedido_minimo_valor: SM.moeda.ler(d.pedido_minimo_valor) || 0, pedido_minimo_pecas: Number(d.pedido_minimo_pecas || 0) }));
    salvar(SM.$('#f-marca-dados', el), (d) => ({ ...d, cnpj: (d.cnpj || '').replace(/\D/g, '') || null }));
  };
  return { titulo: f.nome_fantasia, html, ligar };
};


/* =====================================================================
   BLOCO 06 — FORNECEDOR: CONFIGURAÇÕES PARA CADA CLIENTE
   (aba nova dentro do detalhe do cliente)
   ===================================================================== */
const clienteBase = SM.detalhes.cliente;
SM.detalhes.cliente = async (id, corpo) => {
  const fid = SM.fid();
  const [r, cc, conds] = await Promise.all([
    clienteBase(id, corpo),
    SM.q(SM.db.from('cliente_condicoes').select('*').eq('fornecedor_id', fid).eq('lojista_id', id).maybeSingle()),
    SM.q(SM.db.from('condicoes_pagamento').select('*').eq('fornecedor_id', fid).eq('lojista_id', id).order('criado_em')),
  ]);
  const c = cc || { desconto_pct: 0, cashback_pct: null, so_a_vista: false, bloqueado: false, observacao: '' };
  const f = SM.estado.fornecedor || {};
  const config = `<form id="f-cli-cfg" class="cartao">
      <h3>Preço e cashback</h3>
      <div class="grade-campos">
        <div class="campo"><label>Desconto especial (%)</label><input name="desconto_pct" type="number" min="0" max="50" step="0.5" value="${Number(c.desconto_pct)}">
          <span class="pequeno suave">Aplicado sozinho nos pedidos deste cliente pelo app.</span></div>
        <div class="campo"><label>Cashback deste cliente (%)</label><input name="cashback_pct" type="number" min="0" max="10" step="0.5" value="${c.cashback_pct ?? ''}" placeholder="padrão da marca: ${Number(f.cashback_pct ?? 1)}%"></div>
      </div>
      <h3 class="mt">Regras</h3>
      ${SM.chave('Só à vista', { nome: 'so_a_vista', valor: c.so_a_vista, ajuda: 'Não aceita condições a prazo para este cliente.' })}
      ${SM.chave('Bloquear cliente', { nome: 'bloqueado', valor: c.bloqueado, ajuda: 'Ele não consegue fechar pedidos da sua marca (app e balcão).' })}
      <div class="campo mt"><label>Observação (só você vê)</label><textarea name="observacao" rows="2">${SM.esc(c.observacao || '')}</textarea></div>
      <div class="linha-flex"><span class="espaco"></span><button class="botao">Salvar configurações</button></div></form>
    <section class="cartao"><h3>Condições de pagamento exclusivas</h3>
      <p class="pequeno suave" style="margin-top:0">Aparecem só para este cliente, além das condições “para todos”.</p>
      ${conds.length ? conds.map((x) => `<div class="linha-total"><span><b>${SM.esc(SM.textoCondicao(x.forma, x.prazos))}</b>${x.descricao ? ` <span class="pequeno suave">${SM.esc(x.descricao)}</span>` : ''}
          ${x.ativo ? '' : ' <span class="etiqueta">pausada</span>'}</span>
          <span class="nowrap"><button type="button" class="link" data-cond-ativar="${x.id}" data-ativo="${x.ativo}">${x.ativo ? 'pausar' : 'ativar'}</button>
          · <button type="button" class="link" data-cond-rm="${x.id}">excluir</button></span></div>`).join('') : '<p class="suave pequeno">Nenhuma condição exclusiva.</p>'}
      <form id="f-cli-cond" class="grade-campos mt">
        <div class="campo"><label>Forma</label>${SM.selectForma('forma', 'boleto', fid)}</div>
        <div class="campo"><label>Prazos (dias)</label><input name="prazos" value="30/60/90" placeholder="0 = à vista"></div>
        <div class="campo inteiro"><label>Descrição (opcional)</label><input name="descricao"></div>
        <div class="campo"><button class="botao secundario">＋ Adicionar condição</button></div>
      </form></section>`;
  const html = `${SM.abas('cliente', [['resumo', 'Visão geral', r.html], ['config', `Configurações${c.desconto_pct > 0 || c.bloqueado || c.so_a_vista || c.cashback_pct != null ? ' •' : ''}`, config]])}`;
  const ligar = (el) => {
    r.ligar?.(el);
    SM.ligarAbas(el, 'cliente');
    const fc = SM.$('#f-cli-cfg', el);
    fc.addEventListener('submit', (ev) => {
      ev.preventDefault();
      const d = Object.fromEntries(new FormData(fc));
      const linha = { fornecedor_id: fid, lojista_id: id, desconto_pct: Number(d.desconto_pct || 0),
        cashback_pct: d.cashback_pct === '' ? null : Number(d.cashback_pct), so_a_vista: d.so_a_vista === 'on', bloqueado: d.bloqueado === 'on', observacao: d.observacao || null };
      SM.ocupado(SM.$('button.botao', fc), async () => {
        try { await SM.q(SM.db.from('cliente_condicoes').upsert(linha)); SM.aviso('Configurações do cliente salvas!', 'ok'); SM.recarregarGaveta(); }
        catch (e) { SM.erro(e); }
      });
    });
    const fn = SM.$('#f-cli-cond', el);
    fn.addEventListener('submit', (ev) => {
      ev.preventDefault();
      const d = Object.fromEntries(new FormData(fn));
      SM.ocupado(SM.$('button', fn), async () => {
        try { await SM.q(SM.db.from('condicoes_pagamento').insert({ fornecedor_id: fid, lojista_id: id, forma: d.forma, prazos: (d.prazos || '0').replace(/\s/g, ''), descricao: d.descricao || null }));
          SM.aviso('Condição exclusiva criada!', 'ok'); SM.recarregarGaveta(); } catch (e) { SM.erro(e); }
      });
    });
    SM.$$('[data-cond-ativar]', el).forEach((b) => b.addEventListener('click', async () => {
      try { await SM.q(SM.db.from('condicoes_pagamento').update({ ativo: b.dataset.ativo !== 'true' }).eq('id', b.dataset.condAtivar)); SM.recarregarGaveta(); } catch (e) { SM.erro(e); }
    }));
    SM.$$('[data-cond-rm]', el).forEach((b) => b.addEventListener('click', async () => {
      if (!(await SM.confirmar('Excluir condição', 'Esta condição deixa de aparecer para o cliente.', { botao: 'Excluir', perigo: true }))) return;
      try { await SM.q(SM.db.from('condicoes_pagamento').delete().eq('id', b.dataset.condRm)); SM.recarregarGaveta(); } catch (e) { SM.erro(e); }
    }));
  };
  return { titulo: r.titulo, html, ligar };
};
