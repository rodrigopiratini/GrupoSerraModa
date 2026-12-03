/* =====================================================================
   GRUPO SERRA MODA — PORTAL DO FORNECEDOR: CATÁLOGO
   ===================================================================== */


/* =====================================================================
   BLOCO 01 — LISTA DE PRODUTOS
   ===================================================================== */
SM.rota('f/produtos', async (tela, _p, busca) => {
  const f = SM.estado.fornecedor;
  const filtro = busca.get('f') || 'todos';
  const d90 = new Date(Date.now() - 90 * 86400000).toISOString();
  const [produtos, painel, itens] = await Promise.all([
    SM.q(SM.db.from('produtos').select('id,nome,referencia,preco,preco_promocional,ativo,destaque,criado_em,categorias(nome),produto_fotos(url,ordem),produto_variacoes(cor,tamanho,estoque,ativo)')
      .eq('fornecedor_id', f.id).order('criado_em', { ascending: false })),
    SM.q(SM.db.rpc('painel_fornecedor', { p_fornecedor: f.id })),
    SM.q(SM.db.from('pedido_itens').select('produto_id,quantidade,total,pedidos!inner(fornecedor_id,status,criado_em)')
      .eq('pedidos.fornecedor_id', f.id).neq('pedidos.status', 'cancelado').gte('pedidos.criado_em', d90).limit(8000)),
  ]);
  const parados = new Set(painel.produtos_parados.map((x) => x.id));
  const venda = {};
  itens.forEach((i) => { const v = (venda[i.produto_id] ||= { pc: 0, rs: 0 }); v.pc += i.quantidade; v.rs += Number(i.total); });
  // Estoque: total de peças e quais combinações de cor/tamanho estão zeradas
  const est = (p) => {
    const vs = (p.produto_variacoes || []).filter((v) => v.ativo);
    const controla = vs.some((v) => v.estoque !== null);
    const zeradas = vs.filter((v) => v.estoque === 0);
    return { controla, total: vs.reduce((s, v) => s + (v.estoque || 0), 0), grades: vs.length, zeradas,
             semEstoque: controla && vs.length && zeradas.length === vs.length };
  };
  const info = Object.fromEntries(produtos.map((p) => [p.id, est(p)]));
  const filtros = {
    todos: ['Todos', () => true], ativos: ['Ativos', (p) => p.ativo], pausados: ['Pausados', (p) => !p.ativo],
    falta: ['Com falta na grade', (p) => info[p.id].zeradas.length > 0], parados: ['Parados 60 dias', (p) => parados.has(p.id)],
  };
  const lista = produtos.filter(filtros[filtro][1]);
  const pecasEstoque = produtos.reduce((s, p) => s + info[p.id].total, 0);
  const valorEstoque = produtos.reduce((s, p) => s + info[p.id].total * Number(p.preco_promocional ?? p.preco), 0);
  const maxVenda = Math.max(1, ...Object.values(venda).map((v) => v.pc));

  tela.innerHTML = `${SM.cabecalho('Produtos', 'Clique no produto para editar fotos, preço, grade e estoque.', '<a class="botao" href="#/f/produto/novo">+ Novo produto</a>')}
    <div class="kpis">
      <div class="kpi escuro"><small>No catálogo</small><b>${produtos.filter((p) => p.ativo).length}</b><span>${produtos.filter((p) => !p.ativo).length} pausado(s)</span></div>
      <div class="kpi"><small>Peças em estoque</small><b>${pecasEstoque.toLocaleString('pt-BR')}</b><span>${SM.compacto(valorEstoque)} a preço de venda</span></div>
      <div class="kpi"><small>Vendidas em 90 dias</small><b>${Object.values(venda).reduce((s, v) => s + v.pc, 0).toLocaleString('pt-BR')}</b><span>${SM.compacto(Object.values(venda).reduce((s, v) => s + v.rs, 0))}</span></div>
      <div class="kpi ${produtos.some((p) => info[p.id].zeradas.length) ? 'alerta' : 'ok'} clicavel" data-ir="#/f/produtos?f=falta"><small>Com falta na grade</small><b>${produtos.filter((p) => info[p.id].zeradas.length).length}</b><span>${produtos.filter((p) => info[p.id].semEstoque).length} totalmente esgotado(s)</span></div>
      <div class="kpi clicavel" data-ir="#/f/produtos?f=parados"><small>Parados há 60 dias</small><b>${parados.size}</b><span>sem nenhuma venda</span></div>
    </div>
    <div class="abas-tela">${Object.entries(filtros).map(([k, [n, fn]]) => `<a class="${k === filtro ? 'ativo' : ''}" href="#/f/produtos?f=${k}">${n} <span class="suave">${produtos.filter(fn).length}</span></a>`).join('')}</div>
    <div class="cartao tabela-premium rolagem"><table class="tabela compacta">
      <thead><tr><th>Produto</th><th>Categoria</th><th class="num">Preço</th><th class="num">Estoque</th><th>Grade (cor/tamanho)</th><th class="num">Vendas 90d</th><th class="num">Dura</th><th>Situação</th><th></th></tr></thead>
      <tbody>${lista.map((p) => { const e = info[p.id]; const v = venda[p.id] || { pc: 0, rs: 0 };
        const dura = e.controla && v.pc ? Math.round(e.total / (v.pc / 90)) : null;
        const faltam = e.zeradas.map((z) => [z.cor, z.tamanho].filter(Boolean).join(' ')).join(', ');
        return `<tr data-href="#/f/produto/${p.id}">
        <td><div class="celula-nome"><span class="mini-foto">${SM.foto(SM.primeiraFoto(p.produto_fotos), p.nome)}</span>
          <div><b>${SM.esc(p.nome)}</b><span class="sub">Ref. ${SM.esc(p.referencia || '—')}</span></div></div></td>
        <td>${SM.esc(p.categorias?.nome || '')}</td>
        <td class="num" data-ordem="${Number(p.preco_promocional ?? p.preco)}">${SM.precoHtml(p)}</td>
        <td class="num" data-ordem="${e.controla ? e.total : -1}">${e.controla ? `<b>${e.total}</b> pç` : '<span class="suave">sob consulta</span>'}</td>
        <td data-ordem="${e.zeradas.length}">${!e.controla ? '<span class="suave pequeno">—</span>'
          : e.semEstoque ? '<span class="etiqueta erro">esgotado em todas</span>'
          : e.zeradas.length ? `<span class="etiqueta alerta" title="Sem estoque: ${SM.esc(faltam)}">${e.zeradas.length} de ${e.grades} sem estoque</span><span class="sub">falta: ${SM.esc(faltam.length > 34 ? faltam.slice(0, 34) + '…' : faltam)}</span>`
          : `<span class="st entregue">${e.grades} completas</span>`}</td>
        <td class="num" data-ordem="${v.pc}"><b>${v.pc}</b> pç<div class="medidor fino" style="width:70px;margin-left:auto"><span style="width:${(v.pc / maxVenda) * 100}%"></span></div></td>
        <td class="num" data-ordem="${dura ?? 99999}">${dura === null ? '<span class="suave">—</span>' : `<span class="${dura < 15 ? 'texto-erro' : ''}">${dura} dias</span>`}</td>
        <td>${p.ativo ? '<span class="st entregue">Ativo</span>' : '<span class="st cancelado">Pausado</span>'}${p.destaque ? '<span class="sub">⭐ destaque</span>' : ''}${parados.has(p.id) ? '<span class="sub" style="color:var(--st-novo)">parado há 60d</span>' : ''}</td>
        <td class="direita"><span class="seta-linha">›</span></td></tr>`; }).join('')}</tbody></table>${lista.length ? '' : SM.vazio('Nenhum produto neste filtro.')}</div>
    <p class="nota"><b>Grade</b> = cada combinação de cor e tamanho. "2 de 8 sem estoque" quer dizer que o produto ainda tem peças, mas duas combinações acabaram.
      <b>Dura</b> = em quantos dias o estoque acaba no ritmo de venda dos últimos 90 dias.</p>`;
  SM.$$('[data-ir]', tela).forEach((k) => k.addEventListener('click', () => SM.ir(k.dataset.ir)));
});


/* =====================================================================
   BLOCO 02 — REDUZ A FOTO NO CELULAR ANTES DE ENVIAR (máx. 1200 px)
   ===================================================================== */
SM.reduzirFoto = (arquivo) => new Promise((resolve, reject) => {
  const img = new Image();
  img.onload = () => {
    const esc = Math.min(1, 1200 / Math.max(img.width, img.height));
    const c = document.createElement('canvas');
    c.width = Math.round(img.width * esc); c.height = Math.round(img.height * esc);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    c.toBlob((b) => (b ? resolve(b) : reject(new Error('Não foi possível ler a foto.'))), 'image/jpeg', 0.85);
    URL.revokeObjectURL(img.src);
  };
  img.onerror = () => reject(new Error('Arquivo de imagem inválido.'));
  img.src = URL.createObjectURL(arquivo);
});


/* =====================================================================
   BLOCO 03 — EDITOR DE PRODUTO (dados, fotos, grade e estoque)
   ===================================================================== */
SM.rota('f/produto', async (tela, id) => {
  const f = SM.estado.fornecedor;
  const novo = id === 'novo';
  const [categorias, p] = await Promise.all([
    SM.q(SM.db.from('categorias').select('id,nome').eq('ativo', true).order('ordem')),
    novo ? { ativo: true, produto_fotos: [], produto_variacoes: [] }
      : SM.q(SM.db.from('produtos').select('*,produto_fotos(id,url,ordem,cor),produto_variacoes(id,cor,tamanho,estoque,ativo)').eq('id', id).single()),
  ]);
  const vAtivas = (p.produto_variacoes || []).filter((v) => v.ativo);
  let cores = [...new Set(vAtivas.map((v) => v.cor))];
  let tamanhos = [...new Set(vAtivas.map((v) => v.tamanho))].sort((a, b) => SM.ordemTamanho(a) - SM.ordemTamanho(b));
  const fotos = (p.produto_fotos || []).sort((a, b) => a.ordem - b.ordem);

  tela.innerHTML = `<a class="voltar" href="#/f/produtos">‹ Produtos</a>
    ${SM.cabecalho(novo ? 'Novo produto' : SM.esc(p.nome), novo ? '' : `Ref. ${SM.esc(p.referencia || '—')}`,
      novo ? '' : `<a class="botao secundario" href="#/produto/${p.id}" title="Ver como o lojista vê">Ver no app</a>`)}
    <form id="form-prod" class="grade-painel">
      <div class="cartao c8">
        <h2>Dados do produto</h2>
        <div class="grade-campos">
          <div class="campo inteiro"><label>Nome *</label><input name="nome" required value="${SM.esc(p.nome)}"></div>
          <div class="campo"><label>Referência</label><input name="referencia" value="${SM.esc(p.referencia)}"></div>
          <div class="campo"><label>Categoria</label><select name="categoria_id"><option value="">—</option>
            ${categorias.map((c) => `<option value="${c.id}" ${c.id === p.categoria_id ? 'selected' : ''}>${SM.esc(c.nome)}</option>`).join('')}</select></div>
          <div class="campo"><label>Preço de atacado (R$) *</label>${SM.moeda.campo('preco', p.preco, 'required')}</div>
          <div class="campo"><label>Preço promocional (R$)</label>${SM.moeda.campo('preco_promocional', p.preco_promocional)}</div>
          <div class="campo"><label>Coleção</label><input name="colecao" value="${SM.esc(p.colecao || 'Inverno 2027')}"></div>
          <div class="campo"><label>Composição</label><input name="composicao" value="${SM.esc(p.composicao)}" placeholder="Ex.: 95% viscose 5% elastano"></div>
          <div class="campo inteiro"><label>Descrição</label><textarea name="descricao" rows="3">${SM.esc(p.descricao)}</textarea></div>
        </div>
        <div class="linha-flex">
          <label class="linha-flex"><input type="checkbox" name="ativo" ${p.ativo ? 'checked' : ''}> Ativo no catálogo</label>
          <label class="linha-flex"><input type="checkbox" name="destaque" ${p.destaque ? 'checked' : ''}> Destaque da loja</label>
        </div>
      </div>
      <div class="cartao c4">
        <h2>Fotos</h2>
        <div class="fotos-editor" id="fotos">
          ${fotos.map((ft) => `<div class="foto-item">${SM.foto(ft.url, p.nome)}<button type="button" data-apagar-foto="${ft.id}" title="Remover">×</button></div>`).join('')}
          <label class="adicionar">${novo ? 'Salve o produto para enviar fotos' : '+ Adicionar fotos'}
            <input type="file" accept="image/*" multiple hidden id="arquivos" ${novo ? 'disabled' : ''}></label>
        </div>
        <p class="pequeno suave">Fotos do celular são reduzidas automaticamente antes do envio.</p>
      </div>
      <div class="cartao c12">
        <h2>Grade de cores, tamanhos e estoque</h2>
        <div class="grade-campos">
          <div class="campo"><label>Cores (separe por vírgula)</label><input id="cores" value="${SM.esc(cores.join(', '))}" placeholder="Preto, Off-white, Caramelo"></div>
          <div class="campo"><label>Tamanhos (separe por vírgula)</label><input id="tamanhos" value="${SM.esc(tamanhos.join(', '))}" placeholder="P, M, G, GG"></div>
        </div>
        <p class="pequeno suave">Estoque em branco = "sob consulta" (não controla). Zero = esgotado.</p>
        <div class="rolagem" id="grade"></div>
      </div>
      <div class="c12 linha-flex"><span class="espaco"></span><a class="botao secundario" href="#/f/produtos">Cancelar</a>
        <button class="botao" type="submit">Salvar produto</button></div>
    </form>`;

  // Monta a grade a partir das cores e tamanhos digitados
  const estoqueAtual = Object.fromEntries(vAtivas.map((v) => [`${v.cor}|${v.tamanho}`, v.estoque]));
  const montarGrade = () => {
    const lerAtual = Object.fromEntries(SM.$$('[data-combo]', tela).map((i) => [i.dataset.combo, i.value]));
    cores = SM.$('#cores').value.split(',').map((s) => s.trim()).filter(Boolean);
    tamanhos = SM.$('#tamanhos').value.split(',').map((s) => s.trim()).filter(Boolean);
    SM.$('#grade').innerHTML = cores.length && tamanhos.length ? `<table class="grade-qtd editor-grade"><thead><tr><th>Cor \\ Tam.</th>
      ${tamanhos.map((t) => `<th>${SM.esc(t)}</th>`).join('')}</tr></thead><tbody>${cores.map((c) => `<tr><td>${SM.esc(c)}</td>
      ${tamanhos.map((t) => { const k = `${c}|${t}`; const v = lerAtual[k] ?? (estoqueAtual[k] ?? '');
        return `<td><input type="number" min="0" data-combo="${SM.esc(k)}" value="${v === null ? '' : v}" placeholder="—"></td>`; }).join('')}</tr>`).join('')}
      </tbody></table>` : '<p class="suave">Informe ao menos uma cor e um tamanho.</p>';
  };
  SM.$('#cores').addEventListener('change', montarGrade);
  SM.$('#tamanhos').addEventListener('change', montarGrade);
  montarGrade();

  // Salvar
  SM.$('#form-prod').addEventListener('submit', (ev) => {
    ev.preventDefault();
    const d = Object.fromEntries(new FormData(ev.target));
    const dados = { fornecedor_id: f.id, nome: d.nome, referencia: d.referencia || null, categoria_id: d.categoria_id || null,
      preco: SM.moeda.ler(d.preco) ?? 0, preco_promocional: SM.moeda.ler(d.preco_promocional),
      colecao: d.colecao || null, composicao: d.composicao || null, descricao: d.descricao || null,
      ativo: !!d.ativo, destaque: !!d.destaque };
    SM.ocupado(SM.$('button[type=submit]', tela), async () => {
      try {
        const salvo = novo ? await SM.q(SM.db.from('produtos').insert(dados).select('id').single())
          : await SM.q(SM.db.from('produtos').update(dados).eq('id', id).select('id').single());
        const combos = SM.$$('[data-combo]', tela).map((i) => {
          const [cor, tamanho] = i.dataset.combo.split('|');
          return { produto_id: salvo.id, cor, tamanho, estoque: i.value === '' ? null : Number(i.value), ativo: true };
        });
        if (combos.length) await SM.q(SM.db.from('produto_variacoes').upsert(combos, { onConflict: 'produto_id,cor,tamanho' }));
        const manter = new Set(combos.map((c) => `${c.cor}|${c.tamanho}`));
        const desativar = vAtivas.filter((v) => !manter.has(`${v.cor}|${v.tamanho}`)).map((v) => v.id);
        if (desativar.length) await SM.q(SM.db.from('produto_variacoes').update({ ativo: false }).in('id', desativar));
        SM.aviso('Produto salvo!', 'ok');
        if (novo) SM.ir(`#/f/produto/${salvo.id}`); else SM.mostrarTela();
      } catch (e) { SM.erro(e); }
    });
  });

  // Fotos: enviar e remover
  SM.$('#arquivos')?.addEventListener('change', async (ev) => {
    const arquivos = [...ev.target.files];
    if (!arquivos.length) return;
    SM.aviso(`Enviando ${arquivos.length} foto(s)...`);
    try {
      let ordem = fotos.length;
      for (const a of arquivos) {
        const blob = await SM.reduzirFoto(a);
        const caminho = `${f.id}/${id}/${Date.now()}-${Math.random().toString(36).slice(2, 7)}.jpg`;
        const { error } = await SM.db.storage.from(SM.cfg.pasta).upload(caminho, blob, { contentType: 'image/jpeg' });
        if (error) throw error;
        await SM.q(SM.db.from('produto_fotos').insert({ produto_id: id, url: caminho, ordem: ordem++ }));
      }
      SM.aviso('Fotos enviadas!', 'ok');
      SM.mostrarTela();
    } catch (e) { SM.erro(e); }
  });
  SM.$$('[data-apagar-foto]', tela).forEach((b) => b.addEventListener('click', async () => {
    if (!(await SM.confirmar('Remover foto?', 'A foto sai do catálogo.', { botao: 'Remover', perigo: true }))) return;
    try { await SM.q(SM.db.from('produto_fotos').delete().eq('id', b.dataset.apagarFoto)); SM.mostrarTela(); }
    catch (e) { SM.erro(e); }
  }));
});
