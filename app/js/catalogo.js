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

// selo: etiqueta sobre a foto (ex.: "Patrocinado"); imp: id do anúncio (conta o clique)
SM.cartaoProduto = (p, selo = '', claro = false, imp = '') => `
  <a class="produto-card" href="#/produto/${p.id}" ${imp ? `onclick="SM.db.rpc('registrar_impulsionamento',{p_ids:['${imp}'],p_tipo:'clique'})"` : ''}>
    ${SM.foto(SM.primeiraFoto(p.produto_fotos), p.nome)}
    ${selo ? `<span class="selo-produto ${claro ? 'claro' : ''}">${SM.esc(selo)}</span>` : ''}
    ${p.preco_promocional != null && !selo ? '<span class="selo-produto" style="background:#c0392b">Oferta</span>' : ''}
    <div class="info">
      <span class="forn">${SM.esc(p.fornecedores?.nome_fantasia || '')}</span>
      <span class="nome">${SM.esc(p.nome)}</span>
      ${p.referencia ? `<span class="forn">Ref. ${SM.esc(p.referencia)}</span>` : ''}
      ${SM.precoHtml(p)}
    </div>
  </a>`;

SM.gradeProdutos = (lista) => lista.length
  ? `<div class="grade-produtos">${lista.map((p) => SM.cartaoProduto(p)).join('')}</div>`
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
   BLOCO 02 — TELA INÍCIO (vitrine inteligente do lojista)
   ===================================================================== */
SM.rota('inicio', async (tela) => {
  const lojista = SM.estado.lojista.id;
  const hoje = new Date().toISOString().slice(0, 10);
  const [promos, categorias, fornecedores, novidades, maisVend, repos, pontos, patroc] = await Promise.all([
    SM.q(SM.db.from('promocoes').select('id,titulo,subtitulo,chamada,cor_fundo,cor_texto,descricao,banner_url,desconto_pct,fornecedor_id,fim,fornecedores(nome_fantasia)').eq('aprovacao', 'aprovada').lte('inicio', new Date().toISOString()).or(`fim.is.null,fim.gte.${new Date().toISOString()}`)
      .eq('ativo', true).order('inicio', { ascending: false }).limit(6)),
    SM.q(SM.db.from('categorias').select('id,nome').eq('ativo', true).order('ordem')),
    SM.q(SM.db.from('fornecedores').select('id,nome_fantasia,logo_url,localizacao,plano')
      .eq('situacao', 'ativo').order('plano', { ascending: false }).order('nome_fantasia').limit(12)),
    SM.q(SM.db.from('produtos').select(SM.camposProduto).eq('ativo', true).order('criado_em', { ascending: false }).limit(12)),
    SM.q(SM.db.rpc('mais_vendidos', { p_dias: 30, p_limite: 12 })),
    SM.q(SM.db.rpc('sugestoes_reposicao', { p_lojista: lojista, p_limite: 10 })),
    SM.q(SM.db.rpc('serra_pontos', { p_lojista: lojista })),
    SM.q(SM.db.from('impulsionamentos').select('id,produto_id').eq('status', 'ativo').lte('inicio', hoje).gte('fim', hoje).limit(8)),
  ]);

  // Busca os produtos dos rankings numa consulta só
  const ids = [...new Set([...maisVend.map((m) => m.produto_id), ...repos.map((r) => r.produto_id), ...patroc.map((p) => p.produto_id)])];
  const prods = ids.length ? await SM.q(SM.db.from('produtos').select(SM.camposProduto).in('id', ids)) : [];
  const porId = Object.fromEntries(prods.map((p) => [p.id, p]));
  const top = maisVend.map((m, i) => porId[m.produto_id] && { ...porId[m.produto_id], selo: `#${i + 1} • ${m.quantidade} peças` }).filter(Boolean);
  const reposicao = repos.map((r) => porId[r.produto_id] && { ...porId[r.produto_id],
    selo: r.pedidos > 1 ? `Comprou ${r.pedidos}x` : `Há ${r.dias_desde} dias`, seloClaro: true }).filter(Boolean);
  const patrocinados = patroc.map((p) => porId[p.produto_id] && { ...porId[p.produto_id], selo: 'Patrocinado', seloClaro: true, imp: p.id }).filter(Boolean);
  if (patroc.length) SM.db.rpc('registrar_impulsionamento', { p_ids: patroc.map((p) => p.id), p_tipo: 'impressao' }).then(() => {});

  const faixa = (lista) => `<div class="faixa-rolagem">${lista.map((p) => SM.cartaoProduto(p, p.selo, p.seloClaro, p.imp)).join('')}</div>`;
  const prox = pontos.proximo ? Math.min(100, (pontos.compras_12m / pontos.proximo) * 100) : 100;

  tela.innerHTML = `
    <div class="linha-flex mb" style="align-items:flex-end">
      <div><h1 style="margin:0">Olá, ${SM.esc(SM.estado.lojista.nome_fantasia)}!</h1>
        <p class="suave" style="margin:.2rem 0 0">${fornecedores.length} marcas da Serra Gaúcha com preço de fábrica, sem sair da sua loja.</p></div>
    </div>

    ${promos.length ? `<div class="carrossel" id="carrossel">
      ${promos.map((p, i) => `<a class="${i ? '' : 'ativo'}" href="${p.fornecedor_id ? `#/fornecedor/${p.fornecedor_id}` : `#/catalogo?promo=${p.id}`}">
        ${SM.artePromo(p)}</a>`).join('')}
      <div class="pontos">${promos.map((_, i) => `<button data-i="${i}" class="${i ? '' : 'ativo'}" aria-label="Banner ${i + 1}"></button>`).join('')}</div>
    </div>` : ''}

    <div class="grade-painel mt">
      <div class="c4"><div class="cartao-pontos">
        <small>Serra Pontos • nível ${SM.esc(pontos.nivel)}</small>
        <b style="font-size:1.6rem">${SM.reais(pontos.saldo)}</b>
        <small>de cashback em ${pontos.marcas} marca(s) • cada marca vale nas compras dela • <a href="#/cashback" style="color:#fff">ver por marca</a></small>
        ${pontos.proximo ? `<div class="barra"><span style="width:${prox}%"></span></div>
          <small>Faltam ${SM.reais(pontos.proximo - pontos.compras_12m)} em compras para o nível ${pontos.nivel === 'Bronze' ? 'Prata' : 'Ouro'}</small>` : '<small>Você está no nível máximo!</small>'}
      </div></div>
      <div class="c8"><div class="atalhos">
        <a class="atalho" href="#/pedidos">${SM.svgIcone('pedidos')}Repetir pedido<small>Recompre em 2 cliques</small></a>
        <a class="atalho" href="#reposicao">${SM.svgIcone('produtos')}Reposição<small>${reposicao.length} sugestões para você</small></a>
        <a class="atalho" href="#/favoritos"><svg viewBox="0 0 24 24"><path d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.5-7 10-7 10z"/></svg>Favoritos<small>Sua lista de desejos</small></a>
        <a class="atalho" href="#/visita"><svg viewBox="0 0 24 24"><path d="M4 5h16v15H4zM4 9h16M9 3v4M15 3v4"/></svg>Visitar o shopping<small>Agende com um consultor</small></a>
      </div></div>
    </div>

    <div class="chips mt">${categorias.map((c) => `<a class="chip" href="#/catalogo?cat=${c.id}">${SM.esc(c.nome)}</a>`).join('')}</div>

    ${top.length ? `<div class="secao"><h2>🔥 Mais vendidos do shopping</h2><span class="suave pequeno">últimos 30 dias</span></div>${faixa(top)}` : ''}
    ${reposicao.length ? `<div class="secao" id="reposicao"><h2>Hora de repor</h2><span class="suave pequeno">com base no que você mais compra</span></div>${faixa(reposicao)}` : ''}
    ${patrocinados.length ? `<div class="secao"><h2>Em destaque</h2></div>${faixa(patrocinados)}` : ''}

    <div class="secao"><h2>Marcas do shopping</h2><a href="#/fornecedores">ver todas</a></div>
    <div class="grade-fornecedores">${fornecedores.map(SM.cartaoFornecedor).join('')}</div>

    <div class="secao"><h2>Lançamentos</h2><a href="#/catalogo">ver catálogo</a></div>
    ${SM.gradeProdutos(novidades)}`;

  // Carrossel automático
  const slides = SM.$$('#carrossel > a', tela), bolas = SM.$$('#carrossel .pontos button', tela);
  let atual = 0;
  const mostrar = (i) => { atual = i; slides.forEach((s, k) => s.classList.toggle('ativo', k === i)); bolas.forEach((b, k) => b.classList.toggle('ativo', k === i)); };
  bolas.forEach((b) => b.addEventListener('click', (ev) => { ev.preventDefault(); mostrar(Number(b.dataset.i)); }));
  if (slides.length > 1) {
    const t = setInterval(() => { if (!document.body.contains(tela.querySelector('#carrossel'))) return clearInterval(t); mostrar((atual + 1) % slides.length); }, 5000);
    window.addEventListener('hashchange', () => clearInterval(t), { once: true });
  }
  SM.$('a[href="#reposicao"]', tela).addEventListener('click', (ev) => { ev.preventDefault(); SM.$('#reposicao')?.scrollIntoView({ behavior: 'smooth' }); });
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
      SM.$('#resultado .grade-produtos').insertAdjacentHTML('beforeend', mais.map((p) => SM.cartaoProduto(p)).join(''));
      if (mais.length < SM.cfg.porPagina) ev.target.hidden = true;
    });
  });
});

// Busca do topo
SM.$('#busca-topo').addEventListener('submit', (ev) => {
  ev.preventDefault();
  if (document.body.dataset.portal !== 'lojista') return;   // fornecedor/shopping: a busca só filtra a tela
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
      + 'fornecedores(id,nome_fantasia,logo_url,localizacao,pedido_minimo_valor,pedido_minimo_pecas,cashback_pct)')
    .eq('id', id).single());
  const variacoes = p.produto_variacoes || [];
  const [noCarrinho, fav] = await Promise.all([
    variacoes.length ? SM.q(SM.db.from('carrinho_itens').select('variacao_id,quantidade')
      .eq('lojista_id', lojista).in('variacao_id', variacoes.map((v) => v.id))) : [],
    SM.q(SM.db.from('favoritos').select('produto_id').eq('lojista_id', lojista).eq('produto_id', id)),
  ]);
  const cashMarca = Number(await SM.q(SM.db.rpc('saldo_cashback', { p_lojista: lojista, p_fornecedor: p.fornecedor_id })) || 0);
  const qtdAtual = Object.fromEntries(noCarrinho.map((c) => [c.variacao_id, c.quantidade]));
  const fotos = (p.produto_fotos || []).sort((a, b) => a.ordem - b.ordem);
  const f = p.fornecedores;

  const cores = [...new Set(variacoes.map((v) => v.cor))];
  const tamanhos = [...new Set(variacoes.map((v) => v.tamanho))].sort((a, b) => SM.ordemTamanho(a) - SM.ordemTamanho(b));
  const achar = (cor, tam) => variacoes.find((v) => v.cor === cor && v.tamanho === tam);
  const minimo = [
    Number(f.pedido_minimo_valor) > 0 ? SM.reais(f.pedido_minimo_valor) : null,
    f.pedido_minimo_pecas > 0 ? `${f.pedido_minimo_pecas} peças` : null,
  ].filter(Boolean).join(' e ');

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

        <div class="margem-box">
          <div class="linha-flex"><b>Simulador de margem</b><span class="espaco"></span>
            <span class="pequeno suave">markup <b id="mk-valor">${Number(SM.estado.lojista.markup_padrao || 2.2).toFixed(1)}</b>x</span></div>
          <input type="range" id="markup" min="1.5" max="3.5" step="0.1" value="${Number(SM.estado.lojista.markup_padrao || 2.2)}">
          <div class="linha-flex pequeno"><span>Preço sugerido na sua loja: <b id="mk-preco"></b></span><span class="espaco"></span>
            <span>Lucro por peça: <b id="mk-lucro" style="color:var(--ok)"></b></span></div>
        </div>
        <button class="botao secundario pequeno" id="compartilhar">Enviar para meu cliente no WhatsApp</button>

        <a class="info-fornecedor" href="#/fornecedor/${f.id}">
          <div style="width:44px;height:44px;border-radius:50%;overflow:hidden">${SM.foto(f.logo_url, f.nome_fantasia)}</div>
          <div><b>${SM.esc(f.nome_fantasia)}</b><br>
          <span class="pequeno suave">${minimo ? `Pedido mínimo: ${minimo}` : 'Sem pedido mínimo'}
            • cashback de ${Number(f.cashback_pct ?? 1).toLocaleString('pt-BR')}%</span>
          ${cashMarca > 0 ? `<br><span class="etiqueta ok">Você tem ${SM.reais(cashMarca)} de cashback nesta marca</span>` : ''}</div>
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

  // Simulador de margem: preço de revenda arredondado para ,90
  const precoRevenda = (mk) => Math.max(Math.ceil(preco * mk) - 0.1, preco);
  const atualizarMargem = () => {
    const mk = Number(SM.$('#markup').value);
    SM.$('#mk-valor').textContent = mk.toFixed(1);
    SM.$('#mk-preco').textContent = SM.reais(precoRevenda(mk));
    SM.$('#mk-lucro').textContent = SM.reais(precoRevenda(mk) - preco);
  };
  SM.$('#markup').addEventListener('input', atualizarMargem);
  atualizarMargem();

  // Mensagem pronta para o lojista mandar ao cliente final (com o preço da loja dele, não o de atacado)
  SM.$('#compartilhar').addEventListener('click', () => {
    const coresTxt = cores.join(', ');
    const texto = `✨ *${p.nome}*\nCores: ${coresTxt}\nTamanhos: ${tamanhos.join(', ')}\n`
      + `Por apenas *${SM.reais(precoRevenda(Number(SM.$('#markup').value)))}*\n`
      + `Veja a foto: ${SM.urlFoto(fotos[0]?.url) || ''}\n\nPeça já o seu! — ${SM.estado.lojista.nome_fantasia}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(texto)}`, '_blank', 'noopener');
  });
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
   BLOCO 06 — PÁGINA DO FORNECEDOR (vitrine da marca)
   ===================================================================== */
SM.rota('fornecedor', async (tela, id) => {
  const [f, produtos, promos] = await Promise.all([
    SM.q(SM.db.from('fornecedores').select('*').eq('id', id).single()),
    SM.q(SM.db.from('produtos').select(SM.camposProduto).eq('fornecedor_id', id).eq('ativo', true)
      .order('destaque', { ascending: false }).order('criado_em', { ascending: false }).limit(200)),
    SM.q(SM.db.from('promocoes').select('titulo,descricao,desconto_pct').eq('fornecedor_id', id).eq('ativo', true)),
  ]);
  const cashMarca = Number(await SM.q(SM.db.rpc('saldo_cashback', { p_lojista: SM.estado.lojista.id, p_fornecedor: id })) || 0);
  const whats = SM.linkWhats(f.whatsapp, `Olá! Sou da loja ${SM.estado.lojista.nome_fantasia} (Serra Moda Atacado).`);
  const minimo = [
    Number(f.pedido_minimo_valor) > 0 ? SM.reais(f.pedido_minimo_valor) : null,
    f.pedido_minimo_pecas > 0 ? `${f.pedido_minimo_pecas} peças` : null,
  ].filter(Boolean).join(' e ');

  tela.innerHTML = `
    <a class="voltar" href="javascript:history.back()">‹ Voltar</a>
    <div class="capa-loja mt">${f.capa_url ? `<img src="${SM.esc(SM.urlFoto(f.capa_url))}" alt="">` : ''}</div>
    <div class="capa-info">
      <div class="logo">${SM.foto(f.logo_url, f.nome_fantasia)}</div>
      <div style="flex:1;min-width:200px;padding-bottom:.25rem">
        <h1 style="margin:0">${SM.esc(f.nome_fantasia)} ${f.plano === 'premium' ? '<span class="etiqueta info">Marca premium</span>' : ''}</h1>
        <div class="suave">${SM.esc(f.localizacao || '')}</div>
      </div>
      <div class="linha-flex">
        ${whats ? `<a class="botao secundario" target="_blank" rel="noopener" href="${whats}">WhatsApp</a>` : ''}
        ${f.instagram ? `<a class="botao secundario" target="_blank" rel="noopener" href="https://instagram.com/${SM.esc(f.instagram.replace(/^@/, ''))}">Instagram</a>` : ''}
      </div>
    </div>
    <div class="cartao mt">
      ${f.descricao ? `<p style="margin-top:0;white-space:pre-line">${SM.esc(f.descricao)}</p>` : ''}
      <div class="linha-flex pequeno">
        <span class="etiqueta">${minimo ? `Pedido mínimo: ${minimo}` : 'Sem pedido mínimo'}</span>
        <span class="etiqueta ok">Compra garantida pelo shopping</span>
        ${Number(f.cashback_pct) > 0 ? `<span class="etiqueta info">Cashback de ${Number(f.cashback_pct).toLocaleString('pt-BR')}% nas compras entregues</span>` : ''}
        ${cashMarca > 0 ? `<span class="etiqueta ok">Seu saldo aqui: ${SM.reais(cashMarca)}</span>` : ''}
        ${promos.map((p) => `<span class="etiqueta alerta">${SM.esc(p.titulo)}${p.desconto_pct ? ` • até ${Number(p.desconto_pct)}% OFF` : ''}</span>`).join('')}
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
