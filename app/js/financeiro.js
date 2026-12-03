/* =====================================================================
   GRUPO SERRA MODA — FINANCEIRO DO LOJISTA
   Visão geral com gráficos (agenda de pagamentos, compras, crédito, marcas),
   listas compactas de parcelas e as condições que cada marca oferece.
   ===================================================================== */


/* =====================================================================
   BLOCO 01 — ABAS E FILTROS
   ===================================================================== */
SM.filtrosTitulo = {
  abertos: ['A pagar', (t) => ['aberto', 'vencido', 'inadimplente', 'coberto'].includes(t.situacao)],
  vencidos: ['Vencidos', (t) => ['vencido', 'inadimplente', 'coberto'].includes(t.situacao)],
  pagos: ['Pagos', (t) => t.situacao === 'pago'],
  todos: ['Todos', (t) => t.situacao !== 'cancelado'],
};
SM.abasFinLojista = [['geral', 'Visão geral'], ['abertos', 'A pagar'], ['vencidos', 'Vencidos'], ['pagos', 'Pagos'], ['todos', 'Todos'], ['condicoes', 'Condições das marcas']];


/* =====================================================================
   BLOCO 02 — TELA FINANCEIRO
   ===================================================================== */
SM.rota('financeiro', async (tela, _p, busca) => {
  const aba = busca.get('f') || 'geral';
  const lojista = SM.estado.lojista.id;
  const desde = new Date(Date.now() - 365 * 86400000).toISOString();
  const [titulos, credito, pedidos, conds] = await Promise.all([
    SM.q(SM.db.from('v_titulos')
      .select('id,pedido_id,pedido_numero,fornecedor_id,fornecedor_nome,parcela,total_parcelas,forma,valor,vencimento,pago_em,valor_pago,situacao,dias_atraso')
      .eq('lojista_id', lojista).order('vencimento').limit(3000)),
    SM.q(SM.db.rpc('resumo_credito', { p_lojista: lojista })),
    SM.q(SM.db.from('pedidos').select('id,total,subtotal,desconto,frete,forma_pagamento,criado_em,status,fornecedores(nome_fantasia)')
      .eq('lojista_id', lojista).neq('status', 'cancelado').gte('criado_em', desde).limit(2000)),
    aba === 'condicoes' ? SM.q(SM.db.from('condicoes_pagamento').select('forma,prazos,descricao,lojista_id,fornecedores(id,nome_fantasia,pedido_minimo_valor)').eq('ativo', true)) : [],
  ]);

  const hoje = new Date(); hoje.setHours(0, 0, 0, 0);
  const em30 = new Date(hoje.getTime() + 30 * 86400000);
  const soma = (lista, k = 'valor') => lista.reduce((s, t) => s + Number(t[k] || 0), 0);
  const abertos = titulos.filter(SM.filtrosTitulo.abertos[1]);
  const vencidos = titulos.filter(SM.filtrosTitulo.vencidos[1]);
  const prox30 = abertos.filter((t) => t.situacao === 'aberto' && new Date(t.vencimento + 'T12:00:00') <= em30);
  const pagos12 = titulos.filter((t) => t.situacao === 'pago' && t.pago_em && t.pago_em >= desde.slice(0, 10));
  const limite = Number(credito.limite || 0), usado = Number(credito.usado || 0);
  const usoPct = limite ? Math.min(100, (usado / limite) * 100) : 0;

  const cont = (k) => (SM.filtrosTitulo[k] ? titulos.filter(SM.filtrosTitulo[k][1]).length : '');
  const cabeca = `${SM.cabecalho('Financeiro', 'Suas contas com as marcas do shopping, o seu crédito e para onde vai o dinheiro.')}
    <div class="kpis">
      <div class="kpi escuro clicavel" data-ir="#/financeiro?f=abertos"><small>Total a pagar</small><b>${SM.compacto(soma(abertos))}</b><span>${abertos.length} parcelas</span></div>
      <div class="kpi"><small>Vence em 30 dias</small><b>${SM.compacto(soma(prox30))}</b><span>${prox30.length} parcelas</span></div>
      <div class="kpi ${vencidos.length ? 'erro' : 'ok'} clicavel" data-ir="#/financeiro?f=vencidos"><small>Vencido</small><b>${SM.compacto(soma(vencidos))}</b><span>${vencidos.length ? `${vencidos.length} parcela(s)` : 'tudo em dia'}</span></div>
      <div class="kpi"><small>Crédito disponível</small><b>${SM.compacto(credito.disponivel)}</b><span>de ${SM.compacto(limite)} pré-aprovado</span></div>
      <div class="kpi"><small>Pago em 12 meses</small><b>${SM.compacto(soma(pagos12, 'valor_pago') || soma(pagos12))}</b><span>${pagos12.length} parcelas</span></div>
      <div class="kpi ok"><small>Economia em 12 meses</small><b>${SM.compacto(soma(pedidos, 'desconto'))}</b><span>descontos e cashback</span></div>
    </div>
    ${credito.pendencia ? `<div class="faixa erro mb" style="border-radius:12px">Há parcela em atraso registrada. Enquanto não for regularizada, as compras a prazo ficam bloqueadas em todas as marcas do shopping.</div>` : ''}
    <div class="abas-tela">${SM.abasFinLojista.map(([k, n]) => `<a class="${k === aba ? 'ativo' : ''}" href="#/financeiro?f=${k}">${n}${cont(k) !== '' && k !== 'todos' ? ` <span class="suave">${cont(k)}</span>` : ''}</a>`).join('')}</div>`;

  /* ---------- Visão geral com gráficos ---------- */
  if (aba === 'geral') {
    // Agenda: atrasado + próximos 6 meses por mês de vencimento
    const meses = []; const d0 = new Date(hoje.getFullYear(), hoje.getMonth(), 1);
    for (let i = 0; i < 6; i++) { const d = new Date(d0.getFullYear(), d0.getMonth() + i, 1); meses.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`); }
    const agenda = [{ rotulo: 'Atrasado', a: 0, b: soma(vencidos) }, ...meses.map((m) => ({ rotulo: SM.mesCurto(m),
      a: soma(abertos.filter((t) => t.situacao === 'aberto' && t.vencimento.startsWith(m))), b: 0 }))];
    // Compras por mês (12 meses)
    const compras = [];
    for (let i = 11; i >= 0; i--) { const d = new Date(d0.getFullYear(), d0.getMonth() - i, 1); const m = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const doMes = pedidos.filter((p) => p.criado_em.startsWith(m));
      compras.push({ rotulo: SM.mesCurto(m), valor: soma(doMes, 'total'), dica: `<b>${SM.mesCurto(m)}</b><br>${SM.reais(soma(doMes, 'total'))}<br>${doMes.length} pedidos` }); }
    const porMarca = {}; abertos.forEach((t) => { porMarca[t.fornecedor_nome] = (porMarca[t.fornecedor_nome] || 0) + Number(t.valor); });
    const porForma = {}; pedidos.forEach((p) => { const n = SM.nomes.forma[p.forma_pagamento] || p.forma_pagamento; porForma[n] = (porForma[n] || 0) + Number(p.total); });
    const proximos = abertos.filter((t) => t.situacao === 'aberto').slice(0, 8);
    const custo = { produtos: soma(pedidos, 'subtotal'), frete: soma(pedidos, 'frete'), desconto: soma(pedidos, 'desconto') };

    tela.innerHTML = `${cabeca}
      <div class="grade-painel">
        <div class="cartao c8"><h2>Agenda de pagamentos <span class="espaco"></span><span class="info-h">atrasado e próximos 6 meses</span></h2><div id="g-agenda"></div></div>
        <div class="cartao c4"><h2>Crédito a prazo</h2>
          <div class="credito-linha"><span>${SM.reais(usado)} em uso</span><span class="suave">de ${SM.reais(limite)}</span></div>
          <div class="medidor"><span style="width:${usoPct}%" class="${usoPct > 85 ? 'alto' : ''}"></span></div>
          <div class="kpis" style="grid-template-columns:1fr 1fr;margin:.6rem 0 0">
            <div class="kpi"><small>Disponível</small><b>${SM.compacto(credito.disponivel)}</b></div>
            <div class="kpi ${credito.pendencia ? 'erro' : 'ok'}"><small>Situação</small><b style="font-size:.95rem">${credito.pendencia ? 'Com atraso' : 'Em dia'}</b></div></div>
          <p class="nota">O limite é pré-aprovado pelo shopping e vale para compras a prazo em todas as marcas. Ele volta a ficar disponível conforme você paga.</p></div>
        <div class="cartao c6"><h2>Compras por mês <span class="espaco"></span><span class="info-h">12 meses</span></h2><div id="g-compras"></div></div>
        <div class="cartao c6"><h2>Quanto devo a cada marca</h2>${SM.g.rosca(Object.entries(porMarca).map(([nome, valor]) => ({ nome, valor })), { rotulo: 'a pagar' })}</div>
        <div class="c6 coluna-cartoes"><div class="cartao"><h2>Como você paga <span class="espaco"></span><span class="info-h">compras em 12 meses</span></h2>${SM.g.rosca(Object.entries(porForma).map(([nome, valor]) => ({ nome, valor })), { rotulo: 'comprado' })}</div>
        <div class="cartao"><h2>Para onde foi o dinheiro <span class="espaco"></span><span class="info-h">12 meses</span></h2>
          ${SM.g.empilhada([{ nome: 'Produtos', valor: custo.produtos, cor: SM.g.cores[0] }, { nome: 'Frete', valor: custo.frete, cor: SM.g.cores[1] }, { nome: 'Descontos ganhos', valor: custo.desconto, cor: SM.g.cores[2] }])}
          <p class="nota">Produtos + frete − descontos = <b>${SM.reais(custo.produtos + custo.frete - custo.desconto)}</b>. Você paga direto a cada marca; a baixa é registrada pela marca quando ela recebe.</p></div></div>
        <div class="cartao c6"><h2>Próximos vencimentos <span class="espaco"></span><a class="ver" href="#/financeiro?f=abertos">ver todos</a></h2>
          ${proximos.length ? `<table class="tabela compacta"><tbody>${proximos.map((t) => { const dias = Math.floor((new Date(t.vencimento + 'T12:00:00') - hoje) / 86400000);
            return `<tr data-href="#/pedido/${t.pedido_id}"><td><b>${SM.data(t.vencimento)}</b><span class="sub">${dias === 0 ? 'vence hoje' : `em ${dias} dia(s)`}</span></td>
            <td>${SM.esc(t.fornecedor_nome)}<span class="sub">nº ${t.pedido_numero} • ${t.parcela}/${t.total_parcelas} • ${SM.esc(SM.nomes.forma[t.forma] || t.forma)}</span></td>
            <td class="num"><b>${SM.reais(t.valor)}</b></td></tr>`; }).join('')}</tbody></table>` : '<p class="suave">Nada a vencer. Tudo em dia!</p>'}</div>
      </div>`;
    const desenhar = () => {
      SM.g.barras(SM.$('#g-agenda'), agenda, { series: ['A vencer', 'Em atraso'] });
      SM.g.area(SM.$('#g-compras'), compras, { nome: 'Compras por mês', altura: 190 });
    };
    desenhar(); SM.g.aoRedimensionar(desenhar);
  }

  /* ---------- Condições de pagamento das marcas ---------- */
  else if (aba === 'condicoes') {
    const linhas = conds.filter((c) => c.fornecedores).sort((a, b) => a.fornecedores.nome_fantasia.localeCompare(b.fornecedores.nome_fantasia));
    tela.innerHTML = `${cabeca}
      <div class="cartao tabela-premium rolagem"><table class="tabela compacta">
        <thead><tr><th>Marca</th><th>Forma</th><th>Condição</th><th>Para quem</th><th class="num">Pedido mínimo</th><th>Observação</th></tr></thead>
        <tbody>${linhas.map((c) => `<tr data-href="#/fornecedor/${c.fornecedores.id}"><td><b>${SM.esc(c.fornecedores.nome_fantasia)}</b></td>
          <td>${SM.esc(SM.nomes.forma[c.forma] || c.forma)}</td><td>${SM.esc(SM.textoCondicao(c.forma, c.prazos))}</td>
          <td>${c.lojista_id ? '<span class="etiqueta ok">especial para você</span>' : '<span class="suave">todos</span>'}</td>
          <td class="num">${Number(c.fornecedores.pedido_minimo_valor) ? SM.reais(c.fornecedores.pedido_minimo_valor) : '—'}</td>
          <td class="pequeno suave">${SM.esc(c.descricao || '')}</td></tr>`).join('')}</tbody></table>
        ${linhas.length ? '' : SM.vazio('Nenhuma condição cadastrada.')}</div>
      <p class="nota">Compras a prazo usam o seu crédito pré-aprovado. Cheque passa pela liberação do shopping; boleto só quando passa do limite.</p>`;
  }

  /* ---------- Listas de parcelas ---------- */
  else {
    const lista = titulos.filter(SM.filtrosTitulo[aba][1]);
    if (aba === 'pagos') lista.sort((a, b) => String(b.pago_em).localeCompare(String(a.pago_em)));
    tela.innerHTML = `${cabeca}
      ${lista.length ? `<div class="cartao tabela-premium rolagem"><table class="tabela compacta clicavel">
        <thead><tr><th>Vencimento</th><th>Marca</th><th>Pedido</th><th>Parcela</th><th>Forma</th><th class="num">Valor</th><th>Situação</th><th>Pago em</th></tr></thead>
        <tbody>${lista.map((t) => { const dias = Math.floor((new Date(t.vencimento + 'T12:00:00') - hoje) / 86400000);
          return `<tr data-href="#/pedido/${t.pedido_id}">
          <td data-ordem="${t.vencimento.replace(/-/g, '')}"><b>${SM.data(t.vencimento)}</b><span class="sub ${t.dias_atraso > 0 ? 'texto-erro' : ''}">${t.situacao === 'pago' ? 'quitada'
            : t.dias_atraso > 0 ? `${t.dias_atraso} dia(s) de atraso` : dias === 0 ? 'vence hoje' : `em ${dias} dia(s)`}</span></td>
          <td>${SM.esc(t.fornecedor_nome)}</td><td>nº ${t.pedido_numero}</td><td>${t.parcela}/${t.total_parcelas}</td>
          <td>${SM.esc(SM.nomes.forma[t.forma] || t.forma)}</td><td class="num"><b>${SM.reais(t.valor)}</b></td>
          <td><span class="st ${t.situacao}">${SM.esc((SM.nomes.titulo[t.situacao] || [t.situacao])[0])}</span></td>
          <td>${t.pago_em ? SM.data(t.pago_em) : '<span class="suave">—</span>'}</td></tr>`; }).join('')}
        </tbody>
        <tfoot><tr><td colspan="5"><b>${lista.length} parcela(s)</b></td><td class="num"><b>${SM.reais(soma(lista))}</b></td><td colspan="2"></td></tr></tfoot></table></div>`
        : SM.vazio(aba === 'abertos' ? 'Nenhuma conta a pagar. Tudo em dia!' : 'Nada por aqui.')}`;
  }

  SM.$$('[data-ir]', tela).forEach((k) => k.addEventListener('click', () => SM.ir(k.dataset.ir)));
});
