/* =====================================================================
   GRUPO SERRA MODA — PEDIDOS (lista, detalhe, repetir, cancelar)
   ===================================================================== */


/* =====================================================================
   BLOCO 01 — LISTA DE PEDIDOS
   ===================================================================== */
SM.filtrosPedido = {
  todos: ['Todos', null],
  andamento: ['Em andamento', ['novo', 'confirmado', 'em_separacao', 'enviado']],
  entregue: ['Entregues', ['entregue']],
  cancelado: ['Cancelados', ['cancelado']],
};

SM.rota('pedidos', async (tela, _p, busca) => {
  const filtro = busca.get('f') || 'todos';
  const lojista = SM.estado.lojista.id;
  const [todos, titulos] = await Promise.all([
    SM.q(SM.db.from('pedidos')
      .select('id,numero,status,subtotal,desconto,frete,total,forma_pagamento,prazos,origem,criado_em,transportadora,codigo_rastreio,garantia_status,fornecedores(nome_fantasia,logo_url),pedido_itens(quantidade)')
      .eq('lojista_id', lojista).order('criado_em', { ascending: false }).limit(500)),
    SM.q(SM.db.from('v_titulos').select('pedido_id,situacao,valor').eq('lojista_id', lojista).limit(3000)),
  ]);
  const parc = {};
  titulos.forEach((t) => { const x = (parc[t.pedido_id] ||= { n: 0, pagas: 0, atraso: 0 });
    if (t.situacao === 'cancelado') return; x.n += 1; if (t.situacao === 'pago') x.pagas += 1;
    if (['vencido', 'inadimplente', 'coberto'].includes(t.situacao)) x.atraso += 1; });
  const ano = Date.now() - 365 * 86400000;
  const validos = todos.filter((p) => p.status !== 'cancelado');
  const do12 = validos.filter((p) => new Date(p.criado_em) >= ano);
  const soma = (l, k = 'total') => l.reduce((s, p) => s + Number(p[k] || 0), 0);
  const andamento = validos.filter((p) => !['entregue'].includes(p.status));
  const conta = (k) => (SM.filtrosPedido[k][1] ? todos.filter((p) => SM.filtrosPedido[k][1].includes(p.status)).length : todos.length);
  const pedidos = SM.filtrosPedido[filtro][1] ? todos.filter((p) => SM.filtrosPedido[filtro][1].includes(p.status)) : todos;
  const etapa = (st) => SM.passosPedido.indexOf(st);

  tela.innerHTML = `${SM.cabecalho('Meus pedidos', 'Clique no pedido para ver itens, parcelas e andamento.', '<a class="botao" href="#/catalogo">Fazer pedido</a>')}
    <div class="kpis">
      <div class="kpi escuro"><small>Comprado em 12 meses</small><b>${SM.compacto(soma(do12))}</b><span>${do12.length} pedidos</span></div>
      <div class="kpi"><small>Ticket médio</small><b>${SM.compacto(do12.length ? soma(do12) / do12.length : 0)}</b><span>por pedido</span></div>
      <div class="kpi"><small>Peças em 12 meses</small><b>${do12.reduce((s, p) => s + (p.pedido_itens || []).reduce((t, i) => t + i.quantidade, 0), 0).toLocaleString('pt-BR')}</b><span>${new Set(do12.map((p) => p.fornecedores?.nome_fantasia)).size} marcas</span></div>
      <div class="kpi ${andamento.length ? 'alerta' : ''}"><small>Em andamento</small><b>${andamento.length}</b><span>${SM.compacto(soma(andamento))}</span></div>
      <div class="kpi ok"><small>Economia (descontos)</small><b>${SM.compacto(soma(do12, 'desconto'))}</b><span>cashback e condições especiais</span></div>
    </div>
    <div class="linha-flex" style="align-items:flex-start"><div class="abas-tela">${Object.entries(SM.filtrosPedido).map(([k, [nome]]) =>
      `<a class="${k === filtro ? 'ativo' : ''}" href="#/pedidos?f=${k}">${nome} <span class="suave">${conta(k)}</span></a>`).join('')}</div></div>
    ${pedidos.length ? `<div class="cartao tabela-premium rolagem"><table class="tabela compacta clicavel">
      <thead><tr><th>Pedido</th><th>Marca</th><th class="num">Peças</th><th>Pagamento</th><th class="num">Total</th><th>Parcelas</th><th>Andamento</th><th>Entrega</th><th></th></tr></thead>
      <tbody>${pedidos.map((p) => {
        const pecas = (p.pedido_itens || []).reduce((s, i) => s + i.quantidade, 0);
        const x = parc[p.id];
        const e = etapa(p.status);
        return `<tr data-href="#/pedido/${p.id}" style="--cor-st:var(--st-${p.status === 'em_separacao' ? 'separacao' : p.status})">
          <td data-ordem="${p.numero}"><b>nº ${p.numero}</b><span class="sub">${SM.dataHora(p.criado_em)}</span></td>
          <td><div class="celula-nome"><span class="monograma pequeno">${SM.esc(SM.iniciais(p.fornecedores?.nome_fantasia))}</span>
            <div>${SM.esc(p.fornecedores?.nome_fantasia)}<span class="sub">${p.origem === 'presencial' ? 'no shopping' : 'pelo app'}</span></div></div></td>
          <td class="num">${pecas}</td>
          <td>${SM.esc(SM.textoCondicao(p.forma_pagamento, p.prazos))}${p.garantia_status === 'pendente' && p.status === 'novo' ? '<span class="sub" style="color:var(--st-novo)">aguardando liberação do shopping</span>' : ''}</td>
          <td class="num" data-ordem="${p.total}"><b>${SM.reais(p.total)}</b>${Number(p.desconto) ? `<span class="sub" style="color:var(--ok)">− ${SM.reais(p.desconto)} desc.</span>` : ''}</td>
          <td data-ordem="${x ? x.pagas / x.n : -1}">${x ? `<span class="pequeno">${x.pagas}/${x.n} pagas</span><div class="medidor fino" style="width:80px"><span style="width:${(x.pagas / x.n) * 100}%"></span></div>${x.atraso ? `<span class="sub texto-erro">${x.atraso} em atraso</span>` : ''}` : '<span class="suave pequeno">—</span>'}</td>
          <td data-ordem="${e}"><span class="st ${p.status}">${SM.esc(SM.nomes.status[p.status][0])}</span>
            ${p.status !== 'cancelado' ? `<div class="progresso-etapas">${SM.passosPedido.map((_, i) => `<i class="${i <= e ? 'feito' : ''}"></i>`).join('')}</div>` : ''}</td>
          <td class="pequeno">${p.codigo_rastreio ? `${SM.esc(p.transportadora || '')}<span class="sub">${SM.esc(p.codigo_rastreio)}</span>` : '<span class="suave">—</span>'}</td>
          <td class="direita"><span class="seta-linha">›</span></td></tr>`;
      }).join('')}</tbody></table></div>`
      : SM.vazio('Nenhum pedido aqui ainda.', '<a class="botao" href="#/catalogo">Ver catálogo</a>')}`;
});


/* =====================================================================
   BLOCO 02 — DETALHE DO PEDIDO
   ===================================================================== */
SM.passosPedido = ['novo', 'confirmado', 'em_separacao', 'enviado', 'entregue'];

SM.rota('pedido', async (tela, id) => {
  const [p, itens, historico, titulos] = await Promise.all([
    SM.q(SM.db.from('pedidos').select('*,fornecedores(id,nome_fantasia,whatsapp,localizacao)').eq('id', id).single()),
    SM.q(SM.db.from('pedido_itens').select('*').eq('pedido_id', id).order('nome').order('cor').order('tamanho')),
    SM.q(SM.db.from('pedido_historico').select('status,observacao,criado_em').eq('pedido_id', id).order('criado_em')),
    SM.q(SM.db.from('v_titulos').select('parcela,total_parcelas,valor,vencimento,situacao,pago_em').eq('pedido_id', id).order('parcela')),
  ]);
  const f = p.fornecedores;
  const etapa = SM.passosPedido.indexOf(p.status);
  const pecas = itens.reduce((s, i) => s + i.quantidade, 0);
  const whats = SM.linkWhats(f.whatsapp, `Olá! Sobre o pedido nº ${p.numero} (Serra Moda Atacado):`);

  tela.innerHTML = `
    <a class="voltar" href="#/pedidos">‹ Meus pedidos</a>
    <div class="titulo-tela mt"><h1>Pedido nº ${p.numero}</h1>${SM.etiqueta('status', p.status)}
      ${p.garantia_status === 'pendente' && p.status === 'novo' ? '<span class="etiqueta alerta">Aguardando liberação do shopping</span>' : ''}</div>
    ${p.garantia_status === 'pendente' && p.status === 'novo' ? `<div class="faixa mt" style="border-radius:10px">Compras em cheque (ou em boleto acima do seu limite pré-aprovado) passam pela
      liberação do shopping antes de seguir para a marca. Você recebe a confirmação aqui.</div>` : ''}

    ${p.status !== 'cancelado' ? `<div class="passos">${SM.passosPedido.map((_, i) =>
      `<span class="${i <= etapa ? 'feito' : ''}"></span>`).join('')}</div>` : ''}

    <div class="carrinho-layout">
      <div>
        <section class="cartao">
          <div class="linha-flex"><h2 style="margin:0">${SM.esc(f.nome_fantasia)}</h2><span class="espaco"></span>
            ${whats ? `<a class="botao secundario pequeno" target="_blank" rel="noopener" href="${whats}">WhatsApp</a>` : ''}</div>
          ${f.localizacao ? `<p class="pequeno suave" style="margin:.2rem 0 0">${SM.esc(f.localizacao)}</p>` : ''}
          <div class="rolagem mt"><table class="tabela">
            <thead><tr><th>Produto</th><th>Cor / Tam.</th><th class="num">Qtd</th><th class="num">Preço</th><th class="num">Total</th></tr></thead>
            <tbody>${itens.map((i) => `<tr>
              <td>${i.produto_id ? `<a href="#/produto/${i.produto_id}">${SM.esc(i.nome)}</a>` : SM.esc(i.nome)}
                ${i.referencia ? `<br><span class="pequeno suave">Ref. ${SM.esc(i.referencia)}</span>` : ''}</td>
              <td>${SM.esc([i.cor, i.tamanho].filter(Boolean).join(' / '))}</td>
              <td class="num">${i.quantidade}</td><td class="num">${SM.reais(i.preco_unitario)}</td>
              <td class="num">${SM.reais(i.total)}</td></tr>`).join('')}</tbody>
          </table></div>
        </section>

        ${titulos.length ? `<section class="cartao"><h2>Parcelas</h2>
          <table class="tabela"><tbody>${titulos.map((t) => `<tr>
            <td>${t.parcela}/${t.total_parcelas}</td><td>Vence ${SM.data(t.vencimento)}</td>
            <td class="num">${SM.reais(t.valor)}</td><td>${SM.etiqueta('titulo', t.situacao)}</td></tr>`).join('')}
          </tbody></table></section>` : ''}

        <section class="cartao"><h2>Andamento</h2>
          <ul class="linha-tempo">${historico.map((h) => `<li>
            <b>${SM.esc((SM.nomes.status[h.status] || [h.status])[0])}</b>
            <span class="pequeno suave"> • ${SM.dataHora(h.criado_em)}</span>
            ${h.observacao ? `<br><span class="pequeno">${SM.esc(h.observacao)}</span>` : ''}</li>`).join('')}</ul>
          ${p.codigo_rastreio ? `<p><b>Rastreio:</b> ${SM.esc(p.transportadora || '')} ${SM.esc(p.codigo_rastreio)}</p>` : ''}
          ${p.observacao_fornecedor ? `<p><b>Recado do fornecedor:</b> ${SM.esc(p.observacao_fornecedor)}</p>` : ''}
          ${p.motivo_cancelamento ? `<p><b>Motivo do cancelamento:</b> ${SM.esc(p.motivo_cancelamento)}</p>` : ''}
        </section>
      </div>

      <aside class="cartao resumo">
        <h2>Resumo</h2>
        <div class="linha-total"><span>${pecas} peças</span><span>${SM.reais(p.subtotal)}</span></div>
        ${Number(p.desconto) ? `<div class="linha-total"><span>Desconto</span><span>− ${SM.reais(p.desconto)}</span></div>` : ''}
        <div class="linha-total"><span>Frete</span><span>${p.status === 'novo' ? 'a combinar' : SM.reais(p.frete)}</span></div>
        <div class="linha-total forte"><span>Total</span><span>${SM.reais(p.total)}</span></div>
        <p class="pequeno suave">Pagamento: ${SM.esc(SM.textoCondicao(p.forma_pagamento, p.prazos))}<br>
          Feito em ${SM.dataHora(p.criado_em)}${p.origem === 'presencial' ? ' (compra no shopping)' : ''}</p>
        ${p.observacao_lojista ? `<p class="pequeno"><b>Sua observação:</b> ${SM.esc(p.observacao_lojista)}</p>` : ''}
        <button class="botao largo" id="repetir">Repetir este pedido</button>
        ${p.status === 'novo' ? '<button class="botao perigo largo mt" id="cancelar">Cancelar pedido</button>' : ''}
      </aside>
    </div>`;

  SM.$('#repetir').addEventListener('click', (ev) => SM.ocupado(ev.currentTarget, async () => {
    try {
      const n = await SM.q(SM.db.rpc('repetir_pedido', { p_pedido: id }));
      SM.atualizarCarrinhoQtd();
      if (!n) return SM.aviso('Os produtos deste pedido não estão mais disponíveis.', 'erro');
      SM.aviso(`${n} produto(s) adicionados ao carrinho. Confira as quantidades.`, 'ok');
      SM.ir('#/carrinho');
    } catch (e) { SM.erro(e); }
  }));

  SM.$('#cancelar')?.addEventListener('click', async () => {
    const motivo = await SM.confirmar('Cancelar pedido?', `O pedido nº ${p.numero} será cancelado e o fornecedor avisado.`,
      { pedirTexto: true, botao: 'Cancelar pedido', perigo: true });
    if (motivo === null) return;
    try {
      await SM.q(SM.db.rpc('atualizar_pedido', { p_pedido: id, p_status: 'cancelado', p_observacao: motivo || 'Cancelado pelo lojista' }));
      SM.aviso('Pedido cancelado.', 'ok');
      SM.mostrarTela();
    } catch (e) { SM.erro(e); }
  });
});
