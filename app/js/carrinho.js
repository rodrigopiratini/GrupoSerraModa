/* =====================================================================
   GRUPO SERRA MODA — CARRINHO (vários fornecedores, um pedido por fornecedor)
   ===================================================================== */


/* =====================================================================
   BLOCO 01 — CONTADOR DO CARRINHO NO TOPO
   ===================================================================== */
SM.atualizarCarrinhoQtd = async () => {
  if (!SM.estado.lojista) return;
  try {
    const itens = await SM.q(SM.db.from('carrinho_itens').select('quantidade').eq('lojista_id', SM.estado.lojista.id));
    const total = itens.reduce((s, i) => s + i.quantidade, 0);
    const el = SM.$('#carrinho-qtd');
    el.textContent = total > 99 ? '99+' : total;
    el.hidden = total === 0;
  } catch (e) { console.error(e); }
};


/* =====================================================================
   BLOCO 02 — CARREGA O CARRINHO AGRUPADO POR FORNECEDOR
   ===================================================================== */
SM.carregarCarrinho = async () => {
  const lojista = SM.estado.lojista.id;
  const itens = await SM.q(SM.db.from('carrinho_itens')
    .select('variacao_id,quantidade,produto_variacoes(id,cor,tamanho,estoque,ativo,'
      + 'produtos(id,nome,referencia,preco,preco_promocional,ativo,fornecedor_id,produto_fotos(url,ordem)))')
    .eq('lojista_id', lojista).order('atualizado_em'));

  const fornIds = [...new Set(itens.map((i) => i.produto_variacoes?.produtos?.fornecedor_id).filter(Boolean))];
  const [fornecedores, condicoes, credito, saldos, especiais] = await Promise.all([
    fornIds.length ? SM.q(SM.db.from('fornecedores')
      .select('id,nome_fantasia,logo_url,situacao,pedido_minimo_valor,pedido_minimo_pecas,whatsapp').in('id', fornIds)) : [],
    fornIds.length ? SM.q(SM.db.from('condicoes_pagamento').select('id,fornecedor_id,lojista_id,forma,prazos,descricao')
      .in('fornecedor_id', fornIds).eq('ativo', true).or(`lojista_id.is.null,lojista_id.eq.${lojista}`).order('forma')) : [],
    SM.q(SM.db.rpc('resumo_credito', { p_lojista: lojista })),
    fornIds.length ? SM.q(SM.db.from('v_cashback_saldos').select('fornecedor_id,saldo').eq('lojista_id', lojista).in('fornecedor_id', fornIds)) : [],
    fornIds.length ? SM.q(SM.db.from('cliente_condicoes').select('fornecedor_id,desconto_pct,so_a_vista,bloqueado').eq('lojista_id', lojista).in('fornecedor_id', fornIds)).catch(() => []) : [],
  ]);
  const especial = Object.fromEntries(especiais.map((x) => [x.fornecedor_id, x]));
  const cashPorMarca = Object.fromEntries(saldos.map((x) => [x.fornecedor_id, Number(x.saldo)]));

  const grupos = fornecedores.map((f) => {
    const seus = itens.filter((i) => i.produto_variacoes?.produtos?.fornecedor_id === f.id).map((i) => {
      const v = i.produto_variacoes;
      const p = v.produtos;
      const preco = Number(p.preco_promocional ?? p.preco);
      const problema = !v.ativo || !p.ativo || f.situacao !== 'ativo' ? 'Indisponível'
        : v.estoque != null && v.estoque < i.quantidade ? `Só ${v.estoque} em estoque` : null;
      return { ...i, v, p, preco, total: preco * i.quantidade, problema };
    });
    const subtotal = seus.reduce((s, i) => s + i.total, 0);
    const pecas = seus.reduce((s, i) => s + i.quantidade, 0);
    const faltaValor = Math.max(0, Number(f.pedido_minimo_valor) - subtotal);
    const faltaPecas = Math.max(0, f.pedido_minimo_pecas - pecas);
    // Condição específica para este lojista aparece primeiro
    const cc = especial[f.id] || {};
    const desc = Math.round(subtotal * Number(cc.desconto_pct || 0)) / 100;
    const conds = condicoes.filter((c) => c.fornecedor_id === f.id)
      .sort((a, b) => (b.lojista_id ? 1 : 0) - (a.lojista_id ? 1 : 0));
    // Cashback desta marca: só pode ser usado em compras dela mesma (quem paga é a marca)
    const cashback = cashPorMarca[f.id] || 0;
    const usarCash = SM.usarCashback[f.id] !== false && cashback > 0;
    const cashUso = usarCash ? Math.min(cashback, subtotal - desc) : 0;
    return { f, itens: seus, subtotal, pecas, faltaValor, faltaPecas, conds, cashback, usarCash, cashUso, cc, desc };
  }).sort((a, b) => a.f.nome_fantasia.localeCompare(b.f.nome_fantasia));

  return { grupos, credito };
};


/* =====================================================================
   BLOCO 03 — TELA DO CARRINHO
   ===================================================================== */
SM.escolhasPagto = {}; // lembra a forma escolhida por fornecedor enquanto a tela está aberta
SM.usarCashback = {};  // por fornecedor: false = lojista desmarcou o uso do cashback daquela marca

SM.rota('carrinho', async (tela) => {
  const { grupos, credito } = await SM.carregarCarrinho();
  const l = SM.estado.lojista;

  if (!grupos.length) {
    tela.innerHTML = `<h1>Carrinho</h1>${SM.vazio('Seu carrinho está vazio.',
      '<a class="botao" href="#/catalogo">Ver catálogo</a> <a class="botao secundario" href="#/pedidos">Repetir um pedido</a>')}`;
    return;
  }

  const totalProdutos = grupos.reduce((s, g) => s + g.subtotal, 0);
  const cashTotal = grupos.reduce((s, g) => s + g.cashUso, 0);
  const descTotal = grupos.reduce((s, g) => s + g.desc, 0);
  const totalGeral = totalProdutos - cashTotal - descTotal;
  const pecasGeral = grupos.reduce((s, g) => s + g.pecas, 0);

  const opcaoHtml = (g, c) => {
    const aPrazo = SM.ehAPrazo(c.prazos);
    const fp = SM.formaInfo(c.forma);
    const liberavel = fp.garantia && fp.aprovacao !== 'nunca';   // acima do limite, vai para a liberação do shopping
    let motivo = '', dica = '';
    if (g.cc.bloqueado) motivo = 'marca não está atendendo sua loja pelo app';
    else if (fp.garantia && !l.afiliado_id) motivo = `${fp.nome} só para lojas que vêm com guia (o guia responde pela inadimplência)`;
    else if (aPrazo && g.cc.so_a_vista) motivo = 'com esta marca sua loja compra só à vista';
    else if (aPrazo && l.bloqueio_prazo) motivo = 'compras a prazo suspensas pelo shopping';
    else if (aPrazo && credito.pendencia) motivo = 'bloqueado por título em atraso';
    else if (aPrazo && Number(credito.disponivel) < g.subtotal - g.desc) {
      if (liberavel) dica = `acima do seu limite (${SM.reais(credito.disponivel)}): o pedido passa pela liberação do shopping`;
      else motivo = `limite disponível ${SM.reais(credito.disponivel)}`;
    } else if (fp.garantia && fp.aprovacao === 'sempre') dica = 'passa pela liberação do shopping antes de seguir para a marca';
    const marcado = SM.escolhasPagto[g.f.id] === c.id && !motivo;
    return `<label class="opcao-pagto ${motivo ? 'desabilitada' : ''}">
      <input type="radio" name="pg-${g.f.id}" value="${c.id}" ${motivo ? 'disabled' : ''} ${marcado ? 'checked' : ''}>
      <span><b>${SM.esc(SM.textoCondicao(c.forma, c.prazos))}</b>
        ${c.lojista_id ? '<span class="etiqueta ok">condição especial</span>' : ''}
        ${c.descricao ? `<br><span class="pequeno suave">${SM.esc(c.descricao)}</span>` : ''}
        ${motivo ? `<br><span class="pequeno" style="color:var(--erro)">${motivo}</span>` : ''}
        ${dica ? `<br><span class="pequeno" style="color:var(--alerta)">🔒 ${dica}</span>` : ''}</span></label>`;
  };

  tela.innerHTML = `
    <div class="titulo-tela"><h1>Carrinho</h1>
      <span class="suave">${grupos.length} fornecedor(es) • ${pecasGeral} peças</span></div>
    <div class="carrinho-layout">
      <div>
        ${grupos.map((g) => `
        <section class="cartao grupo-forn" data-forn="${g.f.id}">
          <h2><a href="#/fornecedor/${g.f.id}" style="text-decoration:none">${SM.esc(g.f.nome_fantasia)}</a>
            <span class="espaco"></span><span class="preco">${SM.reais(g.subtotal)}</span></h2>
          ${g.itens.map((i) => `
          <div class="item-carrinho">
            <a href="#/produto/${i.p.id}">${SM.foto(SM.primeiraFoto(i.p.produto_fotos), i.p.nome)}</a>
            <div><b>${SM.esc(i.p.nome)}</b><br>
              <span class="pequeno suave">${SM.esc(i.v.cor)} • ${SM.esc(i.v.tamanho)} • ${SM.reais(i.preco)}/peça</span>
              ${i.problema ? `<br><span class="etiqueta erro">${SM.esc(i.problema)}</span>` : ''}
              <div class="linha-flex" style="margin-top:.35rem">
                <span class="qtd"><button data-mais="-1" data-var="${i.variacao_id}">−</button>
                  <input type="number" min="0" value="${i.quantidade}" data-qtd="${i.variacao_id}">
                  <button data-mais="1" data-var="${i.variacao_id}">+</button></span>
                <button class="link pequeno" data-remover="${i.variacao_id}">remover</button>
              </div></div>
            <b>${SM.reais(i.total)}</b>
          </div>`).join('')}
          ${g.faltaValor > 0 || g.faltaPecas > 0 ? `
            <p class="pequeno" style="color:var(--alerta);margin-bottom:0">
              Pedido mínimo: falta ${[g.faltaValor > 0 ? SM.reais(g.faltaValor) : '', g.faltaPecas > 0 ? `${g.faltaPecas} peça(s)` : '']
                .filter(Boolean).join(' e ')}</p>
            <div class="barra"><span style="width:${Math.min(100, Number(g.f.pedido_minimo_valor) > 0
              ? (g.subtotal / g.f.pedido_minimo_valor) * 100 : (g.pecas / g.f.pedido_minimo_pecas) * 100)}%"></span></div>` : ''}
          ${g.cashback > 0 ? `<label class="cashback-uso"><input type="checkbox" data-cash="${g.f.id}" ${g.usarCash ? 'checked' : ''}>
            <span>Usar meu cashback da <b>${SM.esc(g.f.nome_fantasia)}</b>:
              <b style="color:var(--ok)">− ${SM.reais(Math.min(g.cashback, g.subtotal))}</b> neste pedido
              <br><span class="pequeno suave">Saldo nesta marca: ${SM.reais(g.cashback)} • o cashback de cada marca só vale nas compras dela</span></span></label>` : ''}
          ${g.desc > 0 ? `<div class="linha-total" style="color:var(--ok)"><span>Desconto especial da marca (${Number(g.cc.desconto_pct).toLocaleString('pt-BR')}%)</span><span>− ${SM.reais(g.desc)}</span></div>` : ''}
          <h3 class="mt">Forma de pagamento</h3>
          ${g.conds.length ? `<div class="opcoes-pagto">${g.conds.map((c) => opcaoHtml(g, c)).join('')}</div>`
            : '<p class="suave pequeno">Este fornecedor ainda não cadastrou formas de pagamento. Fale com ele pelo WhatsApp.</p>'}
        </section>`).join('')}
      </div>

      <aside class="cartao resumo">
        <h2>Resumo</h2>
        ${grupos.map((g) => `<div class="linha-total"><span>${SM.esc(g.f.nome_fantasia)}</span><span>${SM.reais(g.subtotal)}</span></div>`).join('')}
        ${descTotal > 0 ? `<div class="linha-total" style="color:var(--ok)"><span>Descontos especiais</span><span>− ${SM.reais(descTotal)}</span></div>` : ''}
        ${cashTotal > 0 ? `<div class="linha-total" style="color:var(--ok)"><span>Cashback usado</span><span>− ${SM.reais(cashTotal)}</span></div>` : ''}
        <div class="linha-total forte"><span>Total</span><span>${SM.reais(totalGeral)}</span></div>
        <div class="margem-box pequeno">
          Revendendo com markup <b>${Number(l.markup_padrao || 2.2).toFixed(1)}x</b>, estas peças viram
          <b>${SM.reais(totalProdutos * Number(l.markup_padrao || 2.2))}</b> em vendas na sua loja —
          <b style="color:var(--ok)">${SM.reais(totalProdutos * Number(l.markup_padrao || 2.2) - totalGeral)} de lucro bruto</b>${cashTotal > 0 ? ', já contando o cashback' : ''}.
        </div>
        <p class="pequeno suave">Frete combinado com cada fornecedor na confirmação.</p>
        <div class="pequeno" style="background:#f6f2ef;border-radius:10px;padding:.6rem .75rem;margin:.75rem 0">
          Crédito a prazo disponível: <b>${SM.reais(credito.disponivel)}</b>
          ${credito.pendencia ? '<br><span style="color:var(--erro)">Compra a prazo bloqueada: há título em atraso.</span>' : ''}
        </div>
        <div class="campo"><label>Observação para os fornecedores</label>
          <textarea id="obs" rows="2" placeholder="Opcional"></textarea></div>
        <button class="botao largo" id="finalizar" ${l.situacao !== 'aprovado' ? 'disabled' : ''}>Finalizar pedido</button>
        ${l.situacao !== 'aprovado' ? '<p class="pequeno suave centro">Disponível após a aprovação do seu cadastro.</p>' : ''}
      </aside>
    </div>`;

  // Usar ou não o cashback de cada marca
  SM.$$('[data-cash]', tela).forEach((c) => c.addEventListener('change', () => {
    SM.usarCashback[c.dataset.cash] = c.checked;
    SM.mostrarTela();
  }));

  // Guardar a escolha de pagamento
  SM.$$('.opcoes-pagto input', tela).forEach((r) => r.addEventListener('change', () => {
    SM.escolhasPagto[r.name.slice(3)] = r.value;
  }));

  // Alterar quantidades (+ / − / digitar / remover)
  const mudarQtd = async (variacao, qtd) => {
    try {
      const lojista = SM.estado.lojista.id;
      if (qtd <= 0) await SM.q(SM.db.from('carrinho_itens').delete().eq('lojista_id', lojista).eq('variacao_id', variacao));
      else await SM.q(SM.db.from('carrinho_itens').update({ quantidade: qtd }).eq('lojista_id', lojista).eq('variacao_id', variacao));
      SM.atualizarCarrinhoQtd();
      SM.mostrarTela();
    } catch (e) { SM.erro(e); }
  };
  SM.$$('[data-mais]', tela).forEach((b) => b.addEventListener('click', () => {
    const campo = SM.$(`[data-qtd="${b.dataset.var}"]`, tela);
    mudarQtd(b.dataset.var, (parseInt(campo.value, 10) || 0) + Number(b.dataset.mais));
  }));
  SM.$$('[data-qtd]', tela).forEach((c) => c.addEventListener('change', () => mudarQtd(c.dataset.qtd, parseInt(c.value, 10) || 0)));
  SM.$$('[data-remover]', tela).forEach((b) => b.addEventListener('click', () => mudarQtd(b.dataset.remover, 0)));

  // Finalizar
  SM.$('#finalizar').addEventListener('click', (ev) => SM.ocupado(ev.currentTarget, async () => {
    const pagamentos = [];
    for (const g of grupos) {
      const marcado = SM.$(`input[name="pg-${g.f.id}"]:checked`, tela);
      if (!marcado) {
        SM.$(`[data-forn="${g.f.id}"]`, tela).scrollIntoView({ behavior: 'smooth', block: 'center' });
        return SM.aviso(`Escolha a forma de pagamento para ${g.f.nome_fantasia}.`, 'erro');
      }
      pagamentos.push({ fornecedor_id: g.f.id, condicao_id: marcado.value, usar_cashback: g.usarCash });
    }
    try {
      const grupo = await SM.q(SM.db.rpc('finalizar_carrinho', {
        p_lojista: SM.estado.lojista.id, p_pagamentos: pagamentos, p_observacao: SM.$('#obs').value.trim() || null }));
      SM.escolhasPagto = {};
      SM.atualizarCarrinhoQtd();
      SM.ir(`#/concluido/${grupo}`);
    } catch (e) { SM.erro(e); }
  }));
});


/* =====================================================================
   BLOCO 04 — PEDIDO ENVIADO (tela de sucesso)
   ===================================================================== */
SM.rota('concluido', async (tela, grupo) => {
  const pedidos = await SM.q(SM.db.from('pedidos')
    .select('id,numero,total,forma_pagamento,prazos,fornecedores(nome_fantasia,whatsapp)')
    .eq('grupo_id', grupo).order('numero'));
  tela.innerHTML = `
    <div class="cartao centro" style="max-width:620px;margin:0 auto">
      <svg viewBox="0 0 24 24" style="width:56px;height:56px;color:var(--ok)"><path d="M20 6 9 17l-5-5"/></svg>
      <h1>Pedido enviado!</h1>
      <p class="suave">Cada fornecedor recebeu o seu pedido e vai confirmar a disponibilidade, o frete e a data de envio.
      O pagamento é feito direto com cada fornecedor, na forma escolhida.</p>
      <div class="lista mt" style="text-align:left">
        ${pedidos.map((p) => {
          const w = SM.linkWhats(p.fornecedores.whatsapp, `Olá! Acabei de fazer o pedido nº ${p.numero} pelo app Serra Moda Atacado.`);
          return `<div class="cartao linha-flex">
            <div style="flex:1"><b>Pedido nº ${p.numero}</b> — ${SM.esc(p.fornecedores.nome_fantasia)}<br>
              <span class="pequeno suave">${SM.esc(SM.textoCondicao(p.forma_pagamento, p.prazos))}</span></div>
            <b>${SM.reais(p.total)}</b>
            ${w ? `<a class="botao secundario pequeno" target="_blank" rel="noopener" href="${w}">WhatsApp</a>` : ''}
          </div>`;
        }).join('')}
      </div>
      <div class="linha-flex mt" style="justify-content:center">
        <a class="botao" href="#/pedidos">Acompanhar pedidos</a>
        <a class="botao secundario" href="#/inicio">Continuar comprando</a>
      </div>
    </div>`;
});
