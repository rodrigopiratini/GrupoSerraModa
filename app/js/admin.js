/* =====================================================================
   GRUPO SERRA MODA — PORTAL DO SHOPPING: PAINEL EXECUTIVO E SIMULADOR
   ===================================================================== */


/* =====================================================================
   BLOCO 01 — PAINEL EXECUTIVO
   Dados do resumo (painel_shopping) + pedidos dos últimos 12 meses para
   os gráficos de canal, forma de pagamento, mapa de calor e recorrência.
   ===================================================================== */
SM.rota('a/painel', async (tela) => {
  const desde = new Date(Date.now() - 365 * 86400000).toISOString();
  const [p, pedidos, promosPend] = await Promise.all([
    SM.q(SM.db.rpc('painel_shopping')),
    SM.q(SM.db.from('pedidos').select('total,criado_em,origem,forma_pagamento,lojista_id,fornecedor_id').neq('status', 'cancelado').gte('criado_em', desde).limit(20000)),
    SM.q(SM.db.from('promocoes').select('id', { count: 'exact', head: false }).eq('aprovacao', 'pendente')),
  ]);
  const k = p.kpis, b = p.base, c = p.credito, m = p.midia, pe = p.pendencias;
  const hoje = new Date(); hoje.setHours(0, 0, 0, 0);
  const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  const meses = Array.from({ length: 12 }, (_, i) => iso(new Date(hoje.getFullYear(), hoje.getMonth() - 11 + i, 1)));
  const serie = p.serie.map((s) => ({ rotulo: SM.mesCurto(s.mes), a: Number(s.online), b: Number(s.gmv) - Number(s.online) }));
  const receitaMes = Number(k.comissao_mes) + Number(m.receita_mes);
  const economia12 = Number(k.gmv_12m) * 0.13 - Number(k.comissao_12m) - Number(k.afiliados_12m);
  const varGmv = Number(k.gmv_mes_ant) ? ((Number(k.gmv_mes) / Number(k.gmv_mes_ant)) - 1) * 100 : 0;

  // Forma de pagamento (90 dias)
  const d90 = new Date(Date.now() - 90 * 86400000).toISOString();
  const porForma = {}; pedidos.filter((x) => x.criado_em >= d90).forEach((x) => { const n = SM.nomes.forma[x.forma_pagamento] || x.forma_pagamento; porForma[n] = (porForma[n] || 0) + Number(x.total); });
  const canal = { app: 0, balcao: 0 }; pedidos.filter((x) => x.criado_em >= d90).forEach((x) => { canal[x.origem === 'presencial' ? 'balcao' : 'app'] += Number(x.total); });
  // Mapa de calor: dia da semana × últimas 12 semanas
  const dias = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];
  const calor = dias.map(() => Array(12).fill(0));
  const ini = new Date(hoje.getTime() - 83 * 86400000);
  pedidos.forEach((x) => { const d = new Date(x.criado_em); const sem = Math.floor((d - ini) / (7 * 86400000)); if (sem < 0 || sem > 11) return;
    calor[(d.getDay() + 6) % 7][sem] += Number(x.total); });
  const colunas = Array.from({ length: 12 }, (_, i) => { const d = new Date(ini.getTime() + i * 7 * 86400000); return i % 2 ? '' : `${d.getDate()}/${d.getMonth() + 1}`; });
  // Novos x recorrentes por mês (primeira compra dentro dos 12 meses = novo)
  const primeira = {}; pedidos.slice().sort((a, z) => a.criado_em.localeCompare(z.criado_em)).forEach((x) => { primeira[x.lojista_id] ||= x.criado_em.slice(0, 7); });
  const recorr = meses.map((mm) => { const doMes = pedidos.filter((x) => x.criado_em.startsWith(mm)); const lojas = new Set(doMes.map((x) => x.lojista_id));
    const novos = [...lojas].filter((l) => primeira[l] === mm).length; return { rotulo: SM.mesCurto(mm), a: lojas.size - novos, b: novos }; });
  // Marcas: faísca de 6 meses
  const meses6 = meses.slice(-6);
  const faiscaMarca = (id) => meses6.map((mm) => pedidos.filter((x) => x.fornecedor_id === id && x.criado_em.startsWith(mm)).reduce((s, x) => s + Number(x.total), 0));
  const totalTop = Number(p.top_fornecedores[0]?.valor) || 1;
  const pctAtraso = (Number(c.atraso) / Math.max(1, Number(c.exposicao))) * 100;
  const usoLimite = (Number(c.exposicao) / Math.max(1, Number(c.limite_total))) * 100;
  const pend = (n, cls, href, txt) => `<a class="alerta-card ${n ? cls : 'ok'}" href="${href}"><b>${n || 0}</b> ${txt}</a>`;

  tela.innerHTML = `${SM.cabecalho('Painel do shopping', `Atualizado em ${SM.dataHora(new Date().toISOString())}`,
      '<a class="botao secundario" href="#/a/simulador">Simulador do modelo</a>')}
    <div class="alertas">
      ${pend(pe.vendas_garantia, 'alerta', '#/a/credito?aba=liberar', 'venda(s) para liberar')}
      ${pend(pe.inadimplencias, 'erro', '#/a/credito?aba=garantias', 'garantia(s) para decidir')}
      ${pend(pe.cadastros, 'alerta', '#/a/lojistas?f=pendente', 'cadastro(s) para aprovar')}
      ${pend(promosPend.length, 'alerta', '#/a/marketing?f=campanhas', 'campanha(s) para aprovar')}
      ${pend(pe.impulsionamentos, 'info', '#/a/marketing', 'anúncio(s) para aprovar')}
      ${pend(pe.visitas, 'info', '#/a/marketing?f=visitas', 'visita(s) para confirmar')}
    </div>
    <div class="kpis">
      <div class="kpi escuro"><small>Vendas em 30 dias</small><b>${SM.compacto(k.gmv_mes)}</b><span>${varGmv >= 0 ? '▲' : '▼'} ${Math.abs(varGmv).toFixed(0)}% vs 30 dias anteriores</span></div>
      <div class="kpi"><small>Receita do shopping</small><b>${SM.compacto(receitaMes)}</b><span>comissão ${SM.compacto(k.comissao_mes)} • mídia ${SM.compacto(m.receita_mes)}</span></div>
      <div class="kpi"><small>Vendas em 12 meses</small><b>${SM.compacto(k.gmv_12m)}</b><span>receita ${SM.compacto(Number(k.comissao_12m))}</span></div>
      <div class="kpi"><small>Pedidos em 30 dias</small><b>${k.pedidos_mes}</b><span>ticket médio ${SM.compacto(k.ticket_medio)}</span></div>
      <div class="kpi"><small>Lojistas ativos</small><b>${k.lojistas_ativos}</b><span>${b.lojistas_novos_mes} novo(s) no mês • ${b.fornecedores} marcas</span></div>
      <div class="kpi ok"><small>Economia às marcas</small><b>${SM.compacto(economia12)}</b><span>12 meses vs. 13% com guia</span></div>
    </div>
    <div class="grade-painel">
      <div class="cartao c8"><h2>Vendas por mês e canal <span class="espaco"></span><span class="info-h">12 meses</span></h2><div id="g-gmv"></div></div>
      <div class="cartao c4"><h2>Canal de venda <span class="espaco"></span><span class="info-h">90 dias</span></h2>
        ${SM.g.rosca([{ nome: 'App', valor: canal.app }, { nome: 'Balcão', valor: canal.balcao }], { centro: `${Number(k.online_pct).toFixed(0)}%`, rotulo: 'pelo app' })}
        <p class="nota">Quanto mais vendas pelo app, menor o custo das marcas e maior o alcance fora da Serra.</p></div>
      <div class="cartao c4"><h2>Formas de pagamento <span class="espaco"></span><span class="info-h">90 dias</span></h2>${SM.g.rosca(Object.entries(porForma).map(([nome, valor]) => ({ nome, valor })), { rotulo: 'vendido' })}</div>
      <div class="cartao c4"><h2>Categorias <span class="espaco"></span><span class="info-h">90 dias</span></h2>${SM.g.rosca(p.por_categoria.map((x) => ({ nome: x.categoria, valor: Number(x.valor) })), { rotulo: 'vendido' })}</div>
      <div class="cartao c4"><h2>Alcance pelo Brasil</h2>
        ${SM.g.barrasH(p.por_uf.slice(0, 8).map((x, i) => ({ nome: `${x.uf} • ${x.lojistas} loja(s)`, valor: Number(x.valor), cor: i ? SM.g.cores[1] : SM.g.cores[0] })))}
        <p class="nota">${p.por_uf.length} estado(s) comprando do shopping.</p></div>
      <div class="cartao c6"><h2>Quando o shopping vende <span class="espaco"></span><span class="info-h">dia da semana × 12 semanas</span></h2>
        ${SM.g.calor(dias, colunas, calor, { formato: SM.compacto })}</div>
      <div class="cartao c6"><h2>Lojistas comprando por mês <span class="espaco"></span><span class="info-h">recorrentes e novos</span></h2><div id="g-rec"></div></div>
      <div class="cartao c8 rolagem"><h2>Marcas que mais vendem <span class="espaco"></span><a class="ver" href="#/a/fornecedores">ver todas</a></h2>
        <table class="tabela compacta"><thead><tr><th>Marca</th><th class="num">Vendas</th><th>Participação</th><th class="num">Pedidos</th><th class="num">Clientes</th><th>6 meses</th></tr></thead>
        <tbody>${p.top_fornecedores.slice(0, 8).map((x) => `<tr ${SM.ab('marca', x.id)}><td><div class="celula-nome"><span class="monograma pequeno" style="background:${SM.esc(x.cor || '#1a1416')}">${SM.esc(SM.iniciais(x.nome))}</span><b>${SM.esc(x.nome)}</b></div></td>
          <td class="num" data-ordem="${x.valor}"><b>${SM.compacto(x.valor)}</b></td>
          <td data-ordem="${x.valor}"><div class="medidor" style="width:110px"><span style="width:${(Number(x.valor) / totalTop) * 100}%"></span></div></td>
          <td class="num">${x.pedidos}</td><td class="num">${x.clientes}</td><td>${SM.g.faisca(faiscaMarca(x.id))}</td></tr>`).join('')}</tbody></table></div>
      <div class="c4 coluna-cartoes">
        <div class="cartao"><h2>Crédito garantido <span class="espaco"></span><a class="ver" href="#/a/credito">abrir</a></h2>
          ${SM.g.empilhada([{ nome: 'Em dia', valor: Number(c.exposicao) - Number(c.atraso), cor: '#00a888' }, { nome: 'Em atraso', valor: Number(c.atraso), cor: '#b0342a' }])}
          <div class="kpis" style="grid-template-columns:1fr 1fr;margin:.7rem 0 0">
            <div class="kpi ${pctAtraso > 5 ? 'erro' : 'ok'}"><small>Inadimplência</small><b>${pctAtraso.toFixed(1)}%</b><span>da carteira</span></div>
            <div class="kpi"><small>Limites em uso</small><b>${usoLimite.toFixed(0)}%</b><span>de ${SM.compacto(c.limite_total)}</span></div></div></div>
        <div class="cartao"><h2>Mídia no app</h2>
          <div class="kpis" style="grid-template-columns:1fr 1fr;margin:0">
            <div class="kpi"><small>Receita 30 dias</small><b>${SM.compacto(m.receita_mes)}</b><span>${m.ativos} anúncio(s) no ar</span></div>
            <div class="kpi"><small>Taxa de clique</small><b>${Number(m.impressoes) ? ((Number(m.cliques) / Number(m.impressoes)) * 100).toFixed(1) : 0}%</b><span>${Number(m.impressoes).toLocaleString('pt-BR')} visualizações</span></div></div></div>
      </div>
      <div class="cartao c12 rolagem"><h2>Lojistas que mais compram <span class="espaco"></span><a class="ver" href="#/a/lojistas">ver todos</a></h2>
        <table class="tabela compacta"><thead><tr><th>Lojista</th><th>Cidade</th><th class="num">Pedidos</th><th class="num">Comprado</th><th class="num">Ticket</th><th>Participação</th></tr></thead>
        <tbody>${p.top_lojistas.slice(0, 8).map((x) => `<tr ${SM.ab('lojista', x.id)}><td><div class="celula-nome"><span class="monograma pequeno">${SM.esc(SM.iniciais(x.nome))}</span><b>${SM.esc(x.nome)}</b></div></td>
          <td>${SM.esc(x.cidade || '')}/${x.uf || ''}</td><td class="num">${x.pedidos}</td><td class="num" data-ordem="${x.valor}"><b>${SM.compacto(x.valor)}</b></td>
          <td class="num" data-ordem="${x.valor / Math.max(1, x.pedidos)}">${SM.compacto(x.valor / Math.max(1, x.pedidos))}</td>
          <td data-ordem="${x.valor}"><div class="medidor" style="width:140px"><span style="width:${(Number(x.valor) / Number(p.top_lojistas[0].valor)) * 100}%"></span></div></td></tr>`).join('')}</tbody></table></div>
    </div>`;

  const desenhar = () => {
    SM.g.barras(SM.$('#g-gmv'), serie, { series: ['App', 'Balcão'] });
    SM.g.barras(SM.$('#g-rec'), recorr, { series: ['Recorrentes', 'Novos'], formato: (v) => String(Math.round(v)), altura: 200 });
  };
  desenhar(); SM.g.aoRedimensionar(desenhar);
});


/* =====================================================================
   BLOCO 02 — SIMULADOR DO MODELO DE NEGÓCIO (tela própria)
   Três perguntas simples com controles deslizantes e o resultado lado a
   lado: hoje (3% shopping + 10% guia) × novo modelo com o app.
   ===================================================================== */
SM.rota('a/simulador', async (tela) => {
  const p = await SM.q(SM.db.rpc('painel_shopping'));
  tela.innerHTML = `${SM.cabecalho('Simulador do modelo', 'Mexa nos controles e veja, na hora, quanto o shopping fatura e quanto as marcas economizam. Nada aqui altera dados reais.',
    '<a class="botao secundario" href="#/a/painel">Voltar ao painel</a>')}<div id="sim"></div>`;
  SM.simulador(SM.$('#sim', tela), { gmv: Number(p.kpis.gmv_12m), midia: Number(p.midia.receita_mes), premium: p.base.premium });
});

// Controle deslizante com valor ao lado
SM.deslizar = (id, rotulo, ajuda, min, max, passo, valor, fmt) => `<div class="desliza" data-fmt="${fmt}">
  <div class="desliza-topo"><label for="${id}">${rotulo}</label><b id="${id}-v"></b></div>
  <input type="range" id="${id}" min="${min}" max="${max}" step="${passo}" value="${valor}">
  <span class="nota">${ajuda}</span></div>`;

SM.simulador = (el, base) => {
  const gmv0 = Math.max(500000, Math.round((base.gmv || 3000000) / 100000) * 100000);
  el.innerHTML = `<div class="grade-painel topo-alinhado">
    <div class="cartao c5 sim-controles">
      <h2><span class="passo-n">1</span> O shopping hoje</h2>
      ${SM.deslizar('s-gmv', 'Vendas por ano', 'Quanto as marcas vendem em um ano (base: últimos 12 meses).', 500000, 30000000, 100000, gmv0, 'reais')}
      <h2 class="mt"><span class="passo-n">2</span> Com o app</h2>
      ${SM.deslizar('s-cresc', 'Crescimento das vendas', 'Lojistas de longe comprando sem viajar.', 0, 100, 5, 25, 'pct')}
      ${SM.deslizar('s-risco', 'Vendas em cheque e boleto', 'Vendas com risco: só com guia.', 0, 100, 5, 50, 'pct')}
      ${SM.deslizar('s-trisco', 'Taxa do shopping: cheque e boleto', 'Hoje: 3%.', 0, 8, 0.5, 3, 'pct')}
      ${SM.deslizar('s-toutras', 'Taxa do shopping: Pix, cartão e demais', 'Hoje: 1,5%.', 0, 8, 0.5, 1.5, 'pct')}
      ${SM.deslizar('s-guia', 'Vendas ainda com guia na loja', 'Nessas, a marca continua pagando o guia.', 0, 100, 5, 20, 'pct')}
      ${SM.deslizar('s-pguia', 'Comissão do guia na loja', 'Modelo de hoje: 10%.', 0, 15, 0.5, 10, 'pct')}
      ${SM.deslizar('s-afil', 'Vendas pelo app vindas de afiliados', 'O guia vira afiliado e ganha menos, sem precisar levar o lojista.', 0, 100, 5, 50, 'pct')}
      ${SM.deslizar('s-pafil', 'Comissão do afiliado', 'Paga pela marca só nas vendas indicadas.', 0, 5, 0.5, 2, 'pct')}
      <h2 class="mt"><span class="passo-n">3</span> Outras receitas</h2>
      ${SM.deslizar('s-midia', 'Mídia no app por mês', 'Produtos impulsionados e banners.', 0, 50000, 500, Math.max(3000, Math.round((base.midia || 0) / 500) * 500), 'reais')}
      ${SM.deslizar('s-prem', 'Marcas no plano Premium', 'Destaque na vitrine.', 0, 200, 1, Math.max(base.premium || 0, 30), 'num')}
      ${SM.deslizar('s-mens', 'Mensalidade Premium', 'Valor por marca, por mês.', 0, 1500, 10, 390, 'reais')}
    </div>
    <div class="c7 coluna-cartoes" id="s-res"></div></div>`;

  const v = (id) => Number(el.querySelector('#' + id).value);
  const fmt = { reais: (n) => SM.compacto(n), pct: (n) => `${n.toLocaleString('pt-BR')}%`, num: (n) => n.toLocaleString('pt-BR') };
  const calc = () => {
    el.querySelectorAll('.desliza').forEach((d) => { const i = d.querySelector('input'); d.querySelector('b').textContent = fmt[d.dataset.fmt](Number(i.value));
      i.style.setProperty('--p', `${((i.value - i.min) / (i.max - i.min)) * 100}%`); });
    const gmvHoje = v('s-gmv'), gmv = gmvHoje * (1 + v('s-cresc') / 100);
    const pRisco = v('s-risco') / 100, taxaMedia = pRisco * v('s-trisco') + (1 - pRisco) * v('s-toutras');
    const comissao = gmv * taxaMedia / 100, midia = v('s-midia') * 12, premium = v('s-prem') * v('s-mens') * 12;
    const receitaNova = comissao + midia + premium, receitaHoje = gmvHoje * taxaMedia / 100;
    const pctHoje = taxaMedia + v('s-pguia');
    const pGuia = v('s-guia') / 100, pAfil = v('s-afil') / 100;
    const custoGuia = gmv * pGuia * (v('s-pguia') / 100), custoAfil = gmv * (1 - pGuia) * pAfil * (v('s-pafil') / 100);
    const custoNovo = comissao + custoGuia + custoAfil, custoHoje = gmv * pctHoje / 100;
    const pctNovo = gmv ? (custoNovo / gmv) * 100 : 0;
    const maxR = Math.max(receitaNova, receitaHoje, 1), maxC = Math.max(custoNovo, custoHoje, 1);
    const barra = (rot, val, max, cor, sub) => `<div class="comp-linha"><span>${rot}</span><div class="comp-barra"><i style="width:${(val / max) * 100}%;background:${cor}"></i></div><b>${SM.compacto(val)}</b>${sub ? `<em>${sub}</em>` : ''}</div>`;
    el.querySelector('#s-res').innerHTML = `
      <div class="cartao sim-destaque"><small>Receita do shopping por ano</small>
        <div class="sim-num"><b>${SM.compacto(receitaNova)}</b><span class="${receitaNova >= receitaHoje ? 'texto-ok' : 'texto-erro'}">${receitaHoje ? `${receitaNova >= receitaHoje ? '+' : ''}${(((receitaNova / receitaHoje) - 1) * 100).toFixed(0)}%` : ''} vs hoje</span></div>
        ${barra('Hoje', receitaHoje, maxR, '#bdb3b6', `${taxaMedia.toLocaleString('pt-BR', { maximumFractionDigits: 2 })}% das vendas`)}
        ${barra('Com o app', receitaNova, maxR, SM.g.cores[0])}
        ${SM.g.empilhada([{ nome: 'Comissão', valor: comissao, cor: SM.g.cores[0] }, { nome: 'Mídia', valor: midia, cor: SM.g.cores[1] }, { nome: 'Premium', valor: premium, cor: SM.g.cores[3] }])}</div>
      <div class="cartao"><h2>Quanto as marcas pagam <span class="espaco"></span><span class="info-h">sobre ${SM.compacto(gmv)} vendidos</span></h2>
        <div class="sim-num"><b>${pctNovo.toLocaleString('pt-BR', { maximumFractionDigits: 1 })}%</b><span class="texto-ok">antes ${pctHoje.toLocaleString('pt-BR', { maximumFractionDigits: 1 })}% • economia de ${SM.compacto(custoHoje - custoNovo)}/ano</span></div>
        ${barra('Hoje', custoHoje, maxC, '#bdb3b6', `${taxaMedia.toLocaleString('pt-BR', { maximumFractionDigits: 2 })}% shopping + ${v('s-pguia')}% guia`)}
        ${barra('Com o app', custoNovo, maxC, '#00a888')}
        ${SM.g.empilhada([{ nome: 'Shopping', valor: comissao, cor: SM.g.cores[0] }, { nome: 'Guia na loja', valor: custoGuia, cor: SM.g.cores[5] }, { nome: 'Afiliados', valor: custoAfil, cor: SM.g.cores[4] }])}</div>
      <div class="cartao"><h2>Em uma frase</h2>
        <p style="margin:0;line-height:1.55">Se as vendas crescerem <b>${v('s-cresc')}%</b> com o app, o shopping passa de <b>${SM.compacto(receitaHoje)}</b> para <b>${SM.compacto(receitaNova)}</b> por ano,
        e cada marca paga <b>${pctNovo.toLocaleString('pt-BR', { maximumFractionDigits: 1 })}%</b> em vez de ${pctHoje.toLocaleString('pt-BR', { maximumFractionDigits: 1 })}% — sobra mais margem para elas venderem mais barato e voltarem a comprar espaço no shopping.</p></div>`;
  };
  el.querySelectorAll('input').forEach((i) => i.addEventListener('input', calc));
  calc();
};
