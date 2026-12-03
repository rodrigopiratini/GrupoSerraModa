/* =====================================================================
   GRUPO SERRA MODA — PORTAL DO SHOPPING: PAINEL EXECUTIVO E SIMULADOR
   ===================================================================== */


/* =====================================================================
   BLOCO 01 — PAINEL EXECUTIVO
   ===================================================================== */
SM.rota('a/painel', async (tela) => {
  const p = await SM.q(SM.db.rpc('painel_shopping'));
  const k = p.kpis, b = p.base, c = p.credito, m = p.midia, pe = p.pendencias;
  const serie = p.serie.map((s) => ({ rotulo: SM.mesCurto(s.mes), a: Number(s.online), b: Number(s.gmv) - Number(s.online) }));
  const economia12 = Number(k.gmv_12m) * 0.13 - Number(k.comissao_12m) - Number(k.afiliados_12m);
  const onlineMes = Number(p.serie[p.serie.length - 1].online), gmvMes = Number(k.gmv_mes);

  tela.innerHTML = `${SM.cabecalho('Painel do shopping', `Atualizado em ${SM.dataHora(new Date().toISOString())}`,
      '<a class="botao secundario" href="#/a/painel?sim=1" id="ir-sim">Simulador do modelo</a>')}
    <div class="alertas">
      <a class="alerta-card ${pe.cadastros ? '' : 'ok'}" href="#/a/lojistas?f=pendente"><b>${pe.cadastros}</b> cadastro(s) para aprovar</a>
      <a class="alerta-card ${pe.vendas_garantia ? 'alerta' : 'ok'}" href="#/a/aprovacoes"><b>${pe.vendas_garantia || 0}</b> pedido(s) para liberar (cheque ou boleto acima do limite)</a>
      <a class="alerta-card ${pe.inadimplencias ? 'erro' : 'ok'}" href="#/a/garantia"><b>${pe.inadimplencias}</b> garantia(s) para decidir</a>
      <a class="alerta-card info" href="#/a/marketing"><b>${pe.impulsionamentos}</b> anúncio(s) para aprovar</a>
      <a class="alerta-card info" href="#/a/marketing?f=visitas"><b>${pe.visitas}</b> visita(s) para confirmar</a>
    </div>
    <div class="indicadores quatro">
      ${SM.indicador('Vendas em 30 dias (GMV)', SM.compacto(k.gmv_mes), SM.variacao(k.gmv_mes, k.gmv_mes_ant), 'destaque')}
      ${SM.indicador('Receita do shopping em 30 dias', SM.reais(Number(k.comissao_mes) + Number(m.receita_mes)), `Comissões ${SM.compacto(k.comissao_mes)} • Mídia ${SM.compacto(m.receita_mes)}`)}
      ${SM.indicador('Vendas em 12 meses', SM.compacto(k.gmv_12m), `${k.pedidos_mes} pedidos em 30 dias • ticket ${SM.compacto(k.ticket_medio)}`)}
      ${SM.indicador('Economia gerada aos fornecedores', SM.compacto(economia12), 'em 12 meses, vs. 13% do modelo com guia', 'ok')}
    </div>
    <div class="grade-painel">
      <div class="cartao c8"><h2>Vendas por mês e canal</h2><div id="g-gmv"></div></div>
      <div class="cartao c4"><h2>Adoção do digital</h2>
        <p class="pequeno suave" style="margin:0">Participação das vendas nos últimos 90 dias</p>
        ${SM.g.participacao(k.online_pct, 100 - k.online_pct, ['App', 'Presencial'])}
        <div class="indicadores mt" style="grid-template-columns:1fr 1fr">
          ${SM.indicador('Lojistas ativos', k.lojistas_ativos, `de ${b.lojistas} aprovados`)}
          ${SM.indicador('Novos no mês', b.lojistas_novos_mes)}
          ${SM.indicador('Marcas', b.fornecedores, `${b.premium} premium`)}
          ${SM.indicador('Produtos', b.produtos)}
        </div></div>
      <div class="cartao c4"><h2>Marcas que mais vendem <span class="espaco"></span><a class="ver" href="#/a/fornecedores">ver todas</a></h2>
        ${SM.g.ranking(p.top_fornecedores.slice(0, 6).map((x) => ({ nome: x.nome, valor: x.valor, imagem: x.logo, detalhe: `${x.pedidos} pedidos • ${x.clientes} clientes` })), { formato: SM.compacto })}</div>
      <div class="cartao c4"><h2>Lojistas que mais compram <span class="espaco"></span><a class="ver" href="#/a/lojistas">ver todos</a></h2>
        ${SM.g.ranking(p.top_lojistas.slice(0, 6).map((x) => ({ nome: x.nome, valor: x.valor, detalhe: `${SM.esc(x.cidade || '')}/${x.uf} • ${x.pedidos} pedidos` })), { formato: SM.compacto })}</div>
      <div class="cartao c4"><h2>Alcance pelo Brasil</h2>
        ${SM.g.ranking(p.por_uf.slice(0, 7).map((x) => ({ nome: `${x.uf} • ${x.lojistas} loja(s)`, valor: x.valor })), { formato: SM.compacto })}</div>
      <div class="cartao c4"><h2>Categorias em alta <span class="espaco"></span><span class="pequeno suave">90 dias</span></h2>
        ${SM.g.ranking(p.por_categoria.slice(0, 6).map((x) => ({ nome: x.categoria, valor: x.valor })), { formato: SM.compacto })}</div>
      <div class="cartao c4"><h2>Crédito garantido</h2>
        <div class="indicadores" style="grid-template-columns:1fr 1fr">
          ${SM.indicador('Exposição a prazo', SM.compacto(c.exposicao), `limites ${SM.compacto(c.limite_total)}`)}
          ${SM.indicador('Em atraso', SM.compacto(c.atraso), `${((Number(c.atraso) / Math.max(1, Number(c.exposicao))) * 100).toFixed(1)}% da carteira`, Number(c.atraso) ? 'erro' : 'ok')}
        </div><a class="link pequeno" href="#/a/garantia">Gerir crédito e garantia</a></div>
      <div class="cartao c4"><h2>Mídia no app</h2>
        <div class="indicadores" style="grid-template-columns:1fr 1fr">
          ${SM.indicador('Anúncios no ar', m.ativos)}
          ${SM.indicador('Receita em 30 dias', SM.compacto(m.receita_mes))}
          ${SM.indicador('Visualizações', Number(m.impressoes).toLocaleString('pt-BR'))}
          ${SM.indicador('Cliques', Number(m.cliques).toLocaleString('pt-BR'))}
        </div></div>
      <div class="cartao c12" id="simulador"></div>
    </div>`;

  const desenhar = () => SM.g.barras(SM.$('#g-gmv'), serie, { series: ['App', 'Presencial'] });
  desenhar(); SM.g.aoRedimensionar(desenhar);
  SM.simulador(SM.$('#simulador'), { gmv: Number(k.gmv_12m), online: Number(k.online_pct), midia: Number(m.receita_mes), premium: b.premium });
  SM.$('#ir-sim').addEventListener('click', (ev) => { ev.preventDefault(); SM.$('#simulador').scrollIntoView({ behavior: 'smooth' }); });
});


/* =====================================================================
   BLOCO 02 — SIMULADOR DO MODELO DE NEGÓCIO (shopping x guia)
   Uma calculadora para a diretoria testar cenários: quanto o shopping fatura
   e quanto as marcas pagam de comissão, comparado ao modelo de hoje.
   ===================================================================== */
SM.simulador = (el, base) => {
  el.innerHTML = `<h2>Simulador do modelo de negócio</h2>
    <p class="suave pequeno" style="margin-top:0">Uma calculadora para testar cenários antes de decidir. Você informa as vendas do ano,
      os percentuais e os preços; ela mostra <b>quanto o shopping fatura</b> e <b>quanto as marcas pagam de comissão</b>,
      comparando com o modelo de hoje (3% ao shopping + 10% ao guia). Nada aqui altera dados reais.</p>
    <div class="simulador">
      <div>
        <div class="campo"><label>Vendas anuais do shopping (R$)</label>${SM.moeda.campo('s-gmv', Math.round(base.gmv / 1000) * 1000 || 3000000)}</div>
        <div class="campo"><label>Crescimento de vendas com o app (%)</label><input id="s-cresc" type="number" step="5" value="25"></div>
        <div class="campo"><label>Comissão do shopping (%)</label><input id="s-take" type="number" step="0.5" value="3"></div>
        <div class="campo"><label>Vendas pelo app de lojistas indicados por afiliados (%)</label><input id="s-afil" type="number" step="5" value="50"></div>
        <div class="campo"><label>Comissão do afiliado pelo app (%)</label><input id="s-pafil" type="number" step="0.5" value="2"></div>
      </div>
      <div>
        <div class="campo"><label>Vendas na loja física com guia junto (%)</label><input id="s-guia" type="number" step="5" value="20"></div>
        <div class="campo"><label>Comissão presencial do guia (%)</label><input id="s-pguia" type="number" step="0.5" value="10"></div>
        <div class="campo"><label>Mídia no app por mês (R$)</label>${SM.moeda.campo('s-midia', Math.max(3000, Math.round(base.midia / 500) * 500))}</div>
        <div class="campo"><label>Marcas no plano Premium</label><input id="s-prem" type="number" value="${Math.max(base.premium, 30)}"></div>
        <div class="campo"><label>Mensalidade Premium (R$)</label>${SM.moeda.campo('s-mens', 390)}</div>
      </div>
      <div id="s-res" class="lista"></div>
    </div>`;
  // Campos em R$ têm máscara (data-moeda); os demais são números simples
  const ler = (id) => { const c = el.querySelector(id); return (c.hasAttribute('data-moeda') ? SM.moeda.ler(c.value) : Number(c.value)) || 0; };
  const calc = () => {
    const gmvHoje = ler('#s-gmv');
    const gmv = gmvHoje * (1 + ler('#s-cresc') / 100);
    const comissao = gmv * ler('#s-take') / 100;
    const midia = ler('#s-midia') * 12, premium = ler('#s-prem') * ler('#s-mens') * 12;
    const receitaNova = comissao + midia + premium;
    const receitaAntiga = gmvHoje * 0.03;
    const pGuia = Math.min(100, ler('#s-guia')) / 100, pAfil = Math.min(100, ler('#s-afil')) / 100;
    // Custo da marca: shopping em tudo + guia presencial na fatia "com guia" + afiliado na fatia restante indicada
    const custoGuia = gmv * pGuia * (ler('#s-pguia') / 100);
    const custoAfil = gmv * (1 - pGuia) * pAfil * (ler('#s-pafil') / 100);
    const custoFornNovo = comissao + custoGuia + custoAfil;
    const custoFornAntigoMesmoVolume = gmv * 0.13;
    el.querySelector('#s-res').innerHTML = `
      <div class="resultado"><small>Receita anual do shopping</small><b>${SM.compacto(receitaNova)}</b>
        <small>hoje: ${SM.compacto(receitaAntiga)} → <b style="font-size:1rem;display:inline">${receitaAntiga ? '+' + (((receitaNova / receitaAntiga) - 1) * 100).toFixed(0) : 0}%</b></small></div>
      <div class="resultado" style="background:linear-gradient(135deg,#1f5c3f,#2e7d4f)"><small>Comissões pagas pelas marcas</small>
        <b>${gmv ? ((custoFornNovo / gmv) * 100).toFixed(1) : 0}% das vendas</b>
        <small>antes: 13% → economia de ${SM.compacto(custoFornAntigoMesmoVolume - custoFornNovo)} por ano</small></div>
      <div class="pequeno suave">Receita = comissões ${SM.compacto(comissao)} + mídia ${SM.compacto(midia)} + Premium ${SM.compacto(premium)}.<br>
        Custo das marcas = shopping ${SM.compacto(comissao)} + guias presenciais ${SM.compacto(custoGuia)} + afiliados pelo app ${SM.compacto(custoAfil)}.</div>`;
  };
  el.querySelectorAll('input').forEach((i) => i.addEventListener('input', calc));
  calc();
};
