/* =====================================================================
   GRUPO SERRA MODA — PORTAL DO SHOPPING: GESTÃO
   ===================================================================== */


/* =====================================================================
   BLOCO 01 — LOJISTAS (aprovação, crédito e bloqueio)
   ===================================================================== */
SM.rota('a/lojistas', async (tela, _p, busca) => {
  const filtro = busca.get('f') || 'todos';
  const [lojistas, titulos, compras] = await Promise.all([
    SM.q(SM.db.from('lojistas').select('*,afiliados(nome)').order('criado_em', { ascending: false })),
    SM.q(SM.db.from('titulos').select('lojista_id,valor,status,vencimento,a_prazo').in('status', ['aberto', 'inadimplente', 'coberto'])),
    SM.q(SM.db.from('pedidos').select('lojista_id,total,criado_em').neq('status', 'cancelado').gte('criado_em', new Date(Date.now() - 365 * 86400000).toISOString()).limit(5000)),
  ]);
  const hoje = new Date().toISOString().slice(0, 10);
  const info = {};
  lojistas.forEach((l) => { info[l.id] = { usado: 0, atraso: 0, compras: 0, ultima: null }; });
  titulos.forEach((t) => { const i = info[t.lojista_id]; if (!i) return; if (t.a_prazo) i.usado += Number(t.valor);
    if (t.status !== 'aberto' || t.vencimento < hoje) i.atraso += Number(t.valor); });
  compras.forEach((p) => { const i = info[p.lojista_id]; if (!i) return; i.compras += Number(p.total); if (!i.ultima || p.criado_em > i.ultima) i.ultima = p.criado_em; });
  const sit = SM.situacoesLojista;
  const lista = filtro === 'todos' ? lojistas : lojistas.filter((l) => l.situacao === filtro);
  const cont = (s) => lojistas.filter((l) => l.situacao === s).length;
  const soma = (k) => lojistas.reduce((t, l) => t + Number(k(l) || 0), 0);

  tela.innerHTML = `${SM.cabecalho('Lojistas', 'Clique na loja para abrir a ficha: dados, crédito, regras e compras.',
      '<input class="entrada busca-tabela" id="busca-loj" placeholder="Buscar loja, cidade ou CNPJ">')}
    <div class="faixa-kpi">
      <div><small>Cadastros</small><b>${lojistas.length}</b><span>${cont('aprovado')} aprovados</span></div>
      <div><small>Em análise</small><b>${cont('pendente')}</b><span>aguardando você</span></div>
      <div><small>Crédito concedido</small><b>${SM.compacto(soma((l) => l.limite_credito))}</b><span>${SM.compacto(soma((l) => info[l.id].usado))} em uso</span></div>
      <div><small>Em atraso</small><b class="${soma((l) => info[l.id].atraso) ? 'texto-erro' : ''}">${SM.compacto(soma((l) => info[l.id].atraso))}</b><span>${lojistas.filter((l) => info[l.id].atraso).length} lojas</span></div>
    </div>
    <div class="chips">${[['todos', 'Todos'], ['pendente', `Em análise • ${cont('pendente')}`], ['aprovado', 'Aprovados'], ['bloqueado', 'Bloqueados']]
      .map(([k, n]) => `<a class="chip ${k === filtro ? 'ativo' : ''}" href="#/a/lojistas?f=${k}">${n}</a>`).join('')}</div>
    <div class="cartao tabela-premium rolagem"><table class="tabela clicavel" id="tab-loj">
      <thead><tr><th>Loja</th><th>Cidade</th><th class="num">Compras 12m</th><th>Crédito</th><th>Situação</th><th></th></tr></thead>
      <tbody>${lista.map((l) => { const i = info[l.id]; const uso = Number(l.limite_credito) ? Math.min(100, (i.usado / l.limite_credito) * 100) : 0;
        return `<tr ${SM.ab('lojista', l.id)} data-busca="${SM.esc(`${l.nome_fantasia} ${l.razao_social || ''} ${l.cidade || ''} ${l.cnpj || ''}`.toLowerCase())}">
        <td><div class="celula-nome"><span class="monograma">${SM.esc(SM.iniciais(l.nome_fantasia))}</span>
          <div><b>${SM.esc(l.nome_fantasia)}</b><span class="sub">${SM.esc(SM.mascaraCnpj(l.cnpj || ''))}${l.afiliados?.nome ? ` · via ${SM.esc(l.afiliados.nome)}` : ''}</span></div></div></td>
        <td>${SM.esc(l.cidade || '—')}${l.uf ? `<span class="sub">${l.uf}</span>` : ''}</td>
        <td class="num"><b>${SM.reais(i.compras)}</b>${i.ultima ? `<span class="sub">última ${SM.data(i.ultima)}</span>` : '<span class="sub">sem compras</span>'}</td>
        <td style="min-width:190px"><div class="credito-linha"><span>${SM.compacto(i.usado)}</span><span class="suave">de ${SM.compacto(l.limite_credito)}</span></div>
          <div class="medidor fino"><span style="width:${uso}%" class="${uso > 85 ? 'alto' : ''}"></span></div>
          ${i.atraso ? `<span class="sub texto-erro">${SM.reais(i.atraso)} em atraso</span>` : ''}</td>
        <td><span class="etiqueta ${sit[l.situacao][1]}">${sit[l.situacao][0]}</span>${l.bloqueio_prazo ? '<span class="sub">a prazo suspenso</span>' : ''}</td>
        <td class="direita"><span class="seta-linha">›</span></td></tr>`; }).join('')}
      </tbody></table>${lista.length ? '' : SM.vazio('Nenhum lojista neste filtro.')}</div>`;

  SM.$('#busca-loj').addEventListener('input', (ev) => {
    const q = ev.target.value.trim().toLowerCase().replace(/[./-]/g, '');
    SM.$$('#tab-loj tbody tr', tela).forEach((tr) => { tr.hidden = q && !tr.dataset.busca.replace(/[./-]/g, '').includes(q); });
  });
});


/* =====================================================================
   BLOCO 02 — FORNECEDORES (marcas, planos e comissões)
   ===================================================================== */
SM.rota('a/fornecedores', async (tela) => {
  const [forns, painel] = await Promise.all([
    SM.q(SM.db.from('fornecedores').select('*,produtos(count)').order('nome_fantasia')),
    SM.q(SM.db.rpc('painel_shopping')),
  ]);
  const vendas = Object.fromEntries(painel.top_fornecedores.map((x) => [x.id, x]));
  const maior = Math.max(1, ...painel.top_fornecedores.map((x) => Number(x.valor)));
  const sit = { pendente: ['Pendente', 'alerta'], ativo: ['Ativa', 'ok'], suspenso: ['Suspensa', 'erro'] };
  const total90 = painel.top_fornecedores.reduce((t, x) => t + Number(x.valor), 0);
  tela.innerHTML = `${SM.cabecalho('Fornecedores', 'Clique na marca para abrir a ficha: comercial, pagamentos e dados.')}
    <div class="faixa-kpi">
      <div><small>Marcas</small><b>${forns.length}</b><span>${forns.filter((f) => f.situacao === 'ativo').length} ativas</span></div>
      <div><small>Premium</small><b>${forns.filter((f) => f.plano === 'premium').length}</b><span>com selo na vitrine</span></div>
      <div><small>Vendas 90 dias</small><b>${SM.compacto(total90)}</b><span>todas as marcas</span></div>
      <div><small>Aluguéis por mês</small><b>${SM.compacto(forns.filter((f) => f.situacao === 'ativo').reduce((t, f) => t + Number(f.aluguel_mensal || 0), 0))}</b><span>marcas ativas</span></div>
    </div>
    <div class="cartao tabela-premium rolagem"><table class="tabela clicavel">
      <thead><tr><th>Marca</th><th>Local</th><th>Vendas 90 dias</th><th class="num">Produtos</th><th class="num">Aluguel</th><th class="num">Cashback</th><th>Situação</th><th></th></tr></thead>
      <tbody>${forns.map((f) => { const v = vendas[f.id]; return `<tr ${SM.ab('marca', f.id)}>
        <td><div class="celula-nome"><div class="avatar">${SM.foto(f.logo_url, f.nome_fantasia)}</div>
          <div><b>${SM.esc(f.nome_fantasia)}</b>${f.plano === 'premium' ? ' <span class="etiqueta premium">Premium</span>' : ''}<span class="sub">${SM.esc(f.razao_social || '')}</span></div></div></td>
        <td class="pequeno">${SM.esc(f.localizacao || '—')}</td>
        <td style="min-width:170px">${v ? `<b>${SM.compacto(v.valor)}</b><div class="medidor fino"><span style="width:${(Number(v.valor) / maior) * 100}%"></span></div>` : '<span class="suave">—</span>'}</td>
        <td class="num">${f.produtos?.[0]?.count ?? 0}</td>
        <td class="num">${SM.reais(f.aluguel_mensal || 0)}</td>
        <td class="num">${Number(f.cashback_pct ?? 1).toLocaleString('pt-BR')}%</td>
        <td><span class="etiqueta ${sit[f.situacao][1]}">${sit[f.situacao][0]}</span></td>
        <td class="direita"><span class="seta-linha">›</span></td></tr>`; }).join('')}</tbody></table></div>`;
});


/* =====================================================================
   BLOCO 03 — CRÉDITO E LIBERAÇÃO (tudo junto, em abas)
   Liberar: cheque sempre; boleto só acima do limite do lojista.
   Garantias: parcelas vencidas que a marca enviou ao shopping.
   Vencidos: atrasos ainda não acionados. Decisões: histórico.
   ===================================================================== */
SM.abasCredito = [['liberar', 'Liberar vendas'], ['garantias', 'Garantias'], ['vencidos', 'Vencidos'], ['decisoes', 'Decisões']];

SM.rota('a/credito', async (tela, _p, busca) => {
  const aba = busca.get('aba') || 'liberar';
  const campos = 'id,numero,status,origem,total,forma_pagamento,prazos,criado_em,excede_credito,garantia_status,garantia_observacao,garantia_decidida_em,lojista_id,lojistas(nome_fantasia,cidade,uf),fornecedores(nome_fantasia)';
  const [aprovar, decididas, inads, atrasos, painel] = await Promise.all([
    SM.q(SM.db.from('pedidos').select(campos).eq('garantia_status', 'pendente').neq('status', 'cancelado').order('criado_em').limit(200)),
    SM.q(SM.db.from('pedidos').select(campos).in('garantia_status', ['aprovada', 'recusada']).not('garantia_decidida_por', 'is', null)
      .order('garantia_decidida_em', { ascending: false }).limit(50)),
    SM.q(SM.db.from('inadimplencias').select('*,titulos(id,valor,vencimento,parcela,total_parcelas,pedido_id,pedidos(numero,origem,excede_credito),lojistas(nome_fantasia,cidade,uf),fornecedores(nome_fantasia))')
      .order('registrada_em', { ascending: false })),
    SM.q(SM.db.from('v_titulos').select('*').eq('situacao', 'vencido').order('vencimento').limit(300)),
    SM.q(SM.db.rpc('painel_shopping')),
  ]);
  // Crédito de cada lojista da fila
  const ids = [...new Set(aprovar.map((p) => p.lojista_id))];
  const creditos = Object.fromEntries(await Promise.all(ids.map(async (id) => [id, await SM.q(SM.db.rpc('resumo_credito', { p_lojista: id }))])));
  const semRisco = (p) => { const cr = creditos[p.lojista_id] || {}; return !cr.pendencia && !p.excede_credito && Number(cr.usado || 0) <= Number(cr.limite || 0); };
  const soma = (l, f = (x) => x.total) => l.reduce((s, x) => s + Number(f(x) || 0), 0);
  const c = painel.credito;
  const emAnalise = inads.filter((i) => i.status === 'em_analise');
  const pctAtraso = (Number(c.atraso) / Math.max(1, Number(c.exposicao))) * 100;
  const quem = (nome, cidade, uf) => `<b>${SM.esc(nome)}</b><span class="sub">${SM.esc(cidade || '')}/${uf || ''}</span>`;
  const cont = { liberar: aprovar.length, garantias: emAnalise.length, vencidos: atrasos.length };
  const nomesGar = { em_analise: ['Em análise', 'novo'], coberta: ['Coberta', 'entregue'], recusada: ['Recusada', 'cancelado'], recuperada: ['Recuperada', 'confirmado'] };

  const cabeca = `${SM.cabecalho('Crédito e liberação', 'Vendas a liberar, garantias acionadas pelas marcas e a carteira a prazo do shopping.')}
    <div class="kpis">
      <div class="kpi ${aprovar.length ? 'alerta' : 'ok'} clicavel" data-ir="#/a/credito?aba=liberar"><small>A liberar</small><b>${aprovar.length}</b><span>${SM.compacto(soma(aprovar))} em pedidos</span></div>
      <div class="kpi ${emAnalise.length ? 'erro' : 'ok'} clicavel" data-ir="#/a/credito?aba=garantias"><small>Garantias a decidir</small><b>${emAnalise.length}</b><span>${SM.compacto(soma(emAnalise, (i) => i.titulos?.valor))}</span></div>
      <div class="kpi escuro"><small>Exposição a prazo</small><b>${SM.compacto(c.exposicao)}</b><span>de ${SM.compacto(c.limite_total)} em limites</span></div>
      <div class="kpi ${pctAtraso > 5 ? 'erro' : ''} clicavel" data-ir="#/a/credito?aba=vencidos"><small>Em atraso</small><b>${SM.compacto(c.atraso)}</b><span>${pctAtraso.toFixed(1)}% da carteira</span></div>
      <div class="kpi"><small>Coberto pelo shopping</small><b>${SM.compacto(c.coberto)}</b><span>a recuperar dos lojistas</span></div>
    </div>
    <div class="abas-tela">${SM.abasCredito.map(([k, n]) => `<a class="${k === aba ? 'ativo' : ''}" href="#/a/credito?aba=${k}">${n}${cont[k] ? ` <span class="suave">${cont[k]}</span>` : ''}</a>`).join('')}</div>`;

  let corpo = '';
  if (aba === 'liberar') {
    corpo = aprovar.length ? `<div class="cartao tabela-premium rolagem">
      ${aprovar.some(semRisco) ? `<div class="linha-flex mb"><span class="nota" style="margin:0">${aprovar.filter(semRisco).length} pedido(s) dentro do limite e sem atraso.</span><span class="espaco"></span>
        <button class="botao secundario pequeno" id="aprovar-limite">Liberar esses de uma vez</button></div>` : ''}
      <table class="tabela compacta"><thead><tr><th>Pedido</th><th>Lojista</th><th>Marca</th><th>Pagamento</th><th class="num">Valor</th><th>Crédito usado</th><th>Risco</th><th class="sem-ordem"></th></tr></thead>
      <tbody>${aprovar.map((p) => { const cr = creditos[p.lojista_id] || {}; const limite = Number(cr.limite || 0), usado = Number(cr.usado || 0);
        const uso = limite ? Math.min(100, (usado / limite) * 100) : 100;
        const risco = cr.pendencia ? ['Tem atraso', 'cancelado'] : semRisco(p) ? ['No limite', 'entregue'] : ['Acima do limite', 'novo'];
        return `<tr ${SM.ab('pedido', p.id)}><td data-ordem="${p.criado_em}"><b>nº ${p.numero}</b><span class="sub">${SM.data(p.criado_em)} • ${p.origem === 'presencial' ? 'balcão' : 'app'}</span></td>
        <td>${quem(p.lojistas?.nome_fantasia, p.lojistas?.cidade, p.lojistas?.uf)}</td><td>${SM.esc(p.fornecedores?.nome_fantasia)}</td>
        <td>${SM.esc(SM.textoCondicao(p.forma_pagamento, p.prazos))}</td><td class="num" data-ordem="${p.total}"><b>${SM.reais(p.total)}</b></td>
        <td data-ordem="${uso}"><div class="medidor" style="width:110px"><span style="width:${uso}%" class="${uso > 85 ? 'alto' : ''}"></span></div><span class="sub">${SM.compacto(usado)} de ${SM.compacto(limite)}</span></td>
        <td><span class="st ${risco[1]}">${risco[0]}</span></td>
        <td class="acoes"><button class="botao pequeno" data-gar="aprovada" data-id="${p.id}" data-num="${p.numero}">Liberar</button><button class="botao perigo pequeno" data-gar="recusada" data-id="${p.id}" data-num="${p.numero}">Recusar</button></td></tr>`; }).join('')}
      </tbody><tfoot><tr><td colspan="4"><b>${aprovar.length} pedido(s)</b></td><td class="num"><b>${SM.reais(soma(aprovar))}</b></td><td colspan="3"></td></tr></tfoot></table></div>
      <p class="nota">Liberado: segue para a marca com a garantia do shopping. Recusado: o pedido é cancelado e o lojista vê o motivo para pagar de outra forma.</p>`
      : SM.vazio('Nenhuma venda aguardando. Tudo liberado!');
  } else if (aba === 'garantias') {
    corpo = inads.length ? `<div class="cartao tabela-premium rolagem"><table class="tabela compacta"><thead><tr><th>Acionada</th><th>Lojista</th><th>Marca</th><th>Parcela</th><th class="num">Valor</th><th>Venda</th><th>Situação</th><th class="sem-ordem"></th></tr></thead>
      <tbody>${inads.sort((a, z) => (a.status === 'em_analise' ? 0 : 1) - (z.status === 'em_analise' ? 0 : 1)).map((i) => { const t = i.titulos || {}; return `<tr ${SM.ab('titulo', t.id)}>
        <td data-ordem="${i.registrada_em}">${SM.data(i.registrada_em)}</td><td>${quem(t.lojistas?.nome_fantasia, t.lojistas?.cidade, t.lojistas?.uf)}</td>
        <td>${SM.esc(t.fornecedores?.nome_fantasia)}</td><td>nº ${t.pedidos?.numero} • ${t.parcela}/${t.total_parcelas}<span class="sub">venceu ${SM.data(t.vencimento)}</span></td>
        <td class="num" data-ordem="${t.valor}"><b>${SM.reais(t.valor)}</b></td>
        <td style="white-space:nowrap">${t.pedidos?.origem === 'presencial' ? 'Balcão' : 'App'}<span class="sub ${t.pedidos?.excede_credito ? 'texto-erro' : ''}">${t.pedidos?.excede_credito ? 'acima do limite' : 'no limite'}</span></td>
        <td><span class="st ${nomesGar[i.status][1]}">${nomesGar[i.status][0]}</span>${i.decisao ? `<span class="sub">${SM.esc(i.decisao)}</span>` : ''}</td>
        <td class="acoes">${i.status === 'em_analise' ? `<button class="botao pequeno" data-dec="coberta" data-id="${i.id}">Cobrir</button><button class="botao perigo pequeno" data-dec="recusada" data-id="${i.id}">Recusar</button>`
          : i.status === 'coberta' ? `<button class="botao secundario pequeno" data-dec="recuperada" data-id="${i.id}">Recuperado</button>` : ''}</td></tr>`; }).join('')}
      </tbody></table></div>
      <p class="nota">Cobrir: o shopping paga a marca e assume a cobrança. Recusar: a venda fica sem cobertura. Recuperado: o lojista pagou o shopping.</p>`
      : SM.vazio('Nenhuma garantia acionada.');
  } else if (aba === 'vencidos') {
    corpo = atrasos.length ? `<div class="cartao tabela-premium rolagem"><table class="tabela compacta"><thead><tr><th>Vencimento</th><th>Lojista</th><th>Marca</th><th>Parcela</th><th class="num">Valor</th><th class="num">Atraso</th><th>Garantia</th></tr></thead>
      <tbody>${atrasos.map((t) => `<tr ${SM.ab('titulo', t.id)}><td data-ordem="${t.vencimento}">${SM.data(t.vencimento)}</td><td><b>${SM.esc(t.lojista_nome)}</b></td><td>${SM.esc(t.fornecedor_nome)}</td>
        <td>nº ${t.pedido_numero} • ${t.parcela}/${t.total_parcelas}</td><td class="num" data-ordem="${t.valor}"><b>${SM.reais(t.valor)}</b></td>
        <td class="num texto-erro" data-ordem="${t.dias_atraso}">${t.dias_atraso} dias</td><td>${SM.etiquetaGarantia(t.garantia_status)}</td></tr>`).join('')}</tbody>
      <tfoot><tr><td colspan="4"><b>${atrasos.length} parcela(s)</b></td><td class="num"><b>${SM.reais(soma(atrasos, (t) => t.valor))}</b></td><td colspan="2"></td></tr></tfoot></table></div>
      <p class="nota">Parcelas vencidas que a marca ainda não enviou para a garantia.</p>`
      : SM.vazio('Nenhum título vencido. Carteira em dia!');
  } else {
    const tag = { aprovada: ['Liberada', 'entregue'], recusada: ['Recusada', 'cancelado'] };
    corpo = decididas.length ? `<div class="cartao tabela-premium rolagem"><table class="tabela compacta"><thead><tr><th>Decidida em</th><th>Pedido</th><th>Lojista</th><th>Marca</th><th class="num">Valor</th><th>Decisão</th></tr></thead>
      <tbody>${decididas.map((p) => `<tr ${SM.ab('pedido', p.id)}><td data-ordem="${p.garantia_decidida_em}">${SM.dataHora(p.garantia_decidida_em)}</td><td>nº ${p.numero}</td>
        <td>${quem(p.lojistas?.nome_fantasia, p.lojistas?.cidade, p.lojistas?.uf)}</td><td>${SM.esc(p.fornecedores?.nome_fantasia)}</td><td class="num">${SM.reais(p.total)}</td>
        <td><span class="st ${tag[p.garantia_status][1]}">${tag[p.garantia_status][0]}</span>${p.garantia_observacao ? `<span class="sub">${SM.esc(p.garantia_observacao)}</span>` : ''}</td></tr>`).join('')}</tbody></table></div>`
      : SM.vazio('Nenhuma decisão ainda.');
  }
  tela.innerHTML = cabeca + corpo;

  SM.$$('[data-ir]', tela).forEach((k) => k.addEventListener('click', () => SM.ir(k.dataset.ir)));
  SM.$$('[data-gar]', tela).forEach((b) => b.addEventListener('click', async () => {
    const liberar = b.dataset.gar === 'aprovada';
    const obs = await SM.confirmar(liberar ? `Liberar o pedido nº ${b.dataset.num}?` : `Recusar o pedido nº ${b.dataset.num}?`,
      liberar ? 'O pedido é destravado para a marca e passa a ter a garantia do shopping.'
              : 'O pedido será CANCELADO (o estoque volta) e o lojista verá o motivo, para refazer com Pix ou cartão.',
      { pedirTexto: true, botao: liberar ? 'Liberar' : 'Recusar e cancelar', perigo: !liberar });
    if (obs === null) return;
    try { await SM.q(SM.db.rpc('decidir_garantia_venda', { p_pedido: b.dataset.id, p_decisao: b.dataset.gar, p_observacao: obs || null }));
      SM.aviso(liberar ? 'Pedido liberado!' : 'Pedido recusado e cancelado.', 'ok'); SM.mostrarTela(); } catch (e) { SM.erro(e); }
  }));
  SM.$('#aprovar-limite', tela)?.addEventListener('click', async (ev) => {
    const ok = aprovar.filter(semRisco);
    if (!(await SM.confirmar(`Liberar ${ok.length} pedido(s)?`, `São ${SM.reais(soma(ok))} de lojistas dentro do limite e sem atraso.`, { botao: 'Liberar todos' }))) return;
    await SM.ocupado(ev.target, async () => {
      try { for (const p of ok) await SM.q(SM.db.rpc('decidir_garantia_venda', { p_pedido: p.id, p_decisao: 'aprovada', p_observacao: 'Liberado em lote (dentro do limite)' }));
        SM.aviso(`${ok.length} pedido(s) liberado(s)!`, 'ok'); SM.mostrarTela(); } catch (e) { SM.erro(e); SM.mostrarTela(); }
    });
  });
  SM.$$('[data-dec]', tela).forEach((b) => b.addEventListener('click', async () => {
    const txt = { coberta: 'O shopping paga a marca e assume a cobrança do lojista.', recusada: 'A venda não terá cobertura (ex.: fora das regras).',
                  recuperada: 'O lojista pagou o valor ao shopping.' }[b.dataset.dec];
    const obs = await SM.confirmar('Confirmar decisão?', txt, { pedirTexto: true, botao: 'Confirmar' });
    if (obs === null) return;
    try { await SM.q(SM.db.rpc('decidir_inadimplencia', { p_inadimplencia: b.dataset.id, p_decisao: b.dataset.dec, p_observacao: obs || null }));
      SM.aviso('Decisão registrada!', 'ok'); SM.mostrarTela(); } catch (e) { SM.erro(e); }
  }));
});

// Endereços antigos continuam funcionando
SM.rota('a/aprovacoes', (tela, p) => SM.rotas['a/credito'](tela, p, new URLSearchParams('aba=liberar')));
SM.rota('a/garantia', (tela, p) => SM.rotas['a/credito'](tela, p, new URLSearchParams('aba=garantias')));


/* =====================================================================
   BLOCO 04 — AFILIADOS (os guias: link de indicação e duas comissões)
   ===================================================================== */
SM.rota('a/afiliados', async (tela) => {
  const [p, cadastro, descontos] = await Promise.all([
    SM.q(SM.db.rpc('painel_shopping')),
    SM.q(SM.db.from('afiliados').select('id,nome,codigo,whatsapp,comissao_pct,comissao_presencial_pct,situacao').order('nome')),
    SM.q(SM.db.rpc('acerto_guia_pendente', {})),
  ]);
  const acerto = Object.fromEntries(descontos.map((a) => [a.afiliado_id, a]));
  const aDescontar = Object.fromEntries(descontos.map((a) => [a.afiliado_id, Number(a.descontos)]));
  const totDesc = descontos.reduce((s, a) => s + Number(a.descontos), 0);
  const totLiq = descontos.reduce((s, a) => s + Math.max(0, Number(a.liquido)), 0);
  const numeros = Object.fromEntries(p.afiliados.map((a) => [a.id, a]));
  const link = (cod) => `${SM.cfg.endereco}?ref=${encodeURIComponent(cod)}`;
  const msg = (a) => `Olá, ${a.nome}! Este é o seu link de indicação do app Serra Moda: ${link(a.codigo)}\n\n`
    + 'Envie para os seus lojistas. Quem criar a conta por este link fica vinculado a você, '
    + `e você ganha ${Number(a.comissao_pct)}% sobre as compras que eles fizerem pelo app — sem precisar viajar.`;
  const tot = (k) => p.afiliados.reduce((s, a) => s + Number(a[k] || 0), 0);

  tela.innerHTML = `${SM.cabecalho('Afiliados', 'Os guias viram parceiros: indicam lojistas e ganham comissão, com ou sem viagem.')}
    <div class="dica-ia mb"><svg viewBox="0 0 24 24"><path d="M10 14a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1M14 10a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1"/></svg>
      <span><b>Como funciona o link de indicação:</b> cada afiliado tem um código e um link do app. Ele manda o link para os lojistas dele;
      quem cria a conta por esse link fica <b>vinculado ao afiliado</b>, e toda compra dessa loja pelo app gera a <b>comissão pelo app</b>.
      Quando o guia <b>acompanha o lojista na loja física</b>, o fornecedor marca o guia na venda no balcão e vale a <b>comissão presencial</b>.</span></div>
    <div class="indicadores quatro">
      ${SM.indicador('Afiliados ativos', cadastro.filter((a) => a.situacao === 'ativo').length, '', 'destaque')}
      ${SM.indicador('Lojistas indicados', tot('lojistas'))}
      ${SM.indicador('Vendas via afiliados (12m)', SM.compacto(tot('vendas')))}
      ${SM.indicador('A pagar aos guias', SM.reais(totLiq), `após descontar ${SM.reais(totDesc)} de inadimplência`, totDesc ? 'alerta' : '')}
    </div>
    <div class="cartao mb"><h2>Acerto da visita do guia</h2>
      <p class="pequeno suave" style="margin-top:-.3rem">Na visita, o shopping paga ao guia as comissões pendentes e <b>desconta as inadimplências</b> que o shopping cobriu dos lojistas dele.
        Cada inadimplência coberta entra aqui sozinha e fica pendente até o próximo acerto.</p>
      <div class="rolagem"><table class="tabela compacta clicavel"><thead><tr><th>Guia</th><th class="num">Vendas pendentes</th><th class="num">Comissões</th><th class="num">(−) Inadimplências</th><th class="num">A pagar na visita</th><th>Último acerto</th><th class="sem-ordem"></th></tr></thead><tbody>
        ${descontos.map((a) => { const liq = Number(a.liquido); return `<tr data-acerto="${a.afiliado_id}"><td><b>${SM.esc(a.nome)}</b></td>
          <td class="num">${a.pedidos}</td><td class="num">${SM.reais(a.comissao)}</td>
          <td class="num ${Number(a.descontos) ? 'texto-erro' : 'suave'}">${Number(a.descontos) ? `− ${SM.reais(a.descontos)}<span class="sub">${a.lista_descontos.length} calote(s)</span>` : '—'}</td>
          <td class="num"><b class="${liq < 0 ? 'texto-erro' : ''}">${liq < 0 ? `guia deve ${SM.reais(-liq)}` : SM.reais(liq)}</b></td>
          <td>${a.ultimo_acerto ? SM.data(a.ultimo_acerto) : '<span class="suave">nunca</span>'}</td>
          <td class="acoes"><button class="botao pequeno" data-acertar="${a.afiliado_id}">Fazer acerto</button></td></tr>`; }).join('')}
      </tbody></table></div>
    </div>
    <div class="grade-painel">
      <div class="cartao c12 rolagem"><h2>Afiliados</h2><table class="tabela"><thead><tr><th>Afiliado e link</th><th class="num">Lojistas</th>
        <th class="num">Vendas 12m</th><th>% app</th><th>% presencial</th><th class="num">Comissão 12m</th><th class="num">A descontar</th><th></th></tr></thead><tbody>
        ${cadastro.map((a) => { const n = numeros[a.id] || {}; return `<tr>
          <td><b>${SM.esc(a.nome)}</b> <span class="etiqueta">${SM.esc(a.codigo)}</span>${a.situacao !== 'ativo' ? ' <span class="etiqueta erro">suspenso</span>' : ''}
            <br><span class="pequeno suave">${SM.esc(link(a.codigo))}</span></td>
          <td class="num">${n.lojistas ?? 0}</td><td class="num">${SM.reais(n.vendas || 0)}</td>
          <td><input class="entrada" type="number" step="0.5" min="0" max="20" data-pct="comissao_pct" data-id="${a.id}" value="${Number(a.comissao_pct)}" style="width:76px;padding:.3rem .5rem"></td>
          <td><input class="entrada" type="number" step="0.5" min="0" max="20" data-pct="comissao_presencial_pct" data-id="${a.id}" value="${Number(a.comissao_presencial_pct)}" style="width:76px;padding:.3rem .5rem"></td>
          <td class="num"><b>${SM.reais(n.comissao || 0)}</b></td>
          <td class="num ${aDescontar[a.id] ? 'texto-erro' : 'suave'}">${aDescontar[a.id] ? `− ${SM.reais(aDescontar[a.id])}` : '—'}</td>
          <td class="direita"><div style="display:flex;flex-direction:column;gap:.4rem;align-items:stretch"><button class="botao secundario pequeno" data-copiar="${SM.esc(link(a.codigo))}">Copiar link</button>
            ${SM.linkWhats(a.whatsapp) ? `<a class="botao pequeno" target="_blank" rel="noopener" href="${SM.esc(SM.linkWhats(a.whatsapp, msg(a)))}">Enviar ao afiliado</a>` : ''}</div></td></tr>`; }).join('')}
      </tbody></table>
      <p class="pequeno suave">% app: sobre as compras pelo app dos lojistas vinculados. % presencial: quando o guia acompanha o lojista na loja (informado na venda no balcão). Mudanças valem para os próximos pedidos.</p></div>
      <form id="f-afil" class="cartao c12"><h2>Novo afiliado</h2><div class="grade-campos">
        <div class="campo"><label>Nome</label><input name="nome" required></div>
        <div class="campo"><label>Código de indicação</label><input name="codigo" required style="text-transform:uppercase" placeholder="EX.: MARIA10"></div>
        <div class="campo"><label>WhatsApp</label><input name="whatsapp" inputmode="tel"></div>
          <div class="campo"><label>% pelo app</label><input name="comissao_pct" type="number" step="0.5" min="0" max="20" value="2"></div>
          <div class="campo"><label>% presencial</label><input name="comissao_presencial_pct" type="number" step="0.5" min="0" max="20" value="10"></div>
        </div>
        <button class="botao">Cadastrar afiliado</button>
      </form>
    </div>`;

  SM.$$('tr[data-acerto]', tela).forEach((tr) => tr.addEventListener('click', () => SM.abrir('acerto', tr.dataset.acerto)));
  SM.$$('[data-copiar]', tela).forEach((b) => b.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(b.dataset.copiar); SM.aviso('Link de indicação copiado!', 'ok'); }
    catch { SM.aviso(b.dataset.copiar); }
  }));
  SM.$$('[data-pct]', tela).forEach((i) => i.addEventListener('change', async () => {
    try { await SM.q(SM.db.from('afiliados').update({ [i.dataset.pct]: Number(i.value) || 0 }).eq('id', i.dataset.id)); SM.aviso('Comissão atualizada!', 'ok'); }
    catch (e) { SM.erro(e); }
  }));
  SM.$('#f-afil').whatsapp.addEventListener('input', (ev) => { ev.target.value = SM.mascaraFone(ev.target.value); });
  SM.$('#f-afil').addEventListener('submit', (ev) => {
    ev.preventDefault();
    const d = Object.fromEntries(new FormData(ev.target));
    d.comissao_pct = Number(d.comissao_pct); d.comissao_presencial_pct = Number(d.comissao_presencial_pct);
    d.whatsapp = SM.digitos(d.whatsapp) || null;
    SM.ocupado(SM.$('button', ev.target), async () => {
      try { await SM.q(SM.db.from('afiliados').insert(d)); SM.aviso('Afiliado cadastrado!', 'ok'); SM.mostrarTela(); } catch (e) { SM.erro(e); }
    });
  });
});


/* =====================================================================
   BLOCO 05 — MARKETING (aprovar campanhas e anúncios, visitas)
   ===================================================================== */
SM.rota('a/marketing', async (tela, _p, busca) => {
  const filtro = busca.get('f') || 'campanhas';
  const [anuncios, promos, visitas] = await Promise.all([
    SM.q(SM.db.from('impulsionamentos').select('*,produtos(nome,referencia,produto_fotos(url,ordem)),fornecedores(nome_fantasia)').order('criado_em', { ascending: false })),
    SM.q(SM.db.from('promocoes').select('*,fornecedores(nome_fantasia),promocao_produtos(produto_id)').order('criado_em', { ascending: false })),
    SM.q(SM.db.from('visitas').select('*,lojistas(nome_fantasia,cidade,uf,whatsapp),afiliados(nome)').order('data')),
  ]);
  const st = { pendente: ['Aguardando', 'novo'], ativo: ['No ar', 'entregue'], recusado: ['Recusado', 'cancelado'], encerrado: ['Encerrado', ''] };
  const stv = { solicitada: ['Solicitada', 'novo'], confirmada: ['Confirmada', 'confirmado'], realizada: ['Realizada', 'entregue'], cancelada: ['Cancelada', 'cancelado'] };
  const pendPromo = promos.filter((p) => p.aprovacao === 'pendente');
  const impTot = anuncios.reduce((s, a) => s + a.impressoes, 0), cliTot = anuncios.reduce((s, a) => s + a.cliques, 0);
  const receita = anuncios.filter((a) => ['ativo', 'encerrado'].includes(a.status)).reduce((s, a) => s + (Math.round((new Date(a.fim) - new Date(a.inicio)) / 86400000) + 1) * a.valor_diario, 0);
  const abas = [['campanhas', 'Campanhas', pendPromo.length], ['anuncios', 'Anúncios', anuncios.filter((a) => a.status === 'pendente').length],
    ['visitas', 'Visitas ao shopping', visitas.filter((v) => v.status === 'solicitada').length]];
  let corpo = '';

  if (filtro === 'campanhas') {
    const ordem = { pendente: 0, recusada: 2, aprovada: 1 };
    const lista = promos.slice().sort((a, z) => ordem[a.aprovacao] - ordem[z.aprovacao]);
    corpo = `<div class="grade-painel topo-alinhado"><div class="cartao c8"><h2>Campanhas das marcas <span class="espaco"></span><span class="info-h">as pendentes aparecem primeiro</span></h2>
      ${lista.length ? `<div class="grade-campanhas">${lista.map((p) => { const [an, ac] = SM.aprovacaoPromo[p.aprovacao] || SM.aprovacaoPromo.aprovada; const [sn] = SM.situacaoPromo(p);
        return `<div class="campanha sem-clique"><div class="arte-quadro">${SM.artePromo(p, p.fornecedores?.nome_fantasia || 'Serra Moda')}</div>
        <div class="campanha-info"><b>${SM.esc(p.titulo)}</b><span class="sub">${SM.esc(p.fornecedores?.nome_fantasia || 'Campanha do shopping')} • ${SM.data(p.inicio)} a ${p.fim ? SM.data(p.fim) : 'sem fim'} • ${p.promocao_produtos.length} produto(s)</span>
          <div class="linha-flex" style="gap:.6rem;margin-top:.3rem"><span class="st ${ac}">${an}</span>${p.aprovacao === 'aprovada' ? `<span class="st">${sn}</span>` : ''}<span class="espaco"></span><span class="botoes-linha">
            ${p.aprovacao !== 'aprovada' ? `<button class="botao pequeno" data-aprov="aprovada" data-id="${p.id}">Aprovar</button>` : ''}
            ${p.aprovacao === 'pendente' ? `<button class="botao perigo pequeno" data-aprov="recusada" data-id="${p.id}">Recusar</button>` : ''}
            ${p.aprovacao === 'aprovada' ? `<button class="botao secundario pequeno" data-promo="${p.id}" data-ativo="${p.ativo}">${p.ativo ? 'Pausar' : 'Ativar'}</button>` : ''}</span></div>
          ${p.aprovacao === 'recusada' && p.motivo_recusa ? `<span class="sub texto-erro">Motivo: ${SM.esc(p.motivo_recusa)}</span>` : ''}</div></div>`; }).join('')}</div>`
        : SM.vazio('Nenhuma campanha.')}</div>
    <form id="f-camp" class="cartao c4"><h2>Campanha do shopping</h2>
      <div class="arte-quadro mb" id="previa-camp"></div>
      <div class="campo"><label>Título</label><input name="titulo" required maxlength="40" placeholder="Ex.: Liquida Serra Moda"></div>
      <div class="campo"><label>Subtítulo</label><input name="subtitulo" maxlength="70" placeholder="Ex.: Todo o shopping com preço de fábrica"></div>
      <div class="grade-campos"><div class="campo"><label>Selo (%)</label><input name="desconto_pct" type="number" min="0" max="90" value="20"></div>
        <div class="campo"><label>Até</label><input name="fim" type="date" required value="${new Date(Date.now() + 15 * 86400000).toISOString().slice(0, 10)}"></div></div>
      <div class="campo"><label>Cor</label><div class="paleta-arte">${SM.coresArte.map(([fu, tx], i) => `<button type="button" data-fundo="${fu}" data-texto="${tx}" style="background:${fu};color:${tx}" class="${i ? '' : 'ativo'}">Aa</button>`).join('')}</div></div>
      <div class="campo"><label>Foto (opcional)</label><input name="banner" type="file" accept="image/*"></div>
      <button class="botao largo">Publicar na vitrine</button></form></div>`;
  } else if (filtro === 'anuncios') {
    corpo = `<div class="kpis" style="grid-template-columns:repeat(4,1fr)">
        <div class="kpi"><small>Visualizações</small><b>${impTot.toLocaleString('pt-BR')}</b></div><div class="kpi"><small>Cliques</small><b>${cliTot.toLocaleString('pt-BR')}</b><span>taxa ${impTot ? ((cliTot / impTot) * 100).toFixed(1) : 0}%</span></div>
        <div class="kpi"><small>No ar</small><b>${anuncios.filter((a) => a.status === 'ativo').length}</b></div><div class="kpi ok"><small>Receita de mídia</small><b>${SM.compacto(receita)}</b><span>anúncios aprovados</span></div></div>
      <div class="cartao tabela-premium rolagem"><table class="tabela compacta"><thead><tr><th>Produto</th><th>Marca</th><th>Período</th>
      <th class="num">R$/dia</th><th class="num">Visualizações</th><th class="num">Cliques</th><th>Situação</th><th class="sem-ordem"></th></tr></thead><tbody>${anuncios.map((a) => `<tr>
      <td><div class="celula-nome"><div class="mini-foto">${SM.foto(SM.primeiraFoto(a.produtos?.produto_fotos), a.produtos?.nome)}</div><div><b>${SM.esc(a.produtos?.nome)}</b><span class="sub">${SM.esc(a.produtos?.referencia || '')}</span></div></div></td>
      <td>${SM.esc(a.fornecedores?.nome_fantasia)}</td><td>${SM.data(a.inicio)} a ${SM.data(a.fim)}</td><td class="num">${SM.reais(a.valor_diario)}</td>
      <td class="num">${a.impressoes.toLocaleString('pt-BR')}</td><td class="num">${a.cliques.toLocaleString('pt-BR')}</td>
      <td><span class="st ${st[a.status][1]}">${st[a.status][0]}</span></td>
      <td class="acoes">${a.status === 'pendente' ? `<button class="botao pequeno" data-imp="ativo" data-id="${a.id}">Aprovar</button><button class="botao perigo pequeno" data-imp="recusado" data-id="${a.id}">Recusar</button>`
        : a.status === 'ativo' ? `<button class="botao secundario pequeno" data-imp="encerrado" data-id="${a.id}">Encerrar</button>` : ''}</td></tr>`).join('')}</tbody></table></div>`;
  } else {
    corpo = `<div class="cartao tabela-premium rolagem"><table class="tabela compacta"><thead><tr><th>Data</th><th>Lojista</th><th>Afiliado</th><th class="num">Pessoas</th><th>Observação</th><th>Situação</th><th class="sem-ordem"></th></tr></thead>
      <tbody>${visitas.map((v) => `<tr><td data-ordem="${v.data}"><b>${SM.data(v.data)}</b></td><td><b>${SM.esc(v.lojistas?.nome_fantasia)}</b><span class="sub">${SM.esc(v.lojistas?.cidade || '')}/${v.lojistas?.uf || ''}</span></td>
        <td>${SM.esc(v.afiliados?.nome || '—')}</td><td class="num">${v.pessoas}</td><td class="pequeno suave">${SM.esc(v.observacao || '')}</td>
        <td><span class="st ${stv[v.status][1]}">${stv[v.status][0]}</span></td>
        <td class="acoes">${v.status === 'solicitada' ? `<button class="botao pequeno" data-vis="confirmada" data-id="${v.id}">Confirmar</button>` : ''}
          ${v.status === 'confirmada' ? `<button class="botao secundario pequeno" data-vis="realizada" data-id="${v.id}">Realizada</button>` : ''}</td></tr>`).join('')}</tbody></table>
      ${visitas.length ? '' : SM.vazio('Nenhuma visita agendada.')}</div>`;
  }

  tela.innerHTML = `${SM.cabecalho('Marketing', 'Aprovar campanhas e anúncios das marcas e organizar as visitas ao shopping.')}
    <div class="abas-tela">${abas.map(([k, n, q]) => `<a class="${k === filtro ? 'ativo' : ''}" href="#/a/marketing?f=${k}">${n}${q ? ` <span class="contagem-alerta">${q}</span>` : ''}</a>`).join('')}</div>${corpo}`;

  SM.$$('[data-aprov]', tela).forEach((b) => b.addEventListener('click', async () => {
    const aprovar = b.dataset.aprov === 'aprovada';
    let motivo = null;
    if (!aprovar) { motivo = await SM.confirmar('Recusar a campanha?', 'A marca vê o motivo e pode ajustar a arte e reenviar.', { pedirTexto: true, botao: 'Recusar', perigo: true }); if (motivo === null) return; }
    try { await SM.q(SM.db.from('promocoes').update({ aprovacao: b.dataset.aprov, motivo_recusa: aprovar ? null : (motivo || 'Fora do padrão da vitrine') }).eq('id', b.dataset.id));
      SM.aviso(aprovar ? 'Campanha aprovada: já aparece para os lojistas.' : 'Campanha recusada.', 'ok'); SM.mostrarTela(); } catch (e) { SM.erro(e); }
  }));
  SM.$$('[data-imp]', tela).forEach((b) => b.addEventListener('click', async () => {
    try { await SM.q(SM.db.from('impulsionamentos').update({ status: b.dataset.imp }).eq('id', b.dataset.id)); SM.mostrarTela(); } catch (e) { SM.erro(e); }
  }));
  SM.$$('[data-vis]', tela).forEach((b) => b.addEventListener('click', async () => {
    try { await SM.q(SM.db.from('visitas').update({ status: b.dataset.vis }).eq('id', b.dataset.id)); SM.mostrarTela(); } catch (e) { SM.erro(e); }
  }));
  SM.$$('[data-promo]', tela).forEach((b) => b.addEventListener('click', async () => {
    try { await SM.q(SM.db.from('promocoes').update({ ativo: b.dataset.ativo !== 'true' }).eq('id', b.dataset.promo)); SM.mostrarTela(); } catch (e) { SM.erro(e); }
  }));
  const fm = SM.$('#f-camp');
  if (fm) {
    let cor = SM.coresArte[0], fotoLocal = null;
    const previa = () => { SM.$('#previa-camp').innerHTML = SM.artePromo({ titulo: fm.titulo.value || 'Título da campanha', subtitulo: fm.subtitulo.value,
      desconto_pct: fm.desconto_pct.value, cor_fundo: cor[0], cor_texto: cor[1], fotoLocal }, 'Serra Moda'); };
    fm.addEventListener('input', previa); previa();
    SM.$$('.paleta-arte button', fm).forEach((b) => b.addEventListener('click', () => { cor = [b.dataset.fundo, b.dataset.texto];
      SM.$$('.paleta-arte button', fm).forEach((x) => x.classList.toggle('ativo', x === b)); previa(); }));
    fm.banner.addEventListener('change', () => { fotoLocal = fm.banner.files[0] ? URL.createObjectURL(fm.banner.files[0]) : null; previa(); });
    fm.addEventListener('submit', (ev) => {
      ev.preventDefault();
      SM.ocupado(SM.$('button:not([type])', fm), async () => {
        try {
          let banner = null;
          if (fm.banner.files[0]) {
            banner = `banners/${Date.now()}.jpg`;
            const { error } = await SM.db.storage.from(SM.cfg.pasta).upload(banner, await SM.reduzirFoto(fm.banner.files[0]), { contentType: 'image/jpeg' });
            if (error) throw error;
          }
          await SM.q(SM.db.from('promocoes').insert({ titulo: fm.titulo.value, subtitulo: fm.subtitulo.value || null, cor_fundo: cor[0], cor_texto: cor[1],
            desconto_pct: Number(fm.desconto_pct.value) || null, fim: fm.fim.value + 'T23:59:59', banner_url: banner }));
          SM.aviso('Campanha publicada!', 'ok'); SM.mostrarTela();
        } catch (e) { SM.erro(e); }
      });
    });
  }
});


/* =====================================================================
   BLOCO 06 — COMISSÕES (quanto cada marca repassa ao shopping no mês)
   ===================================================================== */
SM.rota('a/comissoes', async (tela, _p, busca) => {
  const [linhas, marcas] = await Promise.all([
    SM.q(SM.db.from('v_comissoes_shopping').select('*').order('competencia', { ascending: false }).limit(2000)),
    SM.q(SM.db.from('fornecedores').select('id,comissao_pct,cor')),
  ]);
  const pctMarca = Object.fromEntries(marcas.map((x) => [x.id, x]));
  const meses = [...new Set(linhas.map((l) => l.competencia.slice(0, 7)))];
  const atual = new Date().toISOString().slice(0, 7);
  const mes = busca.get('m') || (meses[0] === atual && meses[1] ? meses[1] : meses[0]);   // abre no último mês fechado
  const mesAnt = meses[meses.indexOf(mes) + 1];
  const doMes = linhas.filter((l) => l.competencia.startsWith(mes)).sort((a, b) => b.comissao - a.comissao);
  const anterior = Object.fromEntries(linhas.filter((l) => mesAnt && l.competencia.startsWith(mesAnt)).map((l) => [l.fornecedor_id, Number(l.comissao)]));
  const tot = doMes.reduce((s, l) => ({ vendas: s.vendas + Number(l.vendas), comissao: s.comissao + Number(l.comissao), pedidos: s.pedidos + l.pedidos }), { vendas: 0, comissao: 0, pedidos: 0 });
  const totAnt = Object.values(anterior).reduce((s, v) => s + v, 0);
  const porMes = meses.slice(0, 12).reverse().map((mm) => { const l = linhas.filter((x) => x.competencia.startsWith(mm));
    return { rotulo: SM.mesCurto(mm), a: l.reduce((s, x) => s + Number(x.comissao), 0) }; });
  const ano = porMes.reduce((s, x) => s + x.a, 0);
  const taxa = tot.vendas ? (tot.comissao / tot.vendas) * 100 : 0;
  const maxC = Number(doMes[0]?.comissao) || 1;
  const exemplo = 1000, ex = exemplo * (taxa || 3) / 100;

  tela.innerHTML = `${SM.cabecalho('Comissões', 'A taxa do shopping sobre as vendas: 3% em cheque e boleto, 1,5% nas demais formas.',
      `<select class="entrada" id="mes" style="width:auto">${meses.map((m) => `<option value="${m}" ${m === mes ? 'selected' : ''}>${SM.mesCurto(m)}</option>`).join('')}</select>
       <button class="botao secundario" id="csv">Exportar planilha</button>`)}
    <div class="kpis">
      <div class="kpi escuro"><small>Comissão de ${SM.mesCurto(mes)}</small><b>${SM.compacto(tot.comissao)}</b><span>${totAnt ? `${tot.comissao >= totAnt ? '▲' : '▼'} ${Math.abs(((tot.comissao / totAnt) - 1) * 100).toFixed(0)}% vs mês anterior` : 'a faturar das marcas'}</span></div>
      <div class="kpi"><small>Vendas das marcas</small><b>${SM.compacto(tot.vendas)}</b><span>${tot.pedidos} pedidos</span></div>
      <div class="kpi"><small>Taxa média</small><b>${taxa.toFixed(2)}%</b><span>comissão ÷ vendas</span></div>
      <div class="kpi"><small>Marcas faturando</small><b>${doMes.length}</b><span>no mês</span></div>
      <div class="kpi ok"><small>Comissão em 12 meses</small><b>${SM.compacto(ano)}</b><span>receita do shopping</span></div>
    </div>
    <div class="grade-painel">
      <div class="cartao c8"><h2>Comissão por mês</h2><div id="g-com"></div></div>
      <div class="cartao c4"><h2>Como funciona</h2>
        <div class="explica-com">
          <div><span class="passo-n">1</span><span><b>3%</b> nas vendas em <b>cheque e boleto</b> (vendas com risco, sempre com guia).</span></div>
          <div><span class="passo-n">2</span><span><b>1,5%</b> em <b>Pix, cartão, dinheiro</b> e demais formas.</span></div>
          <div><span class="passo-n">3</span><span>No mês, a taxa média ficou em <b>${taxa.toFixed(2)}%</b>: a cada ${SM.reais(exemplo)} vendidos, ${SM.reais(ex)} são do shopping.</span></div>
        </div>
        ${SM.g.empilhada([{ nome: 'Marca', valor: exemplo - ex, cor: '#00a888' }, { nome: 'Shopping', valor: ex, cor: SM.g.cores[0] }], { formato: SM.reais })}
        <p class="nota">Pedidos cancelados não geram comissão. A cobrança às lojas (aluguel + taxa + guias) é feita em <a href="#/a/fechamento">Fechamento do mês</a>.</p></div>
    </div>
    <div class="cartao tabela-premium rolagem mt"><table class="tabela compacta"><thead><tr><th>Marca</th><th class="num">Pedidos</th><th class="num">Vendas</th><th class="num">Taxa</th><th class="num">Comissão</th><th>Peso no mês</th><th class="num">vs mês anterior</th><th>Situação</th></tr></thead>
      <tbody>${doMes.map((l) => { const ant = anterior[l.fornecedor_id]; const vari = ant ? ((Number(l.comissao) / ant) - 1) * 100 : null; const mc = pctMarca[l.fornecedor_id] || {};
        return `<tr ${SM.ab('marca', l.fornecedor_id)}><td><div class="celula-nome"><span class="monograma pequeno" style="background:${SM.esc(mc.cor || '#1a1416')}">${SM.esc(SM.iniciais(l.fornecedor_nome))}</span><b>${SM.esc(l.fornecedor_nome)}</b></div></td>
        <td class="num">${l.pedidos}</td><td class="num" data-ordem="${l.vendas}">${SM.reais(l.vendas)}</td><td class="num">${Number(l.vendas) ? ((l.comissao / l.vendas) * 100).toFixed(1) : 0}%</td>
        <td class="num" data-ordem="${l.comissao}"><b>${SM.reais(l.comissao)}</b></td>
        <td data-ordem="${l.comissao}"><div class="medidor" style="width:120px"><span style="width:${(Number(l.comissao) / maxC) * 100}%"></span></div></td>
        <td class="num ${vari === null ? '' : vari >= 0 ? 'texto-ok' : 'texto-erro'}" data-ordem="${vari ?? 0}">${vari === null ? '<span class="suave">novo</span>' : `${vari >= 0 ? '▲' : '▼'} ${Math.abs(vari).toFixed(0)}%`}</td>
        <td><span class="st novo">a faturar</span></td></tr>`; }).join('')}</tbody>
      <tfoot><tr><td><b>${doMes.length} marca(s)</b></td><td class="num"><b>${tot.pedidos}</b></td><td class="num"><b>${SM.reais(tot.vendas)}</b></td><td class="num">${taxa.toFixed(1)}%</td><td class="num"><b>${SM.reais(tot.comissao)}</b></td><td colspan="3"></td></tr></tfoot></table></div>`;

  const desenhar = () => SM.g.barras(SM.$('#g-com'), porMes, { altura: 210 });
  desenhar(); SM.g.aoRedimensionar(desenhar);
  SM.$('#mes').addEventListener('change', (ev) => SM.ir(`#/a/comissoes?m=${ev.target.value}`));
  SM.$('#csv').addEventListener('click', () => {
    const csv = ['Marca;Pedidos;Vendas;Comissão', ...doMes.map((l) => `${l.fornecedor_nome};${l.pedidos};${String(l.vendas).replace('.', ',')};${String(l.comissao).replace('.', ',')}`)].join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv' }));
    a.download = `comissoes-${mes}.csv`; a.click();
  });
});

/* =====================================================================
   BLOCO 07 — FECHAMENTO DO MÊS (o que cada loja repassa ao shopping)
   aluguel + comissão por forma (3% risco / 1,5% demais) + guias
   (inadimplência coberta NÃO entra aqui: é descontada do guia no acerto da visita)
   ===================================================================== */
SM.rota('a/fechamento', async (tela, _p, busca) => {
  const hoje = new Date();
  const meses = Array.from({ length: 12 }, (_, i) => new Date(hoje.getFullYear(), hoje.getMonth() - i, 1).toISOString().slice(0, 7));
  const mes = busca.get('m') || meses[1];                    // abre no último mês fechado
  const filtro = busca.get('s') || 'todas';
  const linhas = await SM.q(SM.db.rpc('apuracao_mes', { p_mes: `${mes}-01` }));
  const n = (v) => Number(v) || 0;
  const valor = (l) => (l.status ? n(l.total_fechado) : n(l.total));
  const sit = (l) => (l.status === 'pago' ? 'pago' : l.status === 'cobrado' ? 'cobrado' : 'aberto');
  const nomeSit = { aberto: 'A cobrar', cobrado: 'Cobrado', pago: 'Pago' };
  const corSit = { aberto: 'novo', cobrado: 'pendente', pago: 'pago' };
  const soma = (arr, f) => arr.reduce((s, l) => s + f(l), 0);
  const tot = {
    geral: soma(linhas, valor), aluguel: soma(linhas, (l) => n(l.aluguel)), shopping: soma(linhas, (l) => n(l.comissao_shopping)),
    guias: soma(linhas, (l) => n(l.comissao_guias)), garantias: soma(linhas, (l) => n(l.garantias)),
    risco: soma(linhas, (l) => n(l.vendas_risco)), outras: soma(linhas, (l) => n(l.vendas_outras)),
    pago: soma(linhas.filter((l) => l.status === 'pago'), valor),
  };
  const cont = { aberto: 0, cobrado: 0, pago: 0 }; linhas.forEach((l) => cont[sit(l)]++);
  const vis = linhas.filter((l) => filtro === 'todas' || sit(l) === filtro);
  const pctPago = tot.geral ? (tot.pago / tot.geral) * 100 : 0;
  const nomeMes = SM.mesCurto(mes);

  const extrato = (l) => [
    `*Serra Moda — Fechamento de ${nomeMes}*`, `Loja: ${l.nome}`, '',
    `Aluguel: ${SM.reais(l.aluguel)}`,
    `Comissão shopping: ${SM.reais(l.comissao_shopping)}`,
    `   • 3% sobre cheque/boleto (${SM.reais(l.vendas_risco)})`,
    `   • 1,5% sobre demais formas (${SM.reais(l.vendas_outras)})`,
    `Comissão dos guias (pagos pelo shopping): ${SM.reais(l.comissao_guias)}`,
    '', `*Total a repassar: ${SM.reais(valor(l))}*`,
  ].filter((x) => x !== null).join('\n');

  tela.innerHTML = `${SM.cabecalho('Fechamento do mês', 'O acerto com cada loja: aluguel, taxa do shopping e comissão dos guias, tudo calculado sozinho.',
      `<select class="entrada" id="mes" style="width:auto">${meses.map((m) => `<option value="${m}" ${m === mes ? 'selected' : ''}>${SM.mesCurto(m)}</option>`).join('')}</select>
       <button class="botao secundario" id="csv">Exportar planilha</button>
       ${cont.aberto ? `<button class="botao" id="cobrar-todas">Cobrar todas (${cont.aberto})</button>` : ''}`)}
    <div class="kpis">
      <div class="kpi escuro"><small>A receber das lojas</small><b>${SM.compacto(tot.geral)}</b><span>${linhas.length} lojas • ${nomeMes}</span></div>
      <div class="kpi"><small>Aluguéis</small><b>${SM.compacto(tot.aluguel)}</b><span>fixo mensal</span></div>
      <div class="kpi"><small>Taxa do shopping</small><b>${SM.compacto(tot.shopping)}</b><span>3% risco • 1,5% demais</span></div>
      <div class="kpi"><small>Comissão dos guias</small><b>${SM.compacto(tot.guias)}</b><span>já paga aos guias</span></div>
      <div class="kpi"><small>Vendas das lojas</small><b>${SM.compacto(tot.risco + tot.outras)}</b><span>${SM.compacto(tot.risco)} em cheque/boleto</span></div>
      <div class="kpi ok"><small>Já recebido</small><b>${pctPago.toFixed(0)}%</b><span>${SM.compacto(tot.pago)} • ${cont.pago} de ${linhas.length}</span></div>
    </div>
    <div class="grade-painel">
      <div class="cartao c8"><h2>De onde vem o valor</h2><div id="g-comp"></div>
        <p class="nota">Vendas do mês: ${SM.reais(tot.risco)} em cheque/boleto (3%) e ${SM.reais(tot.outras)} nas demais formas (1,5%).</p>
        <h3 class="mt">Total por loja</h3>${SM.g.barrasH(linhas.slice(0, 10).map((l) => ({ nome: l.nome, valor: valor(l), cor: l.status === 'pago' ? '#23693f' : SM.g.cores[0] })), { formato: SM.compacto })}</div>
      <div class="cartao c4"><h2>Como fechar em 3 passos</h2>
        <div class="explica-com">
          <div><span class="passo-n">1</span><span>Confira a conta de cada loja. Clique na linha para ver o detalhe.</span></div>
          <div><span class="passo-n">2</span><span><b>Cobrar</b> congela os valores e abre o WhatsApp com o extrato pronto para a loja.</span></div>
          <div><span class="passo-n">3</span><span>Quando a loja pagar, clique em <b>Recebido</b>. Errou? <b>Reabrir</b> recalcula.</span></div>
        </div>
        <p class="nota">Inadimplência coberta não entra aqui: o shopping paga a loja na hora e desconta do guia no <a href="#/a/afiliados">acerto da visita</a>.</p></div>
    </div>
    <div class="abas-tela mt">${[['todas', 'Todas', linhas.length], ['aberto', 'A cobrar', cont.aberto], ['cobrado', 'Cobradas', cont.cobrado], ['pago', 'Pagas', cont.pago]]
      .map(([k, t, c]) => `<a class="${k === filtro ? 'ativo' : ''}" href="#/a/fechamento?m=${mes}&s=${k}">${t} <span class="suave">${c}</span></a>`).join('')}</div>
    <div class="cartao tabela-premium rolagem"><table class="tabela compacta"><thead><tr>
      <th>Loja</th><th class="num">Aluguel</th><th class="num">Taxa shopping</th><th class="num">Guias</th><th class="num">Total</th><th>Situação</th><th class="sem-ordem"></th></tr></thead>
      <tbody>${vis.map((l) => { const s = sit(l); return `<tr data-fech="${l.fornecedor_id}">
        <td><div class="celula-nome"><span class="monograma pequeno" style="background:${SM.esc(l.cor || '#1a1416')}">${SM.esc(SM.iniciais(l.nome))}</span><div><b class="sem-quebra">${SM.esc(l.nome)}</b><span class="sub">${l.pedidos} pedidos</span></div></div></td>
        <td class="num" data-ordem="${n(l.aluguel)}">${SM.reais(l.aluguel)}</td>
        <td class="num" data-ordem="${n(l.comissao_shopping)}">${SM.reais(l.comissao_shopping)}<span class="sub">3% de ${SM.compacto(l.vendas_risco)} • 1,5% de ${SM.compacto(l.vendas_outras)}</span></td>
        <td class="num" data-ordem="${n(l.comissao_guias)}">${SM.reais(l.comissao_guias)}</td>
        <td class="num" data-ordem="${valor(l)}"><b>${SM.reais(valor(l))}</b>${l.status && Math.abs(n(l.total_fechado) - n(l.total)) > 0.01 ? `<span class="sub texto-erro">hoje daria ${SM.reais(l.total)}</span>` : ''}</td>
        <td data-ordem="${s}"><span class="st ${corSit[s]}">${nomeSit[s]}</span>${l.pago_em ? `<span class="sub">${SM.data(l.pago_em)}</span>` : ''}</td>
        <td class="acoes"><span class="botoes-linha">
          ${s === 'aberto' ? `<button class="botao pequeno" data-acao="cobrar" data-id="${l.fornecedor_id}">Cobrar</button>` : ''}
          ${s !== 'pago' ? `<button class="botao secundario pequeno" data-acao="pago" data-id="${l.fornecedor_id}">Recebido</button>` : ''}
          ${s === 'cobrado' ? `<button class="botao secundario pequeno" data-acao="whats" data-id="${l.fornecedor_id}">WhatsApp</button>` : ''}
          ${s !== 'aberto' ? `<button class="botao secundario pequeno" data-acao="reabrir" data-id="${l.fornecedor_id}">Reabrir</button>` : ''}
        </span></td></tr>`; }).join('') || '<tr><td colspan="7" class="vazio">Nenhuma loja nesta situação.</td></tr>'}</tbody>
      <tfoot><tr><td><b>${vis.length} loja(s)</b></td><td class="num"><b>${SM.reais(soma(vis, (l) => n(l.aluguel)))}</b></td>
        <td class="num"><b>${SM.reais(soma(vis, (l) => n(l.comissao_shopping)))}</b></td><td class="num"><b>${SM.reais(soma(vis, (l) => n(l.comissao_guias)))}</b></td>
        <td class="num"><b>${SM.reais(soma(vis, valor))}</b></td><td colspan="2"></td></tr></tfoot></table></div>`;

  const desenhar = () => SM.g.empilhada([
    { nome: 'Aluguel', valor: tot.aluguel, cor: SM.g.cores[0] },
    { nome: 'Taxa do shopping', valor: tot.shopping, cor: SM.g.cores[1] },
    { nome: 'Comissão dos guias', valor: tot.guias, cor: SM.g.cores[2] },
  ], { formato: SM.reais });
  SM.$('#g-comp').innerHTML = desenhar();

  const porId = Object.fromEntries(linhas.map((l) => [l.fornecedor_id, l]));
  const acao = (id, a) => SM.q(SM.db.rpc('fechar_mes', { p_mes: `${mes}-01`, p_fornecedor: id, p_acao: a }));
  const abrirWhats = (l) => {
    const url = SM.linkWhats(l.whatsapp, extrato(l)) || `https://wa.me/?text=${encodeURIComponent(extrato(l))}`;
    window.open(url, '_blank', 'noopener');
  };
  SM.$('#mes').addEventListener('change', (ev) => SM.ir(`#/a/fechamento?m=${ev.target.value}&s=${filtro}`));
  SM.$$('[data-acao]', tela).forEach((b) => b.addEventListener('click', (ev) => {
    ev.stopPropagation();
    const l = porId[b.dataset.id];
    if (b.dataset.acao === 'whats') { abrirWhats(l); return; }
    if (b.dataset.acao === 'reabrir' && !confirm(`Reabrir o fechamento de ${l.nome}? Os valores voltam a ser recalculados.`)) return;
    SM.ocupado(b, async () => {
      try {
        await acao(l.fornecedor_id, b.dataset.acao);
        if (b.dataset.acao === 'cobrar') abrirWhats({ ...l, status: 'cobrado', total_fechado: l.total });
        SM.aviso({ cobrar: 'Cobrança gerada.', pago: 'Pagamento registrado.', reabrir: 'Fechamento reaberto.' }[b.dataset.acao], 'ok');
        SM.mostrarTela();
      } catch (e) { SM.erro(e); }
    });
  }));
  SM.$('#cobrar-todas')?.addEventListener('click', (ev) => {
    const abertas = linhas.filter((l) => !l.status);
    if (!confirm(`Gerar a cobrança de ${nomeMes} para ${abertas.length} loja(s)? Depois você envia o extrato de cada uma pelo botão WhatsApp.`)) return;
    SM.ocupado(ev.currentTarget, async () => {
      try { for (const l of abertas) await acao(l.fornecedor_id, 'cobrar'); SM.aviso(`${abertas.length} cobranças geradas.`, 'ok'); SM.mostrarTela(); }
      catch (e) { SM.erro(e); }
    });
  });
  SM.$$('tr[data-fech]', tela).forEach((tr) => { tr.classList.add('clicavel'); tr.addEventListener('click', () => SM.abrir('fechamento', `${mes}|${tr.dataset.fech}`)); });
  SM.$('#csv').addEventListener('click', () => {
    const br = (v) => String(n(v).toFixed(2)).replace('.', ',');
    const csv = ['Loja;Aluguel;Vendas cheque/boleto;Vendas demais;Taxa shopping;Guias;Total;Situação',
      ...linhas.map((l) => [l.nome, br(l.aluguel), br(l.vendas_risco), br(l.vendas_outras), br(l.comissao_shopping), br(l.comissao_guias), br(valor(l)), nomeSit[sit(l)]].join(';'))].join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv' }));
    a.download = `fechamento-${mes}.csv`; a.click();
  });
});

// Gaveta: extrato do fechamento de uma loja, com os pedidos que entraram na conta
SM.detalhes.fechamento = async (valor) => {
  const [mes, fid] = valor.split('|');
  const ini = `${mes}-01`, fim = new Date(Number(mes.slice(0, 4)), Number(mes.slice(5, 7)), 1).toISOString().slice(0, 10);
  const [ap, peds] = await Promise.all([
    SM.q(SM.db.rpc('apuracao_mes', { p_mes: ini, p_fornecedor: fid })),
    SM.q(SM.db.from('pedidos').select('id,numero,total,forma_pagamento,comissao_shopping_pct,comissao_afiliado_pct,origem,confirmado_em,lojistas(nome_fantasia)')
      .eq('fornecedor_id', fid).in('status', ['confirmado', 'em_separacao', 'enviado', 'entregue'])
      .gte('confirmado_em', `${ini}T03:00:00Z`).lt('confirmado_em', `${fim}T03:00:00Z`).order('confirmado_em').limit(500)),
  ]);
  const l = ap[0]; if (!l) throw new Error('Loja não encontrada.');
  const n = (v) => Number(v) || 0;
  const total = l.status ? n(l.total_fechado) : n(l.total);
  return {
    titulo: `Fechamento • ${l.nome}`,
    html: `<div class="titulo-tela" style="margin-bottom:.5rem"><h2 style="margin:0">${SM.esc(l.nome)} • ${SM.mesCurto(mes)}</h2>
        <span class="st ${l.status === 'pago' ? 'pago' : l.status ? 'pendente' : 'novo'}">${l.status === 'pago' ? 'Pago' : l.status ? 'Cobrado' : 'A cobrar'}</span></div>
      <section class="cartao">
        ${SM.linhaInfo('Aluguel', SM.reais(l.aluguel))}
        ${SM.linhaInfo(`Taxa cheque/boleto (sobre ${SM.reais(l.vendas_risco)})`, SM.reais(l.comissao_risco))}
        ${SM.linhaInfo(`Taxa demais formas (sobre ${SM.reais(l.vendas_outras)})`, SM.reais(l.comissao_outras))}
        ${SM.linhaInfo('Comissão dos guias (o shopping já pagou)', SM.reais(l.comissao_guias))}
        <div class="linha-total" style="font-size:1.1rem;border-top:1px solid var(--linha);padding-top:.6rem;margin-top:.4rem"><b>Total a repassar</b><b>${SM.reais(total)}</b></div>
        ${l.pago_em ? `<p class="nota">Recebido em ${SM.data(l.pago_em)}.</p>` : ''}
      </section>
      <section class="cartao mt"><h3>Pedidos do mês (${peds.length})</h3>
        <table class="tabela compacta"><thead><tr><th>Pedido</th><th>Cliente</th><th>Forma</th><th class="num">Valor</th><th class="num">Taxa</th><th class="num">Guia</th></tr></thead><tbody>
        ${peds.map((p) => `<tr ${SM.ab('pedido', p.id)}><td>nº ${p.numero}<span class="sub">${SM.data(p.confirmado_em)}</span></td><td>${SM.esc(p.lojistas?.nome_fantasia || '')}</td>
          <td>${SM.esc(SM.formaInfo(p.forma_pagamento).nome)}</td><td class="num">${SM.reais(p.total)}</td>
          <td class="num">${n(p.comissao_shopping_pct).toLocaleString('pt-BR')}%</td><td class="num">${n(p.comissao_afiliado_pct) ? `${n(p.comissao_afiliado_pct).toLocaleString('pt-BR')}%` : '—'}</td></tr>`).join('') || '<tr><td colspan="6" class="vazio">Sem vendas no mês.</td></tr>'}
        </tbody></table></section>`,
  };
};

/* =====================================================================
   BLOCO 08 — GAVETA: ACERTO DA VISITA DO GUIA
   Comissões pendentes − inadimplências cobertas = o que o shopping paga ao guia
   ===================================================================== */
SM.detalhes.acerto = async (afiliadoId) => {
  const [pend, historico] = await Promise.all([
    SM.q(SM.db.rpc('acerto_guia_pendente', { p_afiliado: afiliadoId })),
    SM.q(SM.db.from('acertos_guia').select('*').eq('afiliado_id', afiliadoId).order('data', { ascending: false }).order('criado_em', { ascending: false }).limit(24)),
  ]);
  const a = pend[0]; if (!a) throw new Error('Guia não encontrado.');
  const liq = Number(a.liquido);
  const extrato = () => [
    `*Serra Moda — Acerto da visita*`, `Guia: ${a.nome}`, `Data: ${SM.data(new Date().toISOString())}`, '',
    `Comissões (${a.pedidos} vendas): ${SM.reais(a.comissao)}`,
    ...a.lista_descontos.map((d) => `(−) Inadimplência ${d.lojista} • pedido nº ${d.numero}: ${SM.reais(d.valor)}`),
    '', liq < 0 ? `*Você deve ao shopping: ${SM.reais(-liq)}*` : `*Valor a receber: ${SM.reais(liq)}*`,
  ].join('\n');
  return {
    titulo: `Acerto • ${a.nome}`,
    html: `<div class="titulo-tela" style="margin-bottom:.5rem"><h2 style="margin:0">${SM.esc(a.nome)}</h2>
        <span class="pequeno suave">último acerto: ${a.ultimo_acerto ? SM.data(a.ultimo_acerto) : 'nunca'}</span></div>
      <section class="cartao">
        ${SM.linhaInfo(`Comissões de ${a.pedidos} venda(s)`, SM.reais(a.comissao))}
        ${SM.linhaInfo(`(−) Inadimplências cobertas pelo shopping (${a.lista_descontos.length})`, Number(a.descontos) ? `<span class="texto-erro">− ${SM.reais(a.descontos)}</span>` : '—')}
        <div class="linha-total" style="font-size:1.15rem;border-top:1px solid var(--linha);padding-top:.6rem;margin-top:.4rem">
          <b>${liq < 0 ? 'Guia deve ao shopping' : 'Pagar ao guia na visita'}</b><b class="${liq < 0 ? 'texto-erro' : ''}">${SM.reais(Math.abs(liq))}</b></div>
        <div class="campo mt"><label>Observação (opcional)</label><input id="acerto-obs" placeholder="Ex.: pago em dinheiro na visita de 05/12"></div>
        <div class="linha-flex"><span class="espaco"></span>
          ${SM.linkWhats(a.whatsapp) ? `<a class="botao secundario" target="_blank" rel="noopener" href="${SM.esc(SM.linkWhats(a.whatsapp, extrato()))}">Enviar extrato</a>` : ''}
          <button class="botao" id="registrar-acerto" ${a.pedidos || a.lista_descontos.length ? '' : 'disabled'}>Registrar acerto</button></div>
      </section>
      ${a.lista_descontos.length ? `<section class="cartao mt"><h3>Inadimplências a descontar</h3><table class="tabela compacta"><thead><tr><th>Lojista</th><th>Loja</th><th>Pedido</th><th>Coberto em</th><th class="num">Valor</th></tr></thead><tbody>
        ${a.lista_descontos.map((d) => `<tr><td>${SM.esc(d.lojista)}</td><td>${SM.esc(d.loja)}</td><td>nº ${d.numero}<span class="sub">venceu ${SM.data(d.vencimento)}</span></td><td>${SM.data(d.coberto_em)}</td><td class="num texto-erro">− ${SM.reais(d.valor)}</td></tr>`).join('')}
        </tbody></table></section>` : ''}
      <section class="cartao mt"><h3>Vendas com comissão pendente (${a.pedidos})</h3>
        <table class="tabela compacta"><thead><tr><th>Pedido</th><th>Lojista</th><th>Loja</th><th class="num">Venda</th><th class="num">%</th><th class="num">Comissão</th></tr></thead><tbody>
        ${a.lista_pedidos.map((p) => `<tr ${SM.ab('pedido', p.id)}><td>nº ${p.numero}<span class="sub">${SM.data(p.data)} • ${p.origem === 'presencial' ? 'na loja' : 'app'}</span></td><td>${SM.esc(p.lojista)}</td><td>${SM.esc(p.loja)}</td>
          <td class="num">${SM.reais(p.total)}</td><td class="num">${Number(p.pct).toLocaleString('pt-BR')}%</td><td class="num"><b>${SM.reais(p.comissao)}</b></td></tr>`).join('') || '<tr><td colspan="6" class="vazio">Nenhuma venda pendente.</td></tr>'}
        </tbody></table></section>
      <section class="cartao mt"><h3>Acertos anteriores</h3>
        <table class="tabela compacta"><thead><tr><th>Data</th><th class="num">Vendas</th><th class="num">Comissões</th><th class="num">(−) Inadimplências</th><th class="num">Líquido</th><th class="sem-ordem"></th></tr></thead><tbody>
        ${historico.map((h, i) => `<tr><td>${SM.data(h.data)}${h.observacao ? `<span class="sub">${SM.esc(h.observacao)}</span>` : ''}</td><td class="num">${h.pedidos}</td><td class="num">${SM.reais(h.comissao)}</td>
          <td class="num">${Number(h.descontos) ? `− ${SM.reais(h.descontos)}` : '—'}</td><td class="num"><b>${SM.reais(h.liquido)}</b></td>
          <td class="acoes">${i === 0 ? `<button class="botao secundario pequeno" data-desfazer-acerto="${h.id}">Desfazer</button>` : ''}</td></tr>`).join('') || '<tr><td colspan="6" class="vazio">Nenhum acerto ainda.</td></tr>'}
        </tbody></table></section>`,
    ligar: (el) => {
      SM.$('#registrar-acerto', el)?.addEventListener('click', (ev) => {
        const txt = liq < 0 ? `Registrar o acerto de ${a.nome}? O guia fica devendo ${SM.reais(-liq)} ao shopping.` : `Registrar o pagamento de ${SM.reais(liq)} a ${a.nome}?`;
        if (!confirm(txt)) return;
        SM.ocupado(ev.currentTarget, async () => {
          try { await SM.q(SM.db.rpc('registrar_acerto_guia', { p_afiliado: afiliadoId, p_observacao: SM.$('#acerto-obs', el).value || null }));
            SM.aviso('Acerto registrado!', 'ok'); SM.recarregarGaveta(); }
          catch (e) { SM.erro(e); }
        });
      });
      SM.$$('[data-desfazer-acerto]', el).forEach((b) => b.addEventListener('click', () => {
        if (!confirm('Desfazer este acerto? As vendas e as inadimplências voltam a ficar pendentes.')) return;
        SM.ocupado(b, async () => {
          try { await SM.q(SM.db.rpc('desfazer_acerto_guia', { p_acerto: b.dataset.desfazerAcerto })); SM.aviso('Acerto desfeito.', 'ok'); SM.recarregarGaveta(); }
          catch (e) { SM.erro(e); }
        });
      }));
    },
  };
};

/* =====================================================================
   BLOCO 09 — TAXAS E PERCENTUAIS (tudo o que o shopping cobra e paga, num lugar só)
   ===================================================================== */
SM.rota('a/taxas', async (tela) => {
  await SM.carregarFormas();
  const [guias, lojas] = await Promise.all([
    SM.q(SM.db.from('afiliados').select('id,nome,codigo,comissao_pct,comissao_presencial_pct,situacao').order('nome')),
    SM.q(SM.db.from('fornecedores').select('id,nome_fantasia,cor,aluguel_mensal,plano,situacao').order('nome_fantasia')),
  ]);
  const formas = SM.formas.filter((f) => !f.fornecedor_id);
  const pct = (v) => `${Number(v || 0).toLocaleString('pt-BR')}%`;
  const inputPct = (attrs, v) => `<input class="entrada entrada-pct" type="number" step="0.5" min="0" max="20" ${attrs} value="${Number(v || 0)}">`;
  const totAluguel = lojas.filter((l) => l.situacao === 'ativo').reduce((s, l) => s + Number(l.aluguel_mensal || 0), 0);

  tela.innerHTML = `${SM.cabecalho('Taxas e percentuais', 'Tudo o que o shopping cobra das lojas e paga aos guias. Mudanças valem para as vendas novas.')}
    <div class="grade-painel topo-alinhado">
      <div class="cartao c4"><h2>Onde cada número entra</h2>
        <div class="explica-com">
          <div><span class="passo-n">1</span><span><b>Taxa por forma</b> (ex.: 3% boleto, 1,5% Pix): gravada em cada venda e cobrada da loja no <a href="#/a/fechamento">Fechamento do mês</a>.</span></div>
          <div><span class="passo-n">2</span><span><b>% do guia na loja</b> (ex.: 10%): vale quando a loja marca o guia na venda no balcão. O shopping paga no <a href="#/a/afiliados">acerto da visita</a> e a loja reembolsa no fechamento.</span></div>
          <div><span class="passo-n">3</span><span><b>% do guia pelo app</b> (ex.: 2%): compras pelo app dos lojistas indicados por ele.</span></div>
          <div><span class="passo-n">4</span><span><b>Aluguel</b>: fixo, entra no fechamento de cada loja.</span></div>
        </div>
        <p class="nota">Vendas já feitas guardam o percentual do dia em que foram registradas.</p></div>
      <div class="cartao c8 tabela-premium"><h2>Taxa do shopping por forma de pagamento</h2>
        <table class="tabela compacta"><thead><tr><th>Forma</th><th>Tipo</th><th class="num">Taxa do shopping</th></tr></thead><tbody>
        ${formas.map((f) => `<tr class="${f.ativo ? '' : 'apagada'}"><td><b>${SM.esc(f.nome)}</b>${f.ativo ? '' : ' <span class="etiqueta">pausada</span>'}</td>
          <td>${f.garantia ? '<span class="etiqueta alerta">Com risco • só com guia</span>' : '<span class="etiqueta">Sem risco</span>'}</td>
          <td class="num">${inputPct(`data-forma="${f.codigo}"`, f.comissao_pct ?? (f.garantia ? 3 : 1.5))}</td></tr>`).join('')}
        </tbody></table>
        <p class="nota">Formas novas começam com 3% (se tiverem garantia) ou 1,5%. Para criar ou pausar formas, use <a href="#/a/formas">Formas de pagamento</a>.</p></div>
      <div class="cartao c6 tabela-premium"><h2>Comissão dos guias</h2>
        <table class="tabela compacta"><thead><tr><th>Guia</th><th class="num">Na loja (presencial)</th><th class="num">Pelo app</th></tr></thead><tbody>
        ${guias.map((g) => `<tr><td><b>${SM.esc(g.nome)}</b> <span class="etiqueta">${SM.esc(g.codigo)}</span>${g.situacao !== 'ativo' ? ' <span class="etiqueta erro">suspenso</span>' : ''}</td>
          <td class="num">${inputPct(`data-guia="${g.id}" data-campo="comissao_presencial_pct"`, g.comissao_presencial_pct)}</td>
          <td class="num">${inputPct(`data-guia="${g.id}" data-campo="comissao_pct"`, g.comissao_pct)}</td></tr>`).join('')}
        </tbody></table>
        <p class="nota">Para cadastrar guias e ver o acerto da visita, use <a href="#/a/afiliados">Afiliados</a>.</p></div>
      <div class="cartao c6 tabela-premium"><h2>Aluguel das lojas <span class="espaco"></span><span class="info-h">${SM.reais(totAluguel)}/mês</span></h2>
        <table class="tabela compacta"><thead><tr><th>Loja</th><th class="num">Aluguel mensal (R$)</th></tr></thead><tbody>
        ${lojas.map((l) => `<tr class="${l.situacao === 'ativo' ? '' : 'apagada'}"><td><div class="celula-nome"><span class="monograma pequeno" style="background:${SM.esc(l.cor || '#1a1416')}">${SM.esc(SM.iniciais(l.nome_fantasia))}</span><b>${SM.esc(l.nome_fantasia)}</b>${l.plano === 'premium' ? ' <span class="etiqueta premium">Premium</span>' : ''}</div></td>
          <td class="num"><input class="entrada entrada-valor" type="text" inputmode="numeric" data-moeda data-aluguel="${l.id}" value="${SM.moeda.formatar(l.aluguel_mensal || 0)}"></td></tr>`).join('')}
        </tbody></table></div>
    </div>`;

  const salvo = (i) => { i.classList.add('salvo'); setTimeout(() => i.classList.remove('salvo'), 1200); };
  SM.$$('[data-forma]', tela).forEach((i) => i.addEventListener('change', async () => {
    try { await SM.q(SM.db.rpc('salvar_taxa_forma', { p_codigo: i.dataset.forma, p_pct: Number(i.value) })); await SM.carregarFormas(); salvo(i); SM.aviso(`Taxa atualizada para ${pct(i.value)}.`, 'ok'); }
    catch (e) { SM.erro(e); }
  }));
  SM.$$('[data-guia]', tela).forEach((i) => i.addEventListener('change', async () => {
    try { await SM.q(SM.db.from('afiliados').update({ [i.dataset.campo]: Number(i.value) || 0 }).eq('id', i.dataset.guia)); salvo(i); SM.aviso('Comissão do guia atualizada.', 'ok'); }
    catch (e) { SM.erro(e); }
  }));
  SM.$$('[data-aluguel]', tela).forEach((i) => i.addEventListener('change', async () => {
    try { await SM.q(SM.db.from('fornecedores').update({ aluguel_mensal: SM.moeda.ler(i.value) || 0 }).eq('id', i.dataset.aluguel)); salvo(i); SM.aviso('Aluguel atualizado.', 'ok'); }
    catch (e) { SM.erro(e); }
  }));
});
