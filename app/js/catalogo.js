/* =====================================================================
   GRUPO SERRA MODA — CATÁLOGO (início, busca, produto, fornecedor, favoritos)
   ===================================================================== */


/* =====================================================================
   BLOCO 01 — PEÇAS REAPROVEITÁVEIS (cartão de produto, preço, tamanhos)
   ===================================================================== */
SM.camposProduto = 'id,nome,referencia,preco,preco_promocional,destaque,fornecedor_id,'
  + 'fornecedores(nome_fantasia),produto_fotos(url,ordem)';

SM.precoHtml = (p) => p.preco_promocional != null && Number(p.preco_promocional) < Number(p.preco)
  ? `<span class="preco"><del>${SM.reais(p.preco)}</del>${SM.reais(p.preco_promocional)}</span>`
  : `<span class="preco">${SM.reais(p.preco)}</span>`;

SM.cartaoProduto = (p) => `
  <a class="produto-card" href="#/produto/${p.id}">
    ${SM.foto(SM.primeiraFoto(p.produto_fotos), p.nome)}
    <div class="info">
      <span class="forn">${SM.esc(p.fornecedores?.nome_fantasia || '')}</span>
      <span class="nome">${SM.esc(p.nome)}</span>
      ${p.referencia ? `<span class="forn">Ref. ${SM.esc(p.referencia)}</span>` : ''}
      ${SM.precoHtml(p)}
    </div>
  </a>`;

SM.gradeProdutos = (lista) => lista.length
  ? `<div class="grade-produtos">${lista.map(SM.cartaoProduto).join('')}</div>`
  : SM.vazio('Nenhum produto encontrado.');

// Ordem natural de tamanhos: PP, P, M, G, GG... depois números, depois o resto
SM.ordemTamanho = (t) => {
  const ordem = ['RN', 'PP', 'P', 'M', 'G', 'GG', 'XG', 'XGG', 'EG', 'EGG', 'G1', 'G2', 'G3', 'G4', 'G5', 'U', 'ÚNICO'];
  const i = ordem.indexOf(String(t).toUpperCase());
  if (i >= 0) return i;
  const n = parseFloat(t);
  return Number.isNaN(n) ? 1000 : 100 + n;
};

// Texto de busca seguro para o filtro do banco
SM.limparBusca = (t) => String(t || '').replace(/[,()%*\\]/g, ' ').trim();


/* =====================================================================
   BLOCO 02 — TELA INÍCIO
   ===================================================================== */
SM.rota('inicio', async (tela) => {
  const [promos, categorias, fornecedores, destaques, novidades] = await Promise.all([
    SM.q(SM.db.from('promocoes').select('id,titulo,descricao,banner_url,desconto_pct,fornecedor_id,fim')
      .order('inicio', { ascending: false }).limit(8)),
    SM.q(SM.db.from('categorias').select('id,nome').eq('ativo', true).order('ordem')),
    SM.q(SM.db.from('fornecedores').select('id,nome_fantasia,logo_url,localizacao')
      .eq('situacao', 'ativo').order('nome_fantasia').limit(12)),
    SM.q(SM.db.from('produtos').select(SM.camposProduto).eq('ativo', true).eq('destaque', true)
      .order('atualizado_em', { ascending: false }).limit(12)),
    SM.q(SM.db.from('produtos').select(SM.camposProduto).eq('ativo', true)
      .order('criado_em', { ascending: false }).limit(12)),
  ]);

  const nome = SM.estado.lojista.nome_fantasia;
  tela.innerHTML = `
    <h1>Olá, ${SM.esc(nome)}!</h1>
    <p class="suave">O que vamos comprar hoje?</p>

    ${promos.length ? `<div class="promos mt">${promos.map((p) => `
      <a class="promo" href="${p.fornecedor_id ? `#/fornecedor/${p.fornecedor_id}` : `#/catalogo?promo=${p.id}`}"
         ${p.banner_url ? `style="background-image:linear-gradient(transparent,rgba(0,0,0,.55)),url('${SM.esc(SM.urlFoto(p.banner_url))}')"` : ''}>
        ${p.desconto_pct ? `<span class="desconto">até ${Number(p.desconto_pct)}% OFF</span>` : ''}
        <h3>${SM.esc(p.titulo)}</h3>
        ${p.descricao ? `<span class="pequeno">${SM.esc(p.descricao)}</span>` : ''}
        ${p.fim ? `<span class="pequeno">Até ${SM.data(p.fim)}</span>` : ''}
      </a>`).join('')}</div>` : ''}

    <div class="chips mt">
      ${categorias.map((c) => `<a class="chip" href="#/catalogo?cat=${c.id}">${SM.esc(c.nome)}</a>`).join('')}
    </div>

    ${destaques.length ? `<div class="secao"><h2>Destaques</h2><a href="#/catalogo">ver tudo</a></div>
      ${SM.gradeProdutos(destaques)}` : ''}

    <div class="secao"><h2>Fornecedores</h2><a href="#/fornecedores">ver todos</a></div>
    ${fornecedores.length ? `<div class="grade-fornecedores">${fornecedores.map(SM.cartaoFornecedor).join('')}</div>`
      : SM.vazio('Os fornecedores estão chegando!')}

    <div class="secao"><h2>Novidades</h2><a href="#/catalogo">ver tudo</a></div>
    ${SM.gradeProdutos(novidades)}`;
});

SM.cartaoFornecedor = (f) => `
  <a class="fornecedor-card" href="#/fornecedor/${f.id}">
    <div class="logo">${SM.foto(f.logo_url, f.nome_fantasia)}</div>
    <b>${SM.esc(f.nome_fantasia)}</b>
    ${f.localizacao ? `<span class="pequeno suave">${SM.esc(f.localizacao)}</span>` : ''}
  </a>`;


/* =====================================================================
   BLOCO 03 — LISTA DE TODOS OS FORNECEDORES
   ===================================================================== */
SM.rota('fornecedores', async (tela) => {
  const lista = await SM.q(SM.db.from('fornecedores').select('id,nome_fantasia,logo_url,localizacao')
    .eq('situacao', 'ativo').order('nome_fantasia'));
  tela.innerHTML = `
    <div class="titulo-tela"><h1>Fornecedores</h1><span class="suave">${lista.length} no shopping</span></div>
    <input class="entrada mb" id="filtro-forn" placeholder="Filtrar pelo nome">
    <div class="grade-fornecedores" id="lista-forn">${lista.map(SM.cartaoFornecedor).join('')}</div>`;
  SM.$('#filtro-forn').addEventListener('input', (ev) => {
    const t = ev.target.value.toLowerCase();
    SM.$('#lista-forn').innerHTML = lista.filter((f) => f.nome_fantasia.toLowerCase().includes(t))
      .map(SM.cartaoFornecedor).join('');
  });
});


/* =====================================================================
   BLOCO 04 — CATÁLOGO COM BUSCA E FILTROS
   Filtros no endereço: ?q=texto &cat=ID &forn=ID &promo=ID &ordem=...
   ===================================================================== */
SM.consultaCatalogo = (busca, pagina) => {
  const promo = busca.get('promo');
  let campos = SM.camposProduto;
  if (promo) campos += ',promocao_produtos!inner(promocao_id)';
  let c = SM.db.from('produtos').select(campos).eq('ativo', true);
  const q = SM.limparBusca(busca.get('q'));
  if (q) c = c.or(`nome.ilike.%${q}%,referencia.ilike.%${q}%,descricao.ilike.%${q}%`);
  if (busca.get('cat')) c = c.eq('categoria_id', busca.get('cat'));
  if (busca.get('forn')) c = c.eq('fornecedor_id', busca.get('forn'));
  if (promo) c = c.eq('promocao_produtos.promocao_id', promo);
  const ordem = busca.get('ordem') || 'novos';
  if (ordem === 'menor') c = c.order('preco', { ascending: true });
  else if (ordem === 'maior') c = c.order('preco', { ascending: false });
  else if (ordem === 'nome') c = c.order('nome');
  else c = c.order('criado_em', { ascending: false });
  const ini = pagina * SM.cfg.porPagina;
  return c.range(ini, ini + SM.cfg.porPagina - 1);
};

SM.rota('catalogo', async (tela, _param, busca) => {
  const categorias = await SM.q(SM.db.from('categorias').select('id,nome').eq('ativo', true).order('ordem'));
  let pagina = 0;
  const lista = await SM.q(SM.consultaCatalogo(busca, pagina));

  const montarLink = (mudar) => {
    const b = new URLSearchParams(busca);
    Object.entries(mudar).forEach(([k, v]) => (v ? b.set(k, v) : b.delete(k)));
    const s = b.toString();
    return `#/catalogo${s ? '?' + s : ''}`;
  };
  const q = busca.get('q') || '';
  SM.$('#busca-topo input').value = q;

  tela.innerHTML = `
    <div class="titulo-tela"><h1>${q ? `Busca: “${SM.esc(q)}”` : 'Catálogo'}</h1>
      <span class="espaco"></span>
      <select class="entrada" id="ordem" style="width:auto">
        <option value="novos">Mais novos</option><option value="menor">Menor preço</option>
        <option value="maior">Maior preço</option><option value="nome">Nome A–Z</option>
      </select></div>
    <div class="chips">
      <a class="chip ${!busca.get('cat') ? 'ativo' : ''}" href="${montarLink({ cat: null })}">Tudo</a>
      ${categorias.map((c) => `<a class="chip ${busca.get('cat') === c.id ? 'ativo' : ''}"
        href="${montarLink({ cat: c.id })}">${SM.esc(c.nome)}</a>`).join('')}
    </div>
    ${q || busca.get('forn') || busca.get('promo') ? `<p><a class="link" href="#/catalogo">Limpar filtros</a></p>` : ''}
    <div id="resultado">${SM.gradeProdutos(lista)}</div>
    <div class="centro mt"><button class="botao secundario" id="mais"
      ${lista.length < SM.cfg.porPagina ? 'hidden' : ''}>Carregar mais</button></div>`;

  SM.$('#ordem').value = busca.get('ordem') || 'novos';
  SM.$('#ordem').addEventListener('change', (ev) => SM.ir(montarLink({ ordem: ev.target.value })));
  SM.$('#mais').addEventListener('click', async (ev) => {
    await SM.ocupado(ev.target, async () => {
      pagina += 1;
      const mais = await SM.q(SM.consultaCatalogo(busca, pagina));
      SM.$('#resultado .grade-produtos').insertAdjacentHTML('beforeend', mais.map(SM.cartaoProduto).join(''));
      if (mais.length < SM.cfg.porPagina) ev.target.hidden = true;
    });
  });
});

// Busca do topo
SM.$('#busca-topo').addEventListener('submit', (ev) => {
  ev.preventDefault();
  const q = ev.target.q.value.trim();
  SM.ir(q ? `#/catalogo?q=${encodeURIComponent(q)}` : '#/catalogo');
});


/* =====================================================================
   BLOCO 05 — PÁGINA DO PRODUTO (fotos, grade de quantidades, carrinho)
   ===================================================================== */
SM.rota('produto', async (tela, id) => {
  const lojista = SM.estado.lojista.id;
  const p = await SM.q(SM.db.from('produtos')
    .select('*,categorias(nome),produto_fotos(url,ordem,cor),produto_variacoes(id,cor,tamanho,estoque,ativo),'
      + 'fornecedores(id,nome_fantasia,logo_url,localizacao,pedido_minimo_valor,pedido_minimo_pecas)')
    .eq('id', id).single());
  const variacoes = p.produto_variacoes || [];
  const [noCarrinho, fav] = await Promise.all([
    variacoes.length ? SM.q(SM.db.from('carrinho_itens').select('variacao_id,quantidade')
      .eq('lojista_id', lojista).in('variacao_id', variacoes.map((v) => v.id))) : [],
    SM.q(SM.db.from('favoritos').select('produto_id').eq('lojista_id', lojista).eq('produto_id', id)),
  ]);
  const qtdAtual = Object.fromEntries(noCarrinho.map((c) => [c.variacao_id, c.quantidade]));
  const fotos = (p.produto_fotos || []).sort((a, b) => a.ordem - b.ordem);
  const f = p.fornecedores;

  const cores = [...new Set(variacoes.map((v) => v.cor))];
  const tamanhos = [...new Set(variacoes.map((v) => v.tamanho))].sort((a, b) => SM.ordemTamanho(a) - SM.ordemTamanho(b));
  const achar = (cor, tam) => variacoes.find((v) => v.cor === cor && v.tamanho === tam);
  const minimo = [
    Number(f.pedido_minimo_valor) > 0 ? SM.reais(f.pedido_minimo_valor) : null,
    f.pedido_minimo_pecas > 0 ? `${f.pedido_minimo_pecas} peças` : null,
  ].filter(Boolean).join(' ou ');

  tela.innerHTML = `
    <a class="voltar" href="javascript:history.back()">‹ Voltar</a>
    <div class="produto-pagina mt">
      <div class="galeria">
        <div class="principal" id="foto-principal">${SM.foto(fotos[0]?.url, p.nome)}</div>
        ${fotos.length > 1 ? `<div class="miniaturas">${fotos.map((ft, i) => `
          <button class="${i === 0 ? 'ativo' : ''}" data-i="${i}">${SM.foto(ft.url, p.nome)}</button>`).join('')}</div>` : ''}
      </div>
      <div>
        <div class="linha-flex">
          ${p.categorias ? `<span class="etiqueta">${SM.esc(p.categorias.nome)}</span>` : ''}
          ${p.referencia ? `<span class="suave pequeno">Ref. ${SM.esc(p.referencia)}</span>` : ''}
          <span class="espaco"></span>
          <button class="favorito ${fav.length ? 'ativo' : ''}" id="favoritar" aria-label="Favorito">
            <svg viewBox="0 0 24 24"><path d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.5-7 10-7 10z"/></svg></button>
        </div>
        <h1 class="mt">${SM.esc(p.nome)}</h1>
        <div style="font-size:1.3rem">${SM.precoHtml(p)} <span class="suave pequeno">por peça</span></div>

        <a class="info-fornecedor" href="#/fornecedor/${f.id}">
          <div style="width:44px;height:44px;border-radius:50%;overflow:hidden">${SM.foto(f.logo_url, f.nome_fantasia)}</div>
          <div><b>${SM.esc(f.nome_fantasia)}</b><br>
          <span class="pequeno suave">${minimo ? `Pedido mínimo: ${minimo}` : 'Sem pedido mínimo'}</span></div>
        </a>

        ${variacoes.length ? `
        <h3>Escolha as quantidades</h3>
        <div class="rolagem"><table class="grade-qtd">
          <thead><tr><th>Cor</th>${tamanhos.map((t) => `<th>${SM.esc(t)}</th>`).join('')}</tr></thead>
          <tbody>${cores.map((cor) => `<tr><td>${SM.esc(cor)}</td>${tamanhos.map((tam) => {
            const v = achar(cor, tam);
            if (!v) return '<td class="suave">—</td>';
            const esgotado = !v.ativo || v.estoque === 0;
            return `<td><input type="number" min="0" inputmode="numeric" data-var="${v.id}"
              ${v.estoque != null ? `max="${v.estoque}"` : ''} value="${qtdAtual[v.id] || ''}" placeholder="0"
              ${esgotado ? 'disabled title="Esgotado"' : ''}>
              ${esgotado ? '<span class="estoque">esgotado</span>'
                : v.estoque != null ? `<span class="estoque">${v.estoque} disp.</span>` : ''}</td>`;
          }).join('')}</tr>`).join('')}</tbody>
        </table></div>
        <div class="linha-flex mb"><span id="soma-produto" class="suave"></span></div>
        <button class="botao largo" id="adicionar">${noCarrinho.length ? 'Atualizar carrinho' : 'Adicionar ao carrinho'}</button>`
        : '<p class="suave">Produto sem variações cadastradas.</p>'}

        ${p.descricao ? `<h3 class="mt">Descrição</h3><p style="white-space:pre-line">${SM.esc(p.descricao)}</p>` : ''}
        ${p.composicao ? `<p><b>Composição:</b> ${SM.esc(p.composicao)}</p>` : ''}
      </div>
    </div>`;

  // Fotos
  SM.$$('.miniaturas button', tela).forEach((b) => b.addEventListener('click', () => {
    SM.$('#foto-principal').innerHTML = SM.foto(fotos[b.dataset.i].url, p.nome);
    SM.$$('.miniaturas button', tela).forEach((x) => x.classList.toggle('ativo', x === b));
  }));

  // Soma de peças e valor enquanto digita
  const preco = Number(p.preco_promocional ?? p.preco);
  const somar = () => {
    const pecas = SM.$$('[data-var]', tela).reduce((s, i) => s + (parseInt(i.value, 10) || 0), 0);
    const el = SM.$('#soma-produto');
    if (el) el.textContent = pecas ? `${pecas} peça(s) • ${SM.reais(pecas * preco)}` : '';
  };
  SM.$$('[data-var]', tela).forEach((i) => i.addEventListener('input', somar));
  somar();

  // Adicionar / atualizar carrinho
  SM.$('#adicionar')?.addEventListener('click', (ev) => SM.ocupado(ev.currentTarget, async () => {
    try {
      const gravar = [];
      const apagar = [];
      for (const i of SM.$$('[data-var]', tela)) {
        let qtd = parseInt(i.value, 10) || 0;
        if (i.max && qtd > Number(i.max)) { qtd = Number(i.max); i.value = qtd; SM.aviso('Quantidade ajustada ao estoque disponível.'); }
        if (qtd > 0) gravar.push({ lojista_id: lojista, variacao_id: i.dataset.var, quantidade: qtd });
        else if (qtdAtual[i.dataset.var]) apagar.push(i.dataset.var);
      }
      if (!gravar.length && !apagar.length) return SM.aviso('Informe a quantidade de pelo menos um tamanho.');
      if (gravar.length) await SM.q(SM.db.from('carrinho_itens').upsert(gravar));
      if (apagar.length) await SM.q(SM.db.from('carrinho_itens').delete().eq('lojista_id', lojista).in('variacao_id', apagar));
      SM.atualizarCarrinhoQtd();
      gravar.forEach((g) => { qtdAtual[g.variacao_id] = g.quantidade; });
      apagar.forEach((v) => delete qtdAtual[v]);
      SM.aviso('Carrinho atualizado!', 'ok');
    } catch (e) { SM.erro(e); }
  }));

  // Favorito
  SM.$('#favoritar').addEventListener('click', async (ev) => {
    const b = ev.currentTarget;
    try {
      if (b.classList.contains('ativo')) {
        await SM.q(SM.db.from('favoritos').delete().eq('lojista_id', lojista).eq('produto_id', id));
      } else {
        await SM.q(SM.db.from('favoritos').insert({ lojista_id: lojista, produto_id: id }));
      }
      b.classList.toggle('ativo');
    } catch (e) { SM.erro(e); }
  });
});


/* =====================================================================
   BLOCO 06 — PÁGINA DO FORNECEDOR
   ===================================================================== */
SM.rota('fornecedor', async (tela, id) => {
  const [f, produtos] = await Promise.all([
    SM.q(SM.db.from('fornecedores').select('*').eq('id', id).single()),
    SM.q(SM.db.from('produtos').select(SM.camposProduto).eq('fornecedor_id', id).eq('ativo', true)
      .order('destaque', { ascending: false }).order('criado_em', { ascending: false }).limit(200)),
  ]);
  const whats = SM.linkWhats(f.whatsapp, `Olá! Sou da loja ${SM.estado.lojista.nome_fantasia} (Serra Moda Atacado).`);
  const minimo = [
    Number(f.pedido_minimo_valor) > 0 ? SM.reais(f.pedido_minimo_valor) : null,
    f.pedido_minimo_pecas > 0 ? `${f.pedido_minimo_pecas} peças` : null,
  ].filter(Boolean).join(' ou ');

  tela.innerHTML = `
    <a class="voltar" href="javascript:history.back()">‹ Voltar</a>
    <div class="cartao mt linha-flex" style="gap:1rem">
      <div style="width:84px;height:84px;border-radius:50%;overflow:hidden;flex:none">${SM.foto(f.logo_url, f.nome_fantasia)}</div>
      <div style="flex:1;min-width:200px">
        <h1 style="margin:0">${SM.esc(f.nome_fantasia)}</h1>
        ${f.localizacao ? `<div class="suave">${SM.esc(f.localizacao)}</div>` : ''}
        <div class="pequeno mt">${minimo ? `Pedido mínimo: <b>${minimo}</b>` : 'Sem pedido mínimo'}</div>
        ${f.descricao ? `<p class="pequeno suave" style="white-space:pre-line">${SM.esc(f.descricao)}</p>` : ''}
      </div>
      <div class="linha-flex">
        ${whats ? `<a class="botao secundario" target="_blank" rel="noopener" href="${whats}">WhatsApp</a>` : ''}
        ${f.instagram ? `<a class="botao secundario" target="_blank" rel="noopener"
          href="https://instagram.com/${SM.esc(f.instagram.replace(/^@/, ''))}">Instagram</a>` : ''}
      </div>
    </div>
    <div class="secao"><h2>Produtos</h2><span class="suave">${produtos.length}</span></div>
    ${SM.gradeProdutos(produtos)}`;
});


/* =====================================================================
   BLOCO 07 — FAVORITOS
   ===================================================================== */
SM.rota('favoritos', async (tela) => {
  const favs = await SM.q(SM.db.from('favoritos').select(`criado_em,produtos(${SM.camposProduto},ativo)`)
    .eq('lojista_id', SM.estado.lojista.id).order('criado_em', { ascending: false }));
  const lista = favs.map((f) => f.produtos).filter((p) => p && p.ativo);
  tela.innerHTML = `<div class="titulo-tela"><a class="voltar" href="#/conta">‹ Conta</a></div>
    <h1>Favoritos</h1>${lista.length ? SM.gradeProdutos(lista)
      : SM.vazio('Você ainda não favoritou nenhum produto.', '<a class="botao" href="#/catalogo">Ver catálogo</a>')}`;
});
