/* =====================================================================
   GRUPO SERRA MODA — GRÁFICOS (SVG próprio, sem bibliotecas)
   Cores validadas para daltonismo: série 1 terracota, série 2 azul.
   ===================================================================== */


/* =====================================================================
   BLOCO 01 — CONFIGURAÇÃO E DICA FLUTUANTE (tooltip)
   ===================================================================== */
SM.g = {
  cor1: '#d61a84',   // rosa da marca (série 1) — par validado para daltonismo
  cor2: '#5a6fb0',   // azul-ardósia (série 2)
  grade: '#efe9e5',
  texto: '#8a7f82',
};

// Curva suave que não "passa do ponto" (monotônica) para as linhas
SM.g.curva = (pts) => {
  if (pts.length < 3) return pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ');
  const n = pts.length, d = [], m = [];
  for (let i = 0; i < n - 1; i++) d.push((pts[i + 1][1] - pts[i][1]) / (pts[i + 1][0] - pts[i][0]));
  m[0] = d[0]; m[n - 1] = d[n - 2];
  for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2;
  let c = `M${pts[0][0].toFixed(1)},${pts[0][1].toFixed(1)}`;
  for (let i = 0; i < n - 1; i++) {
    const h = (pts[i + 1][0] - pts[i][0]) / 3;
    c += ` C${(pts[i][0] + h).toFixed(1)},${(pts[i][1] + m[i] * h).toFixed(1)} ${(pts[i + 1][0] - h).toFixed(1)},${(pts[i + 1][1] - m[i + 1] * h).toFixed(1)} ${pts[i + 1][0].toFixed(1)},${pts[i + 1][1].toFixed(1)}`;
  }
  return c;
};
// Valor curto para o eixo (sem "R$ 0,00")
SM.g.eixoCurto = (v) => { const n = Number(v); if (!n) return '0'; if (n >= 1e6) return (n / 1e6).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + ' mi';
  if (n >= 1e3) return (n / 1e3).toLocaleString('pt-BR', { maximumFractionDigits: 0 }) + ' mil'; return n.toLocaleString('pt-BR', { maximumFractionDigits: 0 }); };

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
  const W = Math.max(320, el.clientWidth || 600), H = altura, m = { t: 14, r: 14, b: 28, l: 52 };
  if (formato === SM.compacto) formato = SM.g.eixoCurto;
  const [, ymax] = SM.g.escala(Math.max(...dados.map((d) => d.valor), 0));
  const x = (i) => m.l + (i * (W - m.l - m.r)) / Math.max(1, dados.length - 1);
  const y = (v) => H - m.b - (v / ymax) * (H - m.t - m.b);
  const linha = SM.g.curva(dados.map((d, i) => [x(i), y(d.valor)]));
  const area = `${linha} L${x(dados.length - 1)},${H - m.b} L${x(0)},${H - m.b} Z`;
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => t * ymax);
  const passoRotulo = dados.length > 8 ? 2 : 1;
  el.innerHTML = `<svg class="grafico" viewBox="0 0 ${W} ${H}" width="100%" height="${H}" role="img" aria-label="${SM.esc(nome)}">
    <defs><linearGradient id="ga-${el.id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${SM.g.cor1}" stop-opacity=".26"/>
      <stop offset="1" stop-color="${SM.g.cor1}" stop-opacity="0"/></linearGradient></defs>
    ${ticks.map((t, n) => `<line x1="${m.l}" x2="${W - m.r}" y1="${y(t)}" y2="${y(t)}" stroke="${SM.g.grade}" ${n ? 'stroke-dasharray="2 4"' : ''}/>
      <text x="${m.l - 10}" y="${y(t) + 4}" text-anchor="end" class="eixo">${formato(t)}</text>`).join('')}
    ${dados.map((d, i) => (i % passoRotulo === 0 || i === dados.length - 1)
      ? `<text x="${x(i)}" y="${H - 6}" text-anchor="middle" class="eixo">${SM.esc(d.rotulo)}</text>` : '').join('')}
    <path d="${area}" fill="url(#ga-${el.id})"/>
    <path d="${linha}" fill="none" stroke="${SM.g.cor1}" stroke-width="2.25" stroke-linejoin="round" stroke-linecap="round"/>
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
  const W = Math.max(320, el.clientWidth || 600), H = altura, m = { t: 22, r: 8, b: 28, l: 52 };
  const fmtDica = formato;
  if (formato === SM.compacto) formato = SM.g.eixoCurto;
  const tot = (d) => (d.a || 0) + (d.b || 0);
  const [, ymax] = SM.g.escala(Math.max(...dados.map(tot), 0));
  const banda = (W - m.l - m.r) / dados.length, larg = Math.max(6, Math.min(30, banda * 0.5));
  const iMax = dados.reduce((k, d, i) => (tot(d) > tot(dados[k]) ? i : k), 0);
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
    <svg class="grafico barras" viewBox="0 0 ${W} ${H}" width="100%" height="${H}" role="img">
    ${ticks.map((t, n) => `<line x1="${m.l}" x2="${W - m.r}" y1="${y(t)}" y2="${y(t)}" stroke="${SM.g.grade}" ${n ? 'stroke-dasharray="2 4"' : ''}/>
      <text x="${m.l - 10}" y="${y(t) + 4}" text-anchor="end" class="eixo">${formato(t)}</text>`).join('')}
    ${dados.map((d, i) => {
      const xx = m.l + i * banda + (banda - larg) / 2;
      const ya = y(d.a || 0), yt = y(tot(d));
      return `<g class="barra" data-i="${i}">
        ${barra(xx, H - m.b, ya, SM.g.cor1, !d.b)}
        ${d.b ? barra(xx, ya - 2, yt, SM.g.cor2, true) : ''}
        <rect x="${m.l + i * banda}" y="0" width="${banda}" height="${H - m.b}" fill="transparent"/>
        ${i === iMax && tot(d) > 0 ? `<text x="${xx + larg / 2}" y="${yt - 7}" text-anchor="middle" class="rotulo-valor">${SM.g.eixoCurto(tot(d))}</text>` : ''}
        ${(i % passoRotulo === 0 || i === dados.length - 1) ? `<text x="${xx + larg / 2}" y="${H - 6}" text-anchor="middle" class="eixo">${SM.esc(d.rotulo)}</text>` : ''}
      </g>`;
    }).join('')}
  </svg>`;
  el.querySelectorAll('.barra').forEach((g) => {
    g.addEventListener('pointermove', (ev) => {
      const d = dados[g.dataset.i];
      SM.g.dica.mostrar(`<b>${SM.esc(d.rotulo)}</b><br>${series
        ? `${series[0]}: ${SM.reais(d.a)}<br>${series[1]}: ${SM.reais(d.b || 0)}<br>Total: ${SM.reais(tot(d))}`
        : fmtDica === SM.compacto ? SM.reais(d.a) : fmtDica(d.a)}`, ev.clientX, ev.clientY);
      el.querySelector('svg').classList.add('focando'); g.classList.add('foco');
    });
    g.addEventListener('pointerleave', () => { SM.g.dica.esconder(); el.querySelector('svg').classList.remove('focando'); g.classList.remove('foco'); });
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

/* =====================================================================
   BLOCO 06 — CORES PARA CATEGORIAS (ordem fixa, validada para daltonismo)
   Rosa, azul-ardósia, verde-água, âmbar, violeta, laranja; o resto vira "Outros".
   ===================================================================== */
SM.g.cores = ['#d61a84', '#5a6fb0', '#00a888', '#f2a600', '#6a4ce2', '#f47230'];
SM.g.corOutros = '#bdb3b6';
// Junta o que passar de 6 itens em "Outros"
SM.g.agrupar = (itens, max = 6) => {
  const ord = itens.slice().sort((a, b) => Number(b.valor) - Number(a.valor));
  if (ord.length <= max) return ord;
  const resto = ord.slice(max - 1).reduce((s, i) => s + Number(i.valor), 0);
  return [...ord.slice(0, max - 1), { nome: 'Outros', valor: resto, outros: true }];
};


/* =====================================================================
   BLOCO 07 — ROSCA (participação: forma de pagamento, categoria, canal)
   itens: [{ nome, valor }]   centro: texto grande no meio
   ===================================================================== */
SM.g.rosca = (itens, { formato = SM.compacto, centro = '', rotulo = 'total' } = {}) => {
  const lista = SM.g.agrupar(itens.filter((i) => Number(i.valor) > 0));
  const total = lista.reduce((s, i) => s + Number(i.valor), 0);
  if (!total) return '<p class="suave pequeno">Sem dados no período.</p>';
  const R = 70, r = 46, C = 75;
  let ang = -Math.PI / 2;
  const fatias = lista.map((i, n) => {
    const frac = Number(i.valor) / total;
    const a0 = ang, a1 = ang + frac * Math.PI * 2 - (lista.length > 1 ? 0.025 : 0);
    ang += frac * Math.PI * 2;
    const p = (a, rr) => `${(C + rr * Math.cos(a)).toFixed(2)},${(C + rr * Math.sin(a)).toFixed(2)}`;
    const grande = a1 - a0 > Math.PI ? 1 : 0;
    const d = frac >= 0.999
      ? `M${C},${C - R} A${R},${R} 0 1,1 ${C - 0.01},${C - R} L${C - 0.01},${C - r} A${r},${r} 0 1,0 ${C},${C - r} Z`
      : `M${p(a0, R)} A${R},${R} 0 ${grande},1 ${p(a1, R)} L${p(a1, r)} A${r},${r} 0 ${grande},0 ${p(a0, r)} Z`;
    const cor = i.outros ? SM.g.corOutros : SM.g.cores[n % SM.g.cores.length];
    return { ...i, d, cor, pct: frac * 100 };
  });
  const id = 'r' + Math.random().toString(36).slice(2, 8);
  setTimeout(() => {
    const svg = document.getElementById(id); if (!svg) return;
    svg.querySelectorAll('path').forEach((pa, n) => {
      pa.addEventListener('pointermove', (ev) => { svg.classList.add('focando'); pa.classList.add('foco');
        SM.g.dica.mostrar(`<b>${SM.esc(fatias[n].nome)}</b><br>${SM.reais(fatias[n].valor) === formato(fatias[n].valor) ? SM.reais(fatias[n].valor) : formato(fatias[n].valor)} • ${fatias[n].pct.toFixed(1)}%`, ev.clientX, ev.clientY); });
      pa.addEventListener('pointerleave', () => { svg.classList.remove('focando'); pa.classList.remove('foco'); SM.g.dica.esconder(); });
    });
  });
  return `<div class="rosca"><svg id="${id}" viewBox="0 0 150 150" role="img">${fatias.map((f) => `<path d="${f.d}" fill="${f.cor}"/>`).join('')}
      <text x="75" y="76" text-anchor="middle" class="centro-valor">${SM.esc(centro || SM.g.eixoCurto(total))}</text>
      <text x="75" y="92" text-anchor="middle" class="centro-rotulo">${SM.esc(rotulo)}</text></svg>
    <div class="rosca-legenda">${fatias.map((f) => `<div><i style="background:${f.cor}"></i><span>${SM.esc(f.nome)}</span><b>${formato(f.valor)}</b><em>${f.pct.toFixed(0)}%</em></div>`).join('')}</div></div>`;
};


/* =====================================================================
   BLOCO 08 — MAPA DE CALOR (ex.: dia da semana × semana, hora × dia)
   linhas: ['Seg',...]  colunas: ['S1',...]  valores[linha][coluna]
   ===================================================================== */
SM.g.calor = (linhas, colunas, valores, { formato = SM.reais, nomeValor = '' } = {}) => {
  const max = Math.max(0, ...valores.flat().map(Number));
  // Rampa de um tom só (rosa), do claro ao escuro
  const tom = (v) => { if (!v) return '#f3eeeb'; const t = 0.18 + 0.82 * (v / max);
    return `color-mix(in srgb, #a8125f ${Math.round(t * 100)}%, #fbe3f0)`; };
  return `<div class="calor" style="grid-template-columns:34px repeat(${colunas.length},minmax(0,1fr))">
    <span></span>${colunas.map((c) => `<span class="cab">${SM.esc(c)}</span>`).join('')}
    ${linhas.map((l, i) => `<span class="rot">${SM.esc(l)}</span>${colunas.map((c, j) => { const v = Number(valores[i][j] || 0);
      return `<span class="cel" style="background:${tom(v)}" title="${SM.esc(`${l} ${c}: ${formato(v)}${nomeValor}`)}"></span>`; }).join('')}`).join('')}
  </div>
  <div class="legenda-n" style="margin-top:.5rem"><span>menos</span>${[0.2, 0.45, 0.7, 1].map((t) => `<i style="background:color-mix(in srgb, #a8125f ${Math.round((0.18 + 0.82 * t) * 100)}%, #fbe3f0);margin:0"></i>`).join('')}<span>mais</span></div>`;
};


/* =====================================================================
   BLOCO 09 — BARRAS HORIZONTAIS (comparar nomes: estados, categorias, faixas)
   itens: [{ nome, valor, abrir?, cor? }]
   ===================================================================== */
SM.g.barrasH = (itens, { formato = SM.compacto, cor = SM.g.cor1 } = {}) => {
  if (!itens.length) return '<p class="suave pequeno">Sem dados no período.</p>';
  const max = Math.max(...itens.map((i) => Number(i.valor)), 1);
  return `<div class="barrash">${itens.map((i) => `<div class="lin${i.abrir ? ' clicavel' : ''}"${i.abrir ? ` data-abrir="${SM.esc(i.abrir)}"` : ''} title="${SM.esc(i.nome)}: ${SM.esc(formato(i.valor))}">
    <span>${SM.esc(i.nome)}</span><span class="bar"><i style="width:${(Number(i.valor) / max) * 100}%;background:${i.cor || cor}"></i></span><b>${formato(i.valor)}</b></div>`).join('')}</div>`;
};


/* =====================================================================
   BLOCO 10 — FAIXA EMPILHADA (partes de um todo: idade dos recebíveis etc.)
   itens: [{ nome, valor, cor }]
   ===================================================================== */
SM.g.empilhada = (itens, { formato = SM.compacto } = {}) => {
  const total = itens.reduce((s, i) => s + Number(i.valor), 0) || 1;
  return `<div class="empilhada">${itens.filter((i) => Number(i.valor) > 0).map((i) => `<span style="width:${(Number(i.valor) / total) * 100}%;background:${i.cor}" title="${SM.esc(i.nome)}: ${SM.esc(formato(i.valor))}"></span>`).join('')}</div>
    <div class="legenda-n">${itens.map((i) => `<span><i style="background:${i.cor}"></i>${SM.esc(i.nome)} <b>${formato(i.valor)}</b></span>`).join('')}</div>`;
};


/* =====================================================================
   BLOCO 11 — MINIGRÁFICO DE LINHA (faísca, para dentro de tabelas)
   ===================================================================== */
SM.g.faisca = (valores, { largura = 84, altura = 24, cor = SM.g.cor1 } = {}) => {
  const v = valores.map(Number);
  if (v.length < 2 || !Math.max(...v)) return '<span class="suave pequeno">—</span>';
  const max = Math.max(...v), x = (i) => 2 + (i * (largura - 4)) / (v.length - 1), y = (n) => altura - 3 - (n / max) * (altura - 6);
  return `<svg class="faisca" width="${largura}" height="${altura}" viewBox="0 0 ${largura} ${altura}" style="width:${largura}px;height:${altura}px">
    <path d="${SM.g.curva(v.map((n, i) => [x(i), y(n)]))}" fill="none" stroke="${cor}" stroke-width="1.6"/>
    <circle cx="${x(v.length - 1)}" cy="${y(v[v.length - 1])}" r="2.4" fill="${cor}" stroke="none"/></svg>`;
};


// Redesenha gráficos quando a janela muda de tamanho
SM.g.aoRedimensionar = (fn) => {
  let t;
  const h = () => { clearTimeout(t); t = setTimeout(fn, 150); };
  window.addEventListener('resize', h);
  window.addEventListener('hashchange', () => window.removeEventListener('resize', h), { once: true });
};
