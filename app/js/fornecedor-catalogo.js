/* =====================================================================
   GRUPO SERRA MODA — PORTAL DO FORNECEDOR: CATÁLOGO
   ===================================================================== */


/* =====================================================================
   BLOCO 01 — LISTA DE PRODUTOS
   ===================================================================== */
SM.rota('f/produtos', async (tela, _p, busca) => {
  const f = SM.estado.fornecedor;
  const q = busca.get('q') || '';
  const [produtos, vendidos] = await Promise.all([
    SM.q(SM.db.from('produtos').select('id,nome,referencia,preco,preco_promocional,ativo,destaque,categorias(nome),produto_fotos(url,ordem),produto_variacoes(estoque,ativo)')
      .eq('fornecedor_id', f.id).order('criado_em', { ascending: false })),
    SM.q(SM.db.rpc('painel_fornecedor', { p_fornecedor: f.id })),
  ]);
  const top = Object.fromEntries(vendidos.top_produtos.map((t) => [t.id, t.qtd]));
  const parados = new Set(vendidos.produtos_parados.map((x) => x.id));
  const lista = produtos.filter((p) => !q || `${p.nome} ${p.referencia}`.toLowerCase().includes(q.toLowerCase()));
  const estoque = (p) => {
    const vs = (p.produto_variacoes || []).filter((v) => v.ativo);
    if (vs.every((v) => v.estoque === null)) return '<span class="suave">sob consulta</span>';
    const tot = vs.reduce((s, v) => s + (v.estoque || 0), 0);
    const zer = vs.filter((v) => v.estoque === 0).length;
    return `${tot} pç${zer ? ` <span class="etiqueta alerta">${zer} esgotada(s)</span>` : ''}`;
  };
  tela.innerHTML = `${SM.cabecalho('Produtos', `${produtos.filter((p) => p.ativo).length} ativos no catálogo do shopping`,
      '<a class="botao" href="#/f/produto/novo">+ Novo produto</a>')}
    <div class="filtros"><input class="entrada" id="filtro" placeholder="Buscar por nome ou referência" value="${SM.esc(q)}"></div>
    <div class="cartao rolagem"><table class="tabela">
      <thead><tr><th></th><th>Produto</th><th>Categoria</th><th class="num">Preço</th><th>Estoque</th><th>Desempenho</th><th>Situação</th></tr></thead>
      <tbody>${lista.map((p) => `<tr class="clicavel" data-id="${p.id}">
        <td><div class="mini-foto">${SM.foto(SM.primeiraFoto(p.produto_fotos), p.nome)}</div></td>
        <td><b>${SM.esc(p.nome)}</b><br><span class="pequeno suave">Ref. ${SM.esc(p.referencia || '—')}</span></td>
        <td>${SM.esc(p.categorias?.nome || '')}</td>
        <td class="num">${SM.precoHtml(p)}</td>
        <td>${estoque(p)}</td>
        <td>${top[p.id] ? `<span class="etiqueta ok">🔥 ${top[p.id]} pç em 90d</span>` : parados.has(p.id) ? '<span class="etiqueta alerta">Parado há 60d</span>' : ''}</td>
        <td>${p.ativo ? '<span class="etiqueta ok">Ativo</span>' : '<span class="etiqueta">Pausado</span>'} ${p.destaque ? '<span class="etiqueta info">Destaque</span>' : ''}</td>
      </tr>`).join('')}</tbody></table>${lista.length ? '' : SM.vazio('Nenhum produto encontrado.')}</div>`;
  SM.$$('tr[data-id]', tela).forEach((tr) => tr.addEventListener('click', () => SM.ir(`#/f/produto/${tr.dataset.id}`)));
  SM.$('#filtro').addEventListener('change', (ev) => SM.ir(`#/f/produtos?q=${encodeURIComponent(ev.target.value)}`));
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
          <div class="campo"><label>Preço de atacado (R$) *</label><input name="preco" type="number" step="0.01" min="0" required value="${p.preco ?? ''}"></div>
          <div class="campo"><label>Preço promocional (R$)</label><input name="preco_promocional" type="number" step="0.01" min="0" value="${p.preco_promocional ?? ''}"></div>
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
      preco: Number(d.preco), preco_promocional: d.preco_promocional ? Number(d.preco_promocional) : null,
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
