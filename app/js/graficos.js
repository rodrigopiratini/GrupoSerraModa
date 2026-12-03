/* =====================================================================
   GRUPO SERRA MODA — GRÁFICOS (SVG próprio, sem bibliotecas)
   Cores validadas para daltonismo: série 1 terracota, série 2 azul.
   ===================================================================== */


/* =====================================================================
   BLOCO 01 — CONFIGURAÇÃO E DICA FLUTUANTE (tooltip)
   ===================================================================== */
SM.g = {
  cor1: '#c2186f',
  cor2: '#2f6fa8',
  grade: '#ece4df',
  texto: '#7a6d70',
};

SM.g.dica = (() => {
  const el = document.createElement('div');
  el.className = 'grafico-dica';
  el.hidden = true;
  document.body.appendChild(el);
  return {
    mostrar(html, x, y) {
      el.innerHTML = html; el.hidden = false;
      const r = el.getBoundingClientRect();
      el.style.left = Math.min(window.innerWidth - r.width - 8, Math.max(8, x - r.width / 2)) + 'px';
      el.style.top = Math.max(8, y - r.height - 14) + 'px';
    },
    esconder() { el.hidden = true; },
  };
})();

// Escala "bonita" para o eixo Y
SM.g.escala = (max) => {
  if (max <= 0) return [0, 1];
  const passo = Math.pow(10, Math.floor(Math.log10(max)));
  const topo = Math.ceil(max / passo * 2) / 2 * passo;
  return [0, topo];
};


/* =====================================================================
   BLOCO 02 — ÁREA COM LINHA (evolução no tempo)
   dados: [{ rotulo, valor, dica? }]
   ===================================================================== */
SM.g.area = (el, dados, { formato = SM.compacto, altura = 220, nome = '', aoClicar = null } = {}) => {
  if (!el || !dados.length) return;
  const W = Math.max(320, el.clientWidth || 600), H = altura, m = { t: 12, r: 12, b: 26, l: 64 };
  const [, ymax] = SM.g.escala(Math.max(...dados.map((d) => d.valor), 0));
  const x = (i) => m.l + (i * (W - m.l - m.r)) / Math.max(1, dados.length - 1);
  const y = (v) => H - m.b - (v / ymax) * (H - m.t - m.b);
  const linha = dados.map((d, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(d.valor).toFixed(1)}`).join(' ');
  const area = `${linha} L${x(dados.length - 1)},${H - m.b} L${x(0)},${H - m.b} Z`;
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => t * ymax);
  const passoRotulo = dados.length > 8 ? 2 : 1;
  el.innerHTML = `<svg class="grafico" viewBox="0 0 ${W} ${H}" width="100%" height="${H}" role="img" aria-label="${SM.esc(nome)}">
    <defs><linearGradient id="ga-${el.id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${SM.g.cor1}" stop-opacity=".22"/>
      <stop offset="1" stop-color="${SM.g.cor1}" stop-opacity="0"/></linearGradient></defs>
    ${ticks.map((t) => `<line x1="${m.l}" x2="${W - m.r}" y1="${y(t)}" y2="${y(t)}" stroke="${SM.g.grade}"/>
      <text x="${m.l - 8}" y="${y(t) + 4}" text-anchor="end" class="eixo">${formato(t)}</text>`).join('')}
    ${dados.map((d, i) => (i % passoRotulo === 0 || i === dados.length - 1)
      ? `<text x="${x(i)}" y="${H - 6}" text-anchor="middle" class="eixo">${SM.esc(d.rotulo)}</text>` : '').join('')}
    <path d="${area}" fill="url(#ga-${el.id})"/>
    <path d="${linha}" fill="none" stroke="${SM.g.cor1}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>
    <line class="mira" x1="0" x2="0" y1="${m.t}" y2="${H - m.b}" stroke="${SM.g.texto}" stroke-dasharray="3 3" opacity="0"/>
    <circle class="ponto" r="5" fill="${SM.g.cor1}" stroke="#fff" stroke-width="2" opacity="0"/>
    <circle cx="${x(dados.length - 1)}" cy="${y(dados[dados.length - 1].valor)}" r="4.5" fill="${SM.g.cor1}" stroke="#fff" stroke-width="2"/>
    <rect class="alvo" x="${m.l}" y="0" width="${W - m.l - m.r}" height="${H}" fill="transparent"/>
  </svg>`;
  const svg = el.querySelector('svg'), mira = svg.querySelector('.mira'), ponto = svg.querySelector('.ponto');
  const mover = (ev) => {
    const r = svg.getBoundingClientRect();
    const px = ((ev.clientX - r.left) / r.width) * W;
    const i = Math.max(0, Math.min(dados.length - 1, Math.round(((px - m.l) / (W - m.l - m.r)) * (dados.length - 1))));
    mira.setAttribute('x1', x(i)); mira.setAttribute('x2', x(i)); mira.setAttribute('opacity', 1);
    ponto.setAttribute('cx', x(i)); ponto.setAttribute('cy', y(dados[i].valor)); ponto.setAttribute('opacity', 1);
    SM.g.dica.mostrar(dados[i].dica || `<b>${SM.esc(dados[i].rotulo)}</b><br>${SM.reais(dados[i].valor)}`,
      r.left + (x(i) / W) * r.width, r.top + (y(dados[i].valor) / H) * r.height);
  };
  svg.querySelector('.alvo').addEventListener('pointermove', mover);
  if (aoClicar) {   // clique num mês abre o detalhe daquele ponto
    svg.querySelector('.alvo').style.cursor = 'pointer';
    svg.querySelector('.alvo').addEventListener('click', (ev) => {
      const r = svg.getBoundingClientRect();
      const px = ((ev.clientX - r.left) / r.width) * W;
      SM.g.dica.esconder();
      aoClicar(Math.max(0, Math.min(dados.length - 1, Math.round(((px - m.l) / (W - m.l - m.r)) * (dados.length - 1)))));
    });
  }
  svg.querySelector('.alvo').addEventListener('pointerleave', () => {
    mira.setAttribute('opacity', 0); ponto.setAttribute('opacity', 0); SM.g.dica.esconder();
  });
};


/* =====================================================================
   BLOCO 03 — BARRAS (1 série ou 2 séries empilhadas)
   dados: [{ rotulo, a, b? }]   series: ['Online', 'Presencial']
   ===================================================================== */
SM.g.barras = (el, dados, { series = null, formato = SM.compacto, altura = 220 } = {}) => {
  if (!el || !dados.length) return;
  const W = Math.max(320, el.clientWidth || 600), H = altura, m = { t: 12, r: 8, b: 26, l: 64 };
  const tot = (d) => (d.a || 0) + (d.b || 0);
  const [, ymax] = SM.g.escala(Math.max(...dados.map(tot), 0));
  const banda = (W - m.l - m.r) / dados.length, larg = Math.max(6, Math.min(36, banda * 0.62));
  const y = (v) => H - m.b - (v / ymax) * (H - m.t - m.b);
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => t * ymax);
  const passoRotulo = dados.length > 8 ? 2 : 1;
  // barra com cantos arredondados só no topo
  const barra = (xx, y0, y1, cor, topo) => {
    const h = Math.max(0, y0 - y1); if (h < 0.5) return '';
    const r = topo ? Math.min(4, h, larg / 2) : 0;
    return `<path d="M${xx},${y0} V${y1 + r} Q${xx},${y1} ${xx + r},${y1} H${xx + larg - r} Q${xx + larg},${y1} ${xx + larg},${y1 + r} V${y0} Z" fill="${cor}"/>`;
  };
  el.innerHTML = `${series ? `<div class="legenda"><span><i style="background:${SM.g.cor1}"></i>${series[0]}</span>
      <span><i style="background:${SM.g.cor2}"></i>${series[1]}</span></div>` : ''}
    <svg class="grafico" viewBox="0 0 ${W} ${H}" width="100%" height="${H}" role="img">
    ${ticks.map((t) => `<line x1="${m.l}" x2="${W - m.r}" y1="${y(t)}" y2="${y(t)}" stroke="${SM.g.grade}"/>
      <text x="${m.l - 8}" y="${y(t) + 4}" text-anchor="end" class="eixo">${formato(t)}</text>`).join('')}
    ${dados.map((d, i) => {
      const xx = m.l + i * banda + (banda - larg) / 2;
      const ya = y(d.a || 0), yt = y(tot(d));
      return `<g class="barra" data-i="${i}">
        ${barra(xx, H - m.b, ya, SM.g.cor1, !d.b)}
        ${d.b ? barra(xx, ya - 2, yt, SM.g.cor2, true) : ''}
        <rect x="${m.l + i * banda}" y="${m.t}" width="${banda}" height="${H - m.t - m.b}" fill="transparent"/>
        ${(i % passoRotulo === 0 || i === dados.length - 1) ? `<text x="${xx + larg / 2}" y="${H - 6}" text-anchor="middle" class="eixo">${SM.esc(d.rotulo)}</text>` : ''}
      </g>`;
    }).join('')}
  </svg>`;
  el.querySelectorAll('.barra').forEach((g) => {
    g.addEventListener('pointermove', (ev) => {
      const d = dados[g.dataset.i];
      SM.g.dica.mostrar(`<b>${SM.esc(d.rotulo)}</b><br>${series
        ? `${series[0]}: ${SM.reais(d.a)}<br>${series[1]}: ${SM.reais(d.b || 0)}<br>Total: ${SM.reais(tot(d))}`
        : formato === SM.compacto ? SM.reais(d.a) : formato(d.a)}`, ev.clientX, ev.clientY);
      g.style.opacity = 0.85;
    });
    g.addEventListener('pointerleave', () => { SM.g.dica.esconder(); g.style.opacity = 1; });
  });
};


/* =====================================================================
   BLOCO 04 — LISTA COM BARRAS (ranking)
   itens: [{ nome, valor, detalhe?, imagem?, link?, abrir? }]  (abrir = "tipo|valor": clique abre o detalhe)
   ===================================================================== */
SM.g.ranking = (itens, { formato = SM.reais } = {}) => {
  if (!itens.length) return '<p class="suave pequeno">Sem dados no período.</p>';
  const max = Math.max(...itens.map((i) => Number(i.valor)));
  return `<ol class="ranking">${itens.map((i, n) => `
    <li${i.abrir ? ` class="clicavel" data-abrir="${SM.esc(i.abrir)}"` : ''}>${i.link ? `<a href="${i.link}">` : ''}
      <span class="pos">${n + 1}</span>
      ${i.imagem !== undefined ? `<span class="mini">${SM.foto(i.imagem, i.nome)}</span>` : ''}
      <span class="texto"><span class="linha-flex"><b class="nome">${SM.esc(i.nome)}</b><span class="espaco"></span><b>${formato(i.valor)}</b></span>
        <span class="trilho"><span style="width:${max ? (Number(i.valor) / max) * 100 : 0}%"></span></span>
        ${i.detalhe ? `<span class="pequeno suave">${i.detalhe}</span>` : ''}</span>
    ${i.link ? '</a>' : ''}</li>`).join('')}</ol>`;
};


/* =====================================================================
   BLOCO 05 — BARRA DE PARTICIPAÇÃO (ex.: online x presencial)
   ===================================================================== */
SM.g.participacao = (a, b, [na, nb]) => {
  const t = Number(a) + Number(b) || 1;
  const pa = (Number(a) / t) * 100;
  return `<div class="participacao"><span style="width:${pa}%;background:${SM.g.cor1}" title="${na}"></span>
    <span style="width:${100 - pa}%;background:${SM.g.cor2}" title="${nb}"></span></div>
    <div class="legenda"><span><i style="background:${SM.g.cor1}"></i>${na} ${pa.toFixed(0)}%</span>
    <span><i style="background:${SM.g.cor2}"></i>${nb} ${(100 - pa).toFixed(0)}%</span></div>`;
};

// Redesenha gráficos quando a janela muda de tamanho
SM.g.aoRedimensionar = (fn) => {
  let t;
  const h = () => { clearTimeout(t); t = setTimeout(fn, 150); };
  window.addEventListener('resize', h);
  window.addEventListener('hashchange', () => window.removeEventListener('resize', h), { once: true });
};
