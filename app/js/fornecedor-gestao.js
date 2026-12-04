/* =====================================================================
   GRUPO SERRA MODA — PORTAL DO FORNECEDOR: BALCÃO, FINANCEIRO, MARKETING, LOJA
   ===================================================================== */


/* =====================================================================
   BLOCO 01 — VENDA NO BALCÃO (registra e garante a venda presencial)
   ===================================================================== */
SM.rota('f/vender', async (tela) => {
  const f = SM.estado.fornecedor;
  const [produtos, afiliados] = await Promise.all([
    SM.q(SM.db.from('produtos').select('id,nome,referencia,preco,preco_promocional,produto_variacoes(id,cor,tamanho,estoque,ativo)')
      .eq('fornecedor_id', f.id).eq('ativo', true).order('nome')),
    SM.q(SM.db.rpc('listar_afiliados')),
  ]);
  const hoje = SM.agoraLocal().slice(0, 10);
  const limite = new Date(Date.now() - 60 * 86400000).toISOString().slice(0, 10);
  const linhas = [];
  let cliente = null, credito = null;

  tela.innerHTML = `${SM.cabecalho('Venda no balcão', 'Registre a venda feita na loja física. Cheque passa pela liberação do shopping; boleto só se passar do limite pré-aprovado do cliente.')}
    <div class="pdv">
      <div>
        <section class="cartao"><h2>1. Cliente</h2>
          <form id="f-cnpj" class="linha-flex"><input class="entrada" name="cnpj" placeholder="CNPJ do lojista" style="flex:1" inputmode="numeric">
            <button class="botao secundario">Buscar</button></form>
          <div id="cliente" class="mt"></div>
        </section>
        <section class="cartao"><h2>2. Produtos</h2>
          <div class="grade-campos">
            <div class="campo inteiro"><label>Produto</label><select id="s-prod"><option value="">Escolha…</option>
              ${produtos.map((p) => `<option value="${p.id}">${SM.esc(p.referencia || '')} — ${SM.esc(p.nome)}</option>`).join('')}</select></div>
            <div class="campo"><label>Cor / tamanho</label><select id="s-var"></select></div>
            <div class="campo"><label>Quantidade</label><input id="s-qtd" type="number" min="1" value="1"></div>
            <div class="campo"><label>Preço unitário (R$)</label>${SM.moeda.campo('s-preco', null)}</div>
          </div>
          <button class="botao secundario" id="add-linha" type="button">Adicionar item</button>
          <div id="linhas" class="mt"></div>
        </section>
      </div>
      <aside class="cartao resumo">
        <h2>3. Pagamento</h2>
        <div class="campo"><label>Forma</label>${SM.selectForma('forma', 'pix', f.id, 'id="forma"')}</div>
        <div class="campo"><label>Prazos (dias)</label><input id="prazos" value="0" placeholder="0 = à vista • 30/60/90"></div>
        <div class="linha-total forte"><span>Total</span><span id="total">R$ 0,00</span></div>
        <div id="alerta-credito" class="pequeno"></div>
        <div class="campo mt"><label>Data da venda</label><input id="data-venda" type="date" value="${hoje}" max="${hoje}" min="${limite}"></div>
        <label class="linha-flex mb" style="align-items:flex-start"><input type="checkbox" id="entregue" checked style="margin-top:.25rem">
          <span><b>Mercadoria entregue no balcão</b><br><span class="pequeno suave">Desmarque se a mercadoria ainda vai ser despachada.</span></span></label>
        <div class="campo"><label>Guia/afiliado que acompanhou o lojista</label><select id="guia">
          <option value="">Nenhum (lojista veio sozinho)</option>
          ${afiliados.map((a) => `<option value="${a.id}">${SM.esc(a.nome)} — ${Number(a.comissao_presencial_pct)}% presencial</option>`).join('')}</select>
          <span class="pequeno suave">Com guia presente, vale a comissão presencial dele. Cheque e boleto só com guia: ele responde pela inadimplência.</span></div>
        <div class="campo"><label>Observação</label><textarea id="obs" rows="2"></textarea></div>
        <button class="botao largo" id="registrar">Registrar venda</button>
        <p class="pequeno suave">A venda gera as parcelas automaticamente e aparece no app do lojista.</p>
      </aside>
    </div>`;

  const atualizarResumo = () => {
    const total = linhas.reduce((s, l) => s + l.quantidade * l.preco_unitario, 0);
    SM.$('#total').textContent = SM.reais(total);
    SM.$('#linhas').innerHTML = linhas.length ? `<table class="tabela"><tbody>${linhas.map((l, i) => `<tr><td>${SM.esc(l.rotulo)}</td>
      <td class="num">${l.quantidade} × ${SM.reais(l.preco_unitario)}</td><td class="num"><b>${SM.reais(l.quantidade * l.preco_unitario)}</b></td>
      <td><button class="link" data-rm="${i}">remover</button></td></tr>`).join('')}</tbody></table>` : '<p class="suave pequeno">Nenhum item ainda.</p>';
    SM.$$('[data-rm]', tela).forEach((b) => b.addEventListener('click', () => { linhas.splice(Number(b.dataset.rm), 1); atualizarResumo(); }));
    const aPrazo = SM.ehAPrazo(SM.$('#prazos').value);
    const fp = SM.formaInfo(SM.$('#forma').value);
    const foraDoLimite = !credito || credito.pendencia || cliente?.situacao !== 'aprovado' || credito.bloqueio_prazo
      || (aPrazo && Number(credito.disponivel) < total);
    const precisaAprovar = fp.garantia && (fp.aprovacao === 'sempre' || (fp.aprovacao === 'acima_limite' && foraDoLimite));
    const el = SM.$('#alerta-credito');
    const cc = cliente?.config || {};
    const semGuia = fp.garantia && !SM.$('#guia').value && !cliente?.temGuia;
    SM.$('#registrar').disabled = semGuia;
    SM.$('#entregue').disabled = precisaAprovar;
    if (precisaAprovar) SM.$('#entregue').checked = false;
    el.innerHTML = (semGuia ? `<span class="etiqueta erro">${SM.esc(fp.nome)} é venda com risco: só com guia. Escolha o guia que acompanhou o lojista ou use Pix, cartão ou dinheiro.</span><br>` : '')
      + `<span class="pequeno suave">${SM.explicaPrazos(SM.$('#prazos').value, total)}</span><br>`
      + (cc.bloqueado ? '<span class="etiqueta erro">Cliente bloqueado nas suas configurações</span><br>' : '')
      + (cc.so_a_vista && aPrazo ? '<span class="etiqueta erro">Cliente configurado para comprar só à vista</span><br>' : '')
      + (Number(cc.desconto_pct) > 0 ? `<span class="etiqueta ok">Desconto especial deste cliente: ${Number(cc.desconto_pct)}% (aplique no preço)</span><br>` : '')
      + (precisaAprovar ? `<span class="etiqueta alerta">🔒 ${SM.esc(fp.nome)}: a venda fica aguardando a liberação do shopping. Entregue a mercadoria só depois de liberada.</span><br>`
        : fp.garantia && fp.aprovacao === 'acima_limite' ? `<span class="etiqueta ok">${SM.esc(fp.nome)} dentro do limite: liberado na hora, com garantia do shopping</span><br>` : '')
      + (!credito || !aPrazo ? '' : credito.pendencia
      ? '<span class="etiqueta erro">Cliente com título em atraso — venda a prazo fica marcada para o shopping avaliar a garantia</span>'
      : Number(credito.disponivel) < total ? `<span class="etiqueta alerta">Acima do crédito disponível (${SM.reais(credito.disponivel)}) — fica marcada para avaliação</span>`
      : `<span class="etiqueta ok">Dentro do limite pré-aprovado (${SM.reais(credito.disponivel)} disponível)</span>`);
  };
  atualizarResumo();
  SM.$('#prazos').addEventListener('input', atualizarResumo);
  SM.$('#forma').addEventListener('change', atualizarResumo);
  SM.$('#guia').addEventListener('change', atualizarResumo);

  SM.$('#s-prod').addEventListener('change', (ev) => {
    const p = produtos.find((x) => x.id === ev.target.value);
    SM.$('#s-var').innerHTML = p ? p.produto_variacoes.filter((v) => v.ativo).sort((a, b) => a.cor.localeCompare(b.cor) || SM.ordemTamanho(a.tamanho) - SM.ordemTamanho(b.tamanho))
      .map((v) => `<option value="${v.id}">${SM.esc(v.cor)} • ${SM.esc(v.tamanho)}${v.estoque != null ? ` (${v.estoque})` : ''}</option>`).join('') : '';
    SM.$('#s-preco').value = p ? SM.moeda.formatar(p.preco_promocional ?? p.preco) : '';
  });
  SM.$('#add-linha').addEventListener('click', () => {
    const p = produtos.find((x) => x.id === SM.$('#s-prod').value);
    const v = p?.produto_variacoes.find((x) => x.id === SM.$('#s-var').value);
    const qtd = parseInt(SM.$('#s-qtd').value, 10), preco = SM.moeda.ler(SM.$('#s-preco').value);
    if (!p || !v || !(qtd > 0) || !(preco >= 0)) return SM.aviso('Escolha produto, cor/tamanho, quantidade e preço.', 'erro');
    linhas.push({ variacao_id: v.id, quantidade: qtd, preco_unitario: preco, rotulo: `${p.nome} — ${v.cor} ${v.tamanho}` });
    atualizarResumo();
  });

  const mostrarCliente = () => {
    SM.$('#cliente').innerHTML = cliente ? `<div class="linha-flex"><div class="avatar">${SM.foto(null, cliente.nome_fantasia)}</div>
      <div><b>${SM.esc(cliente.nome_fantasia)}</b><br><span class="pequeno suave">${SM.esc(cliente.cidade || '')}/${cliente.uf || ''} • ${cliente.situacao}</span></div></div>` : '';
  };
  SM.$('#f-cnpj').cnpj.addEventListener('input', (ev) => { ev.target.value = SM.mascaraCnpj(ev.target.value); });
  SM.$('#f-cnpj').addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const cnpj = ev.target.cnpj.value;
    try {
      const r = await SM.q(SM.db.rpc('buscar_lojista', { p_fornecedor: f.id, p_cnpj: cnpj }));
      if (r.length) { cliente = r[0]; }
      else {
        const nome = await SM.confirmar('Lojista novo', 'Este CNPJ ainda não está no sistema. Informe o nome da loja para pré-cadastrar.', { pedirTexto: true, botao: 'Pré-cadastrar' });
        if (nome === null) return;
        const novoId = await SM.q(SM.db.rpc('pre_cadastrar_lojista', { p_fornecedor: f.id, p_dados: { cnpj, nome_fantasia: nome || null } }));
        cliente = { id: novoId, nome_fantasia: nome || cnpj, situacao: 'pendente' };
      }
      credito = await SM.q(SM.db.rpc('resumo_credito', { p_lojista: cliente.id }));
      cliente.temGuia = await SM.q(SM.db.rpc('pode_comprar_com_risco', { p_lojista: cliente.id })).catch(() => false);
      cliente.config = await SM.q(SM.db.from('cliente_condicoes').select('*').eq('fornecedor_id', f.id).eq('lojista_id', cliente.id).maybeSingle()).catch(() => null);
      mostrarCliente(); atualizarResumo();
    } catch (e) { SM.erro(e); }
  });

  SM.$('#registrar').addEventListener('click', (ev) => SM.ocupado(ev.currentTarget, async () => {
    if (!cliente) return SM.aviso('Busque o cliente pelo CNPJ.', 'erro');
    if (!linhas.length) return SM.aviso('Adicione ao menos um item.', 'erro');
    try {
      const id = await SM.q(SM.db.rpc('registrar_venda_presencial', { p_fornecedor: f.id, p_lojista: cliente.id,
        p_itens: linhas.map(({ rotulo, ...l }) => l), p_forma: SM.$('#forma').value, p_prazos: SM.$('#prazos').value, p_observacao: SM.$('#obs').value || null,
        p_entregue: SM.$('#entregue').checked, p_data: SM.$('#data-venda').value || null, p_afiliado: SM.$('#guia').value || null }));
      const aprovar = (await SM.q(SM.db.from('pedidos').select('garantia_status').eq('id', id).single())).garantia_status === 'pendente';
      SM.aviso(aprovar ? 'Venda registrada! Agora aguarde a liberação do shopping antes de entregar a mercadoria.'
        : SM.$('#entregue').checked ? 'Venda registrada como entregue!' : 'Venda registrada! Agora é só despachar.', 'ok');
      SM.ir(`#/f/pedido/${id}`);
    } catch (e) { SM.erro(e); }
  }));
});


/* =====================================================================
   BLOCO 02 — FINANCEIRO (visão geral com gráficos, recebíveis, garantia,
   comissões e as condições de pagamento que a marca aceita)
   ===================================================================== */
SM.abasFinForn = [['geral', 'Visão geral'], ['receber', 'A receber'], ['vencidos', 'Em atraso'], ['recebidos', 'Recebidos'],
  ['garantia', 'Garantia'], ['fechamento', 'Fechamento'], ['condicoes', 'Condições de pagamento']];

SM.rota('f/financeiro', async (tela, _p, busca) => {
  const f = SM.estado.fornecedor;
  const aba = busca.get('f') === 'comissoes' ? 'fechamento' : (busca.get('f') || 'geral');
  const [titulos, comissoes, garantias, conds] = await Promise.all([
    SM.q(SM.db.from('v_titulos').select('*').eq('fornecedor_id', f.id).neq('situacao', 'cancelado').order('vencimento').limit(5000)),
    SM.q(SM.db.from('v_comissoes_shopping').select('*').eq('fornecedor_id', f.id).order('competencia', { ascending: false }).limit(12)),
    SM.q(SM.db.from('inadimplencias').select('*,titulos!inner(valor,vencimento,fornecedor_id,lojista_id,pedido_id,lojistas(nome_fantasia))')
      .eq('titulos.fornecedor_id', f.id).order('registrada_em', { ascending: false })),
    aba === 'condicoes' ? SM.q(SM.db.from('condicoes_pagamento').select('*,lojistas(nome_fantasia)').eq('fornecedor_id', f.id).order('criado_em')) : [],
  ]);

  const hoje = new Date(); hoje.setHours(0, 0, 0, 0);
  const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  const mes = iso(hoje), mesAnt = iso(new Date(hoje.getFullYear(), hoje.getMonth() - 1, 1));
  const soma = (l, k = 'valor') => l.reduce((s, t) => s + Number(t[k] || t.valor || 0), 0);
  const diasAte = (d) => Math.floor((new Date(d + 'T12:00:00') - hoje) / 86400000);
  const aReceber = titulos.filter((t) => t.situacao === 'aberto');
  const vencidos = titulos.filter((t) => ['vencido', 'inadimplente', 'coberto'].includes(t.situacao));
  const pagos = titulos.filter((t) => t.situacao === 'pago').sort((a, b) => String(b.pago_em).localeCompare(String(a.pago_em)));
  const em30 = aReceber.filter((t) => diasAte(t.vencimento) <= 30);
  const recMes = pagos.filter((t) => String(t.pago_em).startsWith(mes));
  const recAnt = pagos.filter((t) => String(t.pago_em).startsWith(mesAnt));
  const carteira = soma(aReceber) + soma(vencidos);
  const pctAtraso = carteira ? (soma(vencidos) / carteira) * 100 : 0;
  const coberto = garantias.filter((g) => g.status === 'coberta').reduce((s, g) => s + Number(g.valor_coberto || 0), 0);
  const prazoMedio = aReceber.length ? Math.round(aReceber.reduce((s, t) => s + Math.max(0, diasAte(t.vencimento)) * Number(t.valor), 0) / (soma(aReceber) || 1)) : 0;
  const comMes = comissoes.find((c) => c.competencia.startsWith(mes));
  const contagem = { receber: aReceber.length, vencidos: vencidos.length, recebidos: pagos.length, garantia: garantias.length };

  const cabeca = `${SM.cabecalho('Financeiro', 'Quanto entra, quando entra, quem está devendo e quanto custa vender pelo shopping.')}
    <div class="kpis">
      <div class="kpi escuro clicavel" data-ir="#/f/financeiro?f=receber"><small>A receber</small><b>${SM.compacto(soma(aReceber))}</b><span>${aReceber.length} parcelas • prazo ${prazoMedio}d</span></div>
      <div class="kpi"><small>Entra em 30 dias</small><b>${SM.compacto(soma(em30))}</b><span>${em30.length} parcelas</span></div>
      <div class="kpi ${vencidos.length ? 'erro' : 'ok'} clicavel" data-ir="#/f/financeiro?f=vencidos"><small>Em atraso</small><b>${SM.compacto(soma(vencidos))}</b><span>${pctAtraso.toFixed(1)}% da carteira</span></div>
      <div class="kpi"><small>Recebido no mês</small><b>${SM.compacto(soma(recMes, 'valor_pago'))}</b><span>${recMes.length} parcelas • mês passado ${SM.compacto(soma(recAnt, 'valor_pago'))}</span></div>
      <div class="kpi clicavel" data-ir="#/f/financeiro?f=fechamento"><small>Taxa do shopping</small><b>${SM.compacto(comMes?.comissao || 0)}</b><span>3% risco • 1,5% demais</span></div>
      <div class="kpi ok clicavel" data-ir="#/f/financeiro?f=garantia"><small>Coberto pela garantia</small><b>${SM.compacto(coberto)}</b><span>calotes pagos pelo shopping</span></div>
    </div>
    <div class="abas-tela">${SM.abasFinForn.map(([k, n]) => `<a class="${k === aba ? 'ativo' : ''}" href="#/f/financeiro?f=${k}">${n}${contagem[k] ? ` <span class="suave">${contagem[k]}</span>` : ''}</a>`).join('')}</div>`;

  /* ---------- Visão geral ---------- */
  if (aba === 'geral') {
    // Fluxo: 5 meses passados (recebido) + mês atual + 6 meses à frente (a receber)
    const fluxo = [];
    for (let i = -5; i <= 6; i++) {
      const m = iso(new Date(hoje.getFullYear(), hoje.getMonth() + i, 1));
      fluxo.push({ rotulo: SM.mesCurto(m), a: soma(pagos.filter((t) => String(t.pago_em).startsWith(m)), 'valor_pago'),
        b: soma(aReceber.filter((t) => t.vencimento.startsWith(m))) + (i === 0 ? soma(vencidos) : 0) });
    }
    // Próximas 8 semanas
    const semanas = Array.from({ length: 8 }, (_, i) => {
      const ini = new Date(hoje.getTime() + i * 7 * 86400000);
      const lista = aReceber.filter((t) => { const d = diasAte(t.vencimento); return d >= i * 7 && d < (i + 1) * 7; });
      return { rotulo: `${String(ini.getDate()).padStart(2, '0')}/${String(ini.getMonth() + 1).padStart(2, '0')}`, a: soma(lista) };
    });
    // Idade dos atrasos
    const faixas = [['1 a 15 dias', 1, 15, '#f2a600'], ['16 a 30 dias', 16, 30, '#f47230'], ['31 a 60 dias', 31, 60, '#d9480f'], ['mais de 60 dias', 61, 1e9, '#b0342a']];
    const aging = faixas.map(([nome, a, b, cor]) => ({ nome, cor, valor: soma(vencidos.filter((t) => t.dias_atraso >= a && t.dias_atraso <= b)), abrir: 'lista|atraso' }));
    // Devedores e formas
    const porCliente = {};
    [...aReceber, ...vencidos].forEach((t) => { const c = (porCliente[t.lojista_id] ||= { nome: t.lojista_nome, valor: 0, atraso: 0, id: t.lojista_id });
      c.valor += Number(t.valor); if (t.situacao !== 'aberto') c.atraso += Number(t.valor); });
    const devedores = Object.values(porCliente).sort((a, b) => b.valor - a.valor).slice(0, 7);
    const porForma = {}; [...aReceber, ...vencidos].forEach((t) => { const n = SM.nomes.forma[t.forma] || t.forma; porForma[n] = (porForma[n] || 0) + Number(t.valor); });
    const pagosNoPrazo = pagos.filter((t) => t.pago_em && t.pago_em.slice(0, 10) <= t.vencimento).length;
    const pontualidade = pagos.length ? (pagosNoPrazo / pagos.length) * 100 : 100;
    const proximos = aReceber.slice(0, 7);

    tela.innerHTML = `${cabeca}
      <div class="grade-painel">
        <div class="cartao c8"><h2>Fluxo de caixa <span class="espaco"></span><span class="info-h">recebido nos últimos meses e a receber nos próximos</span></h2><div id="g-fluxo"></div></div>
        <div class="cartao c4"><h2>Saúde da carteira</h2>
          ${SM.g.empilhada([{ nome: 'Em dia', valor: soma(aReceber), cor: '#00a888' }, { nome: 'Em atraso', valor: soma(vencidos), cor: '#b0342a' }])}
          <div class="kpis" style="grid-template-columns:1fr 1fr;margin:.8rem 0 0">
            <div class="kpi ${pontualidade >= 90 ? 'ok' : 'alerta'}"><small>Pagam em dia</small><b>${pontualidade.toFixed(0)}%</b><span>das parcelas quitadas</span></div>
            <div class="kpi"><small>Clientes devendo</small><b>${Object.keys(porCliente).length}</b><span>${Object.values(porCliente).filter((c) => c.atraso).length} com atraso</span></div></div>
          <p class="nota">Vendas com garantia do shopping: se o lojista não pagar, você aciona a garantia e o shopping analisa a cobertura.</p></div>
        <div class="cartao c6"><h2>Entradas das próximas 8 semanas</h2><div id="g-semanas"></div></div>
        <div class="cartao c6"><h2>Atrasos por idade <span class="espaco"></span><a class="ver" href="#/f/financeiro?f=vencidos">ver parcelas</a></h2>
          ${soma(vencidos) ? SM.g.barrasH(aging) : '<p class="suave">Nenhuma parcela em atraso. Excelente!</p>'}
          <p class="nota">Quanto mais velho o atraso, mais difícil de receber. Aja nas faixas vermelhas primeiro.</p></div>
        <div class="cartao c4"><h2>A receber por forma</h2>${SM.g.rosca(Object.entries(porForma).map(([nome, valor]) => ({ nome, valor })), { rotulo: 'a receber' })}</div>
        <div class="cartao c4"><h2>Quem mais deve a você</h2>
          ${SM.g.barrasH(devedores.map((c) => ({ nome: c.nome, valor: c.valor, abrir: 'cliente|' + c.id, cor: c.atraso ? '#b0342a' : SM.g.cores[1] })))}
          <div class="legenda-n" style="margin-top:.5rem"><span><i style="background:${SM.g.cores[1]}"></i>em dia</span><span><i style="background:#b0342a"></i>com atraso</span></div></div>
        <div class="cartao c4"><h2>Próximos recebimentos <span class="espaco"></span><a class="ver" href="#/f/financeiro?f=receber">todos</a></h2>
          ${proximos.length ? `<table class="tabela compacta"><tbody>${proximos.map((t) => { const d = diasAte(t.vencimento);
            return `<tr ${SM.ab('titulo', t.id)}><td><b>${SM.data(t.vencimento)}</b><span class="sub">${d === 0 ? 'hoje' : `em ${d} dia(s)`}</span></td>
              <td><span class="corta">${SM.esc(t.lojista_nome)}</span><span class="sub">nº ${t.pedido_numero} • ${t.parcela}/${t.total_parcelas}</span></td><td class="num"><b>${SM.compacto(t.valor)}</b></td></tr>`; }).join('')}</tbody></table>`
            : '<p class="suave">Nada a receber.</p>'}</div>
      </div>`;
    const desenhar = () => {
      SM.g.barras(SM.$('#g-fluxo'), fluxo, { series: ['Recebido', 'A receber'] });
      SM.g.barras(SM.$('#g-semanas'), semanas, { altura: 190 });
    };
    desenhar(); SM.g.aoRedimensionar(desenhar);
  }

  /* ---------- Garantia ---------- */
  else if (aba === 'garantia') {
    const nomesGar = { em_analise: ['Em análise', 'novo'], coberta: ['Coberta', 'entregue'], recusada: ['Recusada', 'cancelado'], recuperada: ['Recuperada', 'confirmado'] };
    tela.innerHTML = `${cabeca}
      ${garantias.length ? `<div class="cartao tabela-premium rolagem"><table class="tabela compacta clicavel">
        <thead><tr><th>Acionada em</th><th>Cliente</th><th>Vencimento</th><th class="num">Valor</th><th class="num">Coberto</th><th>Situação</th><th>Decisão do shopping</th></tr></thead>
        <tbody>${garantias.map((g) => `<tr ${SM.ab('titulo', g.titulo_id)}><td data-ordem="${g.registrada_em}">${SM.data(g.registrada_em)}</td>
          <td><b>${SM.esc(g.titulos.lojistas?.nome_fantasia)}</b></td><td>${SM.data(g.titulos.vencimento)}</td><td class="num">${SM.reais(g.titulos.valor)}</td>
          <td class="num">${g.valor_coberto ? `<b>${SM.reais(g.valor_coberto)}</b>` : '<span class="suave">—</span>'}</td>
          <td><span class="st ${nomesGar[g.status][1]}">${nomesGar[g.status][0]}</span></td><td class="pequeno suave">${SM.esc(g.decisao || '—')}</td></tr>`).join('')}</tbody></table></div>`
        : SM.vazio('Nenhum acionamento de garantia. Ótimo sinal!')}
      <p class="nota">Para acionar: abra a parcela vencida (aba Em atraso) e clique em <b>Garantia</b>. O lojista fica bloqueado para compras a prazo em todo o shopping até regularizar.</p>`;
  }

  /* ---------- Comissões ---------- */
  /* ---------- Fechamento com o shopping (aluguel + taxa por forma + guias − garantias) ---------- */
  else if (aba === 'fechamento') {
    const ini = (m) => `${m}-01`;
    const [apAnt, apAtual, historico] = await Promise.all([
      SM.q(SM.db.rpc('apuracao_mes', { p_mes: ini(mesAnt), p_fornecedor: f.id })),
      SM.q(SM.db.rpc('apuracao_mes', { p_mes: ini(mes), p_fornecedor: f.id })),
      SM.q(SM.db.from('fechamentos').select('*').eq('fornecedor_id', f.id).order('competencia', { ascending: false }).limit(24)),
    ]);
    const n = (v) => Number(v) || 0;
    const conta = (a, m, parcial) => {
      if (!a) return '<p class="suave">Sem dados.</p>';
      const total = a.status ? n(a.total_fechado) : n(a.total);
      const sit = a.status === 'pago' ? '<span class="st pago">Pago</span>' : a.status ? '<span class="st pendente">Cobrado</span>' : parcial ? '<span class="st novo">Parcial</span>' : '<span class="st novo">A fechar</span>';
      return `<div class="linha-flex"><h2 style="margin:0">${SM.mesCurto(m)}</h2><span class="espaco"></span>${sit}</div>
        ${SM.linhaInfo('Aluguel', SM.reais(a.aluguel))}
        ${SM.linhaInfo(`Taxa 3% • cheque/boleto (${SM.compacto(a.vendas_risco)})`, SM.reais(n(a.vendas_risco) * 0.03))}
        ${SM.linhaInfo(`Taxa 1,5% • demais formas (${SM.compacto(a.vendas_outras)})`, SM.reais(n(a.comissao_shopping) - n(a.vendas_risco) * 0.03))}
        ${SM.linhaInfo('Comissão dos guias (paga pelo shopping)', SM.reais(a.comissao_guias))}
        ${n(a.garantias) ? SM.linhaInfo('(−) Calotes que o shopping cobriu', `<span class="texto-ok">− ${SM.reais(a.garantias)}</span>`) : ''}
        <div class="linha-total" style="font-size:1.08rem;border-top:1px solid var(--linha);padding-top:.6rem;margin-top:.4rem"><b>${parcial ? 'Até agora' : 'Total a repassar'}</b><b>${SM.reais(total)}</b></div>
        ${a.pago_em ? `<p class="nota">Pago em ${SM.data(a.pago_em)}.</p>` : ''}`;
    };
    tela.innerHTML = `${cabeca}
      <div class="grade-painel topo-alinhado">
        <div class="cartao c4">${conta(apAnt[0], mesAnt, false)}</div>
        <div class="cartao c4">${conta(apAtual[0], mes, true)}</div>
        <div class="cartao c4"><h2>Como é o acerto</h2>
          <div class="explica-com">
            <div><span class="passo-n">1</span><span><b>Aluguel</b> fixo do mês.</span></div>
            <div><span class="passo-n">2</span><span><b>Taxa do shopping:</b> 3% nas vendas em cheque e boleto e 1,5% em Pix, cartão, dinheiro e demais.</span></div>
            <div><span class="passo-n">3</span><span><b>Guias:</b> o shopping paga o guia na visita e você repassa no fechamento.</span></div>
            <div><span class="passo-n">4</span><span><b>Calotes</b> cobertos pelo shopping já vêm abatidos.</span></div>
          </div></div>
        <div class="cartao c12"><h2>Vendas e taxa do shopping por mês</h2><div id="g-com"></div></div>
      </div>
      <div class="cartao tabela-premium rolagem mt"><h2>Fechamentos anteriores</h2><table class="tabela compacta"><thead><tr><th>Mês</th><th class="num">Aluguel</th><th class="num">Taxa shopping</th><th class="num">Guias</th><th class="num">(−) Garantias</th><th class="num">Total</th><th>Situação</th></tr></thead><tbody>
        ${historico.map((h) => `<tr><td data-ordem="${h.competencia}"><b>${SM.mesCurto(h.competencia.slice(0, 7))}</b></td><td class="num">${SM.reais(h.aluguel)}</td><td class="num">${SM.reais(h.comissao_shopping)}</td>
          <td class="num">${SM.reais(h.comissao_guias)}</td><td class="num">${n(h.garantias) ? `− ${SM.reais(h.garantias)}` : '—'}</td><td class="num"><b>${SM.reais(h.total)}</b></td>
          <td>${h.status === 'pago' ? `<span class="st pago">Pago</span><span class="sub">${SM.data(h.pago_em)}</span>` : '<span class="st pendente">Cobrado</span>'}</td></tr>`).join('')
          || '<tr><td colspan="7" class="vazio">O shopping ainda não fechou nenhum mês com você.</td></tr>'}
      </tbody></table></div>`;
    const ord = comissoes.slice().reverse();
    const desenhar = () => SM.g.barras(SM.$('#g-com'), ord.map((c) => ({ rotulo: SM.mesCurto(c.competencia.slice(0, 7)), a: Number(c.vendas) - Number(c.comissao), b: Number(c.comissao) })),
      { series: ['Fica com você', 'Taxa do shopping'], altura: 200 });
    desenhar(); SM.g.aoRedimensionar(desenhar);
  }

  /* ---------- Condições de pagamento: formas, parcelas e taxa do shopping ---------- */
  else if (aba === 'condicoes') {
    const taxa = (cod) => { const fp = SM.formaInfo(cod); return Number(fp.comissao_pct ?? (fp.garantia ? 3 : 1.5)); };
    const fmtPct = (n) => `${n.toLocaleString('pt-BR')}%`;
    const curto = (pz) => { const d = SM.diasPrazos(pz); return !d.length || (d.length === 1 && d[0] === 0) ? 'À vista' : `${d.length}x • ${d.join(', ')} dias`; };
    tela.innerHTML = `${cabeca}
      <div class="grade-painel topo-alinhado">
      <form id="f-cond" class="cartao c4"><h2>Nova condição de pagamento</h2>
        <div class="campo"><label>Forma</label>${SM.selectForma('forma', 'boleto', f.id)}</div>
        <div class="campo"><label>Parcelas</label><div class="seletor-situacao" id="n-parc">${[1, 2, 3, 4, 5, 6].map((n) =>
          `<label><input type="radio" name="n" value="${n}" ${n === 3 ? 'checked' : ''}><span>${n === 1 ? '1x' : `${n}x`}</span></label>`).join('')}</div></div>
        <div class="grade-campos">
          <div class="campo"><label>1ª parcela em (dias)</label><input name="primeira" type="number" min="0" max="180" value="30"><span class="pequeno suave">0 = à vista</span></div>
          <div class="campo"><label>Depois, a cada (dias)</label><input name="intervalo" type="number" min="1" max="90" value="30"></div>
        </div>
        <div class="campo"><label>Vencimentos (pode ajustar)</label><input name="prazos" value="30/60/90"><span class="pequeno suave">Dias depois da confirmação, separados por barra.</span></div>
        <div class="previa-prazos" id="previa-prazos"></div>
        <div class="campo"><label>Descrição para o lojista (opcional)</label><input name="descricao" placeholder="Ex.: sujeito ao limite de crédito"></div>
        <div class="campo"><label>Só para um cliente? (CNPJ, opcional)</label><input name="cnpj" placeholder="Deixe vazio para valer para todos"></div>
        <button class="botao largo">Adicionar condição</button>
      </form>
      <div class="c8 coluna-cartoes">
        <div class="cartao tabela-premium rolagem"><h2>Condições que você aceita</h2><table class="tabela compacta">
          <thead><tr><th>Condição</th><th>Como fica</th><th class="num">Taxa shopping</th><th>Para quem</th><th>Situação</th><th class="sem-ordem"></th></tr></thead><tbody>
          ${conds.map((c) => { const fp = SM.formaInfo(c.forma); return `<tr><td><b>${SM.esc(SM.textoCondicao(c.forma, c.prazos))}</b>${c.descricao ? `<span class="sub">${SM.esc(c.descricao)}</span>` : ''}</td>
            <td class="pequeno">${SM.esc(curto(c.prazos))}${fp.garantia ? '<span class="sub texto-erro">com risco: só com guia</span>' : ''}</td>
            <td class="num">${fmtPct(taxa(c.forma))}</td>
            <td>${c.lojista_id ? `<span class="etiqueta ok">${SM.esc(c.lojistas?.nome_fantasia || 'cliente')}</span>` : '<span class="suave">todos</span>'}</td>
            <td><span class="st ${c.ativo ? 'entregue' : ''}">${c.ativo ? 'Ativa' : 'Pausada'}</span></td>
            <td class="acoes"><button class="botao secundario pequeno" data-cond="${c.id}" data-ativo="${c.ativo}">${c.ativo ? 'Pausar' : 'Ativar'}</button></td></tr>`; }).join('')}
          </tbody></table></div>
        <div class="cartao"><h2>Como funciona</h2>
          <div class="explica-com">
            <div><span class="passo-n">1</span><span><b>Parcelas:</b> "30/60/90" divide o pedido em <b>3 parcelas iguais</b>, que vencem 30, 60 e 90 dias depois que você confirma o pedido. Elas aparecem sozinhas no seu Financeiro e no do lojista.</span></div>
            <div><span class="passo-n">2</span><span><b>Taxa do shopping:</b> ${fmtPct(3)} em cheque e boleto (vendas com risco) e ${fmtPct(1.5)} em Pix, cartão, dinheiro e demais formas. É cobrada no fechamento do mês.</span></div>
            <div><span class="passo-n">3</span><span><b>Cheque e boleto só com guia:</b> se o lojista não pagar, o shopping cobre você e desconta do guia. Sem guia, essas formas não aparecem para o lojista.</span></div>
          </div></div>
      </div></div>`;
    const fm = SM.$('#f-cond');
    const montar = () => {
      const n = Number(fm.n.value), p1 = Math.max(0, Number(fm.primeira.value) || 0), iv = Math.max(1, Number(fm.intervalo.value) || 30);
      fm.prazos.value = n === 1 ? String(p1) : Array.from({ length: n }, (_, i) => p1 + i * iv).join('/');
      previa();
    };
    const previa = () => {
      const fp = SM.formaInfo(fm.forma.value);
      SM.$('#previa-prazos').innerHTML = `<b>${SM.esc(SM.textoCondicao(fm.forma.value, fm.prazos.value))}</b><br>
        Exemplo: pedido de R$ 3.000,00 → ${SM.esc(SM.explicaPrazos(fm.prazos.value, 3000))}<br>
        <span class="suave">Taxa do shopping nesta forma: ${fmtPct(taxa(fm.forma.value))}${fp.garantia ? ' • venda com risco: só para lojistas com guia' : ''}</span>`;
    };
    ['n', 'primeira', 'intervalo'].forEach((k) => fm.querySelectorAll(`[name=${k}]`).forEach((i) => i.addEventListener('input', montar)));
    fm.addEventListener('change', (ev) => { if (ev.target.name === 'n') montar(); else previa(); });
    fm.prazos.addEventListener('input', previa);
    montar();
    SM.$$('[data-cond]', tela).forEach((b) => b.addEventListener('click', async () => {
      try { await SM.q(SM.db.from('condicoes_pagamento').update({ ativo: b.dataset.ativo !== 'true' }).eq('id', b.dataset.cond)); SM.mostrarTela(); }
      catch (e) { SM.erro(e); }
    }));
    fm.addEventListener('submit', (ev) => {
      ev.preventDefault();
      const d = Object.fromEntries(new FormData(fm));
      const prazos = SM.diasPrazos(d.prazos).join('/') || '0';
      SM.ocupado(SM.$('button:not([type])', fm), async () => {
        try {
          let lojista = null;
          if (d.cnpj.trim()) {
            const r = await SM.q(SM.db.rpc('buscar_lojista', { p_fornecedor: f.id, p_cnpj: d.cnpj }));
            if (!r.length) throw new Error('CNPJ não encontrado. O lojista precisa estar cadastrado.');
            lojista = r[0].id;
          }
          await SM.q(SM.db.from('condicoes_pagamento').insert({ fornecedor_id: f.id, lojista_id: lojista, forma: d.forma, prazos, descricao: d.descricao || null }));
          SM.aviso('Condição adicionada!', 'ok'); SM.mostrarTela();
        } catch (e) { SM.erro(e); }
      });
    });
  }

  /* ---------- Listas de parcelas ---------- */
  else {
    const lista = { receber: aReceber, vencidos, recebidos: pagos.slice(0, 300) }[aba] || aReceber;
    tela.innerHTML = `${cabeca}
      ${lista.length ? `<div class="cartao tabela-premium rolagem"><table class="tabela compacta clicavel">
        <thead><tr><th>Vencimento</th><th>Cliente</th><th>Pedido</th><th>Parcela</th><th>Forma</th><th class="num">Valor</th><th>Situação</th>${aba === 'recebidos' ? '<th>Recebido em</th>' : '<th class="sem-ordem"></th>'}</tr></thead>
        <tbody>${lista.map((t) => { const d = diasAte(t.vencimento);
          return `<tr ${SM.ab('titulo', t.id)}>
          <td data-ordem="${t.vencimento.replace(/-/g, '')}"><b>${SM.data(t.vencimento)}</b><span class="sub ${t.dias_atraso > 0 ? 'texto-erro' : ''}">${t.situacao === 'pago' ? 'quitada'
            : t.dias_atraso > 0 ? `${t.dias_atraso} dia(s) de atraso` : d === 0 ? 'vence hoje' : `em ${d} dia(s)`}</span></td>
          <td><a href="#" ${SM.ab('cliente', t.lojista_id)}><b>${SM.esc(t.lojista_nome)}</b></a></td><td><a href="#" ${SM.ab('pedido', t.pedido_id)}>nº ${t.pedido_numero}</a></td>
          <td>${t.parcela}/${t.total_parcelas}</td><td>${SM.esc(SM.nomes.forma[t.forma] || t.forma)}</td><td class="num"><b>${SM.reais(t.valor)}</b></td>
          <td><span class="st ${t.situacao}">${SM.esc((SM.nomes.titulo[t.situacao] || [t.situacao])[0])}</span></td>
          ${aba === 'recebidos' ? `<td>${SM.data(t.pago_em)}</td>` : `<td class="acoes"><button class="botao secundario pequeno" data-baixa="${t.id}">Dar baixa</button>${SM.botaoGarantia(t)}</td>`}</tr>`; }).join('')}
        </tbody>
        <tfoot><tr><td colspan="5"><b>${lista.length} parcela(s)</b></td><td class="num"><b>${SM.reais(soma(lista))}</b></td><td colspan="2"></td></tr></tfoot></table></div>
        <p class="nota">Clique na parcela para ajustar vencimento ou valor, dar baixa ou estornar.</p>`
        : SM.vazio(aba === 'vencidos' ? 'Nenhuma parcela em atraso. Excelente!' : 'Nada por aqui.')}`;
  }

  SM.ligarAcoesTitulos(tela);
  SM.$$('[data-ir]', tela).forEach((k) => k.addEventListener('click', () => SM.ir(k.dataset.ir)));
});

/* =====================================================================
   BLOCO 03 — MARKETING (impulsionar produtos e campanhas com arte)
   Toda campanha criada ou com a arte alterada passa pela aprovação do
   shopping antes de aparecer para os lojistas.
   ===================================================================== */
SM.aprovacaoPromo = { pendente: ['Aguardando o shopping', 'novo'], aprovada: ['Aprovada', 'entregue'], recusada: ['Recusada', 'cancelado'] };

SM.rota('f/marketing', async (tela) => {
  const f = SM.estado.fornecedor;
  const [anuncios, produtos, promos] = await Promise.all([
    SM.q(SM.db.from('impulsionamentos').select('*,produtos(nome,referencia,produto_fotos(url,ordem))').eq('fornecedor_id', f.id).order('criado_em', { ascending: false })),
    SM.q(SM.db.from('produtos').select('id,nome,referencia').eq('fornecedor_id', f.id).eq('ativo', true).order('nome')),
    SM.q(SM.db.from('promocoes').select('*,promocao_produtos(produto_id)').eq('fornecedor_id', f.id).order('criado_em', { ascending: false })),
  ]);
  const st = { pendente: ['Aguardando aprovação', 'novo'], ativo: ['No ar', 'entregue'], recusado: ['Recusado', 'cancelado'], encerrado: ['Encerrado', ''] };
  const impTot = anuncios.reduce((s, a) => s + a.impressoes, 0), cliTot = anuncios.reduce((s, a) => s + a.cliques, 0);
  const noAr = promos.filter((p) => p.aprovacao === 'aprovada' && SM.situacaoPromo(p)[0] === 'No ar').length;
  const esperando = promos.filter((p) => p.aprovacao === 'pendente').length;

  tela.innerHTML = `${SM.cabecalho('Marketing', 'Campanhas com arte própria e produtos em destaque para lojistas do Brasil inteiro.',
    '<button class="botao" id="nova-campanha">＋ Nova campanha</button>')}
    <div class="kpis">
      <div class="kpi escuro"><small>Visualizações</small><b>${impTot.toLocaleString('pt-BR')}</b><span>dos produtos impulsionados</span></div>
      <div class="kpi"><small>Cliques</small><b>${cliTot.toLocaleString('pt-BR')}</b><span>taxa de clique ${impTot ? ((cliTot / impTot) * 100).toFixed(1) : 0}%</span></div>
      <div class="kpi"><small>Anúncios no ar</small><b>${anuncios.filter((a) => a.status === 'ativo').length}</b><span>${anuncios.length} no total</span></div>
      <div class="kpi ok"><small>Campanhas no ar</small><b>${noAr}</b><span>na tela inicial dos lojistas</span></div>
      <div class="kpi ${esperando ? 'alerta' : ''}"><small>Aguardando o shopping</small><b>${esperando}</b><span>aprovação de campanha</span></div>
    </div>
    <div class="grade-painel topo-alinhado">
      <div class="cartao c8"><h2>Minhas campanhas <span class="espaco"></span><span class="info-h">clique para editar</span></h2>
        ${promos.length ? `<div class="grade-campanhas">${promos.map((p) => { const [n, c] = SM.situacaoPromo(p); const [an, ac] = SM.aprovacaoPromo[p.aprovacao] || SM.aprovacaoPromo.aprovada;
          return `<div class="campanha" ${SM.ab('promocao', p.id)}><div class="arte-quadro">${SM.artePromo(p, f.nome_fantasia)}</div>
            <div class="campanha-info"><b>${SM.esc(p.titulo)}</b><span class="sub">${SM.data(p.inicio)} a ${p.fim ? SM.data(p.fim) : 'sem fim'} • ${p.promocao_produtos.length} produto(s)</span>
              <div class="linha-flex" style="gap:.6rem;margin-top:.25rem"><span class="st ${ac}">${an}</span>${p.aprovacao === 'aprovada' ? `<span class="st ${c === 'ok' ? 'enviado' : ''}">${n}</span>` : ''}</div>
              ${p.aprovacao === 'recusada' && p.motivo_recusa ? `<span class="sub texto-erro">Motivo: ${SM.esc(p.motivo_recusa)}</span>` : ''}</div></div>`; }).join('')}</div>`
          : SM.vazio('Nenhuma campanha ainda. Crie a primeira com foto e chamada: ela aparece no topo da tela inicial dos lojistas.')}
      </div>
      <form id="f-imp" class="cartao c4"><h2>Impulsionar um produto</h2>
        <p class="nota" style="margin-top:0">O produto aparece em "Em destaque" na tela inicial de todos os lojistas.</p>
        <div class="campo"><label>Produto</label><select name="produto_id" required>${produtos.map((p) => `<option value="${p.id}">${SM.esc(p.referencia || '')} — ${SM.esc(p.nome)}</option>`).join('')}</select></div>
        <div class="grade-campos">
          <div class="campo"><label>Dias</label><input name="dias" type="number" min="1" max="60" value="7"></div>
          <div class="campo"><label>Por dia (R$)</label>${SM.moeda.campo('valor', 20)}</div>
        </div>
        <div class="margem-box pequeno" id="estimativa"></div>
        <button class="botao largo">Solicitar impulsionamento</button>
      </form>
      <div class="cartao c12"><h2>Produtos impulsionados</h2>
        ${anuncios.length ? `<div class="rolagem"><table class="tabela compacta"><thead><tr><th>Produto</th><th>Período</th><th class="num">Investimento</th>
          <th class="num">Visualizações</th><th class="num">Cliques</th><th class="num">Taxa</th><th class="num">Custo por clique</th><th>Situação</th></tr></thead><tbody>${anuncios.map((a) => {
            const dias = Math.round((new Date(a.fim) - new Date(a.inicio)) / 86400000) + 1; const total = dias * a.valor_diario;
            return `<tr><td><div class="celula-nome"><div class="mini-foto">${SM.foto(SM.primeiraFoto(a.produtos?.produto_fotos), a.produtos?.nome)}</div>
              <div><b>${SM.esc(a.produtos?.nome)}</b><span class="sub">${SM.esc(a.produtos?.referencia || '')}</span></div></div></td>
            <td>${SM.data(a.inicio)} a ${SM.data(a.fim)}</td><td class="num">${SM.reais(total)}</td>
            <td class="num">${a.impressoes.toLocaleString('pt-BR')}</td><td class="num">${a.cliques.toLocaleString('pt-BR')}</td>
            <td class="num">${a.impressoes ? ((a.cliques / a.impressoes) * 100).toFixed(1) + '%' : '—'}</td>
            <td class="num">${a.cliques ? SM.reais(total / a.cliques) : '—'}</td><td><span class="st ${st[a.status][1]}">${st[a.status][0]}</span></td></tr>`; }).join('')}
          </tbody></table></div>` : '<p class="suave">Nenhum produto impulsionado ainda.</p>'}
      </div>
    </div>`;

  SM.$('#nova-campanha').addEventListener('click', () => SM.abrir('promocao', 'nova'));
  const fi = SM.$('#f-imp');
  const estimar = () => {
    const dias = Number(fi.dias.value) || 0, v = SM.moeda.ler(fi.valor.value) || 0;
    SM.$('#estimativa').innerHTML = `Total <b>${SM.reais(dias * v)}</b> • cerca de <b>${Math.round(dias * v * 9).toLocaleString('pt-BR')}</b> visualizações
      e <b>${Math.round(dias * v * 0.65)}</b> cliques de lojistas.`;
  };
  fi.addEventListener('input', estimar); estimar();
  fi.addEventListener('submit', (ev) => {
    ev.preventDefault();
    const dias = Number(fi.dias.value);
    SM.ocupado(SM.$('button', fi), async () => {
      try {
        await SM.q(SM.db.from('impulsionamentos').insert({ fornecedor_id: f.id, produto_id: fi.produto_id.value,
          inicio: new Date().toISOString().slice(0, 10), fim: new Date(Date.now() + (dias - 1) * 86400000).toISOString().slice(0, 10),
          valor_diario: SM.moeda.ler(fi.valor.value) || 0, status: 'pendente' }));
        SM.aviso('Solicitação enviada! O shopping aprova em instantes.', 'ok'); SM.mostrarTela();
      } catch (e) { SM.erro(e); }
    });
  });
});


/* =====================================================================
   BLOCO 03B — CRIAR / EDITAR CAMPANHA (abre na gaveta de detalhes)
   Arte do card: foto, título, subtítulo, selo de desconto, chamada e cores,
   com prévia ao vivo igual à que o lojista vê.
   ===================================================================== */
SM.situacaoPromo = (p) => {
  const agora = new Date();
  if (!p.ativo) return ['Pausada', ''];
  if (p.fim && new Date(p.fim) < agora) return ['Encerrada', ''];
  if (new Date(p.inicio) > agora) return ['Agendada', 'info'];
  return ['No ar', 'ok'];
};
SM.coresArte = [['#0b0a0b', '#ffffff'], ['#d61a84', '#ffffff'], ['#4a0f2e', '#ffffff'], ['#1f3a5f', '#ffffff'], ['#23693f', '#ffffff'], ['#f4ede6', '#1a1416'], ['#f2a600', '#1a1416']];

SM.detalhes.promocao = async (id) => {
  const f = SM.estado.fornecedor;
  const nova = id === 'nova';
  const dia = (d) => (d ? String(d).slice(0, 10) : '');
  const [pr, produtos] = await Promise.all([
    nova ? { titulo: '', subtitulo: '', chamada: 'Ver ofertas', descricao: '', desconto_pct: 15, cor_fundo: '#0b0a0b', cor_texto: '#ffffff', banner_url: null,
      inicio: new Date().toISOString(), fim: new Date(Date.now() + 14 * 86400000).toISOString(), ativo: true, aprovacao: 'pendente', promocao_produtos: [] }
      : SM.q(SM.db.from('promocoes').select('*,promocao_produtos(produto_id)').eq('id', id).single()),
    SM.q(SM.db.from('produtos').select('id,nome,referencia,preco,preco_promocional').eq('fornecedor_id', f.id).eq('ativo', true).order('nome')),
  ]);
  const marcados = new Set(pr.promocao_produtos.map((x) => x.produto_id));
  const itens = !nova && marcados.size ? await SM.q(SM.db.from('pedido_itens').select('quantidade,total,produto_id,pedidos!inner(status,criado_em,fornecedor_id)')
    .in('produto_id', [...marcados]).eq('pedidos.fornecedor_id', f.id).in('pedidos.status', SM.validos).gte('pedidos.criado_em', pr.inicio).limit(3000)) : [];
  const [sit] = SM.situacaoPromo(pr);
  const [an, ac] = SM.aprovacaoPromo[pr.aprovacao] || SM.aprovacaoPromo.aprovada;

  const html = `
    ${nova ? '' : `<div class="linha-flex mb" style="gap:.8rem"><span class="st ${ac}">${an}</span>${pr.aprovacao === 'aprovada' ? `<span class="st">${sit}</span>` : ''}</div>
    ${pr.aprovacao === 'recusada' ? `<div class="faixa erro mb" style="border-radius:12px">O shopping recusou: ${SM.esc(pr.motivo_recusa || 'sem motivo informado')}. Ajuste e salve para reenviar.</div>` : ''}
    <div class="kpis" style="grid-template-columns:repeat(3,1fr)">
      <div class="kpi"><small>Peças vendidas</small><b>${itens.reduce((s, i) => s + i.quantidade, 0)}</b><span>desde ${SM.data(pr.inicio)}</span></div>
      <div class="kpi"><small>Faturado</small><b>${SM.compacto(itens.reduce((s, i) => s + Number(i.total), 0))}</b><span>nos produtos da campanha</span></div>
      <div class="kpi"><small>Produtos</small><b>${marcados.size}</b><span>na campanha</span></div></div>`}
    <div class="arte-quadro mb" id="previa">${SM.artePromo(pr, f.nome_fantasia)}</div>
    <p class="nota" style="margin-top:-.4rem">Prévia de como aparece no topo da tela inicial dos lojistas. ${nova || pr.aprovacao !== 'pendente' ? 'Ao salvar, a arte vai para a aprovação do shopping.' : 'Já está com o shopping para aprovação.'}</p>
    <form class="cartao destaque-borda" id="f-ed-promo"><h3>${nova ? 'Nova campanha' : 'Editar campanha'}</h3>
      <div class="grade-campos">
        <div class="campo inteiro"><label>Foto da arte</label>
          <div class="linha-flex"><label class="botao secundario pequeno">${pr.banner_url ? 'Trocar foto' : 'Escolher foto'}<input type="file" accept="image/*" hidden name="foto"></label>
            <button type="button" class="botao secundario pequeno" id="tirar-foto" ${pr.banner_url ? '' : 'hidden'}>Tirar foto</button>
            <span class="pequeno suave">Fica do lado direito. Use foto horizontal, de modelo ou produto.</span></div></div>
        <div class="campo inteiro"><label>Título</label><input name="titulo" required maxlength="40" value="${SM.esc(pr.titulo)}" placeholder="Ex.: Inverno 2027"></div>
        <div class="campo inteiro"><label>Subtítulo</label><input name="subtitulo" maxlength="70" value="${SM.esc(pr.subtitulo || '')}" placeholder="Ex.: Tricôs com preço de fábrica"></div>
        <div class="campo"><label>Selo de desconto (%)</label><input name="desconto" type="number" min="0" max="90" step="0.5" value="${Number(pr.desconto_pct || 0)}"></div>
        <div class="campo"><label>Texto do botão</label><input name="chamada" maxlength="24" value="${SM.esc(pr.chamada || 'Ver ofertas')}"></div>
        <div class="campo inteiro"><label>Cores</label><div class="paleta-arte">${SM.coresArte.map(([fu, tx]) =>
          `<button type="button" data-fundo="${fu}" data-texto="${tx}" style="background:${fu};color:${tx}" class="${fu === pr.cor_fundo ? 'ativo' : ''}">Aa</button>`).join('')}
          <label class="pequeno suave">outra <input type="color" name="cor_fundo" value="${SM.esc(pr.cor_fundo || '#0b0a0b')}"></label>
          <label class="pequeno suave">texto <input type="color" name="cor_texto" value="${SM.esc(pr.cor_texto || '#ffffff')}"></label></div></div>
        <div class="campo inteiro"><label>Descrição (detalhe para o lojista, opcional)</label><input name="descricao" value="${SM.esc(pr.descricao || '')}" placeholder="Ex.: Só até domingo, enquanto durar o estoque"></div>
        <div class="campo"><label>Começa em</label><input name="inicio" type="date" required value="${dia(pr.inicio)}"></div>
        <div class="campo"><label>Termina em</label><input name="fim" type="date" value="${dia(pr.fim)}"></div>
        ${nova ? '' : `<div class="campo"><label>Situação</label><select name="ativo"><option value="1" ${pr.ativo ? 'selected' : ''}>Ativa</option><option value="0" ${pr.ativo ? '' : 'selected'}>Pausada</option></select></div>`}
        <div class="campo inteiro"><label>Produtos da campanha <span class="pequeno suave">(<a href="#" id="marcar-todos">marcar todos</a> • <a href="#" id="desmarcar">desmarcar</a>)</span></label>
          <input class="entrada mb" id="filtro-prod" placeholder="Filtrar por nome ou referência">
          <div id="lista-prod" class="lista-marcar">
            ${produtos.map((x) => `<label class="linha-flex pequeno" data-busca="${SM.esc(`${x.nome} ${x.referencia || ''}`.toLowerCase())}"><input type="checkbox" name="prod" value="${x.id}" ${marcados.has(x.id) ? 'checked' : ''}>
              ${SM.esc(x.referencia || '')} — ${SM.esc(x.nome)} <span class="espaco"></span><span class="suave">${SM.reais(x.preco_promocional ?? x.preco)}</span></label>`).join('')}</div></div>
      </div>
      <div class="linha-flex mt">${nova ? '' : `<button type="button" class="botao perigo secundario" id="excluir-promo">Excluir</button>
        ${pr.ativo && !(pr.fim && new Date(pr.fim) < new Date()) ? '<button type="button" class="botao secundario" id="encerrar-promo">Encerrar hoje</button>' : ''}`}
        <span class="espaco"></span><button class="botao">${nova ? 'Enviar para aprovação' : 'Salvar alterações'}</button></div>
    </form>`;

  const ligar = (el) => {
    const fm = SM.$('#f-ed-promo', el);
    let foto = pr.banner_url, fotoNova = null;
    const previa = () => {
      SM.$('#previa', el).innerHTML = SM.artePromo({ titulo: fm.titulo.value || 'Título da campanha', subtitulo: fm.subtitulo.value, chamada: fm.chamada.value,
        desconto_pct: fm.desconto.value, cor_fundo: fm.cor_fundo.value, cor_texto: fm.cor_texto.value, banner_url: foto, fotoLocal: fotoNova && URL.createObjectURL(fotoNova) }, f.nome_fantasia);
    };
    fm.addEventListener('input', previa); previa();
    SM.$$('.paleta-arte button', el).forEach((b) => b.addEventListener('click', () => {
      fm.cor_fundo.value = b.dataset.fundo; fm.cor_texto.value = b.dataset.texto;
      SM.$$('.paleta-arte button', el).forEach((x) => x.classList.toggle('ativo', x === b)); previa();
    }));
    fm.foto.addEventListener('change', async () => {
      const a = fm.foto.files[0]; if (!a) return;
      try { fotoNova = await SM.reduzirFoto(a); SM.$('#tirar-foto', el).hidden = false; previa(); } catch (e) { SM.erro(e); }
    });
    SM.$('#tirar-foto', el).addEventListener('click', (ev) => { foto = null; fotoNova = null; ev.target.hidden = true; previa(); });
    SM.$('#filtro-prod', el).addEventListener('input', (ev) => {
      const q = SM.normalizar(ev.target.value);
      SM.$$('[data-busca]', el).forEach((l) => { l.style.display = SM.normalizar(l.dataset.busca).includes(q) ? '' : 'none'; });
    });
    SM.$('#marcar-todos', el).addEventListener('click', (ev) => { ev.preventDefault(); SM.$$('[data-busca]', el).filter((l) => l.style.display !== 'none').forEach((l) => { l.querySelector('input').checked = true; }); });
    SM.$('#desmarcar', el).addEventListener('click', (ev) => { ev.preventDefault(); SM.$$('input[name=prod]', el).forEach((i) => { i.checked = false; }); });
    fm.addEventListener('submit', (ev) => {
      ev.preventDefault();
      const prods = SM.$$('input[name=prod]:checked', fm).map((i) => i.value);
      if (!prods.length) return SM.aviso('Escolha ao menos um produto.', 'erro');
      if (fm.fim.value && fm.fim.value < fm.inicio.value) return SM.aviso('A data final precisa ser depois do início.', 'erro');
      SM.ocupado(SM.$('button:not([type])', fm), async () => {
        try {
          if (fotoNova) {
            const caminho = `${f.id}/campanha-${Date.now()}.jpg`;
            const { error } = await SM.db.storage.from(SM.cfg.pasta).upload(caminho, fotoNova, { contentType: 'image/jpeg' });
            if (error) throw error;
            foto = caminho;
          }
          const dados = { titulo: fm.titulo.value.trim(), subtitulo: fm.subtitulo.value.trim() || null, chamada: fm.chamada.value.trim() || 'Ver ofertas',
            descricao: fm.descricao.value.trim() || null, desconto_pct: Number(fm.desconto.value) || 0, cor_fundo: fm.cor_fundo.value, cor_texto: fm.cor_texto.value,
            banner_url: foto || null, inicio: fm.inicio.value + 'T00:00:00', fim: fm.fim.value ? fm.fim.value + 'T23:59:59' : null };
          if (nova) {
            const novaP = await SM.q(SM.db.from('promocoes').insert({ ...dados, fornecedor_id: f.id }).select('id').single());
            await SM.q(SM.db.from('promocao_produtos').insert(prods.map((x) => ({ promocao_id: novaP.id, produto_id: x }))));
            SM.aviso('Campanha enviada! O shopping vai aprovar a arte.', 'ok'); SM.gaveta.mudou = true; SM.fecharGaveta(); SM.mostrarTela();
            return;
          }
          await SM.q(SM.db.from('promocoes').update({ ...dados, ativo: fm.ativo.value === '1' }).eq('id', pr.id));
          const tirar = [...marcados].filter((x) => !prods.includes(x)), por = prods.filter((x) => !marcados.has(x));
          if (tirar.length) await SM.q(SM.db.from('promocao_produtos').delete().eq('promocao_id', pr.id).in('produto_id', tirar));
          if (por.length) await SM.q(SM.db.from('promocao_produtos').insert(por.map((x) => ({ promocao_id: pr.id, produto_id: x }))));
          SM.aviso('Campanha atualizada!', 'ok'); SM.recarregarGaveta();
        } catch (e) { SM.erro(e); }
      });
    });
    SM.$('#encerrar-promo', el)?.addEventListener('click', async () => {
      if (!(await SM.confirmar('Encerrar a campanha hoje?', 'Ela sai do ar no fim do dia de hoje. Você pode reabrir mudando a data final.', { botao: 'Encerrar' }))) return;
      try { await SM.q(SM.db.from('promocoes').update({ fim: SM.agoraLocal().slice(0, 10) + 'T23:59:59' }).eq('id', pr.id)); SM.aviso('Campanha encerrada hoje.', 'ok'); SM.recarregarGaveta(); }
      catch (e) { SM.erro(e); }
    });
    SM.$('#excluir-promo', el)?.addEventListener('click', async () => {
      if (!(await SM.confirmar('Excluir a campanha?', 'Ela some do app e não dá para desfazer.', { botao: 'Excluir', perigo: true }))) return;
      try { await SM.q(SM.db.from('promocoes').delete().eq('id', pr.id)); SM.aviso('Campanha excluída.', 'ok'); SM.gaveta.mudou = true; SM.fecharGaveta(); }
      catch (e) { SM.erro(e); }
    });
  };
  return { titulo: nova ? 'Nova campanha' : pr.titulo, html, ligar };
};


/* =====================================================================
   BLOCO 04 — MINHA LOJA (perfil, logo, cashback, plano e usuários)
   As condições de pagamento agora ficam em Financeiro › Condições.
   ===================================================================== */
SM.rota('f/loja', async (tela, _p, busca) => {
  const f = SM.estado.fornecedor;
  const dono = f.papel === 'dono' || !!SM.estado.acesso?.admin;
  const aba = dono && busca.get('aba') === 'usuarios' ? 'usuarios' : 'perfil';
  const cab = `${SM.cabecalho('Minha loja', 'Como sua marca aparece para os lojistas e quem da sua equipe usa o app.', `<a class="botao secundario" href="#/fornecedor/${f.id}">Ver vitrine</a>`)}
    ${dono ? `<div class="abas-tela"><a class="${aba === 'perfil' ? 'ativo' : ''}" href="#/f/loja">Perfil da marca</a><a class="${aba === 'usuarios' ? 'ativo' : ''}" href="#/f/loja?aba=usuarios">Usuários e acessos</a></div>` : ''}`;
  if (aba === 'usuarios') {
    tela.innerHTML = `${cab}<div id="equipe"></div>`;
    await SM.gestaoEquipe(SM.$('#equipe', tela), { fornecedor: f.id }, f.nome_fantasia);
    return;
  }
  const cash = await SM.q(SM.db.from('v_cashback_saldos').select('saldo,ganho,usado').eq('fornecedor_id', f.id));
  const cashSoma = (k) => cash.reduce((s, x) => s + Number(x[k] || 0), 0);
  tela.innerHTML = `${cab}
    <div class="grade-painel topo-alinhado">
      <form id="f-loja" class="cartao c8"><h2>Perfil</h2>
        <div class="grade-campos">
          <div class="campo"><label>Nome da marca</label><input name="nome_fantasia" required value="${SM.esc(f.nome_fantasia)}"></div>
          <div class="campo"><label>Localização no shopping</label><input name="localizacao" value="${SM.esc(f.localizacao)}"></div>
          <div class="campo"><label>WhatsApp</label><input name="whatsapp" value="${SM.esc(f.whatsapp)}"></div>
          <div class="campo"><label>Instagram</label><input name="instagram" value="${SM.esc(f.instagram)}"></div>
          <div class="campo"><label>Pedido mínimo (R$)</label>${SM.moeda.campo('pedido_minimo_valor', f.pedido_minimo_valor)}</div>
          <div class="campo"><label>Pedido mínimo (peças)</label><input name="pedido_minimo_pecas" type="number" min="0" value="${f.pedido_minimo_pecas}"></div>
          <div class="campo"><label>Cashback para o lojista (%)</label><input name="cashback_pct" type="number" min="0" max="10" step="0.5" value="${Number(f.cashback_pct ?? 1)}">
            <span class="pequeno suave">Pago pela sua marca; vira saldo do lojista quando o pedido é entregue e só vale nas suas vendas.</span></div>
          <div class="campo inteiro"><label>Apresentação</label><textarea name="descricao" rows="3">${SM.esc(f.descricao)}</textarea></div>
        </div>
        <div class="linha-flex"><button class="botao">Salvar</button><span class="espaco"></span>
          <a class="link pequeno" href="#/f/financeiro?f=condicoes">Formas e prazos de pagamento ficam em Financeiro ›</a></div>
      </form>
      <div class="c4 coluna-cartoes">
        <div class="cartao"><h2>Logo</h2>
          <div class="capa-info" style="margin:0"><div class="logo">${SM.foto(f.logo_url, f.nome_fantasia)}</div></div>
          <label class="botao secundario mt">Trocar logo<input type="file" accept="image/*" hidden id="logo"></label></div>
        <div class="cartao"><h2>Cashback da marca</h2>
          <div class="kpis" style="grid-template-columns:1fr 1fr;margin:0">
            <div class="kpi"><small>Concedido</small><b>${SM.compacto(cashSoma('ganho'))}</b></div>
            <div class="kpi"><small>Usado</small><b>${SM.compacto(cashSoma('usado'))}</b></div></div>
          <p class="nota">Saldo dos lojistas com você: <b>${SM.reais(cashSoma('saldo'))}</b>. Vira desconto quando eles comprarem de novo.</p></div>
        <div class="cartao"><h2>Plano</h2>
          ${f.plano === 'premium' ? '<p><span class="etiqueta info">Premium</span> Selo "Marca premium" e destaque entre as primeiras na vitrine.</p>'
            : `<p class="pequeno">Plano <b>Básico</b>. No <b>Premium</b> sua marca ganha o selo "Marca premium" e aparece entre as primeiras na vitrine.</p>
               <a class="botao pequeno" target="_blank" rel="noopener" href="${SM.linkWhats('54999999999', `Olá! Quero conhecer o plano Premium para a ${f.nome_fantasia}.`)}">Quero ser Premium</a>`}</div>
      </div>
    </div>`;

  SM.$('#f-loja').addEventListener('submit', (ev) => {
    ev.preventDefault();
    const d = Object.fromEntries(new FormData(ev.target));
    d.pedido_minimo_valor = SM.moeda.ler(d.pedido_minimo_valor) || 0; d.pedido_minimo_pecas = Number(d.pedido_minimo_pecas || 0);
    d.cashback_pct = Math.min(10, Math.max(0, Number(d.cashback_pct || 0)));
    SM.ocupado(SM.$('button', ev.target), async () => {
      try { SM.estado.fornecedor = { ...(await SM.q(SM.db.from('fornecedores').update(d).eq('id', f.id).select().single())), papel: f.papel };
        SM.aviso('Perfil salvo!', 'ok'); } catch (e) { SM.erro(e); }
    });
  });
  SM.$('#logo').addEventListener('change', async (ev) => {
    const a = ev.target.files[0]; if (!a) return;
    try {
      const blob = await SM.reduzirFoto(a);
      const caminho = `${f.id}/logo-${Date.now()}.jpg`;
      const { error } = await SM.db.storage.from(SM.cfg.pasta).upload(caminho, blob, { contentType: 'image/jpeg' });
      if (error) throw error;
      SM.estado.fornecedor = { ...(await SM.q(SM.db.from('fornecedores').update({ logo_url: caminho }).eq('id', f.id).select().single())), papel: f.papel };
      SM.aviso('Logo atualizado!', 'ok'); SM.mostrarTela();
    } catch (e) { SM.erro(e); }
  });
});
