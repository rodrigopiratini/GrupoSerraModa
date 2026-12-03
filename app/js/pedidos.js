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
  let c = SM.db.from('pedidos')
    .select('id,numero,status,total,forma_pagamento,prazos,origem,criado_em,codigo_rastreio,garantia_status,fornecedores(nome_fantasia),pedido_itens(quantidade)')
    .eq('lojista_id', SM.estado.lojista.id).order('criado_em', { ascending: false }).limit(100);
  if (SM.filtrosPedido[filtro][1]) c = c.in('status', SM.filtrosPedido[filtro][1]);
  const pedidos = await SM.q(c);

  tela.innerHTML = `
    <h1>Meus pedidos</h1>
    <div class="chips">${Object.entries(SM.filtrosPedido).map(([k, [nome]]) =>
      `<a class="chip ${k === filtro ? 'ativo' : ''}" href="#/pedidos?f=${k}">${nome}</a>`).join('')}</div>
    ${pedidos.length ? `<div class="lista">${pedidos.map((p) => {
      const pecas = (p.pedido_itens || []).reduce((s, i) => s + i.quantidade, 0);
      return `<a class="cartao pedido-card" href="#/pedido/${p.id}">
        <span><span class="numero">Nº ${p.numero}</span> • ${SM.esc(p.fornecedores?.nome_fantasia)}</span>
        <span class="preco">${SM.reais(p.total)}</span>
        <span class="pequeno suave">${SM.dataHora(p.criado_em)} • ${pecas} peças • ${SM.esc(SM.textoCondicao(p.forma_pagamento, p.prazos))}
          ${p.origem === 'presencial' ? ' • compra no shopping' : ''}</span>
        <span>${SM.etiqueta('status', p.status)}${p.garantia_status === 'pendente' && p.status === 'novo' ? ' <span class="etiqueta alerta">aguardando liberação do shopping</span>' : ''}</span>
      </a>`;
    }).join('')}</div>`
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
