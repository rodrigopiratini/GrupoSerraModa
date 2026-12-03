/* =====================================================================
   GRUPO SERRA MODA — PORTAL DO FORNECEDOR (painel, pedidos, clientes)
   ===================================================================== */


/* =====================================================================
   BLOCO 01 — PAINEL
   ===================================================================== */
SM.rota('f/painel', async (tela) => {
  const f = SM.estado.fornecedor;
  const desde = new Date(Date.now() - 365 * 86400000).toISOString();
  const d90 = new Date(Date.now() - 90 * 86400000).toISOString();
  const [p, pedidos, itens] = await Promise.all([
    SM.q(SM.db.rpc('painel_fornecedor', { p_fornecedor: f.id })),
    SM.q(SM.db.from('pedidos').select('id,total,criado_em,forma_pagamento,origem,status,lojista_id')
      .eq('fornecedor_id', f.id).neq('status', 'cancelado').gte('criado_em', desde).limit(5000)),
    SM.q(SM.db.from('pedido_itens').select('quantidade,total,produtos(categorias(nome)),pedidos!inner(fornecedor_id,status,criado_em)')
      .eq('pedidos.fornecedor_id', f.id).neq('pedidos.status', 'cancelado').gte('pedidos.criado_em', d90).limit(6000)),
  ]);
  const k = p.kpis, r = p.receber;
  const hora = new Date().getHours();
  const saud = hora < 12 ? 'Bom dia' : hora < 18 ? 'Boa tarde' : 'Boa noite';
  const economia = Math.max(0, k.vendas_mes * 0.13 - k.comissao_mes - k.vendas_mes * 0.02);
  const p90 = pedidos.filter((x) => x.criado_em >= d90);
  const soma = (l, c = 'total') => l.reduce((s, x) => s + Number(x[c] || 0), 0);

  // Canal, forma de pagamento e categorias (90 dias)
  const canal = [{ nome: 'App', valor: soma(p90.filter((x) => x.origem !== 'presencial')) }, { nome: 'Balcão', valor: soma(p90.filter((x) => x.origem === 'presencial')) }];
  const formas = {}; p90.forEach((x) => { const n = SM.nomes.forma[x.forma_pagamento] || x.forma_pagamento; formas[n] = (formas[n] || 0) + Number(x.total); });
  const cats = {}; itens.forEach((i) => { const n = i.produtos?.categorias?.nome || 'Sem categoria'; cats[n] = (cats[n] || 0) + Number(i.total); });
  // Funil: pedidos abertos por etapa
  const etapas = [['novo', 'Aguardando', 'novo'], ['confirmado', 'Confirmados', 'confirmado'], ['em_separacao', 'Em separação', 'separacao'], ['enviado', 'Enviados', 'enviado']];
  const funil = etapas.map(([st, nome, cor]) => { const l = pedidos.filter((x) => x.status === st); return { nome: `${nome} • ${l.length}`, valor: soma(l), cor: `var(--st-${cor})`, abrir: st === 'novo' ? 'lista|novos' : 'lista|enviar' }; });
  // Mapa de calor: dia da semana × últimas 12 semanas
  const dias = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
  const hoje0 = new Date(); hoje0.setHours(0, 0, 0, 0);
  const inicioSem = new Date(hoje0.getTime() - hoje0.getDay() * 86400000 - 11 * 7 * 86400000);
  const calor = dias.map(() => Array(12).fill(0));
  pedidos.forEach((x) => { const d = new Date(x.criado_em); const sem = Math.floor((d - inicioSem) / (7 * 86400000));
    if (sem >= 0 && sem < 12) calor[d.getDay()][sem] += Number(x.total); });
  const colunasSem = Array.from({ length: 12 }, (_, i) => { const d = new Date(inicioSem.getTime() + i * 7 * 86400000); return i % 2 ? '' : `${d.getDate()}/${d.getMonth() + 1}`; });
  // Melhores clientes: minigráfico dos últimos 6 meses
  const mes6 = Array.from({ length: 6 }, (_, i) => { const d = new Date(hoje0.getFullYear(), hoje0.getMonth() - 5 + i, 1); return d.toISOString().slice(0, 7); });
  const serieCli = (id) => mes6.map((m) => soma(pedidos.filter((x) => x.lojista_id === id && x.criado_em.startsWith(m))));
  const ultimaCli = (id) => pedidos.filter((x) => x.lojista_id === id).reduce((u, x) => (x.criado_em > u ? x.criado_em : u), '');
  const maxProd = Math.max(1, ...p.top_produtos.map((x) => Number(x.valor)));

  const dicas = [];
  if (p.top_produtos[0]) dicas.push(`<b>${SM.esc(p.top_produtos[0].nome)}</b> é seu campeão (${p.top_produtos[0].qtd} pç em 90 dias). <a href="#/f/marketing">Impulsionar</a>`);
  if (p.clientes_sumidos.length) dicas.push(`${p.clientes_sumidos.length} cliente(s) frequentes sumiram há +60 dias. <a href="#/f/clientes?f=sumidos">Reativar</a>`);
  if (p.produtos_parados.length) dicas.push(`${p.produtos_parados.length} produto(s) sem venda há 60 dias. <a href="#/f/marketing">Criar promoção</a>`);
  if (p.por_uf[0]) dicas.push(`<b>${SM.esc(p.por_uf[0].uf)}</b> é o estado que mais compra (${SM.compacto(p.por_uf[0].valor)} em 12 meses).`);
  const melhorDia = calor.map((l, i) => [dias[i], l.reduce((s, v) => s + v, 0)]).sort((a, b) => b[1] - a[1])[0];
  if (melhorDia && melhorDia[1]) dicas.push(`<b>${melhorDia[0]}</b> é o dia em que você mais vende. Programe lançamentos e promoções para ele.`);

  tela.innerHTML = `${SM.cabecalho(`${saud}, ${SM.esc(f.nome_fantasia)}`, new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' }),
      '<a class="botao" href="#/f/vender">+ Venda no balcão</a>')}
    <div class="alertas">
      <a class="alerta-card ${p.pedidos_novos ? 'alerta' : 'ok'}" href="#" ${SM.ab('lista', 'novos')}><b>${p.pedidos_novos}</b> pedido(s) para confirmar</a>
      <a class="alerta-card info" href="#" ${SM.ab('lista', 'enviar')}><b>${p.para_enviar}</b> para separar e enviar</a>
      <a class="alerta-card ${Number(r.vencido) ? 'erro' : 'ok'}" href="#" ${SM.ab('lista', 'atraso')}><b>${SM.compacto(r.vencido)}</b> a receber em atraso</a>
      <a class="alerta-card" href="#" ${SM.ab('lista', 'sumidos')}><b>${p.clientes_sumidos.length}</b> cliente(s) para reativar</a>
    </div>
    <div class="kpis">
      <div class="kpi escuro clicavel" ${SM.ab('lista', 'vendas30')}><small>Vendas 30 dias</small><b>${SM.compacto(k.vendas_mes)}</b><span>${SM.variacao(k.vendas_mes, k.vendas_mes_ant).replace(' vs 30 dias anteriores', ' vs mês ant.') || '—'}</span></div>
      <div class="kpi clicavel" ${SM.ab('lista', 'vendas30')}><small>Pedidos 30 dias</small><b>${k.pedidos_mes}</b><span>ticket ${SM.compacto(k.ticket_medio)}</span></div>
      <div class="kpi clicavel" ${SM.ab('lista', 'clientes90')}><small>Clientes ativos</small><b>${k.clientes_90d}</b><span>últimos 90 dias</span></div>
      <div class="kpi"><small>Vendas 12 meses</small><b>${SM.compacto(soma(pedidos))}</b><span>${pedidos.length} pedidos</span></div>
      <div class="kpi clicavel" ${SM.ab('lista', 'receber30')}><small>A receber 30 dias</small><b>${SM.compacto(r.prox30)}</b><span>em aberto ${SM.compacto(r.aberto)}</span></div>
      <div class="kpi ok clicavel" ${SM.ab('lista', 'economia')}><small>Economia vs guia</small><b>${SM.compacto(economia)}</b><span>comissão ${SM.compacto(k.comissao_mes)}</span></div>
    </div>
    <div class="grade-painel">
      <div class="cartao c8"><h2>Vendas por mês <span class="espaco"></span><span class="info-h">12 meses • clique num mês para detalhar</span></h2><div id="g-vendas"></div></div>
      <div class="cartao c4"><h2>Pedidos em aberto <span class="espaco"></span><a class="ver" href="#/f/pedidos">quadro</a></h2>
        ${SM.g.barrasH(funil)}
        <h2 class="mt">Canal de venda <span class="espaco"></span><span class="info-h">90 dias</span></h2>
        ${SM.g.empilhada(canal.map((c, i) => ({ ...c, cor: SM.g.cores[i] })))}</div>
      <div class="cartao c4"><h2>Formas de pagamento <span class="espaco"></span><span class="info-h">90 dias</span></h2>${SM.g.rosca(Object.entries(formas).map(([nome, valor]) => ({ nome, valor })), { rotulo: 'vendido' })}</div>
      <div class="cartao c4"><h2>Categorias <span class="espaco"></span><span class="info-h">90 dias</span></h2>${SM.g.rosca(Object.entries(cats).map(([nome, valor]) => ({ nome, valor })), { rotulo: 'vendido' })}</div>
      <div class="cartao c4"><h2>Vendas por estado <span class="espaco"></span><span class="info-h">12 meses</span></h2>
        ${SM.g.barrasH(p.por_uf.slice(0, 7).map((x, i) => ({ nome: x.uf, valor: x.valor, abrir: `lista|uf:${x.uf}`, cor: i ? SM.g.cor2 : SM.g.cor1 })))}</div>
      <div class="cartao c6"><h2>Produtos campeões <span class="espaco"></span><span class="info-h">90 dias</span></h2>
        <table class="tabela compacta"><thead><tr><th>Produto</th><th class="num">Peças</th><th class="num">Faturado</th><th>Participação</th></tr></thead>
        <tbody>${p.top_produtos.map((x) => `<tr ${SM.ab('produto', x.id)} class="clicavel">
          <td><div class="celula-nome"><span class="mini-foto">${SM.foto(x.foto, x.nome)}</span><div><b>${SM.esc(x.nome)}</b><span class="sub">${SM.esc(x.referencia || '')}</span></div></div></td>
          <td class="num"><b>${x.qtd}</b></td><td class="num">${SM.compacto(x.valor)}</td>
          <td style="min-width:90px"><div class="medidor fino"><span style="width:${(Number(x.valor) / maxProd) * 100}%"></span></div></td></tr>`).join('')}</tbody></table></div>
      <div class="cartao c6"><h2>Melhores clientes <span class="espaco"></span><a class="ver" href="#" ${SM.ab('lista', 'top_clientes')}>ver todos</a></h2>
        <table class="tabela compacta"><thead><tr><th>Cliente</th><th class="num">Pedidos</th><th class="num">12 meses</th><th>6 meses</th><th>Última</th></tr></thead>
        <tbody>${p.top_clientes.map((x) => { const u = ultimaCli(x.id); const d = u ? Math.floor((Date.now() - new Date(u)) / 86400000) : null;
          return `<tr ${SM.ab('cliente', x.id)} class="clicavel">
          <td><b>${SM.esc(x.nome)}</b><span class="sub">${SM.esc(x.cidade || '')}/${x.uf || ''}</span></td><td class="num">${x.pedidos}</td>
          <td class="num"><b>${SM.compacto(x.valor)}</b></td><td>${SM.g.faisca(serieCli(x.id))}</td>
          <td data-ordem="${d ?? 9999}" class="${d > 60 ? 'texto-erro' : d > 30 ? '' : ''}">${d === null ? '—' : d === 0 ? 'hoje' : `há ${d}d`}</td></tr>`; }).join('')}</tbody></table></div>
      <div class="cartao c8"><h2>Quando você vende <span class="espaco"></span><span class="info-h">valor vendido por dia, últimas 12 semanas</span></h2>
        ${SM.g.calor(dias, colunasSem, calor, { formato: SM.compacto })}</div>
      <div class="cartao c4"><h2>Sugestões para vender mais</h2>
        <div class="lista">${dicas.map((d) => `<div class="dica-ia"><svg viewBox="0 0 24 24"><path d="M12 3v2M12 19v2M5 12H3M21 12h-2M6 6l1.5 1.5M16.5 16.5 18 18M6 18l1.5-1.5M16.5 7.5 18 6M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8"/></svg><span>${d}</span></div>`).join('') || '<p class="suave">Tudo certo por aqui!</p>'}</div></div>
    </div>`;

  const desenhar = () => SM.g.area(SM.$('#g-vendas'), p.serie.map((s) => ({ rotulo: SM.mesCurto(s.mes), valor: Number(s.vendas),
    dica: `<b>${SM.mesCurto(s.mes)}</b><br>${SM.reais(s.vendas)}<br>${s.pedidos} pedidos<br><i>clique para detalhar</i>` })),
    { nome: 'Vendas por mês', altura: 240, aoClicar: (i) => SM.abrir('lista', `mes:${p.serie[i].mes}`) });
  desenhar(); SM.g.aoRedimensionar(desenhar);
});


/* =====================================================================
   BLOCO 02 — PEDIDOS EM QUADRO (kanban: arraste o cartão para a próxima etapa)
   ===================================================================== */
SM.colunasKanban = [
  ['novo', 'Novos'], ['confirmado', 'Confirmados'], ['em_separacao', 'Em separação'],
  ['enviado', 'Enviados'], ['entregue', 'Entregues'],
];

// Para onde cada situação pode ir
SM.proximosPassos = {
  novo: ['confirmado', 'cancelado'],
  confirmado: ['em_separacao', 'enviado', 'cancelado'],
  em_separacao: ['enviado', 'cancelado'],
  enviado: ['entregue'],
};
// Pedido aguardando o shopping: só pode ser cancelado
SM.passosDo = (p) => (p.garantia_status === 'pendente' ? ['cancelado'] : SM.proximosPassos[p.status] || []);

// Data e hora de agora no formato do campo "datetime-local"
SM.agoraLocal = () => {
  const d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 16);
};

// Janela que pede o que cada movimentação exige e grava no banco.
// Devolve true se moveu, false se a pessoa desistiu.
SM.moverPedido = (pedido, destino) => new Promise((resolve) => {
  const titulos = { confirmado: 'Confirmar pedido', em_separacao: 'Iniciar separação', enviado: 'Marcar como enviado',
                    entregue: 'Confirmar entrega', cancelado: pedido.status === 'novo' ? 'Recusar pedido' : 'Cancelar pedido' };
  const campos = {
    confirmado: `<p class="pequeno suave">Ao confirmar, as parcelas são geradas a partir da data abaixo.</p>
      <div class="grade-campos"><div class="campo"><label>Frete (R$)</label>${SM.moeda.campo('m-frete', pedido.frete || 0)}</div>
      <div class="campo"><label>Desconto (R$)</label>${SM.moeda.campo('m-desconto', pedido.desconto || 0)}</div></div>`,
    enviado: `<div class="campo"><label>Transportadora *</label><input id="m-transp" required placeholder="Correios, Jamef, Braspress..." value="${SM.esc(pedido.transportadora || '')}"></div>
      <div class="campo"><label>Código de rastreio</label><input id="m-rastreio" value="${SM.esc(pedido.codigo_rastreio || '')}"></div>`,
    cancelado: `<div class="campo"><label>Motivo *</label><textarea id="m-motivo" rows="2" required placeholder="Ex.: falta de estoque, pedido duplicado"></textarea></div>
      <p class="pequeno suave">O estoque volta e as parcelas em aberto são canceladas.</p>`,
  };
  const fundo = document.createElement('div');
  fundo.className = 'janela-fundo';
  fundo.innerHTML = `<form class="janela">
    <h2>${titulos[destino]}</h2>
    <p class="suave" style="margin-top:0">Pedido nº ${pedido.numero}${pedido.lojista_nome ? ` • ${SM.esc(pedido.lojista_nome)}` : ''}</p>
    ${campos[destino] || ''}
    <div class="campo"><label>Data e hora da movimentação</label><input id="m-data" type="datetime-local" required value="${SM.agoraLocal()}" max="${SM.agoraLocal()}"></div>
    ${destino !== 'cancelado' ? '<div class="campo"><label>Observação (opcional)</label><input id="m-obs" placeholder="Aparece no histórico do pedido"></div>' : ''}
    <div class="linha-flex"><span class="espaco"></span><button type="button" class="botao secundario" data-fechar>Voltar</button>
      <button class="botao ${destino === 'cancelado' ? 'perigo' : ''}" type="submit">${titulos[destino]}</button></div></form>`;
  document.body.appendChild(fundo);
  const fechar = (r) => { fundo.remove(); resolve(r); };
  SM.$('[data-fechar]', fundo).addEventListener('click', () => fechar(false));
  fundo.addEventListener('click', (ev) => { if (ev.target === fundo) fechar(false); });
  SM.$('form', fundo).addEventListener('submit', (ev) => {
    ev.preventDefault();
    const v = (id) => SM.$('#' + id, fundo)?.value?.trim() || null;
    SM.ocupado(SM.$('button[type=submit]', fundo), async () => {
      try {
        await SM.q(SM.db.rpc('atualizar_pedido', {
          p_pedido: pedido.id, p_status: destino,
          p_observacao: destino === 'cancelado' ? v('m-motivo') : v('m-obs'),
          p_transportadora: v('m-transp'), p_rastreio: v('m-rastreio'),
          p_frete: destino === 'confirmado' ? (SM.moeda.ler(v('m-frete')) || 0) : null,
          p_desconto: destino === 'confirmado' ? (SM.moeda.ler(v('m-desconto')) || 0) : null,
          p_data: new Date(v('m-data')).toISOString() }));
        SM.aviso(`Pedido nº ${pedido.numero}: ${titulos[destino].toLowerCase()} — feito!`, 'ok');
        fechar(true);
      } catch (e) { SM.erro(e); }
    });
  });
});

SM.rota('f/pedidos', async (tela, _p, busca) => {
  const f = SM.estado.fornecedor;
  const q = busca.get('q') || '';
  let c = SM.db.from('pedidos').select('id,numero,status,total,frete,desconto,origem,forma_pagamento,prazos,garantia_status,criado_em,transportadora,codigo_rastreio,lojistas(nome_fantasia,cidade,uf)')
    .eq('fornecedor_id', f.id).neq('status', 'cancelado').order('criado_em', { ascending: false }).limit(300);
  const pedidos = (await SM.q(c)).map((p) => ({ ...p, lojista_nome: p.lojistas?.nome_fantasia }));
  const porId = Object.fromEntries(pedidos.map((p) => [p.id, p]));
  const mini = (p) => `<div class="pedido-mini clicavel" draggable="${SM.passosDo(p).length ? 'true' : 'false'}" data-id="${p.id}" ${SM.ab('pedido', p.id)}>
      <div class="linha-flex"><span class="num-ped">nº ${p.numero}</span><span class="espaco"></span>
        ${p.origem === 'presencial' ? '<span class="etiqueta">balcão</span>' : '<span class="etiqueta info">app</span>'}</div>
      <b>${SM.esc(p.lojista_nome)}</b>
      <span class="pequeno suave">${SM.esc(p.lojistas?.cidade || '')}/${p.lojistas?.uf || ''} • ${SM.dataHora(p.criado_em)}</span>
      <div class="linha-flex"><span class="pequeno">${SM.esc(SM.textoCondicao(p.forma_pagamento, p.prazos))}</span><span class="espaco"></span><b>${SM.reais(p.total)}</b></div>
      ${p.codigo_rastreio ? `<span class="pequeno suave">🚚 ${SM.esc(p.transportadora || '')} ${SM.esc(p.codigo_rastreio)}</span>` : ''}
      ${p.garantia_status === 'pendente' ? '<span class="etiqueta alerta">🔒 aguardando liberação do shopping</span>' : ''}</div>`;

  tela.innerHTML = `${SM.cabecalho('Pedidos', 'Arraste o cartão para a próxima etapa, ou clique nele para ver, editar e movimentar o pedido.',
      `<span class="filtro-local"><svg viewBox="0 0 24 24"><path d="M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zm9 2-4.3-4.3"/></svg><input class="entrada" data-filtro placeholder="Filtrar: nº, cliente, cidade, forma…" value="${SM.esc(q)}"></span>`)}
    <div class="kanban">${SM.colunasKanban.map(([st, nome]) => {
      const lista = pedidos.filter((p) => p.status === st).slice(0, st === 'entregue' ? 15 : 80);
      const soma = lista.reduce((s, p) => s + Number(p.total), 0);
      return `<div class="coluna" data-coluna="${st}"><h3><span>${nome}</span><span class="contagem">${lista.length}</span><span class="espaco"></span><span class="suave">${SM.compacto(soma)}</span></h3>
        ${lista.map(mini).join('')}<p class="pequeno suave centro vazio-coluna" ${lista.length ? 'hidden' : ''}>Nada por aqui</p></div>`;
    }).join('')}</div>
    <div class="zona-cancelar" data-coluna="cancelado">Solte aqui para cancelar o pedido</div>
    <p class="pequeno suave mt">No celular, toque no pedido para movimentá-lo e editá-lo.</p>`;

  // Arrastar e soltar
  let arrastando = null;
  SM.$$('.pedido-mini[draggable="true"]', tela).forEach((card) => {
    card.addEventListener('dragstart', (ev) => {
      arrastando = porId[card.dataset.id];
      ev.dataTransfer.effectAllowed = 'move';
      ev.dataTransfer.setData('text/plain', card.dataset.id);
      card.classList.add('arrastando');
      const ok = SM.passosDo(arrastando);
      SM.$$('[data-coluna]', tela).forEach((col) => col.classList.toggle('pode-soltar', ok.includes(col.dataset.coluna)));
      tela.classList.add('modo-arrastar');
    });
    card.addEventListener('dragend', () => {
      card.classList.remove('arrastando');
      tela.classList.remove('modo-arrastar');
      SM.$$('[data-coluna]', tela).forEach((col) => col.classList.remove('pode-soltar', 'sobre'));
    });
  });
  SM.$$('[data-coluna]', tela).forEach((col) => {
    col.addEventListener('dragover', (ev) => {
      if (arrastando && col.classList.contains('pode-soltar')) { ev.preventDefault(); col.classList.add('sobre'); }
    });
    col.addEventListener('dragleave', () => col.classList.remove('sobre'));
    col.addEventListener('drop', async (ev) => {
      ev.preventDefault();
      col.classList.remove('sobre');
      const p = arrastando; arrastando = null;
      if (!p || col.dataset.coluna === p.status) return;
      if (p.garantia_status === 'pendente' && col.dataset.coluna !== 'cancelado') {
        return SM.aviso('Este pedido aguarda a liberação do shopping para ser movimentado.', 'alerta');
      }
      if (!SM.passosDo(p).includes(col.dataset.coluna)) {
        return SM.aviso('Esse movimento não é permitido para este pedido.', 'erro');
      }
      if (await SM.moverPedido(p, col.dataset.coluna)) SM.mostrarTela();
    });
  });
  if (q) SM.filtrarArea(tela, q);
});


/* =====================================================================
   BLOCO 03 — DETALHE DO PEDIDO (ações do fornecedor)
   ===================================================================== */
SM.rota('f/pedido', async (tela, id) => {
  const [p, itens, historico, titulos] = await Promise.all([
    SM.q(SM.db.from('pedidos').select('*,lojistas(id,nome_fantasia,razao_social,cnpj,cidade,uf,whatsapp,endereco,numero,bairro,cep)').eq('id', id).single()),
    SM.q(SM.db.from('pedido_itens').select('*').eq('pedido_id', id).order('nome').order('cor').order('tamanho')),
    SM.q(SM.db.from('pedido_historico').select('status,observacao,criado_em').eq('pedido_id', id).order('criado_em')),
    SM.q(SM.db.from('v_titulos').select('*').eq('pedido_id', id).order('parcela')),
  ]);
  const l = p.lojistas;
  const credito = await SM.q(SM.db.rpc('resumo_credito', { p_lojista: l.id }));
  const pecas = itens.reduce((s, i) => s + i.quantidade, 0);
  const whats = SM.linkWhats(l.whatsapp, `Olá! Aqui é da ${SM.estado.fornecedor.nome_fantasia}, sobre o seu pedido nº ${p.numero}:`);

  // Botões de movimentação (abrem a janela que pede frete, rastreio, data etc.)
  const botao = (st, texto, classe = '') => `<button class="botao largo ${classe}" data-st="${st}" style="margin-top:.5rem">${texto}</button>`;
  const acoes = {
    novo: botao('confirmado', 'Confirmar pedido e gerar parcelas') + botao('cancelado', 'Recusar pedido', 'perigo'),
    confirmado: botao('em_separacao', 'Iniciar separação') + botao('enviado', 'Marcar como enviado', 'secundario') + botao('cancelado', 'Cancelar pedido', 'perigo'),
    em_separacao: botao('enviado', 'Marcar como enviado') + botao('cancelado', 'Cancelar pedido', 'perigo'),
    enviado: botao('entregue', 'Confirmar entrega'),
  };

  tela.innerHTML = `<a class="voltar" href="#/f/pedidos">‹ Pedidos</a>
    <div class="titulo-tela mt"><h1>Pedido nº ${p.numero}</h1>${SM.etiqueta('status', p.status)}
      ${p.origem === 'presencial' ? '<span class="etiqueta">Venda no balcão</span>' : '<span class="etiqueta info">Pedido pelo app</span>'}
      ${p.excede_credito ? '<span class="etiqueta erro">Acima do limite de crédito</span>' : ''}
      ${p.garantia_status !== 'nao_se_aplica' ? SM.etiquetaGarantia(p.garantia_status) : ''}
      <span class="espaco"></span><button class="botao pequeno" ${SM.ab('pedido', p.id)}>✎ Editar / gerenciar</button>
      <button class="botao secundario pequeno" onclick="window.print()">Imprimir romaneio</button></div>
    <div class="carrinho-layout">
      <div>
        <section class="cartao">
          <div class="linha-flex"><h2 style="margin:0">${SM.esc(l.nome_fantasia)}</h2><span class="espaco"></span>
            ${whats ? `<a class="botao secundario pequeno" target="_blank" rel="noopener" href="${whats}">WhatsApp</a>` : ''}</div>
          <p class="pequeno suave" style="margin:.25rem 0 0">${SM.esc(l.razao_social || '')} • CNPJ ${SM.esc(SM.mascaraCnpj(l.cnpj))}<br>
            ${SM.esc([l.endereco, l.numero, l.bairro].filter(Boolean).join(', '))} ${SM.esc(l.cidade || '')}/${l.uf || ''}</p>
          <div class="linha-flex pequeno mt">
            <span class="etiqueta ${credito.pendencia ? 'erro' : 'ok'}">${credito.pendencia ? 'Possui título em atraso' : 'Sem pendências'}</span>
            <span class="etiqueta">Crédito disponível ${SM.reais(credito.disponivel)}</span></div>
        </section>
        ${p.garantia_status === 'pendente' && p.status !== 'cancelado' ? `<div class="faixa alerta mt mb" style="border-radius:10px">🔒 Pedido em ${SM.esc(SM.nomes.forma[p.forma_pagamento] || p.forma_pagamento)}:
            <b>aguardando a liberação do shopping</b>. Não separe nem entregue a mercadoria ainda — assim que o shopping liberar,
            o pedido é destravado aqui e passa a ter a garantia do shopping.</div>`
          : p.garantia_status === 'recusada' ? `<div class="faixa erro mt mb" style="border-radius:10px">O shopping não liberou este pagamento em ${SM.esc(SM.nomes.forma[p.forma_pagamento] || p.forma_pagamento)}
            e o pedido foi cancelado${p.garantia_observacao ? ` (${SM.esc(p.garantia_observacao)})` : ''}.</div>` : ''}
        <section class="cartao"><h2>Itens • ${pecas} peças</h2>
          <div class="rolagem"><table class="tabela">
            <thead><tr><th>Produto</th><th>Cor / Tam.</th><th class="num">Qtd</th><th class="num">Preço</th><th class="num">Total</th></tr></thead>
            <tbody>${itens.map((i) => `<tr><td>${SM.esc(i.nome)}${i.referencia ? `<br><span class="pequeno suave">Ref. ${SM.esc(i.referencia)}</span>` : ''}</td>
              <td>${SM.esc([i.cor, i.tamanho].filter(Boolean).join(' / '))}</td><td class="num">${i.quantidade}</td>
              <td class="num">${SM.reais(i.preco_unitario)}</td><td class="num">${SM.reais(i.total)}</td></tr>`).join('')}</tbody>
          </table></div>
        </section>
        ${titulos.length ? `<section class="cartao"><h2>Parcelas</h2><table class="tabela"><tbody>${titulos.map((t) => `<tr>
          <td>${t.parcela}/${t.total_parcelas}</td><td>Vence ${SM.data(t.vencimento)}</td><td class="num">${SM.reais(t.valor)}</td>
          <td>${SM.etiqueta('titulo', t.situacao)}</td>
          <td class="direita">${['aberto', 'vencido', 'inadimplente'].includes(t.situacao) ? `<button class="botao secundario pequeno" data-baixa="${t.id}">Dar baixa</button>` : ''}
            ${SM.botaoGarantia(t, 'Acionar garantia')}</td></tr>`).join('')}
          </tbody></table></section>` : ''}
        <section class="cartao"><h2>Andamento</h2><ul class="linha-tempo">${historico.map((h) => `<li>
          <b>${SM.esc((SM.nomes.status[h.status] || [h.status])[0])}</b><span class="pequeno suave"> • ${SM.dataHora(h.criado_em)}</span>
          ${h.observacao ? `<br><span class="pequeno">${SM.esc(h.observacao)}</span>` : ''}</li>`).join('')}</ul>
          ${p.codigo_rastreio ? `<p><b>Rastreio:</b> ${SM.esc(p.transportadora || '')} ${SM.esc(p.codigo_rastreio)}</p>` : ''}
          ${p.observacao_lojista ? `<p><b>Observação do lojista:</b> ${SM.esc(p.observacao_lojista)}</p>` : ''}</section>
      </div>
      <aside class="cartao resumo">
        <h2>Resumo</h2>
        <div class="linha-total"><span>Produtos</span><span>${SM.reais(p.subtotal)}</span></div>
        <div class="linha-total"><span>Desconto</span><span>− ${SM.reais(p.desconto)}</span></div>
        <div class="linha-total"><span>Frete</span><span>${SM.reais(p.frete)}</span></div>
        <div class="linha-total forte"><span>Total</span><span>${SM.reais(p.total)}</span></div>
        <p class="pequeno suave">${SM.esc(SM.textoCondicao(p.forma_pagamento, p.prazos))}<br>
          Comissão do shopping: ${Number(p.comissao_shopping_pct)}% (${SM.reais(p.total * p.comissao_shopping_pct / 100)})
          ${Number(p.comissao_afiliado_pct) ? `<br>Afiliado: ${Number(p.comissao_afiliado_pct)}% (${SM.reais(p.total * p.comissao_afiliado_pct / 100)})` : ''}</p>
        <div id="acoes">${p.garantia_status === 'pendente' && p.status === 'novo'
          ? `<p class="pequeno suave">Aguardando o shopping liberar o ${SM.esc(SM.nomes.forma[p.forma_pagamento] || '')}.</p>${botao('cancelado', 'Recusar pedido', 'perigo')}`
          : acoes[p.status] || ''}</div>
      </aside>
    </div>`;

  SM.$$('[data-st]', tela).forEach((b) => b.addEventListener('click', async () => {
    if (await SM.moverPedido({ ...p, lojista_nome: l.nome_fantasia }, b.dataset.st)) SM.mostrarTela();
  }));
  SM.ligarAcoesTitulos(tela);
});

// Botão de acionar a garantia: só aparece para título vencido de venda com garantia
SM.botaoGarantia = (t, texto = 'Garantia') => {
  if (t.situacao !== 'vencido') return '';
  if (t.garantia_status === 'pendente') return '<span class="etiqueta alerta">sem garantia: aguardando aprovação</span>';
  if (t.garantia_status === 'recusada') return '<span class="etiqueta erro">sem garantia</span>';
  return `<button class="botao perigo pequeno" data-inad="${t.id}">${texto}</button>`;
};

// Botões "Dar baixa" e "Acionar garantia" (usados no pedido e no financeiro)
SM.ligarAcoesTitulos = (tela) => {
  SM.$$('[data-baixa]', tela).forEach((b) => b.addEventListener('click', async () => {
    if (!(await SM.confirmar('Dar baixa no título?', 'Confirma que o lojista pagou esta parcela?', { botao: 'Confirmar pagamento' }))) return;
    try { await SM.q(SM.db.rpc('baixar_titulo', { p_titulo: b.dataset.baixa })); SM.aviso('Pagamento registrado!', 'ok'); SM.mostrarTela(); }
    catch (e) { SM.erro(e); }
  }));
  SM.$$('[data-inad]', tela).forEach((b) => b.addEventListener('click', async () => {
    const obs = await SM.confirmar('Acionar a garantia do shopping?',
      'O título vencido será enviado ao shopping para análise e o lojista fica bloqueado para compras a prazo em todo o shopping.',
      { pedirTexto: true, botao: 'Acionar garantia', perigo: true });
    if (obs === null) return;
    try { await SM.q(SM.db.rpc('registrar_inadimplencia', { p_titulo: b.dataset.inad, p_observacao: obs || null }));
      SM.aviso('Garantia acionada. O shopping vai analisar.', 'ok'); SM.mostrarTela(); }
    catch (e) { SM.erro(e); }
  }));
};


/* =====================================================================
   BLOCO 04 — CLIENTES (CRM: quem compra, quanto, e quem sumiu)
   ===================================================================== */
SM.rota('f/clientes', async (tela, _p, busca) => {
  const f = SM.estado.fornecedor;
  const filtro = busca.get('f') || 'todos';
  const [pedidos, abertos, configs] = await Promise.all([
    SM.q(SM.db.from('pedidos').select('lojista_id,total,criado_em,status,lojistas(id,nome_fantasia,cidade,uf,whatsapp)')
      .eq('fornecedor_id', f.id).neq('status', 'cancelado').order('criado_em', { ascending: false }).limit(5000)),
    SM.q(SM.db.from('v_titulos').select('lojista_id,valor,situacao').eq('fornecedor_id', f.id).in('situacao', ['aberto', 'vencido', 'inadimplente'])),
    SM.q(SM.db.from('cliente_condicoes').select('*').eq('fornecedor_id', f.id)),
  ]);
  const cfg = Object.fromEntries(configs.map((c) => [c.lojista_id, c]));
  const hoje0 = new Date(); hoje0.setHours(0, 0, 0, 0);
  const mes6 = Array.from({ length: 6 }, (_, i) => new Date(hoje0.getFullYear(), hoje0.getMonth() - 5 + i, 1).toISOString().slice(0, 7));
  const mapa = {};
  pedidos.forEach((p) => {
    const c = (mapa[p.lojista_id] ||= { ...p.lojistas, id: p.lojista_id, pedidos: 0, total: 0, ultima: p.criado_em, datas: [],
      meses: Object.fromEntries(mes6.map((m) => [m, 0])), receber: 0, atraso: 0 });
    c.pedidos += 1; c.total += Number(p.total); c.datas.push(new Date(p.criado_em));
    const m = p.criado_em.slice(0, 7); if (m in c.meses) c.meses[m] += Number(p.total);
  });
  abertos.forEach((t) => { const c = mapa[t.lojista_id]; if (!c) return; c.receber += Number(t.valor); if (t.situacao !== 'aberto') c.atraso += Number(t.valor); });
  const clientes = Object.values(mapa).map((c) => {
    const ds = c.datas.sort((a, b) => a - b);
    const freq = ds.length > 1 ? Math.round((ds[ds.length - 1] - ds[0]) / 86400000 / (ds.length - 1)) : null;
    return { ...c, dias: Math.floor((Date.now() - new Date(c.ultima)) / 86400000), freq, ticket: c.total / c.pedidos };
  }).sort((a, b) => b.total - a.total);
  const situacao = (c) => c.dias > 60 ? (c.pedidos >= 2 ? ['Sumido', 'cancelado'] : ['Inativo', '']) : c.dias > 30 ? ['Esfriando', 'novo'] : ['Ativo', 'entregue'];
  const grupos = { todos: () => true, ativos: (c) => c.dias <= 30, esfriando: (c) => c.dias > 30 && c.dias <= 60, sumidos: (c) => c.dias > 60 && c.pedidos >= 2 };
  const nomes = { todos: 'Todos', ativos: 'Ativos (30 dias)', esfriando: 'Esfriando (31–60)', sumidos: 'Sumidos (+60)' };
  const totalGeral = clientes.reduce((s, c) => s + c.total, 0);
  const top5 = clientes.slice(0, 5).reduce((s, c) => s + c.total, 0);
  const freqs = clientes.filter((c) => c.freq).map((c) => c.freq);
  const lista = clientes.filter(grupos[filtro]);
  const msg = (c) => SM.linkWhats(c.whatsapp, c.dias > 30
    ? `Oi, pessoal da ${c.nome_fantasia}! Aqui é da ${f.nome_fantasia}. Chegou coleção nova e separei novidades com a cara da sua loja. Dá uma olhada no app Serra Moda! 😊`
    : `Oi, pessoal da ${c.nome_fantasia}! Aqui é da ${f.nome_fantasia}. Obrigado pela parceria!`);

  tela.innerHTML = `${SM.cabecalho('Clientes', 'Quem compra de você, com que frequência e quem está esfriando. Clique no cliente para ver tudo e configurar condições.')}
    <div class="kpis">
      <div class="kpi escuro"><small>Clientes</small><b>${clientes.length}</b><span>${clientes.filter(grupos.ativos).length} ativos em 30 dias</span></div>
      <div class="kpi"><small>Ticket médio</small><b>${SM.compacto(pedidos.length ? totalGeral / pedidos.length : 0)}</b><span>por pedido</span></div>
      <div class="kpi"><small>Compra a cada</small><b>${freqs.length ? Math.round(freqs.reduce((s, x) => s + x, 0) / freqs.length) + ' dias' : '—'}</b><span>média dos recorrentes</span></div>
      <div class="kpi ${clientes.filter(grupos.esfriando).length ? 'alerta' : ''} clicavel" data-ir="#/f/clientes?f=esfriando"><small>Esfriando</small><b>${clientes.filter(grupos.esfriando).length}</b><span>31 a 60 dias sem comprar</span></div>
      <div class="kpi ${clientes.filter(grupos.sumidos).length ? 'erro' : ''} clicavel" data-ir="#/f/clientes?f=sumidos"><small>Sumidos</small><b>${clientes.filter(grupos.sumidos).length}</b><span>mais de 60 dias</span></div>
      <div class="kpi"><small>Concentração</small><b>${totalGeral ? Math.round((top5 / totalGeral) * 100) : 0}%</b><span>das vendas nos 5 maiores</span></div>
    </div>
    <div class="abas-tela">${Object.keys(grupos).map((k) => `<a class="${k === filtro ? 'ativo' : ''}" href="#/f/clientes?f=${k}">${nomes[k]} <span class="suave">${clientes.filter(grupos[k]).length}</span></a>`).join('')}</div>
    <div class="cartao tabela-premium rolagem"><table class="tabela compacta clicavel">
      <thead><tr><th>Cliente</th><th class="num">Pedidos</th><th class="num">Total</th><th class="num">Ticket</th><th class="num">Compra a cada</th><th>6 meses</th><th>Última compra</th><th class="num">A receber</th><th>Condições</th><th>Situação</th><th></th></tr></thead>
      <tbody>${lista.map((c) => { const [s, cor] = situacao(c); const w = msg(c); const cc = cfg[c.id];
        const tags = cc ? [cc.bloqueado && '<span class="etiqueta erro">bloqueado</span>', Number(cc.desconto_pct) && `<span class="etiqueta ok">${Number(cc.desconto_pct)}% desc.</span>`,
          cc.so_a_vista && '<span class="etiqueta">só à vista</span>', cc.cashback_pct != null && `<span class="etiqueta info">${Number(cc.cashback_pct)}% cashback</span>`].filter(Boolean).join(' ') : '';
        return `<tr ${SM.ab('cliente', c.id)}>
        <td><div class="celula-nome"><span class="monograma pequeno">${SM.esc(SM.iniciais(c.nome_fantasia))}</span>
          <div><b>${SM.esc(c.nome_fantasia)}</b><span class="sub">${SM.esc(c.cidade || '')}/${c.uf || ''}</span></div></div></td>
        <td class="num">${c.pedidos}</td><td class="num" data-ordem="${c.total}"><b>${SM.compacto(c.total)}</b></td><td class="num" data-ordem="${c.ticket}">${SM.compacto(c.ticket)}</td>
        <td class="num" data-ordem="${c.freq ?? 9999}">${c.freq ? `${c.freq} dias` : '<span class="suave">—</span>'}</td>
        <td data-ordem="${Object.values(c.meses).reduce((s, v) => s + v, 0)}">${SM.g.faisca(Object.values(c.meses), { cor: c.dias > 30 ? '#b9a9ae' : SM.g.cor1 })}</td>
        <td data-ordem="${c.dias}">${SM.data(c.ultima)}<span class="sub">${c.dias === 0 ? 'hoje' : `há ${c.dias} dias`}</span></td>
        <td class="num" data-ordem="${c.receber}">${c.receber ? SM.compacto(c.receber) : '<span class="suave">—</span>'}${c.atraso ? `<span class="sub texto-erro">${SM.compacto(c.atraso)} atrasado</span>` : ''}</td>
        <td>${tags || '<span class="suave pequeno">padrão</span>'}</td>
        <td><span class="st ${cor}">${s}</span></td>
        <td class="acoes">${w ? `<a class="botao secundario pequeno" target="_blank" rel="noopener" href="${w}">${c.dias > 30 ? 'Reativar' : 'WhatsApp'}</a>` : ''}</td></tr>`; }).join('')}
      </tbody></table>${lista.length ? '' : SM.vazio('Nenhum cliente neste filtro.')}</div>`;
  SM.$$('[data-ir]', tela).forEach((k) => k.addEventListener('click', () => SM.ir(k.dataset.ir)));
});
