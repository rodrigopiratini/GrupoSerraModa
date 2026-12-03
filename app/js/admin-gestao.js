/* =====================================================================
   GRUPO SERRA MODA — PORTAL DO SHOPPING: GESTÃO
   ===================================================================== */


/* =====================================================================
   BLOCO 01 — LOJISTAS (aprovação, crédito e bloqueio)
   ===================================================================== */
SM.rota('a/lojistas', async (tela, _p, busca) => {
  const filtro = busca.get('f') || 'todos';
  const [lojistas, titulos, compras] = await Promise.all([
    SM.q(SM.db.from('lojistas').select('*,afiliados(nome)').order('criado_em', { ascending: false })),
    SM.q(SM.db.from('titulos').select('lojista_id,valor,status,vencimento,a_prazo').in('status', ['aberto', 'inadimplente', 'coberto'])),
    SM.q(SM.db.from('pedidos').select('lojista_id,total,criado_em').neq('status', 'cancelado').gte('criado_em', new Date(Date.now() - 365 * 86400000).toISOString()).limit(5000)),
  ]);
  const hoje = new Date().toISOString().slice(0, 10);
  const info = {};
  lojistas.forEach((l) => { info[l.id] = { usado: 0, atraso: 0, compras: 0, ultima: null }; });
  titulos.forEach((t) => { const i = info[t.lojista_id]; if (!i) return; if (t.a_prazo) i.usado += Number(t.valor);
    if (t.status !== 'aberto' || t.vencimento < hoje) i.atraso += Number(t.valor); });
  compras.forEach((p) => { const i = info[p.lojista_id]; if (!i) return; i.compras += Number(p.total); if (!i.ultima || p.criado_em > i.ultima) i.ultima = p.criado_em; });
  const sit = { pendente: ['Em análise', 'alerta'], aprovado: ['Aprovado', 'ok'], bloqueado: ['Bloqueado', 'erro'], recusado: ['Recusado', 'erro'] };
  const lista = filtro === 'todos' ? lojistas : lojistas.filter((l) => l.situacao === filtro);
  const cont = (s) => lojistas.filter((l) => l.situacao === s).length;

  tela.innerHTML = `${SM.cabecalho('Lojistas', `${lojistas.length} cadastros • ${cont('aprovado')} aprovados`)}
    <div class="chips">${[['todos', 'Todos'], ['pendente', `Em análise • ${cont('pendente')}`], ['aprovado', 'Aprovados'], ['bloqueado', 'Bloqueados']]
      .map(([k, n]) => `<a class="chip ${k === filtro ? 'ativo' : ''}" href="#/a/lojistas?f=${k}">${n}</a>`).join('')}</div>
    <div class="cartao rolagem"><table class="tabela">
      <thead><tr><th>Loja</th><th>Cidade</th><th>Indicação</th><th class="num">Compras 12m</th><th>Crédito</th><th>Situação</th><th></th></tr></thead>
      <tbody>${lista.map((l) => { const i = info[l.id]; const uso = Number(l.limite_credito) ? Math.min(100, (i.usado / l.limite_credito) * 100) : 0;
        return `<tr><td><b>${SM.esc(l.nome_fantasia)}</b><br><span class="pequeno suave">CNPJ ${SM.esc(SM.mascaraCnpj(l.cnpj))} • desde ${SM.data(l.criado_em)}</span></td>
        <td>${SM.esc(l.cidade || '')}/${l.uf || ''}</td><td class="pequeno">${SM.esc(l.afiliados?.nome || '—')}</td>
        <td class="num">${SM.reais(i.compras)}${i.ultima ? `<br><span class="pequeno suave">última ${SM.data(i.ultima)}</span>` : ''}</td>
        <td style="min-width:170px"><span class="pequeno">${SM.compacto(i.usado)} de ${SM.compacto(l.limite_credito)}</span>
          <div class="trilho"><span style="width:${uso}%;${uso > 85 ? 'background:var(--erro)' : ''}"></span></div>
          ${i.atraso ? `<span class="pequeno" style="color:var(--erro)">${SM.reais(i.atraso)} em atraso</span>` : ''}</td>
        <td><span class="etiqueta ${sit[l.situacao][1]}">${sit[l.situacao][0]}</span></td>
        <td class="direita"><button class="botao secundario pequeno" data-gerir="${l.id}">Gerir</button></td></tr>`; }).join('')}
      </tbody></table></div>`;

  SM.$$('[data-gerir]', tela).forEach((b) => b.addEventListener('click', () => {
    const l = lojistas.find((x) => x.id === b.dataset.gerir);
    const fundo = document.createElement('div');
    fundo.className = 'janela-fundo';
    fundo.innerHTML = `<form class="janela"><h2>${SM.esc(l.nome_fantasia)}</h2>
      <p class="pequeno suave">${SM.esc(l.razao_social || '')} • ${SM.esc(l.cidade || '')}/${l.uf || ''} • ${SM.esc(l.whatsapp || '')}</p>
      <div class="campo"><label>Situação</label><select name="situacao">${Object.entries(sit).map(([k, [n]]) => `<option value="${k}" ${k === l.situacao ? 'selected' : ''}>${n}</option>`).join('')}</select></div>
      <div class="campo"><label>Limite de crédito garantido (R$)</label>${SM.moeda.campo('limite_credito', l.limite_credito)}</div>
      <div class="campo"><label>Motivo / observação (aparece para o lojista se bloqueado)</label><input name="motivo_situacao" value="${SM.esc(l.motivo_situacao || '')}"></div>
      <div class="linha-flex"><span class="espaco"></span><button type="button" class="botao secundario" data-fechar>Fechar</button><button class="botao">Salvar</button></div></form>`;
    document.body.appendChild(fundo);
    SM.$('[data-fechar]', fundo).addEventListener('click', () => fundo.remove());
    SM.$('form', fundo).addEventListener('submit', (ev) => {
      ev.preventDefault();
      const d = Object.fromEntries(new FormData(ev.target)); d.limite_credito = SM.moeda.ler(d.limite_credito) || 0;
      SM.ocupado(SM.$('button.botao:not(.secundario)', fundo), async () => {
        try { await SM.q(SM.db.from('lojistas').update(d).eq('id', l.id)); fundo.remove(); SM.aviso('Lojista atualizado!', 'ok'); SM.mostrarTela(); }
        catch (e) { SM.erro(e); }
      });
    });
  }));
});


/* =====================================================================
   BLOCO 02 — FORNECEDORES (marcas, planos e comissões)
   ===================================================================== */
SM.rota('a/fornecedores', async (tela) => {
  const [forns, painel] = await Promise.all([
    SM.q(SM.db.from('fornecedores').select('*,produtos(count)').order('nome_fantasia')),
    SM.q(SM.db.rpc('painel_shopping')),
  ]);
  const vendas = Object.fromEntries(painel.top_fornecedores.map((x) => [x.id, x]));
  tela.innerHTML = `${SM.cabecalho('Fornecedores', `${forns.length} marcas no shopping`)}
    <div class="cartao rolagem"><table class="tabela">
      <thead><tr><th></th><th>Marca</th><th>Local</th><th class="num">Produtos</th><th class="num">Vendas 90d</th><th>Plano</th><th>Comissão</th><th>Cashback</th><th>Situação</th><th></th></tr></thead>
      <tbody>${forns.map((f) => `<tr><td><div class="avatar">${SM.foto(f.logo_url, f.nome_fantasia)}</div></td>
        <td><b>${SM.esc(f.nome_fantasia)}</b><br><span class="pequeno suave">${SM.esc(f.razao_social || '')}</span></td><td class="pequeno">${SM.esc(f.localizacao || '')}</td>
        <td class="num">${f.produtos?.[0]?.count ?? 0}</td><td class="num">${vendas[f.id] ? SM.compacto(vendas[f.id].valor) : '—'}</td>
        <td><select class="entrada" data-plano="${f.id}" style="width:auto;padding:.3rem .5rem"><option value="basico">Básico</option>
          <option value="premium" ${f.plano === 'premium' ? 'selected' : ''}>Premium</option></select></td>
        <td><input class="entrada" type="number" step="0.5" min="0" max="20" data-comissao="${f.id}" value="${Number(f.comissao_pct)}" style="width:80px;padding:.3rem .5rem"> %</td>
        <td><input class="entrada" type="number" step="0.5" min="0" max="10" data-cashback="${f.id}" value="${Number(f.cashback_pct ?? 1)}" style="width:80px;padding:.3rem .5rem"> %</td>
        <td><select class="entrada" data-sit="${f.id}" style="width:auto;padding:.3rem .5rem">${['pendente', 'ativo', 'suspenso'].map((s) => `<option ${s === f.situacao ? 'selected' : ''}>${s}</option>`).join('')}</select></td>
        <td><a class="botao secundario pequeno" href="#/fornecedor/${f.id}">Vitrine</a></td></tr>`).join('')}</tbody></table></div>
    <p class="pequeno suave">Mudanças de plano, comissão, cashback e situação são salvas na hora e valem para os próximos pedidos. O cashback é pago pela própria marca.</p>`;
  const salvar = async (id, campo, valor) => {
    try { await SM.q(SM.db.from('fornecedores').update({ [campo]: valor }).eq('id', id)); SM.aviso('Salvo!', 'ok'); } catch (e) { SM.erro(e); }
  };
  SM.$$('[data-plano]', tela).forEach((s) => s.addEventListener('change', () => salvar(s.dataset.plano, 'plano', s.value)));
  SM.$$('[data-comissao]', tela).forEach((s) => s.addEventListener('change', () => salvar(s.dataset.comissao, 'comissao_pct', Number(s.value))));
  SM.$$('[data-sit]', tela).forEach((s) => s.addEventListener('change', () => salvar(s.dataset.sit, 'situacao', s.value)));
  SM.$$('[data-cashback]', tela).forEach((s) => s.addEventListener('change', () => salvar(s.dataset.cashback, 'cashback_pct', Number(s.value))));
});


/* =====================================================================
   BLOCO 03 — LIBERAR VENDAS EM CHEQUE/BOLETO (antes do fornecedor agir)
   ===================================================================== */
SM.rota('a/aprovacoes', async (tela) => {
  const campos = 'id,numero,status,origem,total,forma_pagamento,prazos,criado_em,excede_credito,garantia_status,garantia_observacao,garantia_decidida_em,lojista_id,lojistas(nome_fantasia,cidade,uf,whatsapp),fornecedores(nome_fantasia)';
  const [aprovar, decididas] = await Promise.all([
    SM.q(SM.db.from('pedidos').select(campos).eq('garantia_status', 'pendente').neq('status', 'cancelado').order('criado_em').limit(200)),
    SM.q(SM.db.from('pedidos').select(campos).in('garantia_status', ['aprovada', 'recusada']).not('garantia_decidida_por', 'is', null)
      .order('garantia_decidida_em', { ascending: false }).limit(20)),
  ]);
  // Crédito de cada lojista da fila (limite pré-aprovado, quanto já usa e se tem atraso)
  const ids = [...new Set(aprovar.map((p) => p.lojista_id))];
  const creditos = Object.fromEntries(await Promise.all(ids.map(async (id) => [id, await SM.q(SM.db.rpc('resumo_credito', { p_lojista: id }))])));
  const semRisco = (p) => { const cr = creditos[p.lojista_id] || {}; return !cr.pendencia && !p.excede_credito && Number(cr.usado || 0) <= Number(cr.limite || 0); };
  const cliente = (p) => `<b>${SM.esc(p.lojistas?.nome_fantasia)}</b><br><span class="pequeno suave">${SM.esc(p.lojistas?.cidade || '')}/${p.lojistas?.uf || ''}</span>`;
  const soma = (l) => l.reduce((s, p) => s + Number(p.total), 0);
  const tag = { aprovada: ['Liberada', 'ok'], recusada: ['Recusada (cancelada)', 'erro'] };

  tela.innerHTML = `${SM.cabecalho('Liberar vendas', 'Todo pedido em cheque ou boleto passa por aqui antes de chegar ao fornecedor. Liberado, ele segue com a garantia do shopping; recusado, é cancelado.')}
    <div class="dica-ia mb"><svg viewBox="0 0 24 24"><path d="${SM.icones.garantia}"/></svg>
      <span><b>Como funciona:</b> 1) o lojista compra no app (ou o fornecedor registra no balcão) em cheque/boleto →
      2) o pedido fica <b>travado</b> para o fornecedor e aparece nesta lista →
      3) você <b>libera</b> (o fornecedor pode confirmar e enviar, e a venda tem garantia) ou <b>recusa</b> (o pedido é cancelado e o lojista é avisado para pagar com Pix ou cartão).
      Venda no balcão liberada já vira "confirmada" para o fornecedor entregar.</span></div>
    <div class="indicadores quatro">
      ${SM.indicador('Aguardando liberação', aprovar.length, SM.reais(soma(aprovar)), aprovar.length ? 'alerta' : 'ok')}
      ${SM.indicador('Dentro do limite e sem atraso', aprovar.filter(semRisco).length, SM.reais(soma(aprovar.filter(semRisco))), 'ok')}
      ${SM.indicador('Exigem atenção', aprovar.filter((p) => !semRisco(p)).length, 'acima do limite ou com atraso', aprovar.some((p) => !semRisco(p)) ? 'erro' : '')}
      ${SM.indicador('Mais antiga', aprovar.length ? SM.data(aprovar[0].criado_em) : '—', aprovar.length ? `pedido nº ${aprovar[0].numero}` : '')}
    </div>
    <div class="cartao"><h2>Aguardando liberação <span class="espaco"></span>
        ${aprovar.some(semRisco) ? '<button class="botao secundario pequeno" id="aprovar-limite">Liberar todas dentro do limite e sem atraso</button>' : ''}</h2>
      ${aprovar.length ? `<div class="rolagem"><table class="tabela"><thead><tr><th>Data</th><th>Lojista</th><th>Fornecedor</th><th>Pagamento</th><th class="num">Valor</th><th>Crédito do lojista</th><th></th></tr></thead>
        <tbody>${aprovar.map((p) => { const cr = creditos[p.lojista_id] || {}; const limite = Number(cr.limite || 0), usado = Number(cr.usado || 0);
          const uso = limite ? Math.min(100, (usado / limite) * 100) : 100;
          return `<tr><td>${SM.dataHora(p.criado_em)}<br><span class="pequeno suave">nº ${p.numero} • ${p.origem === 'presencial' ? 'balcão' : 'app'}</span></td>
          <td>${cliente(p)}</td><td>${SM.esc(p.fornecedores?.nome_fantasia)}</td>
          <td>${SM.esc(SM.textoCondicao(p.forma_pagamento, p.prazos))}</td><td class="num"><b>${SM.reais(p.total)}</b></td>
          <td style="min-width:180px"><span class="pequeno">${SM.compacto(usado)} de ${SM.compacto(limite)} pré-aprovado</span>
            <div class="trilho"><span style="width:${uso}%;${uso > 85 ? 'background:var(--erro)' : ''}"></span></div>
            ${cr.pendencia ? '<span class="etiqueta erro">título em atraso</span> ' : ''}${semRisco(p) ? '<span class="etiqueta ok">dentro do limite</span>' : (p.excede_credito || usado > limite) ? '<span class="etiqueta alerta">acima do limite</span>' : ''}</td>
          <td class="direita" style="white-space:nowrap"><button class="botao pequeno" data-gar="aprovada" data-id="${p.id}" data-num="${p.numero}">Liberar</button>
            <button class="botao perigo pequeno" data-gar="recusada" data-id="${p.id}" data-num="${p.numero}">Recusar</button></td></tr>`; }).join('')}
        </tbody></table></div>`
        : '<p class="suave">Nenhuma venda aguardando. Tudo liberado!</p>'}
    </div>
    ${decididas.length ? `<div class="cartao"><h2>Últimas decisões</h2><div class="rolagem"><table class="tabela">
      <thead><tr><th>Decidida em</th><th>Pedido</th><th>Lojista</th><th>Fornecedor</th><th class="num">Valor</th><th>Decisão</th></tr></thead>
      <tbody>${decididas.map((p) => `<tr><td>${SM.dataHora(p.garantia_decidida_em)}</td><td>nº ${p.numero}</td><td>${cliente(p)}</td>
        <td>${SM.esc(p.fornecedores?.nome_fantasia)}</td><td class="num">${SM.reais(p.total)}</td>
        <td><span class="etiqueta ${tag[p.garantia_status][1]}">${tag[p.garantia_status][0]}</span>${p.garantia_observacao ? `<br><span class="pequeno suave">${SM.esc(p.garantia_observacao)}</span>` : ''}</td></tr>`).join('')}
      </tbody></table></div></div>` : ''}`;

  SM.$$('[data-gar]', tela).forEach((b) => b.addEventListener('click', async () => {
    const liberar = b.dataset.gar === 'aprovada';
    const obs = await SM.confirmar(liberar ? `Liberar o pedido nº ${b.dataset.num}?` : `Recusar o pedido nº ${b.dataset.num}?`,
      liberar ? 'O pedido é destravado para o fornecedor e passa a ter a garantia do shopping em caso de inadimplência.'
              : 'O pedido será CANCELADO (o estoque volta) e o lojista verá o motivo, para refazer com Pix ou cartão.',
      { pedirTexto: true, botao: liberar ? 'Liberar' : 'Recusar e cancelar', perigo: !liberar });
    if (obs === null) return;
    try { await SM.q(SM.db.rpc('decidir_garantia_venda', { p_pedido: b.dataset.id, p_decisao: b.dataset.gar, p_observacao: obs || null }));
      SM.aviso(liberar ? 'Pedido liberado para o fornecedor!' : 'Pedido recusado e cancelado.', 'ok'); SM.mostrarTela(); } catch (e) { SM.erro(e); }
  }));

  SM.$('#aprovar-limite', tela)?.addEventListener('click', async (ev) => {
    const ok = aprovar.filter(semRisco);
    if (!(await SM.confirmar(`Liberar ${ok.length} pedido(s)?`, `São ${SM.reais(soma(ok))} de lojistas dentro do limite pré-aprovado e sem título em atraso.`,
      { botao: 'Liberar todos' }))) return;
    await SM.ocupado(ev.target, async () => {
      try { for (const p of ok) await SM.q(SM.db.rpc('decidir_garantia_venda', { p_pedido: p.id, p_decisao: 'aprovada', p_observacao: 'Liberado em lote (dentro do limite)' }));
        SM.aviso(`${ok.length} pedido(s) liberado(s)!`, 'ok'); SM.mostrarTela(); } catch (e) { SM.erro(e); SM.mostrarTela(); }
    });
  });
});


/* =====================================================================
   BLOCO 03B — CRÉDITO E GARANTIA (exposição e fila de inadimplências)
   ===================================================================== */
SM.rota('a/garantia', async (tela) => {
  const [inads, atrasos, painel] = await Promise.all([
    SM.q(SM.db.from('inadimplencias').select('*,titulos(id,valor,vencimento,parcela,total_parcelas,pedido_id,pedidos(numero,origem,excede_credito),lojistas(nome_fantasia,cidade,uf,whatsapp),fornecedores(nome_fantasia))')
      .order('registrada_em', { ascending: false })),
    SM.q(SM.db.from('v_titulos').select('*').in('situacao', ['vencido']).order('vencimento').limit(100)),
    SM.q(SM.db.rpc('painel_shopping')),
  ]);
  const c = painel.credito, pend = painel.pendencias.vendas_garantia || 0;
  const nomes = { em_analise: ['Em análise', 'alerta'], coberta: ['Coberta', 'ok'], recusada: ['Recusada', 'erro'], recuperada: ['Recuperada', 'info'] };

  tela.innerHTML = `${SM.cabecalho('Crédito e garantia', 'O shopping garante as vendas liberadas por ele. Aqui você acompanha a carteira e decide cada acionamento.')}
    ${pend ? `<a class="alerta-card mb" href="#/a/aprovacoes"><b>${pend}</b> pedido(s) em cheque/boleto aguardando sua liberação — abrir “Liberar vendas”</a>` : ''}
    <div class="indicadores quatro">
      ${SM.indicador('Exposição a prazo', SM.compacto(c.exposicao), `limites concedidos ${SM.compacto(c.limite_total)}`, 'destaque')}
      ${SM.indicador('Em atraso', SM.compacto(c.atraso), `${((Number(c.atraso) / Math.max(1, Number(c.exposicao))) * 100).toFixed(1)}% da carteira`, Number(c.atraso) ? 'erro' : 'ok')}
      ${SM.indicador('Coberto pelo shopping', SM.compacto(c.coberto), 'a recuperar dos lojistas')}
      ${SM.indicador('Garantias em análise', inads.filter((i) => i.status === 'em_analise').length)}
    </div>
    <div class="cartao"><h2>Acionamentos de garantia</h2>
      ${inads.length ? `<div class="rolagem"><table class="tabela"><thead><tr><th>Registrado</th><th>Lojista</th><th>Fornecedor</th><th>Título</th><th class="num">Valor</th><th>Venda</th><th>Situação</th><th></th></tr></thead>
        <tbody>${inads.map((i) => { const t = i.titulos; return `<tr><td>${SM.data(i.registrada_em)}</td>
          <td><b>${SM.esc(t.lojistas?.nome_fantasia)}</b><br><span class="pequeno suave">${SM.esc(t.lojistas?.cidade || '')}/${t.lojistas?.uf || ''}</span></td>
          <td>${SM.esc(t.fornecedores?.nome_fantasia)}</td><td>Pedido nº ${t.pedidos?.numero} • ${t.parcela}/${t.total_parcelas}<br><span class="pequeno suave">venceu ${SM.data(t.vencimento)}</span></td>
          <td class="num">${SM.reais(t.valor)}</td>
          <td>${t.pedidos?.origem === 'presencial' ? 'Balcão' : 'App'} ${t.pedidos?.excede_credito ? '<span class="etiqueta erro">acima do limite</span>' : '<span class="etiqueta ok">no limite</span>'}</td>
          <td><span class="etiqueta ${nomes[i.status][1]}">${nomes[i.status][0]}</span>${i.decisao ? `<br><span class="pequeno suave">${SM.esc(i.decisao)}</span>` : ''}</td>
          <td class="direita">${i.status === 'em_analise' ? `<button class="botao pequeno" data-dec="coberta" data-id="${i.id}">Cobrir</button>
            <button class="botao perigo pequeno" data-dec="recusada" data-id="${i.id}">Recusar</button>`
            : i.status === 'coberta' ? `<button class="botao secundario pequeno" data-dec="recuperada" data-id="${i.id}">Recuperado</button>` : ''}</td></tr>`; }).join('')}
        </tbody></table></div>` : '<p class="suave">Nenhum acionamento.</p>'}
    </div>
    <div class="cartao"><h2>Títulos vencidos ainda não acionados <span class="espaco"></span><span class="pequeno suave">${atrasos.length}</span></h2>
      ${atrasos.length ? `<div class="rolagem"><table class="tabela"><thead><tr><th>Vencimento</th><th>Lojista</th><th>Fornecedor</th><th class="num">Valor</th><th class="num">Atraso</th><th>Garantia</th></tr></thead>
        <tbody>${atrasos.map((t) => `<tr><td>${SM.data(t.vencimento)}</td><td>${SM.esc(t.lojista_nome)}</td><td>${SM.esc(t.fornecedor_nome)}</td>
          <td class="num">${SM.reais(t.valor)}</td><td class="num" style="color:var(--erro)">${t.dias_atraso} dias</td>
          <td>${SM.etiquetaGarantia(t.garantia_status)}</td></tr>`).join('')}</tbody></table></div>`
        : '<p class="suave">Nenhum título vencido. Carteira em dia!</p>'}
    </div>`;

  SM.$$('[data-dec]', tela).forEach((b) => b.addEventListener('click', async () => {
    const txt = { coberta: 'O shopping paga o fornecedor e assume a cobrança do lojista.', recusada: 'A venda não terá cobertura (ex.: fora das regras).',
                  recuperada: 'O lojista pagou o valor ao shopping.' }[b.dataset.dec];
    const obs = await SM.confirmar('Confirmar decisão?', txt, { pedirTexto: true, botao: 'Confirmar' });
    if (obs === null) return;
    try { await SM.q(SM.db.rpc('decidir_inadimplencia', { p_inadimplencia: b.dataset.id, p_decisao: b.dataset.dec, p_observacao: obs || null }));
      SM.aviso('Decisão registrada!', 'ok'); SM.mostrarTela(); } catch (e) { SM.erro(e); }
  }));
});


/* =====================================================================
   BLOCO 04 — AFILIADOS (os guias: link de indicação e duas comissões)
   ===================================================================== */
SM.rota('a/afiliados', async (tela) => {
  const [p, cadastro] = await Promise.all([
    SM.q(SM.db.rpc('painel_shopping')),
    SM.q(SM.db.from('afiliados').select('id,nome,codigo,whatsapp,comissao_pct,comissao_presencial_pct,situacao').order('nome')),
  ]);
  const numeros = Object.fromEntries(p.afiliados.map((a) => [a.id, a]));
  const link = (cod) => `${SM.cfg.endereco}?ref=${encodeURIComponent(cod)}`;
  const msg = (a) => `Olá, ${a.nome}! Este é o seu link de indicação do app Serra Moda: ${link(a.codigo)}\n\n`
    + 'Envie para os seus lojistas. Quem criar a conta por este link fica vinculado a você, '
    + `e você ganha ${Number(a.comissao_pct)}% sobre as compras que eles fizerem pelo app — sem precisar viajar.`;
  const tot = (k) => p.afiliados.reduce((s, a) => s + Number(a[k] || 0), 0);

  tela.innerHTML = `${SM.cabecalho('Afiliados', 'Os guias viram parceiros: indicam lojistas e ganham comissão, com ou sem viagem.')}
    <div class="dica-ia mb"><svg viewBox="0 0 24 24"><path d="M10 14a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1M14 10a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1"/></svg>
      <span><b>Como funciona o link de indicação:</b> cada afiliado tem um código e um link do app. Ele manda o link para os lojistas dele;
      quem cria a conta por esse link fica <b>vinculado ao afiliado</b>, e toda compra dessa loja pelo app gera a <b>comissão pelo app</b>.
      Quando o guia <b>acompanha o lojista na loja física</b>, o fornecedor marca o guia na venda no balcão e vale a <b>comissão presencial</b>.</span></div>
    <div class="indicadores quatro">
      ${SM.indicador('Afiliados ativos', cadastro.filter((a) => a.situacao === 'ativo').length, '', 'destaque')}
      ${SM.indicador('Lojistas indicados', tot('lojistas'))}
      ${SM.indicador('Vendas via afiliados (12m)', SM.compacto(tot('vendas')))}
      ${SM.indicador('Comissões a afiliados (12m)', SM.compacto(tot('comissao')))}
    </div>
    <div class="grade-painel">
      <div class="cartao c12 rolagem"><h2>Afiliados</h2><table class="tabela"><thead><tr><th>Afiliado e link</th><th class="num">Lojistas</th>
        <th class="num">Vendas 12m</th><th>% app</th><th>% presencial</th><th class="num">Comissão 12m</th><th></th></tr></thead><tbody>
        ${cadastro.map((a) => { const n = numeros[a.id] || {}; return `<tr>
          <td><b>${SM.esc(a.nome)}</b> <span class="etiqueta">${SM.esc(a.codigo)}</span>${a.situacao !== 'ativo' ? ' <span class="etiqueta erro">suspenso</span>' : ''}
            <br><span class="pequeno suave">${SM.esc(link(a.codigo))}</span></td>
          <td class="num">${n.lojistas ?? 0}</td><td class="num">${SM.reais(n.vendas || 0)}</td>
          <td><input class="entrada" type="number" step="0.5" min="0" max="20" data-pct="comissao_pct" data-id="${a.id}" value="${Number(a.comissao_pct)}" style="width:76px;padding:.3rem .5rem"></td>
          <td><input class="entrada" type="number" step="0.5" min="0" max="20" data-pct="comissao_presencial_pct" data-id="${a.id}" value="${Number(a.comissao_presencial_pct)}" style="width:76px;padding:.3rem .5rem"></td>
          <td class="num"><b>${SM.reais(n.comissao || 0)}</b></td>
          <td class="direita"><div style="display:flex;flex-direction:column;gap:.4rem;align-items:stretch"><button class="botao secundario pequeno" data-copiar="${SM.esc(link(a.codigo))}">Copiar link</button>
            ${SM.linkWhats(a.whatsapp) ? `<a class="botao pequeno" target="_blank" rel="noopener" href="${SM.esc(SM.linkWhats(a.whatsapp, msg(a)))}">Enviar ao afiliado</a>` : ''}</div></td></tr>`; }).join('')}
      </tbody></table>
      <p class="pequeno suave">% app: sobre as compras pelo app dos lojistas vinculados. % presencial: quando o guia acompanha o lojista na loja (informado na venda no balcão). Mudanças valem para os próximos pedidos.</p></div>
      <form id="f-afil" class="cartao c12"><h2>Novo afiliado</h2><div class="grade-campos">
        <div class="campo"><label>Nome</label><input name="nome" required></div>
        <div class="campo"><label>Código de indicação</label><input name="codigo" required style="text-transform:uppercase" placeholder="EX.: MARIA10"></div>
        <div class="campo"><label>WhatsApp</label><input name="whatsapp" inputmode="tel"></div>
          <div class="campo"><label>% pelo app</label><input name="comissao_pct" type="number" step="0.5" min="0" max="20" value="2"></div>
          <div class="campo"><label>% presencial</label><input name="comissao_presencial_pct" type="number" step="0.5" min="0" max="20" value="10"></div>
        </div>
        <button class="botao">Cadastrar afiliado</button>
      </form>
    </div>`;

  SM.$$('[data-copiar]', tela).forEach((b) => b.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(b.dataset.copiar); SM.aviso('Link de indicação copiado!', 'ok'); }
    catch { SM.aviso(b.dataset.copiar); }
  }));
  SM.$$('[data-pct]', tela).forEach((i) => i.addEventListener('change', async () => {
    try { await SM.q(SM.db.from('afiliados').update({ [i.dataset.pct]: Number(i.value) || 0 }).eq('id', i.dataset.id)); SM.aviso('Comissão atualizada!', 'ok'); }
    catch (e) { SM.erro(e); }
  }));
  SM.$('#f-afil').whatsapp.addEventListener('input', (ev) => { ev.target.value = SM.mascaraFone(ev.target.value); });
  SM.$('#f-afil').addEventListener('submit', (ev) => {
    ev.preventDefault();
    const d = Object.fromEntries(new FormData(ev.target));
    d.comissao_pct = Number(d.comissao_pct); d.comissao_presencial_pct = Number(d.comissao_presencial_pct);
    d.whatsapp = SM.digitos(d.whatsapp) || null;
    SM.ocupado(SM.$('button', ev.target), async () => {
      try { await SM.q(SM.db.from('afiliados').insert(d)); SM.aviso('Afiliado cadastrado!', 'ok'); SM.mostrarTela(); } catch (e) { SM.erro(e); }
    });
  });
});


/* =====================================================================
   BLOCO 05 — MARKETING (campanhas, aprovação de anúncios, visitas)
   ===================================================================== */
SM.rota('a/marketing', async (tela, _p, busca) => {
  const filtro = busca.get('f') || 'anuncios';
  const [anuncios, promos, visitas] = await Promise.all([
    SM.q(SM.db.from('impulsionamentos').select('*,produtos(nome,produto_fotos(url,ordem)),fornecedores(nome_fantasia)').order('criado_em', { ascending: false })),
    SM.q(SM.db.from('promocoes').select('*,fornecedores(nome_fantasia),promocao_produtos(produto_id)').order('criado_em', { ascending: false })),
    SM.q(SM.db.from('visitas').select('*,lojistas(nome_fantasia,cidade,uf,whatsapp),afiliados(nome)').order('data')),
  ]);
  const st = { pendente: ['Aguardando', 'alerta'], ativo: ['No ar', 'ok'], recusado: ['Recusado', 'erro'], encerrado: ['Encerrado', ''] };
  const stv = { solicitada: ['Solicitada', 'alerta'], confirmada: ['Confirmada', 'ok'], realizada: ['Realizada', 'info'], cancelada: ['Cancelada', 'erro'] };
  const abas = [['anuncios', `Anúncios • ${anuncios.filter((a) => a.status === 'pendente').length} pendente(s)`], ['campanhas', 'Campanhas'], ['visitas', 'Visitas ao shopping']];
  let corpo = '';
  if (filtro === 'anuncios') corpo = `<div class="cartao rolagem"><table class="tabela"><thead><tr><th></th><th>Produto</th><th>Marca</th><th>Período</th>
      <th class="num">R$/dia</th><th class="num">Visualizações</th><th class="num">Cliques</th><th>Situação</th><th></th></tr></thead><tbody>${anuncios.map((a) => `<tr>
      <td><div class="mini-foto">${SM.foto(SM.primeiraFoto(a.produtos?.produto_fotos), a.produtos?.nome)}</div></td><td><b>${SM.esc(a.produtos?.nome)}</b></td>
      <td>${SM.esc(a.fornecedores?.nome_fantasia)}</td><td>${SM.data(a.inicio)} a ${SM.data(a.fim)}</td><td class="num">${SM.reais(a.valor_diario)}</td>
      <td class="num">${a.impressoes.toLocaleString('pt-BR')}</td><td class="num">${a.cliques.toLocaleString('pt-BR')}</td>
      <td><span class="etiqueta ${st[a.status][1]}">${st[a.status][0]}</span></td>
      <td class="direita">${a.status === 'pendente' ? `<button class="botao pequeno" data-imp="ativo" data-id="${a.id}">Aprovar</button>
        <button class="botao perigo pequeno" data-imp="recusado" data-id="${a.id}">Recusar</button>`
        : a.status === 'ativo' ? `<button class="botao secundario pequeno" data-imp="encerrado" data-id="${a.id}">Encerrar</button>` : ''}</td></tr>`).join('')}</tbody></table></div>`;
  if (filtro === 'campanhas') corpo = `<div class="grade-painel"><div class="cartao c8"><h2>Campanhas</h2>${promos.map((p) => `<div class="linha-flex" style="padding:.6rem 0;border-bottom:1px solid var(--linha)">
      ${p.banner_url ? `<img src="${SM.esc(SM.urlFoto(p.banner_url))}" style="width:120px;border-radius:8px" alt="">` : ''}
      <div style="flex:1"><b>${SM.esc(p.titulo)}</b><br><span class="pequeno suave">${SM.esc(p.fornecedores?.nome_fantasia || 'Campanha do shopping')} • ${p.promocao_produtos.length} produto(s) • até ${SM.data(p.fim)}</span></div>
      ${p.desconto_pct ? `<span class="etiqueta alerta">${Number(p.desconto_pct)}% OFF</span>` : ''}
      <button class="botao secundario pequeno" data-promo="${p.id}" data-ativo="${p.ativo}">${p.ativo ? 'Pausar' : 'Ativar'}</button></div>`).join('')}</div>
    <form id="f-camp" class="cartao c4"><h2>Nova campanha do shopping</h2>
      <div class="campo"><label>Título</label><input name="titulo" required placeholder="Ex.: Liquida Serra Moda"></div>
      <div class="campo"><label>Descrição</label><input name="descricao"></div>
      <div class="campo"><label>Desconto anunciado (%)</label><input name="desconto_pct" type="number" min="0" max="90" value="20"></div>
      <div class="campo"><label>Até</label><input name="fim" type="date" required value="${new Date(Date.now() + 15 * 86400000).toISOString().slice(0, 10)}"></div>
      <div class="campo"><label>Banner (1200 × 400)</label><input name="banner" type="file" accept="image/*"></div>
      <button class="botao largo">Publicar na vitrine</button></form></div>`;
  if (filtro === 'visitas') corpo = `<div class="cartao rolagem"><table class="tabela"><thead><tr><th>Data</th><th>Lojista</th><th>Afiliado</th><th class="num">Pessoas</th><th>Observação</th><th>Situação</th><th></th></tr></thead>
      <tbody>${visitas.map((v) => `<tr><td><b>${SM.data(v.data)}</b></td><td>${SM.esc(v.lojistas?.nome_fantasia)}<br><span class="pequeno suave">${SM.esc(v.lojistas?.cidade || '')}/${v.lojistas?.uf || ''}</span></td>
        <td>${SM.esc(v.afiliados?.nome || '—')}</td><td class="num">${v.pessoas}</td><td class="pequeno">${SM.esc(v.observacao || '')}</td>
        <td><span class="etiqueta ${stv[v.status][1]}">${stv[v.status][0]}</span></td>
        <td class="direita">${v.status === 'solicitada' ? `<button class="botao pequeno" data-vis="confirmada" data-id="${v.id}">Confirmar</button>` : ''}
          ${v.status === 'confirmada' ? `<button class="botao secundario pequeno" data-vis="realizada" data-id="${v.id}">Realizada</button>` : ''}</td></tr>`).join('')}</tbody></table>
      ${visitas.length ? '' : SM.vazio('Nenhuma visita agendada.')}</div>`;

  tela.innerHTML = `${SM.cabecalho('Marketing', 'Vitrine, mídia paga e relacionamento com os lojistas.')}
    <div class="chips">${abas.map(([k, n]) => `<a class="chip ${k === filtro ? 'ativo' : ''}" href="#/a/marketing?f=${k}">${n}</a>`).join('')}</div>${corpo}`;

  SM.$$('[data-imp]', tela).forEach((b) => b.addEventListener('click', async () => {
    try { await SM.q(SM.db.from('impulsionamentos').update({ status: b.dataset.imp }).eq('id', b.dataset.id)); SM.mostrarTela(); } catch (e) { SM.erro(e); }
  }));
  SM.$$('[data-vis]', tela).forEach((b) => b.addEventListener('click', async () => {
    try { await SM.q(SM.db.from('visitas').update({ status: b.dataset.vis }).eq('id', b.dataset.id)); SM.mostrarTela(); } catch (e) { SM.erro(e); }
  }));
  SM.$$('[data-promo]', tela).forEach((b) => b.addEventListener('click', async () => {
    try { await SM.q(SM.db.from('promocoes').update({ ativo: b.dataset.ativo !== 'true' }).eq('id', b.dataset.promo)); SM.mostrarTela(); } catch (e) { SM.erro(e); }
  }));
  SM.$('#f-camp')?.addEventListener('submit', (ev) => {
    ev.preventDefault();
    const fm = ev.target;
    SM.ocupado(SM.$('button', fm), async () => {
      try {
        let banner = null;
        if (fm.banner.files[0]) {
          banner = `banners/${Date.now()}.jpg`;
          const { error } = await SM.db.storage.from(SM.cfg.pasta).upload(banner, await SM.reduzirFoto(fm.banner.files[0]), { contentType: 'image/jpeg' });
          if (error) throw error;
        }
        await SM.q(SM.db.from('promocoes').insert({ titulo: fm.titulo.value, descricao: fm.descricao.value || null,
          desconto_pct: Number(fm.desconto_pct.value) || null, fim: fm.fim.value + 'T23:59:59', banner_url: banner }));
        SM.aviso('Campanha publicada!', 'ok'); SM.mostrarTela();
      } catch (e) { SM.erro(e); }
    });
  });
});


/* =====================================================================
   BLOCO 06 — COMISSÕES (fechamento mensal por fornecedor)
   ===================================================================== */
SM.rota('a/comissoes', async (tela, _p, busca) => {
  const linhas = await SM.q(SM.db.from('v_comissoes_shopping').select('*').order('competencia', { ascending: false }).limit(1000));
  const meses = [...new Set(linhas.map((l) => l.competencia.slice(0, 7)))];
  const mes = busca.get('m') || meses[0];
  const doMes = linhas.filter((l) => l.competencia.startsWith(mes)).sort((a, b) => b.comissao - a.comissao);
  const tot = doMes.reduce((s, l) => ({ vendas: s.vendas + Number(l.vendas), comissao: s.comissao + Number(l.comissao), pedidos: s.pedidos + l.pedidos }), { vendas: 0, comissao: 0, pedidos: 0 });
  tela.innerHTML = `${SM.cabecalho('Comissões', 'Fechamento mensal: quanto cada marca repassa ao shopping.',
      `<select class="entrada" id="mes" style="width:auto">${meses.map((m) => `<option value="${m}" ${m === mes ? 'selected' : ''}>${SM.mesCurto(m)}</option>`).join('')}</select>
       <button class="botao secundario" id="csv">Exportar planilha</button>`)}
    <div class="indicadores quatro">
      ${SM.indicador('Comissão do mês', SM.reais(tot.comissao), '', 'destaque')}
      ${SM.indicador('Vendas no mês', SM.compacto(tot.vendas))}
      ${SM.indicador('Pedidos', tot.pedidos)}
      ${SM.indicador('Taxa média', `${tot.vendas ? ((tot.comissao / tot.vendas) * 100).toFixed(2) : 0}%`)}
    </div>
    <div class="cartao rolagem"><table class="tabela"><thead><tr><th>Marca</th><th class="num">Pedidos</th><th class="num">Vendas</th><th class="num">Comissão</th><th></th></tr></thead>
      <tbody>${doMes.map((l) => `<tr><td><b>${SM.esc(l.fornecedor_nome)}</b></td><td class="num">${l.pedidos}</td><td class="num">${SM.reais(l.vendas)}</td>
        <td class="num"><b>${SM.reais(l.comissao)}</b></td><td class="direita"><span class="etiqueta">a faturar</span></td></tr>`).join('')}</tbody></table></div>`;
  SM.$('#mes').addEventListener('change', (ev) => SM.ir(`#/a/comissoes?m=${ev.target.value}`));
  SM.$('#csv').addEventListener('click', () => {
    const csv = ['Marca;Pedidos;Vendas;Comissão', ...doMes.map((l) => `${l.fornecedor_nome};${l.pedidos};${String(l.vendas).replace('.', ',')};${String(l.comissao).replace('.', ',')}`)].join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv' }));
    a.download = `comissoes-${mes}.csv`; a.click();
  });
});
