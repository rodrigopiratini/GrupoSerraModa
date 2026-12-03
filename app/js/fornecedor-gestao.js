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
          <span class="pequeno suave">Com guia presente, vale a comissão presencial dele nesta venda.</span></div>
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
    SM.$('#entregue').disabled = precisaAprovar;
    if (precisaAprovar) SM.$('#entregue').checked = false;
    el.innerHTML = (cc.bloqueado ? '<span class="etiqueta erro">Cliente bloqueado nas suas configurações</span><br>' : '')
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
   BLOCO 02 — FINANCEIRO (recebíveis, garantia e comissões)
   ===================================================================== */
SM.rota('f/financeiro', async (tela, _p, busca) => {
  const f = SM.estado.fornecedor;
  const filtro = busca.get('f') || 'receber';
  const [titulos, comissoes, garantias] = await Promise.all([
    SM.q(SM.db.from('v_titulos').select('*').eq('fornecedor_id', f.id).order('vencimento').limit(1500)),
    SM.q(SM.db.from('v_comissoes_shopping').select('*').eq('fornecedor_id', f.id).order('competencia', { ascending: false }).limit(12)),
    SM.q(SM.db.from('inadimplencias').select('*,titulos!inner(valor,vencimento,fornecedor_id,lojista_id,pedido_id,lojistas(nome_fantasia))')
      .eq('titulos.fornecedor_id', f.id).order('registrada_em', { ascending: false })),
  ]);
  const hoje = new Date().toISOString().slice(0, 10);
  const mes = hoje.slice(0, 7);
  const soma = (l) => l.reduce((s, t) => s + Number(t.valor), 0);
  const aReceber = titulos.filter((t) => t.situacao === 'aberto');
  const vencidos = titulos.filter((t) => ['vencido', 'inadimplente'].includes(t.situacao));
  const recebidosMes = titulos.filter((t) => t.situacao === 'pago' && String(t.pago_em).startsWith(mes));
  const listas = { receber: aReceber, vencidos, recebidos: titulos.filter((t) => t.situacao === 'pago').sort((a, b) => String(b.pago_em).localeCompare(String(a.pago_em))).slice(0, 200) };

  const tabelaTitulos = (lista) => lista.length ? `<div class="cartao rolagem"><p class="pequeno suave" style="margin-top:0">Clique na parcela para ajustar vencimento/valor, dar baixa ou estornar.</p><table class="tabela clicavel">
    <thead><tr><th>Vencimento</th><th>Cliente</th><th>Pedido</th><th>Parcela</th><th>Forma</th><th class="num">Valor</th><th>Situação</th><th></th></tr></thead>
    <tbody>${lista.map((t) => `<tr ${SM.ab('titulo', t.id)}><td>${SM.data(t.vencimento)}${t.dias_atraso > 0 ? `<br><span class="pequeno" style="color:var(--erro)">${t.dias_atraso}d de atraso</span>` : ''}</td>
      <td><a href="#" ${SM.ab('cliente', t.lojista_id)}>${SM.esc(t.lojista_nome)}</a></td><td><a href="#" ${SM.ab('pedido', t.pedido_id)}>nº ${t.pedido_numero}</a></td><td>${t.parcela}/${t.total_parcelas}</td>
      <td>${SM.esc(SM.nomes.forma[t.forma] || t.forma)}</td><td class="num">${SM.reais(t.valor)}</td><td>${SM.etiqueta('titulo', t.situacao)}</td>
      <td class="direita">${['aberto', 'vencido', 'inadimplente'].includes(t.situacao) ? `<button class="botao secundario pequeno" data-baixa="${t.id}">Dar baixa</button>` : ''}
        ${SM.botaoGarantia(t)}</td></tr>`).join('')}</tbody></table></div>`
    : SM.vazio('Nada por aqui.');
  const nomesGar = { em_analise: ['Em análise', 'alerta'], coberta: ['Coberta pelo shopping', 'ok'], recusada: ['Recusada', 'erro'], recuperada: ['Recuperada', 'info'] };

  tela.innerHTML = `${SM.cabecalho('Financeiro', 'Recebíveis, garantia do shopping e extrato de comissões.')}
    <div class="indicadores quatro">
      ${SM.indicador('A receber', SM.reais(soma(aReceber)), `${aReceber.length} parcelas`, 'destaque', 'lista|aberto')}
      ${SM.indicador('Em atraso', SM.reais(soma(vencidos)), `${vencidos.length} parcelas`, vencidos.length ? 'erro' : 'ok', 'lista|atraso')}
      ${SM.indicador('Recebido no mês', SM.reais(recebidosMes.reduce((s, t) => s + Number(t.valor_pago || t.valor), 0)))}
      ${SM.indicador('Coberto pela garantia', SM.reais(garantias.filter((g) => g.status === 'coberta').reduce((s, g) => s + Number(g.valor_coberto || 0), 0)), 'valor que o shopping pagou por calotes')}
    </div>
    <div class="chips">${[['receber', 'A receber'], ['vencidos', 'Em atraso'], ['recebidos', 'Recebidos'], ['garantia', 'Garantia'], ['comissoes', 'Comissões']]
      .map(([k, n]) => `<a class="chip ${k === filtro ? 'ativo' : ''}" href="#/f/financeiro?f=${k}">${n}</a>`).join('')}</div>
    ${filtro === 'garantia' ? (garantias.length ? `<div class="cartao rolagem"><table class="tabela clicavel"><thead><tr><th>Registrada</th><th>Cliente</th><th>Vencimento</th>
        <th class="num">Valor</th><th>Situação</th><th>Decisão do shopping</th></tr></thead><tbody>${garantias.map((g) => `<tr ${SM.ab('titulo', g.titulo_id)}><td>${SM.data(g.registrada_em)}</td>
        <td>${SM.esc(g.titulos.lojistas?.nome_fantasia)}</td><td>${SM.data(g.titulos.vencimento)}</td><td class="num">${SM.reais(g.titulos.valor)}</td>
        <td><span class="etiqueta ${nomesGar[g.status][1]}">${nomesGar[g.status][0]}</span></td><td class="pequeno">${SM.esc(g.decisao || '—')}</td></tr>`).join('')}</tbody></table></div>`
        : SM.vazio('Nenhum acionamento de garantia. Ótimo sinal!'))
      : filtro === 'comissoes' ? `<div class="cartao rolagem"><table class="tabela clicavel"><thead><tr><th>Mês</th><th class="num">Pedidos</th><th class="num">Vendas</th>
        <th class="num">Comissão do shopping</th><th class="num">Se fosse com guia (13%)</th><th class="num">Economia</th></tr></thead><tbody>${comissoes.map((c) => `<tr ${SM.ab('lista', 'mes:' + c.competencia.slice(0, 7))}>
        <td>${SM.mesCurto(c.competencia.slice(0, 7))}</td><td class="num">${c.pedidos}</td><td class="num">${SM.reais(c.vendas)}</td><td class="num">${SM.reais(c.comissao)}</td>
        <td class="num suave">${SM.reais(c.vendas * 0.13)}</td><td class="num" style="color:var(--ok)"><b>${SM.reais(c.vendas * 0.13 - c.comissao)}</b></td></tr>`).join('')}</tbody></table>
        <p class="pequeno suave">A economia considera o modelo antigo (3% shopping + 10% guia). Comissões de afiliados, quando houver, são descontadas à parte.</p></div>`
      : tabelaTitulos(listas[filtro] || aReceber)}`;
  SM.ligarAcoesTitulos(tela);
});


/* =====================================================================
   BLOCO 03 — MARKETING (impulsionar produtos e criar promoções)
   ===================================================================== */
SM.rota('f/marketing', async (tela) => {
  const f = SM.estado.fornecedor;
  const [anuncios, produtos, promos] = await Promise.all([
    SM.q(SM.db.from('impulsionamentos').select('*,produtos(nome,referencia,produto_fotos(url,ordem))').eq('fornecedor_id', f.id).order('criado_em', { ascending: false })),
    SM.q(SM.db.from('produtos').select('id,nome,referencia').eq('fornecedor_id', f.id).eq('ativo', true).order('nome')),
    SM.q(SM.db.from('promocoes').select('*,promocao_produtos(produto_id)').eq('fornecedor_id', f.id).order('criado_em', { ascending: false })),
  ]);
  const st = { pendente: ['Aguardando aprovação', 'alerta'], ativo: ['No ar', 'ok'], recusado: ['Recusado', 'erro'], encerrado: ['Encerrado', ''] };
  const impTot = anuncios.reduce((s, a) => s + a.impressoes, 0), cliTot = anuncios.reduce((s, a) => s + a.cliques, 0);

  tela.innerHTML = `${SM.cabecalho('Marketing', 'Apareça primeiro para milhares de lojistas do Brasil inteiro.')}
    <div class="indicadores quatro">
      ${SM.indicador('Visualizações dos anúncios', impTot.toLocaleString('pt-BR'), '', 'destaque')}
      ${SM.indicador('Cliques', cliTot.toLocaleString('pt-BR'), `Taxa de clique ${impTot ? ((cliTot / impTot) * 100).toFixed(1) : 0}%`)}
      ${SM.indicador('Anúncios no ar', anuncios.filter((a) => a.status === 'ativo').length)}
      ${SM.indicador('Promoções ativas', promos.filter((p) => p.ativo && (!p.fim || p.fim > new Date().toISOString())).length)}
    </div>
    <div class="grade-painel">
      <form id="f-imp" class="cartao c6"><h2>Impulsionar um produto</h2>
        <p class="pequeno suave" style="margin-top:0">O produto aparece em "Em destaque" na tela inicial de todos os lojistas.</p>
        <div class="grade-campos">
          <div class="campo inteiro"><label>Produto</label><select name="produto_id" required>${produtos.map((p) => `<option value="${p.id}">${SM.esc(p.referencia || '')} — ${SM.esc(p.nome)}</option>`).join('')}</select></div>
          <div class="campo"><label>Dias</label><input name="dias" type="number" min="1" max="60" value="7"></div>
          <div class="campo"><label>Investimento por dia (R$)</label>${SM.moeda.campo('valor', 20)}</div>
        </div>
        <div class="margem-box pequeno" id="estimativa"></div>
        <button class="botao">Solicitar impulsionamento</button>
      </form>
      <form id="f-promo" class="cartao c6"><h2>Criar promoção</h2>
        <div class="grade-campos">
          <div class="campo inteiro"><label>Título</label><input name="titulo" required placeholder="Ex.: Queima de estoque verão"></div>
          <div class="campo"><label>Desconto anunciado (%)</label><input name="desconto" type="number" min="1" max="90" value="15"></div>
          <div class="campo"><label>Válida até</label><input name="fim" type="date" required value="${new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10)}"></div>
          <div class="campo inteiro"><label>Produtos da promoção</label>
            <div style="max-height:150px;overflow:auto;border:1px solid var(--linha);border-radius:10px;padding:.5rem">
              ${produtos.map((p) => `<label class="linha-flex pequeno"><input type="checkbox" name="prod" value="${p.id}"> ${SM.esc(p.nome)}</label>`).join('')}</div></div>
        </div>
        <button class="botao">Publicar promoção</button>
      </form>
      <div class="cartao c12"><h2>Meus anúncios</h2>
        ${anuncios.length ? `<div class="rolagem"><table class="tabela"><thead><tr><th></th><th>Produto</th><th>Período</th><th class="num">Investimento</th>
          <th class="num">Visualizações</th><th class="num">Cliques</th><th class="num">Custo por clique</th><th>Situação</th></tr></thead><tbody>${anuncios.map((a) => {
            const dias = Math.round((new Date(a.fim) - new Date(a.inicio)) / 86400000) + 1; const total = dias * a.valor_diario;
            return `<tr><td><div class="mini-foto">${SM.foto(SM.primeiraFoto(a.produtos?.produto_fotos), a.produtos?.nome)}</div></td>
            <td><b>${SM.esc(a.produtos?.nome)}</b></td><td>${SM.data(a.inicio)} a ${SM.data(a.fim)}</td><td class="num">${SM.reais(total)}</td>
            <td class="num">${a.impressoes.toLocaleString('pt-BR')}</td><td class="num">${a.cliques.toLocaleString('pt-BR')}</td>
            <td class="num">${a.cliques ? SM.reais(total / a.cliques) : '—'}</td><td><span class="etiqueta ${st[a.status][1]}">${st[a.status][0]}</span></td></tr>`; }).join('')}
          </tbody></table></div>` : '<p class="suave">Nenhum anúncio ainda.</p>'}
      </div>
      <div class="cartao c12"><h2>Minhas promoções <span class="espaco"></span><span class="pequeno suave">clique para editar</span></h2>
        ${promos.length ? `<div class="rolagem"><table class="tabela clicavel"><thead><tr><th>Promoção</th><th>Desconto</th><th>Produtos</th><th>Período</th><th>Situação</th><th></th></tr></thead>
          <tbody>${promos.map((p) => { const [n, c] = SM.situacaoPromo(p); return `<tr ${SM.ab('promocao', p.id)}>
            <td><b>${SM.esc(p.titulo)}</b>${p.descricao ? `<br><span class="pequeno suave">${SM.esc(p.descricao)}</span>` : ''}</td>
            <td><span class="etiqueta alerta">${Number(p.desconto_pct || 0)}% OFF</span></td><td>${p.promocao_produtos.length}</td>
            <td class="pequeno">${SM.data(p.inicio)} a ${p.fim ? SM.data(p.fim) : 'sem fim'}</td><td><span class="etiqueta ${c}">${n}</span></td>
            <td class="direita"><span class="link pequeno">✎ editar</span></td></tr>`; }).join('')}</tbody></table></div>`
          : '<p class="suave">Nenhuma promoção criada.</p>'}
      </div>
    </div>`;

  const fi = SM.$('#f-imp');
  const estimar = () => {
    const dias = Number(fi.dias.value) || 0, v = SM.moeda.ler(fi.valor.value) || 0;
    SM.$('#estimativa').innerHTML = `Investimento total <b>${SM.reais(dias * v)}</b> • estimativa de <b>${Math.round(dias * v * 9).toLocaleString('pt-BR')}</b> visualizações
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
  const fp = SM.$('#f-promo');
  fp.addEventListener('submit', (ev) => {
    ev.preventDefault();
    const prods = SM.$$('input[name=prod]:checked', fp).map((i) => i.value);
    if (!prods.length) return SM.aviso('Escolha ao menos um produto.', 'erro');
    SM.ocupado(SM.$('button', fp), async () => {
      try {
        const pr = await SM.q(SM.db.from('promocoes').insert({ fornecedor_id: f.id, titulo: fp.titulo.value, desconto_pct: Number(fp.desconto.value),
          fim: fp.fim.value + 'T23:59:59' }).select('id').single());
        await SM.q(SM.db.from('promocao_produtos').insert(prods.map((id) => ({ promocao_id: pr.id, produto_id: id }))));
        SM.aviso('Promoção publicada!', 'ok'); SM.mostrarTela();
      } catch (e) { SM.erro(e); }
    });
  });
});


/* =====================================================================
   BLOCO 03B — EDITAR PROMOÇÃO (abre na gaveta de detalhes)
   ===================================================================== */
SM.situacaoPromo = (p) => {
  const agora = new Date();
  if (!p.ativo) return ['Pausada', ''];
  if (p.fim && new Date(p.fim) < agora) return ['Encerrada', ''];
  if (new Date(p.inicio) > agora) return ['Agendada', 'info'];
  return ['No ar', 'ok'];
};

SM.detalhes.promocao = async (id) => {
  const f = SM.estado.fornecedor;
  const [pr, produtos] = await Promise.all([
    SM.q(SM.db.from('promocoes').select('*,promocao_produtos(produto_id)').eq('id', id).single()),
    SM.q(SM.db.from('produtos').select('id,nome,referencia,preco,preco_promocional').eq('fornecedor_id', f.id).eq('ativo', true).order('nome')),
  ]);
  const marcados = new Set(pr.promocao_produtos.map((x) => x.produto_id));
  // Quanto os produtos da promoção venderam desde o início dela
  const itens = marcados.size ? await SM.q(SM.db.from('pedido_itens').select('quantidade,total,produto_id,pedidos!inner(status,criado_em,fornecedor_id)')
    .in('produto_id', [...marcados]).eq('pedidos.fornecedor_id', f.id).in('pedidos.status', SM.validos).gte('pedidos.criado_em', pr.inicio).limit(3000)) : [];
  const [sit, cor] = SM.situacaoPromo(pr);
  const dia = (d) => (d ? String(d).slice(0, 10) : '');

  const html = `
    <div class="titulo-tela" style="margin-bottom:.5rem"><h2 style="margin:0">${SM.esc(pr.titulo)}</h2><span class="etiqueta ${cor}">${sit}</span></div>
    <div class="indicadores quatro">
      ${SM.indicador('Peças vendidas na promoção', itens.reduce((s, i) => s + i.quantidade, 0), `desde ${SM.data(pr.inicio)}`, 'destaque')}
      ${SM.indicador('Faturado', SM.reais(itens.reduce((s, i) => s + Number(i.total), 0)))}
      ${SM.indicador('Produtos', marcados.size)}
      ${SM.indicador('Desconto anunciado', `${Number(pr.desconto_pct || 0)}%`)}
    </div>
    <form class="cartao destaque-borda" id="f-ed-promo"><h3>Editar promoção</h3>
      <div class="grade-campos">
        <div class="campo inteiro"><label>Título</label><input name="titulo" required value="${SM.esc(pr.titulo)}"></div>
        <div class="campo inteiro"><label>Descrição (aparece para o lojista)</label><input name="descricao" value="${SM.esc(pr.descricao || '')}" placeholder="Ex.: Só até domingo, enquanto durar o estoque"></div>
        <div class="campo"><label>Desconto anunciado (%)</label><input name="desconto" type="number" min="1" max="90" step="0.5" value="${Number(pr.desconto_pct || 0)}"></div>
        <div class="campo"><label>Começa em</label><input name="inicio" type="date" required value="${dia(pr.inicio)}"></div>
        <div class="campo"><label>Termina em</label><input name="fim" type="date" value="${dia(pr.fim)}"></div>
        <div class="campo"><label>Situação</label><select name="ativo"><option value="1" ${pr.ativo ? 'selected' : ''}>Ativa</option><option value="0" ${pr.ativo ? '' : 'selected'}>Pausada</option></select></div>
        <div class="campo inteiro"><label>Produtos da promoção <span class="pequeno suave">(<a href="#" id="marcar-todos">marcar todos</a> • <a href="#" id="desmarcar">desmarcar</a>)</span></label>
          <input class="entrada mb" id="filtro-prod" placeholder="Filtrar por nome ou referência">
          <div id="lista-prod" style="max-height:260px;overflow:auto;border:1px solid var(--linha);border-radius:10px;padding:.5rem">
            ${produtos.map((x) => `<label class="linha-flex pequeno" data-busca="${SM.esc(`${x.nome} ${x.referencia || ''}`.toLowerCase())}"><input type="checkbox" name="prod" value="${x.id}" ${marcados.has(x.id) ? 'checked' : ''}>
              ${SM.esc(x.referencia || '')} — ${SM.esc(x.nome)} <span class="espaco"></span><span class="suave">${SM.reais(x.preco_promocional ?? x.preco)}</span></label>`).join('')}</div></div>
      </div>
      <div class="linha-flex mt"><button type="button" class="botao perigo secundario" id="excluir-promo">Excluir</button>
        ${pr.ativo && !(pr.fim && new Date(pr.fim) < new Date()) ? '<button type="button" class="botao secundario" id="encerrar-promo">Encerrar hoje</button>' : ''}
        <span class="espaco"></span><button class="botao">Salvar alterações</button></div>
    </form>`;

  const ligar = (el) => {
    const fm = SM.$('#f-ed-promo', el);
    SM.$('#filtro-prod', el).addEventListener('input', (ev) => {
      const q = ev.target.value.toLowerCase();
      SM.$$('[data-busca]', el).forEach((l) => { l.style.display = l.dataset.busca.includes(q) ? '' : 'none'; });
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
          await SM.q(SM.db.from('promocoes').update({ titulo: fm.titulo.value, descricao: fm.descricao.value || null, desconto_pct: Number(fm.desconto.value) || 0,
            inicio: fm.inicio.value + 'T00:00:00', fim: fm.fim.value ? fm.fim.value + 'T23:59:59' : null, ativo: fm.ativo.value === '1' }).eq('id', pr.id));
          const tirar = [...marcados].filter((x) => !prods.includes(x)), por = prods.filter((x) => !marcados.has(x));
          if (tirar.length) await SM.q(SM.db.from('promocao_produtos').delete().eq('promocao_id', pr.id).in('produto_id', tirar));
          if (por.length) await SM.q(SM.db.from('promocao_produtos').insert(por.map((x) => ({ promocao_id: pr.id, produto_id: x }))));
          SM.aviso('Promoção atualizada!', 'ok'); SM.recarregarGaveta();
        } catch (e) { SM.erro(e); }
      });
    });
    SM.$('#encerrar-promo', el)?.addEventListener('click', async () => {
      if (!(await SM.confirmar('Encerrar a promoção hoje?', 'Ela sai do ar no fim do dia de hoje. Você pode reabrir mudando a data final.', { botao: 'Encerrar' }))) return;
      try { await SM.q(SM.db.from('promocoes').update({ fim: SM.agoraLocal().slice(0, 10) + 'T23:59:59' }).eq('id', pr.id)); SM.aviso('Promoção encerrada hoje.', 'ok'); SM.recarregarGaveta(); }
      catch (e) { SM.erro(e); }
    });
    SM.$('#excluir-promo', el).addEventListener('click', async () => {
      if (!(await SM.confirmar('Excluir a promoção?', 'Ela some do app e não dá para desfazer.', { botao: 'Excluir', perigo: true }))) return;
      try { await SM.q(SM.db.from('promocoes').delete().eq('id', pr.id)); SM.aviso('Promoção excluída.', 'ok'); SM.gaveta.mudou = true; SM.fecharGaveta(); }
      catch (e) { SM.erro(e); }
    });
  };
  return { titulo: pr.titulo, html, ligar };
};


/* =====================================================================
   BLOCO 04 — MINHA LOJA (perfil, condições de pagamento e plano)
   ===================================================================== */
SM.rota('f/loja', async (tela) => {
  const f = SM.estado.fornecedor;
  const [conds, cash] = await Promise.all([
    SM.q(SM.db.from('condicoes_pagamento').select('*,lojistas(nome_fantasia)').eq('fornecedor_id', f.id).order('criado_em')),
    SM.q(SM.db.from('v_cashback_saldos').select('saldo,ganho,usado').eq('fornecedor_id', f.id)),
  ]);
  const cashSoma = (k) => cash.reduce((s, x) => s + Number(x[k] || 0), 0);
  tela.innerHTML = `${SM.cabecalho('Minha loja', 'Como sua marca aparece para os lojistas.', `<a class="botao secundario" href="#/fornecedor/${f.id}">Ver vitrine</a>`)}
    <div class="grade-painel">
      <form id="f-loja" class="cartao c8"><h2>Perfil</h2>
        <div class="grade-campos">
          <div class="campo"><label>Nome da marca</label><input name="nome_fantasia" required value="${SM.esc(f.nome_fantasia)}"></div>
          <div class="campo"><label>Localização no shopping</label><input name="localizacao" value="${SM.esc(f.localizacao)}"></div>
          <div class="campo"><label>WhatsApp</label><input name="whatsapp" value="${SM.esc(f.whatsapp)}"></div>
          <div class="campo"><label>Instagram</label><input name="instagram" value="${SM.esc(f.instagram)}"></div>
          <div class="campo"><label>Pedido mínimo (R$)</label>${SM.moeda.campo('pedido_minimo_valor', f.pedido_minimo_valor)}</div>
          <div class="campo"><label>Pedido mínimo (peças)</label><input name="pedido_minimo_pecas" type="number" min="0" value="${f.pedido_minimo_pecas}"></div>
          <div class="campo"><label>Cashback para o lojista (%)</label><input name="cashback_pct" type="number" min="0" max="10" step="0.5" value="${Number(f.cashback_pct ?? 1)}">
            <span class="pequeno suave">Pago pela sua marca: vira saldo do lojista quando o pedido é entregue e só pode ser usado nas suas vendas.</span></div>
          <div class="campo inteiro"><label>Apresentação</label><textarea name="descricao" rows="3">${SM.esc(f.descricao)}</textarea></div>
        </div>
        <button class="botao">Salvar</button>
      </form>
      <div class="cartao c4"><h2>Logo</h2>
        <div class="capa-info" style="margin:0"><div class="logo">${SM.foto(f.logo_url, f.nome_fantasia)}</div></div>
        <label class="botao secundario mt">Trocar logo<input type="file" accept="image/*" hidden id="logo"></label>
        <h2 class="mt">Cashback da marca</h2>
        <div class="indicadores" style="grid-template-columns:1fr 1fr">
          ${SM.indicador('Já concedido', SM.reais(cashSoma('ganho')))}
          ${SM.indicador('Já usado em descontos', SM.reais(cashSoma('usado')))}
        </div>
        <p class="pequeno">Saldo dos lojistas com você: <b>${SM.reais(cashSoma('saldo'))}</b> — vira desconto quando eles comprarem de novo.</p>
        <h2 class="mt">Plano</h2>
        ${f.plano === 'premium' ? '<p><span class="etiqueta info">Premium</span> Sua marca tem o selo "Marca premium" e aparece entre as primeiras na lista de marcas da vitrine.</p>'
          : `<p class="pequeno">Plano <b>Básico</b>. No <b>Premium</b> sua marca ganha o selo "Marca premium" e aparece entre as primeiras na lista de marcas da vitrine.</p>
             <a class="botao pequeno" target="_blank" rel="noopener" href="${SM.linkWhats('54999999999', `Olá! Quero conhecer o plano Premium para a ${f.nome_fantasia}.`)}">Quero ser Premium</a>`}
      </div>
      <div class="cartao c12"><h2>Formas de pagamento que você aceita</h2>
        <p class="pequeno suave" style="margin-top:0">Condições "para todos" aparecem a qualquer lojista; condições especiais só para o cliente escolhido. Compras a prazo respeitam o limite pré-aprovado pelo shopping. Cheque sempre passa pela liberação do shopping; boleto só quando passa do limite do cliente. Precisa de uma forma que não está na lista? Escolha “＋ Nova forma de pagamento…”. Condições e descontos por cliente ficam em Clientes › (cliente) › Configurações.</p>
        <table class="tabela"><thead><tr><th>Forma</th><th>Prazos</th><th>Para quem</th><th>Descrição</th><th>Situação</th><th></th></tr></thead><tbody>
          ${conds.map((c) => `<tr><td>${SM.esc(SM.nomes.forma[c.forma])}</td><td>${SM.esc(SM.textoCondicao(c.forma, c.prazos))}</td>
            <td>${c.lojista_id ? `<span class="etiqueta ok">${SM.esc(c.lojistas?.nome_fantasia || 'cliente')}</span>` : 'Todos'}</td>
            <td class="pequeno">${SM.esc(c.descricao || '')}</td><td>${c.ativo ? '<span class="etiqueta ok">Ativa</span>' : '<span class="etiqueta">Pausada</span>'}</td>
            <td class="direita"><button class="botao secundario pequeno" data-cond="${c.id}" data-ativo="${c.ativo}">${c.ativo ? 'Pausar' : 'Ativar'}</button></td></tr>`).join('')}
        </tbody></table>
        <form id="f-cond" class="linha-flex mt">
          ${SM.selectForma('forma', 'pix', f.id, 'class="entrada" style="width:auto"')}
          <input class="entrada" name="prazos" value="30/60/90" style="width:140px" title="Dias separados por barra; 0 = à vista">
          <input class="entrada" name="descricao" placeholder="Descrição (opcional)" style="flex:1;min-width:200px">
          <input class="entrada" name="cnpj" placeholder="CNPJ (só p/ condição especial)" style="width:220px">
          <button class="botao">Adicionar</button>
        </form>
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
  SM.$$('[data-cond]', tela).forEach((b) => b.addEventListener('click', async () => {
    try { await SM.q(SM.db.from('condicoes_pagamento').update({ ativo: b.dataset.ativo !== 'true' }).eq('id', b.dataset.cond)); SM.mostrarTela(); }
    catch (e) { SM.erro(e); }
  }));
  SM.$('#f-cond').addEventListener('submit', (ev) => {
    ev.preventDefault();
    const d = Object.fromEntries(new FormData(ev.target));
    SM.ocupado(SM.$('button', ev.target), async () => {
      try {
        let lojista = null;
        if (d.cnpj.trim()) {
          const r = await SM.q(SM.db.rpc('buscar_lojista', { p_fornecedor: f.id, p_cnpj: d.cnpj }));
          if (!r.length) throw new Error('CNPJ não encontrado. O lojista precisa estar cadastrado.');
          lojista = r[0].id;
        }
        await SM.q(SM.db.from('condicoes_pagamento').insert({ fornecedor_id: f.id, lojista_id: lojista, forma: d.forma,
          prazos: d.prazos.replace(/\s/g, '') || '0', descricao: d.descricao || null }));
        SM.aviso('Condição adicionada!', 'ok'); SM.mostrarTela();
      } catch (e) { SM.erro(e); }
    });
  });
});
