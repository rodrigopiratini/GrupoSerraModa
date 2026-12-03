/* =====================================================================
   GRUPO SERRA MODA — DETALHES QUE ABREM AO CLICAR (gaveta lateral)
   Qualquer elemento com data-abrir="tipo|valor" abre o detalhe numa
   gaveta por cima da tela. Dentro dela, clicar em outra informação abre
   o próximo nível (pedido → cliente → produto → parcela…), com "Voltar".
   Tipos: pedido, cliente, produto, titulo, lista (indicadores do painel).
   ===================================================================== */


/* =====================================================================
   BLOCO 01 — A GAVETA (pilha de níveis, voltar e fechar)
   ===================================================================== */
SM.detalhes = {};
SM.gaveta = { pilha: [], el: null, mudou: false };

SM.abrir = (tipo, valor, { trocar = false } = {}) => {
  const g = SM.gaveta;
  if (!g.el) {
    g.el = document.createElement('div');
    g.el.className = 'gaveta-fundo';
    g.el.innerHTML = `<aside class="gaveta" role="dialog" aria-modal="true">
      <header class="gaveta-topo"><button class="botao secundario pequeno" data-g="voltar">‹ Voltar</button>
        <div class="gaveta-trilha"></div><span class="espaco"></span>
        <button class="gaveta-x" data-g="fechar" aria-label="Fechar">×</button></header>
      <div class="gaveta-corpo"></div></aside>`;
    document.body.appendChild(g.el);
    g.el.addEventListener('click', (ev) => {
      if (ev.target === g.el || ev.target.closest('[data-g="fechar"]')) SM.fecharGaveta();
      else if (ev.target.closest('[data-g="voltar"]')) SM.voltarGaveta();
      else if (ev.target.closest('[data-g-nivel]')) {
        g.pilha.length = Number(ev.target.closest('[data-g-nivel]').dataset.gNivel) + 1; SM.desenharGaveta();
      }
    });
    document.body.classList.add('sem-rolagem');
  }
  if (trocar && g.pilha.length) g.pilha.pop();
  g.pilha.push({ tipo, valor, titulo: '…' });
  SM.desenharGaveta();
};

SM.fecharGaveta = () => {
  const g = SM.gaveta;
  if (!g.el) return;
  g.el.remove(); g.el = null; g.pilha = [];
  document.body.classList.remove('sem-rolagem');
  if (g.mudou) { g.mudou = false; SM.mostrarTela(); }   // atualiza a tela de baixo se algo foi alterado
};

SM.voltarGaveta = () => {
  const g = SM.gaveta;
  if (g.pilha.length <= 1) return SM.fecharGaveta();
  g.pilha.pop(); SM.desenharGaveta();
};

// Redesenha o nível atual (depois de salvar algo)
SM.recarregarGaveta = () => { SM.gaveta.mudou = true; SM.desenharGaveta(); };

SM.desenharGaveta = async () => {
  const g = SM.gaveta;
  if (!g.el) return;
  const atual = g.pilha[g.pilha.length - 1];
  const corpo = SM.$('.gaveta-corpo', g.el);
  const trilha = () => { SM.$('.gaveta-trilha', g.el).innerHTML = g.pilha.map((n, i) => i === g.pilha.length - 1
    ? `<b>${SM.esc(n.titulo)}</b>` : `<a href="#" data-g-nivel="${i}" onclick="return false">${SM.esc(n.titulo)}</a>`).join(' › '); };
  SM.$('[data-g="voltar"]', g.el).textContent = g.pilha.length > 1 ? '‹ Voltar' : '‹ Fechar';
  trilha();
  corpo.innerHTML = '<div class="carregando-pagina"><span class="spinner"></span></div>';
  corpo.scrollTop = 0;
  try {
    const fn = SM.detalhes[atual.tipo];
    if (!fn) throw new Error('Detalhe não disponível.');
    const r = await fn(atual.valor, corpo);
    if (g.pilha[g.pilha.length - 1] !== atual) return;   // a pessoa já navegou para outro nível
    atual.titulo = r.titulo;
    trilha();
    corpo.innerHTML = r.html;
    r.ligar?.(corpo);
  } catch (e) {
    corpo.innerHTML = `<div class="faixa erro" style="border-radius:10px">${SM.esc(e.message || 'Não foi possível abrir.')}</div>`;
  }
};

// Clique em qualquer lugar do app: [data-abrir="tipo|valor"]
document.addEventListener('click', (ev) => {
  const alvo = ev.target.closest('[data-abrir]');
  if (!alvo || ev.target.closest('button:not([data-abrir]), input, select, textarea, label')) return;
  if (ev.target.closest('a[href]:not([data-abrir])') && ev.target.closest('a[href]') !== alvo) return;
  ev.preventDefault();
  const [tipo, ...resto] = alvo.dataset.abrir.split('|');
  SM.abrir(tipo, resto.join('|'));
});
// Trocou de tela (menu, link, voltar do navegador): fecha a gaveta
window.addEventListener('hashchange', () => { if (SM.gaveta.el) { SM.gaveta.mudou = false; SM.fecharGaveta(); } });
document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape' && SM.gaveta.el && !SM.$('.janela-fundo')) SM.voltarGaveta(); });

// Atalhos para montar HTML clicável
SM.ab = (tipo, valor) => `data-abrir="${tipo}|${SM.esc(String(valor))}"`;
SM.linhaInfo = (rotulo, valor) => `<div class="linha-total"><span class="suave">${rotulo}</span><span>${valor}</span></div>`;
SM.fid = () => SM.estado.fornecedor?.id;
SM.diaVenda = (p) => p.confirmado_em || p.criado_em;
SM.validos = ['confirmado', 'em_separacao', 'enviado', 'entregue'];

// Tabela de pedidos (usada em várias listas)
SM.tabelaPedidos = (lista, { cliente = true } = {}) => lista.length ? `<div class="rolagem"><table class="tabela clicavel">
  <thead><tr><th>Pedido</th>${cliente ? '<th>Cliente</th>' : ''}<th>Pagamento</th><th class="num">Total</th><th>Situação</th></tr></thead>
  <tbody>${lista.map((p) => `<tr ${SM.ab('pedido', p.id)}><td><b>nº ${p.numero}</b><br><span class="pequeno suave">${SM.data(p.criado_em)} • ${p.origem === 'presencial' ? 'balcão' : 'app'}</span></td>
    ${cliente ? `<td>${SM.esc(p.lojistas?.nome_fantasia || '')}<br><span class="pequeno suave">${SM.esc(p.lojistas?.cidade || '')}/${p.lojistas?.uf || ''}</span></td>` : ''}
    <td class="pequeno">${SM.esc(SM.textoCondicao(p.forma_pagamento, p.prazos))}</td><td class="num"><b>${SM.reais(p.total)}</b></td>
    <td>${SM.etiqueta('status', p.status)}${p.garantia_status === 'pendente' && p.status !== 'cancelado' ? '<br><span class="etiqueta alerta">aguardando shopping</span>' : ''}</td></tr>`).join('')}</tbody></table></div>`
  : '<p class="suave">Nenhum pedido.</p>';

// Tabela de parcelas
SM.tabelaTitulos = (lista, { cliente = true } = {}) => lista.length ? `<div class="rolagem"><table class="tabela clicavel">
  <thead><tr><th>Vencimento</th>${cliente ? '<th>Cliente</th>' : ''}<th>Pedido</th><th>Parcela</th><th class="num">Valor</th><th>Situação</th></tr></thead>
  <tbody>${lista.map((t) => `<tr ${SM.ab('titulo', t.id)}><td>${SM.data(t.vencimento)}${t.dias_atraso > 0 ? `<br><span class="pequeno" style="color:var(--erro)">${t.dias_atraso}d de atraso</span>` : ''}</td>
    ${cliente ? `<td>${SM.esc(t.lojista_nome || '')}</td>` : ''}<td>nº ${t.pedido_numero}</td><td>${t.parcela}/${t.total_parcelas}</td>
    <td class="num">${SM.reais(t.valor)}</td><td>${SM.etiqueta('titulo', t.situacao)}</td></tr>`).join('')}</tbody></table></div>`
  : '<p class="suave">Nenhuma parcela.</p>';


/* =====================================================================
   BLOCO 02 — PEDIDO (gestão completa: andamento, edição, parcelas)
   ===================================================================== */
SM.detalhes.pedido = async (id) => {
  const [p, itens, historico, titulos] = await Promise.all([
    SM.q(SM.db.from('pedidos').select('*,lojistas(id,nome_fantasia,razao_social,cnpj,cidade,uf,whatsapp)').eq('id', id).single()),
    SM.q(SM.db.from('pedido_itens').select('*').eq('pedido_id', id).order('nome').order('cor').order('tamanho')),
    SM.q(SM.db.from('pedido_historico').select('status,observacao,criado_em').eq('pedido_id', id).order('criado_em', { ascending: false })),
    SM.q(SM.db.from('v_titulos').select('*').eq('pedido_id', id).order('parcela')),
  ]);
  const l = p.lojistas || {};
  const pecas = itens.reduce((s, i) => s + i.quantidade, 0);
  const travado = p.garantia_status === 'pendente' && p.status !== 'cancelado';
  const passos = p.status === 'cancelado' ? [] : SM.passosDo(p);
  const nomesPasso = { confirmado: 'Confirmar pedido', em_separacao: 'Iniciar separação', enviado: 'Marcar como enviado',
                       entregue: 'Confirmar entrega', cancelado: p.status === 'novo' ? 'Recusar pedido' : 'Cancelar pedido' };
  const podeEditar = p.status !== 'cancelado';
  const whats = SM.linkWhats(l.whatsapp, `Olá! Aqui é da ${SM.estado.fornecedor?.nome_fantasia || 'Serra Moda'}, sobre o seu pedido nº ${p.numero}:`);

  const html = `
    <div class="titulo-tela" style="margin-bottom:.5rem"><h2 style="margin:0">Pedido nº ${p.numero}</h2>${SM.etiqueta('status', p.status)}
      ${p.origem === 'presencial' ? '<span class="etiqueta">balcão</span>' : '<span class="etiqueta info">app</span>'}
      ${p.garantia_status !== 'nao_se_aplica' ? SM.etiquetaGarantia(p.garantia_status) : ''}
      ${p.excede_credito ? '<span class="etiqueta erro">acima do limite</span>' : ''}</div>
    ${travado ? `<div class="faixa alerta mb" style="border-radius:10px">🔒 ${SM.esc(SM.nomes.forma[p.forma_pagamento] || '')}: aguardando a liberação do shopping.
      Você pode ajustar o pedido, mas só movimenta depois de liberado.</div>` : ''}
    ${p.motivo_cancelamento ? `<div class="faixa erro mb" style="border-radius:10px">Cancelado: ${SM.esc(p.motivo_cancelamento)}</div>` : ''}

    <div class="acoes-gaveta">
      ${passos.filter((s) => s !== 'cancelado').map((s) => `<button class="botao" data-mover="${s}">${nomesPasso[s]}</button>`).join('')}
      ${podeEditar ? '<button class="botao secundario" data-editar>✎ Editar pedido</button>' : ''}
      ${whats ? `<a class="botao secundario" target="_blank" rel="noopener" href="${whats}">WhatsApp</a>` : ''}
      <a class="botao secundario" href="#/f/pedido/${p.id}" data-g="fechar">Página do pedido</a>
      ${passos.includes('cancelado') ? `<button class="botao perigo" data-mover="cancelado">${nomesPasso.cancelado}</button>` : ''}
    </div>

    <section class="cartao clicavel-bloco" ${SM.ab('cliente', l.id)}>
      <div class="linha-flex"><div><b>${SM.esc(l.nome_fantasia || '')}</b><br><span class="pequeno suave">${SM.esc(l.razao_social || '')} • CNPJ ${SM.esc(SM.mascaraCnpj(l.cnpj || ''))} • ${SM.esc(l.cidade || '')}/${l.uf || ''}</span></div>
        <span class="espaco"></span><span class="pequeno link">ver cliente ›</span></div>
    </section>

    <div id="ped-edicao"></div>
    <div id="ped-leitura">
      <section class="cartao"><h3>Itens • ${pecas} peças</h3>
        <div class="rolagem"><table class="tabela clicavel"><thead><tr><th>Produto</th><th>Cor / Tam.</th><th class="num">Qtd</th><th class="num">Preço</th><th class="num">Total</th></tr></thead>
        <tbody>${itens.map((i) => `<tr ${i.produto_id ? SM.ab('produto', i.produto_id) : ''}><td>${SM.esc(i.nome)}${i.referencia ? `<br><span class="pequeno suave">Ref. ${SM.esc(i.referencia)}</span>` : ''}</td>
          <td>${SM.esc([i.cor, i.tamanho].filter(Boolean).join(' / '))}</td><td class="num">${i.quantidade}</td>
          <td class="num">${SM.reais(i.preco_unitario)}</td><td class="num">${SM.reais(i.total)}</td></tr>`).join('')}</tbody></table></div>
      </section>
      <div class="grade-gaveta">
        <section class="cartao"><h3>Valores e pagamento</h3>
          ${SM.linhaInfo('Produtos', SM.reais(p.subtotal))}${SM.linhaInfo('Desconto', '− ' + SM.reais(p.desconto))}${SM.linhaInfo('Frete', SM.reais(p.frete))}
          <div class="linha-total forte"><span>Total</span><span>${SM.reais(p.total)}</span></div>
          ${SM.linhaInfo('Pagamento', SM.esc(SM.textoCondicao(p.forma_pagamento, p.prazos)))}
          ${SM.linhaInfo('Comissão do shopping', `${Number(p.comissao_shopping_pct)}% (${SM.reais(p.total * p.comissao_shopping_pct / 100)})`)}
          ${Number(p.comissao_afiliado_pct) ? SM.linhaInfo('Afiliado', `${Number(p.comissao_afiliado_pct)}% (${SM.reais(p.total * p.comissao_afiliado_pct / 100)})`) : ''}
        </section>
        <section class="cartao"><h3>Envio e observações</h3>
          ${SM.linhaInfo('Transportadora', SM.esc(p.transportadora || '—'))}${SM.linhaInfo('Rastreio', SM.esc(p.codigo_rastreio || '—'))}
          ${SM.linhaInfo('Feito em', SM.dataHora(p.criado_em))}
          ${p.observacao_lojista ? `<p class="pequeno"><b>Do lojista:</b> ${SM.esc(p.observacao_lojista)}</p>` : ''}
          ${p.observacao_fornecedor ? `<p class="pequeno"><b>Sua observação:</b> ${SM.esc(p.observacao_fornecedor)}</p>` : ''}
        </section>
      </div>
      <section class="cartao"><h3>Parcelas <span class="espaco"></span><span class="pequeno suave">clique para editar ou dar baixa</span></h3>
        ${titulos.length ? SM.tabelaTitulos(titulos, { cliente: false }) : `<p class="suave pequeno">${p.status === 'novo' ? 'As parcelas são geradas quando o pedido é confirmado.' : 'Sem parcelas.'}</p>`}</section>
      <section class="cartao"><h3>Andamento</h3><ul class="linha-tempo">${historico.map((h) => `<li>
        <b>${SM.esc((SM.nomes.status[h.status] || [h.status])[0])}</b><span class="pequeno suave"> • ${SM.dataHora(h.criado_em)}</span>
        ${h.observacao ? `<br><span class="pequeno">${SM.esc(h.observacao)}</span>` : ''}</li>`).join('')}</ul></section>
    </div>`;

  const ligar = (el) => {
    SM.$$('[data-mover]', el).forEach((b) => b.addEventListener('click', async () => {
      if (await SM.moverPedido({ ...p, lojista_nome: l.nome_fantasia }, b.dataset.mover)) SM.recarregarGaveta();
    }));
    SM.$('[data-editar]', el)?.addEventListener('click', () => SM.editarPedido(el, p, itens));
  };
  return { titulo: `Pedido nº ${p.numero}`, html, ligar };
};


/* =====================================================================
   BLOCO 03 — EDITAR PEDIDO (itens, pagamento, frete, desconto, envio)
   ===================================================================== */
SM.editarPedido = async (el, p, itensAtuais) => {
  const podeItens = ['novo', 'confirmado', 'em_separacao'].includes(p.status);
  const produtos = podeItens ? await SM.q(SM.db.from('produtos')
    .select('id,nome,referencia,preco,preco_promocional,produto_variacoes(id,cor,tamanho,estoque,ativo)')
    .eq('fornecedor_id', p.fornecedor_id).eq('ativo', true).order('nome')) : [];
  const linhas = itensAtuais.map((i) => ({ variacao_id: i.variacao_id, produto_id: i.produto_id, nome: i.nome, referencia: i.referencia,
    cor: i.cor, tamanho: i.tamanho, quantidade: i.quantidade, preco_unitario: Number(i.preco_unitario) }));
  const area = SM.$('#ped-edicao', el);
  SM.$('#ped-leitura', el).hidden = true;
  SM.$('.acoes-gaveta', el).hidden = true;

  area.innerHTML = `<form class="cartao destaque-borda" id="f-editar">
    <h3>Editar pedido nº ${p.numero}</h3>
    ${podeItens ? `<h4 class="mt">Itens</h4><div id="ed-itens"></div>
      <div class="grade-campos mt">
        <div class="campo inteiro"><label>Incluir produto</label><select id="ed-prod"><option value="">Escolha…</option>
          ${produtos.map((x) => `<option value="${x.id}">${SM.esc(x.referencia || '')} — ${SM.esc(x.nome)}</option>`).join('')}</select></div>
        <div class="campo"><label>Cor / tamanho</label><select id="ed-var"></select></div>
        <div class="campo"><label>Quantidade</label><input id="ed-qtd" type="number" min="1" value="1"></div>
      </div><button type="button" class="botao secundario pequeno" id="ed-add">+ Incluir item</button>`
      : '<p class="pequeno suave">Os itens não podem mais ser alterados (pedido já enviado).</p>'}
    <h4 class="mt">Pagamento e valores</h4>
    <div class="grade-campos">
      <div class="campo"><label>Forma de pagamento</label>${SM.selectForma('forma_pagamento', p.forma_pagamento, p.fornecedor_id)}</div>
      <div class="campo"><label>Prazos (dias)</label><input name="prazos" value="${SM.esc(p.prazos)}" placeholder="0 = à vista • 30/60/90"></div>
      <div class="campo"><label>Frete (R$)</label>${SM.moeda.campo('ed-frete', p.frete)}</div>
      <div class="campo"><label>Desconto (R$)</label>${SM.moeda.campo('ed-desconto', p.desconto)}</div>
    </div>
    <div id="ed-aviso" class="pequeno mb"></div>
    <h4>Envio e observação</h4>
    <div class="grade-campos">
      <div class="campo"><label>Transportadora</label><input name="transportadora" value="${SM.esc(p.transportadora || '')}"></div>
      <div class="campo"><label>Código de rastreio</label><input name="codigo_rastreio" value="${SM.esc(p.codigo_rastreio || '')}"></div>
      <div class="campo inteiro"><label>Observação (sua)</label><input name="observacao_fornecedor" value="${SM.esc(p.observacao_fornecedor || '')}"></div>
    </div>
    <div class="linha-total forte"><span>Novo total</span><span id="ed-total"></span></div>
    <div class="linha-flex mt"><span class="espaco"></span><button type="button" class="botao secundario" id="ed-cancelar">Cancelar</button>
      <button class="botao">Salvar alterações</button></div>
  </form>`;
  const f = SM.$('#f-editar', area);

  const total = () => linhas.reduce((s, i) => s + i.quantidade * i.preco_unitario, 0)
    - (SM.moeda.ler(SM.$('#ed-desconto', f).value) || 0) + (SM.moeda.ler(SM.$('#ed-frete', f).value) || 0);
  const atualizar = () => {
    if (podeItens) {
      SM.$('#ed-itens', f).innerHTML = `<div class="rolagem"><table class="tabela"><thead><tr><th>Produto</th><th>Cor / Tam.</th><th class="num">Qtd</th><th class="num">Preço (R$)</th><th class="num">Total</th><th></th></tr></thead>
        <tbody>${linhas.map((i, n) => `<tr><td>${SM.esc(i.nome)}${i.referencia ? `<br><span class="pequeno suave">Ref. ${SM.esc(i.referencia)}</span>` : ''}</td>
          <td>${SM.esc([i.cor, i.tamanho].filter(Boolean).join(' / '))}</td>
          <td class="num"><input class="entrada" type="number" min="1" data-qtd="${n}" value="${i.quantidade}" style="width:70px;padding:.3rem .4rem"></td>
          <td class="num"><input class="entrada" type="text" inputmode="numeric" data-moeda data-preco="${n}" value="${SM.moeda.formatar(i.preco_unitario)}" style="width:100px;padding:.3rem .4rem"></td>
          <td class="num">${SM.reais(i.quantidade * i.preco_unitario)}</td>
          <td><button type="button" class="link" data-rm="${n}">remover</button></td></tr>`).join('')}</tbody></table></div>`;
      SM.$$('[data-qtd]', f).forEach((inp) => inp.addEventListener('change', () => { linhas[inp.dataset.qtd].quantidade = Math.max(1, parseInt(inp.value, 10) || 1); atualizar(); }));
      SM.$$('[data-preco]', f).forEach((inp) => inp.addEventListener('change', () => { linhas[inp.dataset.preco].preco_unitario = SM.moeda.ler(inp.value) || 0; atualizar(); }));
      SM.$$('[data-rm]', f).forEach((b) => b.addEventListener('click', () => {
        if (linhas.length === 1) return SM.aviso('O pedido precisa de ao menos um item. Para desistir, cancele o pedido.', 'erro');
        linhas.splice(Number(b.dataset.rm), 1); atualizar();
      }));
    }
    SM.$('#ed-total', f).textContent = SM.reais(total());
    const forma = f.forma_pagamento.value;
    const avisos = [];
    const fp = SM.formaInfo(forma);
    if (fp.garantia && fp.aprovacao === 'sempre' && (forma !== p.forma_pagamento || total() > Number(p.total) + 0.001 || p.garantia_status !== 'aprovada'))
      avisos.push(`🔒 ${fp.nome}: ao salvar, o pedido vai (ou volta) para a liberação do shopping.`);
    else if (fp.garantia && fp.aprovacao === 'acima_limite' && (forma !== p.forma_pagamento || total() > Number(p.total) + 0.001))
      avisos.push(`${fp.nome}: se passar do limite pré-aprovado do cliente, vai para a liberação do shopping.`);
    if (p.status !== 'novo') avisos.push('As parcelas em aberto serão refeitas com os novos valores.');
    SM.$('#ed-aviso', f).innerHTML = avisos.map((a) => `<span class="etiqueta alerta">${a}</span>`).join(' ');
  };
  f.addEventListener('input', (ev) => { if (!ev.target.dataset.qtd && !ev.target.dataset.preco) { SM.$('#ed-total', f).textContent = SM.reais(total()); } });
  f.forma_pagamento.addEventListener('change', atualizar);
  atualizar();

  if (podeItens) {
    SM.$('#ed-prod', f).addEventListener('change', (ev) => {
      const x = produtos.find((y) => y.id === ev.target.value);
      SM.$('#ed-var', f).innerHTML = x ? x.produto_variacoes.filter((v) => v.ativo)
        .sort((a, b) => a.cor.localeCompare(b.cor) || SM.ordemTamanho(a.tamanho) - SM.ordemTamanho(b.tamanho))
        .map((v) => `<option value="${v.id}">${SM.esc(v.cor)} • ${SM.esc(v.tamanho)}${v.estoque != null ? ` (${v.estoque} em estoque)` : ''}</option>`).join('') : '';
    });
    SM.$('#ed-add', f).addEventListener('click', () => {
      const x = produtos.find((y) => y.id === SM.$('#ed-prod', f).value);
      const v = x?.produto_variacoes.find((y) => y.id === SM.$('#ed-var', f).value);
      const qtd = parseInt(SM.$('#ed-qtd', f).value, 10);
      if (!x || !v || !(qtd > 0)) return SM.aviso('Escolha o produto, a cor/tamanho e a quantidade.', 'erro');
      const ja = linhas.find((i) => i.variacao_id === v.id);
      if (ja) ja.quantidade += qtd;
      else linhas.push({ variacao_id: v.id, produto_id: x.id, nome: x.nome, referencia: x.referencia, cor: v.cor, tamanho: v.tamanho,
        quantidade: qtd, preco_unitario: Number(x.preco_promocional ?? x.preco) });
      atualizar();
    });
  }

  SM.$('#ed-cancelar', f).addEventListener('click', () => SM.desenharGaveta());
  f.addEventListener('submit', (ev) => {
    ev.preventDefault();
    const dados = {
      forma_pagamento: f.forma_pagamento.value, prazos: f.prazos.value,
      frete: SM.moeda.ler(SM.$('#ed-frete', f).value) || 0, desconto: SM.moeda.ler(SM.$('#ed-desconto', f).value) || 0,
      transportadora: f.transportadora.value, codigo_rastreio: f.codigo_rastreio.value, observacao_fornecedor: f.observacao_fornecedor.value,
    };
    const mudouItens = JSON.stringify(linhas.map((i) => [i.variacao_id, i.nome, i.quantidade, i.preco_unitario]))
      !== JSON.stringify(itensAtuais.map((i) => [i.variacao_id, i.nome, i.quantidade, Number(i.preco_unitario)]));
    if (podeItens && mudouItens) dados.itens = linhas;
    SM.ocupado(SM.$('button:not([type])', f), async () => {
      try { await SM.q(SM.db.rpc('editar_pedido', { p_pedido: p.id, p_dados: dados }));
        SM.aviso('Pedido atualizado!', 'ok'); SM.recarregarGaveta(); } catch (e) { SM.erro(e); }
    });
  });
};


/* =====================================================================
   BLOCO 04 — CLIENTE (tudo o que ele compra da sua marca)
   ===================================================================== */
SM.detalhes.cliente = async (id) => {
  const fid = SM.fid();
  const [l, pedidos, titulos, credito] = await Promise.all([
    SM.q(SM.db.from('lojistas').select('id,nome_fantasia,razao_social,cnpj,cidade,uf,whatsapp,email,criado_em').eq('id', id).single()),
    SM.q(SM.db.from('pedidos').select('id,numero,status,origem,total,forma_pagamento,prazos,criado_em,confirmado_em,garantia_status')
      .eq('lojista_id', id).eq('fornecedor_id', fid).order('criado_em', { ascending: false }).limit(200)),
    SM.q(SM.db.from('v_titulos').select('*').eq('lojista_id', id).eq('fornecedor_id', fid).in('status', ['aberto', 'inadimplente', 'coberto']).order('vencimento')),
    SM.q(SM.db.rpc('resumo_credito', { p_lojista: id })).catch(() => null),
  ]);
  const validos = pedidos.filter((p) => SM.validos.includes(p.status));
  const ano = Date.now() - 365 * 86400000;
  const v12 = validos.filter((p) => new Date(SM.diaVenda(p)) >= ano);
  const soma = (lst) => lst.reduce((s, p) => s + Number(p.total), 0);
  const ultima = validos[0];
  const dias = ultima ? Math.round((Date.now() - new Date(SM.diaVenda(ultima))) / 86400000) : null;
  const ids = validos.slice(0, 60).map((p) => p.id);
  const itens = ids.length ? await SM.q(SM.db.from('pedido_itens').select('produto_id,nome,referencia,quantidade,total').in('pedido_id', ids)) : [];
  const porProd = {};
  itens.forEach((i) => { const k = i.produto_id || i.nome; const x = (porProd[k] ||= { id: i.produto_id, nome: i.nome, ref: i.referencia, qtd: 0, valor: 0 }); x.qtd += i.quantidade; x.valor += Number(i.total); });
  const top = Object.values(porProd).sort((a, b) => b.qtd - a.qtd).slice(0, 8);
  const aberto = titulos.reduce((s, t) => s + Number(t.valor), 0), atraso = titulos.filter((t) => t.dias_atraso > 0).reduce((s, t) => s + Number(t.valor), 0);
  const whats = SM.linkWhats(l.whatsapp, `Olá, ${l.nome_fantasia}! Aqui é da ${SM.estado.fornecedor?.nome_fantasia || 'Serra Moda'}.`);

  const html = `
    <div class="linha-flex mb"><div class="avatar">${SM.foto(null, l.nome_fantasia)}</div>
      <div><h2 style="margin:0">${SM.esc(l.nome_fantasia)}</h2><span class="pequeno suave">${SM.esc(l.razao_social || '')} • CNPJ ${SM.esc(SM.mascaraCnpj(l.cnpj || ''))}<br>
        ${SM.esc(l.cidade || '')}/${l.uf || ''}${l.email ? ' • ' + SM.esc(l.email) : ''}</span></div>
      <span class="espaco"></span>${whats ? `<a class="botao secundario" target="_blank" rel="noopener" href="${whats}">WhatsApp</a>` : ''}</div>
    <div class="indicadores quatro">
      ${SM.indicador('Compras em 12 meses', SM.reais(soma(v12)), `${v12.length} pedidos`, 'destaque')}
      ${SM.indicador('Ticket médio', SM.reais(validos.length ? soma(validos) / validos.length : 0), `${validos.length} pedidos no total`)}
      ${SM.indicador('Última compra', ultima ? SM.data(SM.diaVenda(ultima)) : '—', dias !== null ? `há ${dias} dias` : '', dias > 60 ? 'erro' : '')}
      ${SM.indicador('Em aberto com você', SM.reais(aberto), atraso ? `${SM.reais(atraso)} em atraso` : 'nada em atraso', atraso ? 'erro' : 'ok')}
    </div>
    ${credito ? `<p class="pequeno"><span class="etiqueta ${credito.pendencia ? 'erro' : 'ok'}">${credito.pendencia ? 'Tem título em atraso no shopping' : 'Sem pendências no shopping'}</span>
      <span class="etiqueta">Crédito pré-aprovado ${SM.reais(credito.limite)} • disponível ${SM.reais(credito.disponivel)}</span></p>` : ''}
    <div class="grade-gaveta">
      <section class="cartao"><h3>O que mais compra</h3>
        ${SM.g.ranking(top.map((x) => ({ nome: x.nome, valor: x.qtd, detalhe: `${SM.esc(x.ref || '')} • ${SM.reais(x.valor)}`, abrir: x.id ? `produto|${x.id}` : null })), { formato: (v) => `${v} pç` })}</section>
      <section class="cartao"><h3>Parcelas em aberto</h3>${SM.tabelaTitulos(titulos, { cliente: false })}</section>
    </div>
    <section class="cartao"><h3>Pedidos <span class="espaco"></span><span class="pequeno suave">${pedidos.length}</span></h3>${SM.tabelaPedidos(pedidos, { cliente: false })}</section>`;
  return { titulo: l.nome_fantasia, html };
};


/* =====================================================================
   BLOCO 05 — PRODUTO (quanto vende, cores/tamanhos, quem compra)
   ===================================================================== */
SM.detalhes.produto = async (id) => {
  const desde = new Date(Date.now() - 90 * 86400000).toISOString();
  const [pr, itens] = await Promise.all([
    SM.q(SM.db.from('produtos').select('id,nome,referencia,preco,preco_promocional,ativo,produto_fotos(url,ordem),produto_variacoes(id,cor,tamanho,estoque,ativo)').eq('id', id).single()),
    SM.q(SM.db.from('pedido_itens').select('quantidade,total,cor,tamanho,pedidos!inner(id,numero,status,criado_em,confirmado_em,lojista_id,lojistas(nome_fantasia,cidade,uf))')
      .eq('produto_id', id).in('pedidos.status', SM.validos).gte('pedidos.criado_em', desde).limit(2000)),
  ]);
  const qtd = itens.reduce((s, i) => s + i.quantidade, 0), valor = itens.reduce((s, i) => s + Number(i.total), 0);
  const agrupar = (chave) => { const m = {}; itens.forEach((i) => { const k = chave(i); m[k] = (m[k] || 0) + i.quantidade; }); return Object.entries(m).sort((a, b) => b[1] - a[1]); };
  const clientes = {};
  itens.forEach((i) => { const c = (clientes[i.pedidos.lojista_id] ||= { id: i.pedidos.lojista_id, nome: i.pedidos.lojistas?.nome_fantasia, uf: i.pedidos.lojistas?.uf, qtd: 0, valor: 0 }); c.qtd += i.quantidade; c.valor += Number(i.total); });
  const estoque = pr.produto_variacoes.filter((v) => v.ativo && v.estoque != null).reduce((s, v) => s + v.estoque, 0);

  const html = `
    <div class="linha-flex mb"><div class="mini-foto" style="width:72px;height:72px">${SM.foto(SM.primeiraFoto(pr.produto_fotos), pr.nome)}</div>
      <div><h2 style="margin:0">${SM.esc(pr.nome)}</h2><span class="pequeno suave">Ref. ${SM.esc(pr.referencia || '—')} • ${SM.reais(pr.preco_promocional ?? pr.preco)}
        ${pr.ativo ? '' : ' • <b>inativo</b>'}</span></div><span class="espaco"></span>
      <a class="botao secundario" href="#/f/produto/${pr.id}" data-g="fechar">✎ Editar produto</a></div>
    <div class="indicadores quatro">
      ${SM.indicador('Peças vendidas (90 dias)', qtd, '', 'destaque')}
      ${SM.indicador('Faturado (90 dias)', SM.reais(valor))}
      ${SM.indicador('Clientes', Object.keys(clientes).length)}
      ${SM.indicador('Estoque', estoque, 'somando as cores e tamanhos')}
    </div>
    <div class="grade-gaveta">
      <section class="cartao"><h3>Por cor</h3>${SM.g.ranking(agrupar((i) => i.cor || '—').map(([nome, v]) => ({ nome, valor: v })), { formato: (v) => `${v} pç` })}</section>
      <section class="cartao"><h3>Por tamanho</h3>${SM.g.ranking(agrupar((i) => i.tamanho || '—').map(([nome, v]) => ({ nome, valor: v })), { formato: (v) => `${v} pç` })}</section>
    </div>
    <section class="cartao"><h3>Quem compra</h3>
      ${SM.g.ranking(Object.values(clientes).sort((a, b) => b.qtd - a.qtd).slice(0, 12).map((c) => ({ nome: c.nome, valor: c.qtd, detalhe: `${c.uf || ''} • ${SM.reais(c.valor)}`, abrir: `cliente|${c.id}` })), { formato: (v) => `${v} pç` })}</section>
    <section class="cartao"><h3>Estoque por cor e tamanho</h3><div class="rolagem"><table class="tabela"><thead><tr><th>Cor</th><th>Tamanho</th><th class="num">Estoque</th></tr></thead>
      <tbody>${pr.produto_variacoes.filter((v) => v.ativo).sort((a, b) => a.cor.localeCompare(b.cor) || SM.ordemTamanho(a.tamanho) - SM.ordemTamanho(b.tamanho))
        .map((v) => `<tr><td>${SM.esc(v.cor)}</td><td>${SM.esc(v.tamanho)}</td><td class="num">${v.estoque ?? '—'}</td></tr>`).join('')}</tbody></table></div></section>`;
  return { titulo: pr.nome, html };
};


/* =====================================================================
   BLOCO 06 — PARCELA (editar, dar baixa, estornar, acionar garantia)
   ===================================================================== */
SM.detalhes.titulo = async (id) => {
  const t = await SM.q(SM.db.from('v_titulos').select('*').eq('id', id).single());
  const aberto = ['aberto', 'vencido'].includes(t.situacao);
  const hoje = SM.agoraLocal().slice(0, 10);
  const html = `
    <div class="titulo-tela" style="margin-bottom:.5rem"><h2 style="margin:0">Parcela ${t.parcela}/${t.total_parcelas}</h2>${SM.etiqueta('titulo', t.situacao)}
      ${t.garantia_status && t.garantia_status !== 'nao_se_aplica' ? SM.etiquetaGarantia(t.garantia_status) : ''}</div>
    <div class="grade-gaveta">
      <section class="cartao">
        ${SM.linhaInfo('Valor', `<b>${SM.reais(t.valor)}</b>`)}${SM.linhaInfo('Vencimento', SM.data(t.vencimento) + (t.dias_atraso > 0 ? ` <span style="color:var(--erro)">(${t.dias_atraso}d de atraso)</span>` : ''))}
        ${SM.linhaInfo('Forma', SM.esc(SM.nomes.forma[t.forma] || t.forma))}
        ${t.pago_em ? SM.linhaInfo('Pago em', `${SM.data(t.pago_em)} • ${SM.reais(t.valor_pago)}`) : ''}
      </section>
      <section class="cartao">
        <div class="clicavel-bloco linha-flex" ${SM.ab('pedido', t.pedido_id)}><span>Pedido <b>nº ${t.pedido_numero}</b></span><span class="espaco"></span><span class="pequeno link">ver pedido ›</span></div>
        <div class="clicavel-bloco linha-flex mt" ${SM.ab('cliente', t.lojista_id)}><span>${SM.esc(t.lojista_nome)}</span><span class="espaco"></span><span class="pequeno link">ver cliente ›</span></div>
      </section>
    </div>
    ${aberto ? `<div class="grade-gaveta">
      <form class="cartao" id="f-baixa"><h3>Dar baixa (recebi)</h3>
        <div class="grade-campos"><div class="campo"><label>Data do pagamento</label><input type="date" name="data" value="${hoje}" max="${hoje}"></div>
        <div class="campo"><label>Valor recebido (R$)</label>${SM.moeda.campo('bx-valor', t.valor)}</div></div>
        <button class="botao">Confirmar pagamento</button></form>
      <form class="cartao" id="f-ajuste"><h3>Ajustar parcela</h3>
        <div class="grade-campos"><div class="campo"><label>Vencimento</label><input type="date" name="venc" value="${t.vencimento}"></div>
        <div class="campo"><label>Valor (R$)</label>${SM.moeda.campo('aj-valor', t.valor)}</div>
        <div class="campo inteiro"><label>Forma</label>${SM.selectForma('forma', t.forma, t.fornecedor_id)}</div></div>
        <button class="botao secundario">Salvar ajuste</button></form>
    </div>` : ''}
    <div class="acoes-gaveta">
      ${t.situacao === 'pago' ? '<button class="botao secundario" data-estornar>Estornar baixa (marcar como não pago)</button>' : ''}
      ${t.situacao === 'vencido' ? SM.botaoGarantia(t, 'Acionar garantia do shopping') : ''}
    </div>`;

  const ligar = (el) => {
    SM.$('#f-baixa', el)?.addEventListener('submit', (ev) => {
      ev.preventDefault();
      SM.ocupado(SM.$('button', ev.target), async () => {
        try { await SM.q(SM.db.rpc('baixar_titulo', { p_titulo: t.id, p_pago_em: ev.target.data.value || null, p_valor: SM.moeda.ler(SM.$('#bx-valor', el).value) }));
          SM.aviso('Pagamento registrado!', 'ok'); SM.recarregarGaveta(); } catch (e) { SM.erro(e); }
      });
    });
    SM.$('#f-ajuste', el)?.addEventListener('submit', (ev) => {
      ev.preventDefault();
      SM.ocupado(SM.$('button', ev.target), async () => {
        try { await SM.q(SM.db.rpc('editar_titulo', { p_titulo: t.id, p_vencimento: ev.target.venc.value || null,
            p_valor: SM.moeda.ler(SM.$('#aj-valor', el).value), p_forma: ev.target.forma.value }));
          SM.aviso('Parcela ajustada!', 'ok'); SM.recarregarGaveta(); } catch (e) { SM.erro(e); }
      });
    });
    SM.$('[data-estornar]', el)?.addEventListener('click', async () => {
      if (!(await SM.confirmar('Estornar a baixa?', 'A parcela volta a ficar em aberto (use quando a baixa foi dada por engano).', { botao: 'Estornar' }))) return;
      try { await SM.q(SM.db.rpc('estornar_baixa', { p_titulo: t.id })); SM.aviso('Baixa estornada.', 'ok'); SM.recarregarGaveta(); } catch (e) { SM.erro(e); }
    });
    SM.$('[data-inad]', el)?.addEventListener('click', async () => {
      const obs = await SM.confirmar('Acionar a garantia do shopping?', 'O título vencido vai para análise do shopping e o lojista fica bloqueado para compras a prazo.',
        { pedirTexto: true, botao: 'Acionar garantia', perigo: true });
      if (obs === null) return;
      try { await SM.q(SM.db.rpc('registrar_inadimplencia', { p_titulo: t.id, p_observacao: obs || null }));
        SM.aviso('Garantia acionada. O shopping vai analisar.', 'ok'); SM.recarregarGaveta(); } catch (e) { SM.erro(e); }
    });
  };
  return { titulo: `Parcela ${t.parcela}/${t.total_parcelas} • nº ${t.pedido_numero}`, html, ligar };
};


/* =====================================================================
   BLOCO 07 — LISTAS DOS INDICADORES DO PAINEL (o primeiro nível do clique)
   valor: vendas30 | clientes90 | receber30 | atraso | novos | enviar |
          economia | sumidos | uf:SP | mes:2026-05 | promocao:<id>
   ===================================================================== */
SM.detalhes.lista = async (valor) => {
  const fid = SM.fid();
  const [tipo, arg] = valor.split(':');
  const hoje = SM.agoraLocal().slice(0, 10);
  const campos = 'id,numero,status,origem,total,forma_pagamento,prazos,criado_em,confirmado_em,garantia_status,comissao_shopping_pct,lojista_id,lojistas(nome_fantasia,cidade,uf)';
  const pedidosEntre = async (de, ate) => (await SM.q(SM.db.from('pedidos').select(campos).eq('fornecedor_id', fid).in('status', SM.validos)
    .gte('criado_em', new Date(new Date(de) - 120 * 86400000).toISOString()).order('criado_em', { ascending: false }).limit(3000)))
    .filter((p) => { const d = new Date(SM.diaVenda(p)); return d >= new Date(de) && d < new Date(ate); });
  const resumoPedidos = (lista) => {
    const soma = lista.reduce((s, p) => s + Number(p.total), 0);
    const app = lista.filter((p) => p.origem !== 'presencial').reduce((s, p) => s + Number(p.total), 0);
    return `<div class="indicadores quatro">
      ${SM.indicador('Vendas', SM.reais(soma), `${lista.length} pedidos`, 'destaque')}
      ${SM.indicador('Ticket médio', SM.reais(lista.length ? soma / lista.length : 0))}
      ${SM.indicador('Pelo app', SM.reais(app), `${soma ? Math.round((app / soma) * 100) : 0}% das vendas`)}
      ${SM.indicador('Clientes', new Set(lista.map((p) => p.lojista_id)).size)}</div>`;
  };
  const clientesDe = (lista) => {
    const m = {};
    lista.forEach((p) => { const c = (m[p.lojista_id] ||= { id: p.lojista_id, nome: p.lojistas?.nome_fantasia, cidade: p.lojistas?.cidade, uf: p.lojistas?.uf, valor: 0, pedidos: 0 }); c.valor += Number(p.total); c.pedidos += 1; });
    return Object.values(m).sort((a, b) => b.valor - a.valor);
  };
  const rankingClientes = (lst) => SM.g.ranking(lst.map((c) => ({ nome: c.nome, valor: c.valor, detalhe: `${SM.esc(c.cidade || '')}/${c.uf || ''} • ${c.pedidos} pedidos${c.extra || ''}`, abrir: `cliente|${c.id}` })), { formato: SM.compacto });

  if (tipo === 'vendas30' || tipo === 'mes') {
    const de = tipo === 'mes' ? `${arg}-01T00:00:00` : new Date(Date.now() - 30 * 86400000).toISOString();
    const ate = tipo === 'mes' ? new Date(new Date(`${arg}-01T00:00:00`).setMonth(new Date(`${arg}-01T00:00:00`).getMonth() + 1)).toISOString() : new Date(Date.now() + 86400000).toISOString();
    const lista = await pedidosEntre(de, ate);
    return { titulo: tipo === 'mes' ? `Vendas de ${SM.mesCurto(arg)}` : 'Vendas em 30 dias',
      html: `${resumoPedidos(lista)}<div class="grade-gaveta"><section class="cartao"><h3>Clientes que mais compraram</h3>${rankingClientes(clientesDe(lista).slice(0, 8))}</section>
        <section class="cartao"><h3>Por forma de pagamento</h3>${SM.g.ranking(Object.entries(lista.reduce((m, p) => { const k = SM.nomes.forma[p.forma_pagamento] || p.forma_pagamento; m[k] = (m[k] || 0) + Number(p.total); return m; }, {}))
          .sort((a, b) => b[1] - a[1]).map(([nome, v]) => ({ nome, valor: v })), { formato: SM.compacto })}</section></div>
        <section class="cartao"><h3>Pedidos</h3>${SM.tabelaPedidos(lista)}</section>` };
  }
  if (tipo === 'clientes90') {
    const lista = await pedidosEntre(new Date(Date.now() - 90 * 86400000).toISOString(), new Date(Date.now() + 86400000).toISOString());
    return { titulo: 'Clientes ativos (90 dias)', html: `${resumoPedidos(lista)}<section class="cartao"><h3>Clientes</h3>${rankingClientes(clientesDe(lista))}</section>` };
  }
  if (tipo === 'top_clientes') {
    const lista = await pedidosEntre(new Date(Date.now() - 365 * 86400000).toISOString(), new Date(Date.now() + 86400000).toISOString());
    return { titulo: 'Melhores clientes (12 meses)', html: `${resumoPedidos(lista)}<section class="cartao"><h3>Todos os clientes</h3>${rankingClientes(clientesDe(lista))}</section>` };
  }
  if (tipo === 'uf') {
    const lista = (await pedidosEntre(new Date(Date.now() - 365 * 86400000).toISOString(), new Date(Date.now() + 86400000).toISOString()))
      .filter((p) => (p.lojistas?.uf || '—') === arg);
    return { titulo: `Vendas em ${arg} (12 meses)`, html: `${resumoPedidos(lista)}<section class="cartao"><h3>Clientes de ${SM.esc(arg)}</h3>${rankingClientes(clientesDe(lista))}</section>` };
  }
  if (tipo === 'economia') {
    const lista = await pedidosEntre(new Date(Date.now() - 30 * 86400000).toISOString(), new Date(Date.now() + 86400000).toISOString());
    const vendas = lista.reduce((s, p) => s + Number(p.total), 0), com = lista.reduce((s, p) => s + Number(p.total) * p.comissao_shopping_pct / 100, 0);
    return { titulo: 'Economia vs. guia', html: `<div class="indicadores quatro">
        ${SM.indicador('Vendas em 30 dias', SM.reais(vendas), `${lista.length} pedidos`, 'destaque')}
        ${SM.indicador('Se fosse com guia (13%)', SM.reais(vendas * 0.13))}
        ${SM.indicador('Comissão do shopping', SM.reais(com))}
        ${SM.indicador('Economia', SM.reais(Math.max(0, vendas * 0.13 - com - vendas * 0.02)), 'já descontando 2% de afiliados', 'ok')}</div>
      <p class="pequeno suave">No modelo antigo você pagava cerca de 3% ao shopping + 10% ao guia. Clique num pedido para ver a comissão de cada venda.</p>
      <section class="cartao"><h3>Pedidos</h3>${SM.tabelaPedidos(lista)}</section>` };
  }
  if (tipo === 'novos' || tipo === 'enviar') {
    const lista = await SM.q(SM.db.from('pedidos').select(campos).eq('fornecedor_id', fid).in('status', tipo === 'novos' ? ['novo'] : ['confirmado', 'em_separacao']).order('criado_em'));
    return { titulo: tipo === 'novos' ? 'Pedidos novos para confirmar' : 'Pedidos para separar e enviar',
      html: `<p class="pequeno suave">Clique no pedido para confirmar, editar ou movimentar.</p><section class="cartao">${SM.tabelaPedidos(lista)}</section>` };
  }
  if (tipo === 'receber30' || tipo === 'atraso' || tipo === 'aberto') {
    let c = SM.db.from('v_titulos').select('*').eq('fornecedor_id', fid);
    if (tipo === 'receber30') c = c.eq('status', 'aberto').gte('vencimento', hoje).lte('vencimento', new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10));
    else if (tipo === 'atraso') c = c.in('situacao', ['vencido', 'inadimplente']);
    else c = c.eq('status', 'aberto');
    const lista = await SM.q(c.order('vencimento').limit(1000));
    const soma = lista.reduce((s, t) => s + Number(t.valor), 0);
    const porCli = {};
    lista.forEach((t) => { const x = (porCli[t.lojista_id] ||= { id: t.lojista_id, nome: t.lojista_nome, valor: 0, pedidos: 0 }); x.valor += Number(t.valor); x.pedidos += 1; });
    return { titulo: { receber30: 'A receber nos próximos 30 dias', atraso: 'Recebíveis em atraso', aberto: 'Tudo em aberto' }[tipo],
      html: `<div class="indicadores quatro">${SM.indicador('Total', SM.reais(soma), `${lista.length} parcelas`, tipo === 'atraso' ? 'erro' : 'destaque')}
          ${SM.indicador('Clientes', Object.keys(porCli).length)}</div>
        <section class="cartao"><h3>Por cliente</h3>${SM.g.ranking(Object.values(porCli).sort((a, b) => b.valor - a.valor).slice(0, 10)
          .map((c) => ({ nome: c.nome, valor: c.valor, detalhe: `${c.pedidos} parcela(s)`, abrir: `cliente|${c.id}` })), { formato: SM.compacto })}</section>
        <section class="cartao"><h3>Parcelas</h3>${SM.tabelaTitulos(lista)}</section>` };
  }
  if (tipo === 'sumidos') {
    const p = await SM.q(SM.db.rpc('painel_fornecedor', { p_fornecedor: fid }));
    return { titulo: 'Clientes para reativar', html: `<p class="pequeno suave">Compravam com frequência e não compram há mais de 60 dias.</p>
      <section class="cartao">${rankingClientes(p.clientes_sumidos.map((c) => ({ ...c, extra: ` • última há ${c.dias} dias` })))}</section>` };
  }
  throw new Error('Lista não encontrada.');
};
