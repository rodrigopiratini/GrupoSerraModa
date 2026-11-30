/* =====================================================================
   GRUPO SERRA MODA — FINANCEIRO (contas a pagar e crédito)
   ===================================================================== */


/* =====================================================================
   BLOCO 01 — FILTROS
   ===================================================================== */
SM.filtrosTitulo = {
  abertos: ['A pagar', (t) => ['aberto', 'vencido', 'inadimplente', 'coberto'].includes(t.situacao)],
  vencidos: ['Vencidos', (t) => ['vencido', 'inadimplente', 'coberto'].includes(t.situacao)],
  pagos: ['Pagos', (t) => t.situacao === 'pago'],
  todos: ['Todos', (t) => t.situacao !== 'cancelado'],
};


/* =====================================================================
   BLOCO 02 — TELA FINANCEIRO
   ===================================================================== */
SM.rota('financeiro', async (tela, _p, busca) => {
  const filtro = busca.get('f') || 'abertos';
  const lojista = SM.estado.lojista.id;
  const [titulos, credito] = await Promise.all([
    SM.q(SM.db.from('v_titulos')
      .select('id,pedido_id,pedido_numero,fornecedor_nome,parcela,total_parcelas,forma,valor,vencimento,pago_em,valor_pago,situacao,dias_atraso')
      .eq('lojista_id', lojista).order('vencimento').limit(500)),
    SM.q(SM.db.rpc('resumo_credito', { p_lojista: lojista })),
  ]);

  const hoje = new Date(); hoje.setHours(0, 0, 0, 0);
  const em30 = new Date(hoje); em30.setDate(em30.getDate() + 30); em30.setHours(23, 59, 59, 999);
  const soma = (lista) => lista.reduce((s, t) => s + Number(t.valor), 0);
  const abertos = titulos.filter(SM.filtrosTitulo.abertos[1]);
  const vencidos = titulos.filter(SM.filtrosTitulo.vencidos[1]);
  const prox30 = abertos.filter((t) => t.situacao === 'aberto' && new Date(t.vencimento + 'T12:00:00') <= em30);
  const lista = titulos.filter(SM.filtrosTitulo[filtro][1]);
  if (filtro === 'pagos') lista.sort((a, b) => String(b.pago_em).localeCompare(String(a.pago_em)));

  tela.innerHTML = `
    <h1>Financeiro</h1>
    <div class="indicadores">
      <div class="indicador"><small>Total a pagar</small><b>${SM.reais(soma(abertos))}</b></div>
      <div class="indicador"><small>Vence em 30 dias</small><b>${SM.reais(soma(prox30))}</b></div>
      <div class="indicador ${vencidos.length ? 'erro' : 'ok'}"><small>Vencido</small><b>${SM.reais(soma(vencidos))}</b></div>
      <div class="indicador"><small>Crédito a prazo disponível</small><b>${SM.reais(credito.disponivel)}</b>
        <small>de ${SM.reais(credito.limite)}</small></div>
    </div>
    ${credito.pendencia ? `<div class="faixa erro mb" style="border-radius:10px">
      Há título em atraso registrado. Enquanto não for regularizado, as compras a prazo ficam bloqueadas
      em todos os fornecedores do shopping.</div>` : ''}

    <div class="chips">${Object.entries(SM.filtrosTitulo).map(([k, [nome]]) =>
      `<a class="chip ${k === filtro ? 'ativo' : ''}" href="#/financeiro?f=${k}">${nome}</a>`).join('')}</div>

    ${lista.length ? `<div class="cartao rolagem"><table class="tabela">
      <thead><tr><th>Vencimento</th><th>Fornecedor</th><th>Pedido</th><th>Parcela</th><th>Forma</th>
        <th class="num">Valor</th><th>Situação</th></tr></thead>
      <tbody>${lista.map((t) => `<tr>
        <td>${SM.data(t.vencimento)}${t.dias_atraso > 0 ? `<br><span class="pequeno" style="color:var(--erro)">${t.dias_atraso} dia(s) de atraso</span>` : ''}
          ${t.pago_em ? `<br><span class="pequeno suave">pago em ${SM.data(t.pago_em)}</span>` : ''}</td>
        <td>${SM.esc(t.fornecedor_nome)}</td>
        <td><a href="#/pedido/${t.pedido_id}">nº ${t.pedido_numero}</a></td>
        <td>${t.parcela}/${t.total_parcelas}</td>
        <td>${SM.esc(SM.nomes.forma[t.forma] || t.forma)}</td>
        <td class="num">${SM.reais(t.valor)}</td>
        <td>${SM.etiqueta('titulo', t.situacao)}</td></tr>`).join('')}
      </tbody></table></div>`
      : SM.vazio(filtro === 'abertos' ? 'Nenhuma conta a pagar. Tudo em dia!' : 'Nada por aqui.')}
    <p class="pequeno suave mt">Os pagamentos são feitos diretamente a cada fornecedor. A baixa é registrada pelo
      fornecedor assim que ele recebe.</p>`;
});
