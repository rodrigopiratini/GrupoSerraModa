/* =====================================================================
   GRUPO SERRA MODA — PORTAL DO FORNECEDOR (painel, pedidos, clientes)
   ===================================================================== */


/* =====================================================================
   BLOCO 01 — PAINEL
   ===================================================================== */
SM.rota('f/painel', async (tela) => {
  const f = SM.estado.fornecedor;
  const p = await SM.q(SM.db.rpc('painel_fornecedor', { p_fornecedor: f.id }));
  const k = p.kpis, r = p.receber;
  const hora = new Date().getHours();
  const saud = hora < 12 ? 'Bom dia' : hora < 18 ? 'Boa tarde' : 'Boa noite';
  const economia = Math.max(0, k.vendas_mes * 0.13 - k.comissao_mes - k.vendas_mes * 0.02);

  // Sugestões automáticas a partir dos dados
  const dicas = [];
  if (p.top_produtos[0]) dicas.push(`<b>${SM.esc(p.top_produtos[0].nome)}</b> é seu campeão (${p.top_produtos[0].qtd} peças em 90 dias). Impulsione no app para vender ainda mais. <a href="#/f/marketing">Impulsionar</a>`);
  if (p.clientes_sumidos.length) dicas.push(`${p.clientes_sumidos.length} cliente(s) que compravam com frequência sumiram há mais de 60 dias. <a href="#/f/clientes?f=sumidos">Reativar pelo WhatsApp</a>`);
  if (p.produtos_parados.length) dicas.push(`${p.produtos_parados.length} produto(s) sem venda há 60 dias — uma promoção pode girar esse estoque. <a href="#/f/marketing">Criar promoção</a>`);
  if (p.por_uf[0]) dicas.push(`<b>${SM.esc(p.por_uf[0].uf)}</b> é o estado que mais compra de você (${SM.compacto(p.por_uf[0].valor)} em 12 meses).`);

  tela.innerHTML = `${SM.cabecalho(`${saud}, ${SM.esc(f.nome_fantasia)}!`, new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' }),
      '<a class="botao" href="#/f/vender">+ Venda no balcão</a>')}
    <div class="alertas">
      <a class="alerta-card ${p.pedidos_novos ? '' : 'ok'}" href="#/f/pedidos"><b>${p.pedidos_novos}</b> pedido(s) novo(s) para confirmar</a>
      <a class="alerta-card info" href="#/f/pedidos"><b>${p.para_enviar}</b> pedido(s) para separar e enviar</a>
      <a class="alerta-card ${Number(r.vencido) ? 'erro' : 'ok'}" href="#/f/financeiro?f=vencidos"><b>${SM.compacto(r.vencido)}</b> a receber em atraso</a>
      <a class="alerta-card" href="#/f/clientes?f=sumidos"><b>${p.clientes_sumidos.length}</b> cliente(s) para reativar</a>
    </div>
    <div class="indicadores quatro">
      ${SM.indicador('Vendas em 30 dias', SM.reais(k.vendas_mes), SM.variacao(k.vendas_mes, k.vendas_mes_ant), 'destaque')}
      ${SM.indicador('Pedidos em 30 dias', k.pedidos_mes, `Ticket médio ${SM.reais(k.ticket_medio)}`)}
      ${SM.indicador('Clientes ativos', k.clientes_90d, 'compraram nos últimos 90 dias')}
      ${SM.indicador('A receber (30 dias)', SM.reais(r.prox30), `Total em aberto ${SM.compacto(r.aberto)}`)}
      ${SM.indicador('Economia vs. guia', SM.reais(economia), `Comissão do shopping em 30 dias: ${SM.reais(k.comissao_mes)}`, 'ok')}
    </div>
    <div class="grade-painel">
      <div class="cartao c8"><h2>Vendas nos últimos 12 meses</h2><div id="g-vendas"></div></div>
      <div class="cartao c4"><h2>Sugestões para vender mais</h2>
        <div class="lista">${dicas.map((d) => `<div class="dica-ia"><svg viewBox="0 0 24 24"><path d="M12 3v2M12 19v2M5 12H3M21 12h-2M6 6l1.5 1.5M16.5 16.5 18 18M6 18l1.5-1.5M16.5 7.5 18 6M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8"/></svg><span>${d}</span></div>`).join('') || '<p class="suave">Tudo certo por aqui!</p>'}</div>
      </div>
      <div class="cartao c4"><h2>Produtos campeões <span class="espaco"></span><span class="pequeno suave">90 dias</span></h2>
        ${SM.g.ranking(p.top_produtos.map((x) => ({ nome: x.nome, valor: x.qtd, imagem: x.foto, detalhe: `${SM.esc(x.referencia || '')} • ${SM.reais(x.valor)}`, link: `#/f/produto/${x.id}` })), { formato: (v) => `${v} pç` })}</div>
      <div class="cartao c4"><h2>Melhores clientes <span class="espaco"></span><span class="pequeno suave">12 meses</span></h2>
        ${SM.g.ranking(p.top_clientes.map((x) => ({ nome: x.nome, valor: x.valor, detalhe: `${SM.esc(x.cidade || '')}/${x.uf || ''} • ${x.pedidos} pedidos` })), { formato: SM.compacto })}</div>
      <div class="cartao c4"><h2>Vendas por estado</h2>
        ${SM.g.ranking(p.por_uf.slice(0, 7).map((x) => ({ nome: x.uf, valor: x.valor })), { formato: SM.compacto })}</div>
    </div>`;

  const desenhar = () => SM.g.area(SM.$('#g-vendas'), p.serie.map((s) => ({ rotulo: SM.mesCurto(s.mes), valor: Number(s.vendas),
    dica: `<b>${SM.mesCurto(s.mes)}</b><br>${SM.reais(s.vendas)}<br>${s.pedidos} pedidos` })), { nome: 'Vendas por mês' });
  desenhar(); SM.g.aoRedimensionar(desenhar);
});


/* =====================================================================
   BLOCO 02 — PEDIDOS EM QUADRO (kanban)
   ===================================================================== */
SM.colunasKanban = [
  ['novo', 'Novos', ['novo']], ['preparar', 'Confirmados e em separação', ['confirmado', 'em_separacao']],
  ['enviado', 'Enviados', ['enviado']], ['entregue', 'Entregues (recentes)', ['entregue']],
];

SM.rota('f/pedidos', async (tela, _p, busca) => {
  const f = SM.estado.fornecedor;
  const q = busca.get('q') || '';
  let c = SM.db.from('pedidos').select('id,numero,status,total,origem,forma_pagamento,prazos,criado_em,lojistas(nome_fantasia,cidade,uf)')
    .eq('fornecedor_id', f.id).neq('status', 'cancelado').order('criado_em', { ascending: false }).limit(300);
  if (/^\d+$/.test(q)) c = c.eq('numero', Number(q));
  const pedidos = await SM.q(c);
  const mini = (p) => `<a class="pedido-mini" href="#/f/pedido/${p.id}">
      <b>${SM.esc(p.lojistas?.nome_fantasia)}</b>
      <span class="pequeno suave">nº ${p.numero} • ${SM.esc(p.lojistas?.cidade || '')}/${p.lojistas?.uf || ''}</span>
      <div class="linha-flex"><span class="pequeno">${SM.esc(SM.textoCondicao(p.forma_pagamento, p.prazos))}</span><b>${SM.reais(p.total)}</b></div>
      <div class="linha-flex"><span class="pequeno suave">${SM.dataHora(p.criado_em)}</span>
        ${p.origem === 'presencial' ? '<span class="etiqueta">balcão</span>' : '<span class="etiqueta info">app</span>'}</div></a>`;
  tela.innerHTML = `${SM.cabecalho('Pedidos', 'Confirme, separe e envie — o dia inteiro num quadro só.',
      `<form id="busca-pedido" class="linha-flex"><input class="entrada" name="q" placeholder="Nº do pedido" value="${SM.esc(q)}" style="width:150px"></form>`)}
    <div class="kanban">${SM.colunasKanban.map(([id, nome, sts]) => {
      const lista = pedidos.filter((p) => sts.includes(p.status)).slice(0, id === 'entregue' ? 15 : 60);
      const soma = lista.reduce((s, p) => s + Number(p.total), 0);
      return `<div class="coluna"><h3><span>${nome}</span><span class="suave">${lista.length} • ${SM.compacto(soma)}</span></h3>
        ${lista.map(mini).join('') || '<p class="pequeno suave centro">Nada por aqui</p>'}</div>`;
    }).join('')}</div>`;
  SM.$('#busca-pedido').addEventListener('submit', (ev) => { ev.preventDefault(); SM.ir(`#/f/pedidos?q=${encodeURIComponent(ev.target.q.value.trim())}`); });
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

  const acoes = {
    novo: `<div class="grade-campos"><div class="campo"><label>Frete (R$)</label><input id="frete" type="number" step="0.01" min="0" value="0"></div>
             <div class="campo"><label>Desconto (R$)</label><input id="desconto" type="number" step="0.01" min="0" value="0"></div></div>
           <button class="botao largo" data-st="confirmado">Confirmar pedido e gerar parcelas</button>
           <button class="botao perigo largo mt" data-st="cancelado">Recusar pedido</button>`,
    confirmado: `<button class="botao largo" data-st="em_separacao">Iniciar separação</button>${''}`,
    em_separacao: `<div class="campo"><label>Transportadora</label><input id="transp" placeholder="Correios, Jamef, Braspress..."></div>
             <div class="campo"><label>Código de rastreio</label><input id="rastreio"></div>
             <button class="botao largo" data-st="enviado">Marcar como enviado</button>`,
    enviado: '<button class="botao largo" data-st="entregue">Confirmar entrega</button>',
  };

  tela.innerHTML = `<a class="voltar" href="#/f/pedidos">‹ Pedidos</a>
    <div class="titulo-tela mt"><h1>Pedido nº ${p.numero}</h1>${SM.etiqueta('status', p.status)}
      ${p.origem === 'presencial' ? '<span class="etiqueta">Venda no balcão</span>' : '<span class="etiqueta info">Pedido pelo app</span>'}
      ${p.excede_credito ? '<span class="etiqueta erro">Acima do limite de crédito</span>' : ''}
      <span class="espaco"></span><button class="botao secundario pequeno" onclick="window.print()">Imprimir romaneio</button></div>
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
            ${t.situacao === 'vencido' ? `<button class="botao perigo pequeno" data-inad="${t.id}">Acionar garantia</button>` : ''}</td></tr>`).join('')}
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
        <div id="acoes">${acoes[p.status] || ''}
          ${['confirmado', 'em_separacao'].includes(p.status) ? '<button class="botao perigo largo mt" data-st="cancelado">Cancelar pedido</button>' : ''}</div>
      </aside>
    </div>`;

  SM.$$('[data-st]', tela).forEach((b) => b.addEventListener('click', async () => {
    const st = b.dataset.st;
    let obs = null;
    if (st === 'cancelado') {
      obs = await SM.confirmar('Cancelar pedido?', 'O lojista será avisado e o estoque devolvido.', { pedirTexto: true, botao: 'Cancelar pedido', perigo: true });
      if (obs === null) return;
    }
    SM.ocupado(b, async () => {
      try {
        await SM.q(SM.db.rpc('atualizar_pedido', { p_pedido: id, p_status: st, p_observacao: obs || null,
          p_transportadora: SM.$('#transp')?.value || null, p_rastreio: SM.$('#rastreio')?.value || null,
          p_frete: st === 'confirmado' ? Number(SM.$('#frete').value || 0) : null,
          p_desconto: st === 'confirmado' ? Number(SM.$('#desconto').value || 0) : null }));
        SM.aviso('Pedido atualizado!', 'ok');
        SM.mostrarTela();
      } catch (e) { SM.erro(e); }
    });
  }));
  SM.ligarAcoesTitulos(tela);
});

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
  const pedidos = await SM.q(SM.db.from('pedidos').select('lojista_id,total,criado_em,status,lojistas(id,nome_fantasia,cidade,uf,whatsapp)')
    .eq('fornecedor_id', f.id).neq('status', 'cancelado').order('criado_em', { ascending: false }).limit(2000));
  const mapa = {};
  pedidos.forEach((p) => {
    const c = (mapa[p.lojista_id] ||= { ...p.lojistas, pedidos: 0, total: 0, ultima: p.criado_em });
    c.pedidos += 1; c.total += Number(p.total);
  });
  const hoje = Date.now();
  let clientes = Object.values(mapa).map((c) => ({ ...c, dias: Math.floor((hoje - new Date(c.ultima)) / 86400000) }))
    .sort((a, b) => b.total - a.total);
  const situacao = (c) => c.dias > 60 ? (c.pedidos >= 2 ? ['Sumido', 'erro'] : ['Inativo', '']) : c.dias > 30 ? ['Esfriando', 'alerta'] : ['Ativo', 'ok'];
  const contagem = { todos: clientes.length, ativos: clientes.filter((c) => c.dias <= 30).length,
                     esfriando: clientes.filter((c) => c.dias > 30 && c.dias <= 60).length, sumidos: clientes.filter((c) => c.dias > 60 && c.pedidos >= 2).length };
  if (filtro === 'ativos') clientes = clientes.filter((c) => c.dias <= 30);
  if (filtro === 'esfriando') clientes = clientes.filter((c) => c.dias > 30 && c.dias <= 60);
  if (filtro === 'sumidos') clientes = clientes.filter((c) => c.dias > 60 && c.pedidos >= 2);
  const msg = (c) => SM.linkWhats(c.whatsapp, c.dias > 30
    ? `Oi, pessoal da ${c.nome_fantasia}! Aqui é da ${f.nome_fantasia}. Chegou coleção nova de inverno e separei novidades com a cara da sua loja. Dá uma olhada no app Serra Moda! 😊`
    : `Oi, pessoal da ${c.nome_fantasia}! Aqui é da ${f.nome_fantasia}. Obrigado pela parceria!`);

  tela.innerHTML = `${SM.cabecalho('Clientes', 'Lojistas que compram de você, com alerta de quem está esfriando.')}
    <div class="chips">${[['todos', 'Todos'], ['ativos', 'Ativos (30 dias)'], ['esfriando', 'Esfriando (31–60)'], ['sumidos', 'Sumidos (+60)']]
      .map(([k, n]) => `<a class="chip ${k === filtro ? 'ativo' : ''}" href="#/f/clientes?f=${k}">${n} • ${contagem[k]}</a>`).join('')}</div>
    <div class="cartao rolagem"><table class="tabela">
      <thead><tr><th>Cliente</th><th>Cidade</th><th class="num">Pedidos</th><th class="num">Total comprado</th><th>Última compra</th><th>Situação</th><th></th></tr></thead>
      <tbody>${clientes.map((c) => { const [s, cor] = situacao(c); const w = msg(c); return `<tr>
        <td><b>${SM.esc(c.nome_fantasia)}</b></td><td>${SM.esc(c.cidade || '')}/${c.uf || ''}</td>
        <td class="num">${c.pedidos}</td><td class="num">${SM.reais(c.total)}</td>
        <td>${SM.data(c.ultima)}<br><span class="pequeno suave">há ${c.dias} dias</span></td>
        <td><span class="etiqueta ${cor}">${s}</span></td>
        <td class="direita">${w ? `<a class="botao secundario pequeno" target="_blank" rel="noopener" href="${w}">${c.dias > 30 ? 'Reativar' : 'WhatsApp'}</a>` : ''}</td></tr>`; }).join('')}
      </tbody></table>${clientes.length ? '' : SM.vazio('Nenhum cliente neste filtro.')}</div>`;
});
