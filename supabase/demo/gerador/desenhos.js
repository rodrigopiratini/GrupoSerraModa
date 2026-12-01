/* =====================================================================
   GRUPO SERRA MODA — DESENHOS DA DEMONSTRAÇÃO (SVG)
   Ilustrações de peças em "foto de estúdio", logos, capas e banners.
   ===================================================================== */


/* =====================================================================
   BLOCO 01 — CORES AUXILIARES
   ===================================================================== */
const hex = (h) => h.replace('#', '').match(/../g).map((x) => parseInt(x, 16));
const toHex = (rgb) => '#' + rgb.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
const misturar = (a, b, t) => { const A = hex(a), B = hex(b); return toHex(A.map((v, i) => v + (B[i] - v) * t)); };
const clarear = (c, t) => misturar(c, '#ffffff', t);
const escurecer = (c, t) => misturar(c, '#000000', t);
const luminancia = (c) => { const [r, g, b] = hex(c); return (0.299 * r + 0.587 * g + 0.114 * b) / 255; };


/* =====================================================================
   BLOCO 02 — ESTAMPAS (tecidos)
   ===================================================================== */
function estampa(id, tipo, c) {
  const esc = escurecer(c, 0.18), cla = clarear(c, 0.25);
  const P = (w, h, corpo) => `<pattern id="${id}" width="${w}" height="${h}" patternUnits="userSpaceOnUse">${corpo}</pattern>`;
  switch (tipo) {
    case 'listrado': return P(28, 28, `<rect width="28" height="28" fill="#f4f1ea"/><rect width="28" height="12" fill="${c}"/>`);
    case 'floral': {
      const flor = (x, y, f, r) => [0, 72, 144, 216, 288].map((a) =>
        `<circle cx="${x + Math.cos(a * Math.PI / 180) * r}" cy="${y + Math.sin(a * Math.PI / 180) * r}" r="${r * 0.8}" fill="${f}"/>`).join('')
        + `<circle cx="${x}" cy="${y}" r="${r * 0.55}" fill="#e8c547"/>`;
      return P(80, 80, `<rect width="80" height="80" fill="${c}"/>${flor(20, 22, '#f3e3e6', 7)}${flor(60, 58, clarear(c, 0.55), 6)}
        <path d="M44 20 q8 -8 14 0 q-8 6 -14 0z" fill="${clarear('#55603a', 0.2)}"/><path d="M8 62 q8 -8 14 0 q-8 6 -14 0z" fill="${clarear('#55603a', 0.2)}"/>`);
    }
    case 'xadrez': return P(60, 60, `<rect width="60" height="60" fill="${c}"/><rect x="0" y="18" width="60" height="16" fill="#000" opacity=".22"/>
        <rect x="18" y="0" width="16" height="60" fill="#000" opacity=".22"/><rect x="0" y="44" width="60" height="3" fill="#fff" opacity=".45"/>
        <rect x="44" y="0" width="3" height="60" fill="#fff" opacity=".45"/>`);
    case 'jeans': return P(8, 8, `<rect width="8" height="8" fill="${c}"/><path d="M0 8 L8 0" stroke="${cla}" stroke-width="1.6" opacity=".55"/>
        <path d="M-2 2 L2 -2 M6 10 L10 6" stroke="${cla}" stroke-width="1.6" opacity=".55"/>`);
    case 'canelado': return P(10, 10, `<rect width="10" height="10" fill="${c}"/><rect x="0" width="3" height="10" fill="${esc}" opacity=".55"/>`);
    case 'plissado': return P(22, 10, `<rect width="22" height="10" fill="${c}"/><rect x="0" width="2" height="10" fill="${esc}"/><rect x="2" width="5" height="10" fill="${cla}" opacity=".35"/>`);
    case 'trancado': return P(64, 72, `<rect width="64" height="72" fill="${c}"/>
        <path d="M14 0 C 30 18, 2 36, 18 54 S 6 72, 14 72" stroke="${esc}" stroke-width="7" fill="none" opacity=".7"/>
        <path d="M22 0 C 6 18, 34 36, 18 54 S 30 72, 22 72" stroke="${cla}" stroke-width="5" fill="none" opacity=".55"/>
        <rect x="40" width="4" height="72" fill="${esc}" opacity=".45"/><rect x="52" width="4" height="72" fill="${esc}" opacity=".45"/>`);
    case 'poa': return P(30, 30, `<rect width="30" height="30" fill="${c}"/><circle cx="8" cy="8" r="4.5" fill="#fff" opacity=".9"/><circle cx="23" cy="23" r="4.5" fill="#fff" opacity=".9"/>`);
    case 'puffer': return P(40, 46, `<rect width="40" height="46" fill="${c}"/><rect y="0" width="40" height="18" fill="${cla}" opacity=".35"/>
        <rect y="42" width="40" height="4" fill="${escurecer(c, 0.35)}"/>`);
    case 'estampa': return P(90, 90, `<rect width="90" height="90" fill="${c}"/><ellipse cx="20" cy="25" rx="18" ry="7" transform="rotate(35 20 25)" fill="#e8c547" opacity=".8"/>
        <ellipse cx="65" cy="60" rx="20" ry="8" transform="rotate(-30 65 60)" fill="${clarear(c, 0.5)}"/><circle cx="70" cy="18" r="6" fill="#e8735f"/>`);
    default: return P(10, 10, `<rect width="10" height="10" fill="${c}"/>`);
  }
}


/* =====================================================================
   BLOCO 03 — FORMAS DAS PEÇAS (coordenadas a partir do centro x=0)
   Cada forma devolve { corpo: [polígonos], detalhes: svg extra }
   ===================================================================== */
const pts = (lista) => lista.map(([x, y]) => `${300 + x},${y}`).join(' ');
const espelhar = (dir) => [...dir, ...dir.slice().reverse().map(([x, y]) => [-x, y])];

function parteDeCima(o) {
  const t = o.topo ?? 150, sx = o.ombro ?? 132, nw = o.gola ?? 42, nd = o.decote ?? 26;
  const axY = o.axila ?? t + 120, hy = o.barra ?? 520, hx = o.largBarra ?? 128;
  const corpo = espelhar([[0, t + nd], [nw, t], [sx, t + 26], [sx - 8, axY], [hx, hy], [0, hy]].map(([x, y]) => [x, y]));
  // remove o ponto central duplicado da barra
  const formas = [];
  const manga = o.manga ?? 'longa';
  if (manga === 'longa') {
    const m = [[sx, t + 26], [sx + 98, hy - 50], [sx + 56, hy - 34], [sx - 8, axY]];
    formas.push(m, m.map(([x, y]) => [-x, y]));
  } else if (manga === 'curta') {
    const m = [[sx, t + 26], [sx + 62, t + 112], [sx + 20, t + 140], [sx - 8, axY]];
    formas.push(m, m.map(([x, y]) => [-x, y]));
  } else if (manga === 'tresquartos') {
    const m = [[sx, t + 26], [sx + 82, hy - 120], [sx + 44, hy - 104], [sx - 8, axY]];
    formas.push(m, m.map(([x, y]) => [-x, y]));
  }
  formas.push(corpo);
  return { formas, t, sx, nw, nd, axY, hy, hx, manga };
}

function desenharForma(forma, cor) {
  const linha = escurecer(cor, 0.35);
  const det = []; // detalhes por cima
  const ribs = (y, x, h = 22) => det.push(`<rect x="${300 - x}" y="${y - h}" width="${x * 2}" height="${h}" fill="#000" opacity=".10"/>`);
  let formas = [];
  let g;
  switch (forma) {
    case 'camiseta': case 'camisetaV':
      g = parteDeCima({ manga: 'curta', decote: forma === 'camisetaV' ? 70 : 24, barra: 560, largBarra: 126 }); formas = g.formas;
      det.push(`<path d="M${300 - g.nw} ${g.t} Q300 ${g.t + g.nd + 14} ${300 + g.nw} ${g.t}" stroke="${linha}" stroke-width="6" fill="none" opacity=".5"/>`);
      break;
    case 'regata':
      formas = [espelhar([[0, 200], [52, 140], [78, 140], [84, 220], [122, 290], [126, 560], [0, 560]])];
      det.push(`<path d="M248 140 Q300 230 352 140" stroke="${linha}" stroke-width="5" fill="none" opacity=".45"/>`);
      break;
    case 'top':
      formas = [espelhar([[0, 290], [50, 200], [70, 200], [80, 300], [120, 360], [118, 450], [0, 450]])];
      ribs(450, 118, 40);
      break;
    case 'blusa':
      g = parteDeCima({ manga: 'tresquartos', topo: 190, ombro: 150, gola: 120, decote: 8, barra: 520, largBarra: 140 }); formas = g.formas;
      det.push(`<path d="M${300 - 150} 205 Q300 ${250} ${300 + 150} 205" stroke="#fff" stroke-width="8" fill="none" opacity=".35"/>`);
      break;
    case 'sueter': case 'sueterV': case 'golaAlta':
      g = parteDeCima({ manga: 'longa', decote: forma === 'sueterV' ? 80 : 22, barra: 540, largBarra: 130 }); formas = g.formas;
      ribs(g.hy, g.hx); ribs(g.hy - 50 + 4, 0);
      [[1, 1], [-1, 1]].forEach(([s]) => det.push(`<polygon points="${pts([[s * (g.sx + 98), g.hy - 50], [s * (g.sx + 56), g.hy - 34], [s * (g.sx + 48), g.hy - 58], [s * (g.sx + 88), g.hy - 72]])}" fill="#000" opacity=".12"/>`));
      if (forma === 'golaAlta') det.push(`<rect x="${300 - g.nw + 2}" y="${g.t - 52}" width="${(g.nw - 2) * 2}" height="78" rx="10" fill="url(#tecido)"/><rect x="${300 - g.nw + 2}" y="${g.t - 52}" width="${(g.nw - 2) * 2}" height="78" rx="10" fill="#000" opacity=".08"/>`);
      else det.push(`<path d="M${300 - g.nw} ${g.t} L300 ${g.t + g.nd} L${300 + g.nw} ${g.t}" stroke="#000" stroke-opacity=".15" stroke-width="12" fill="none"/>`);
      break;
    case 'moletom':
      g = parteDeCima({ manga: 'longa', decote: 30, barra: 540, largBarra: 128 }); formas = g.formas;
      det.unshift(`<path d="M${300 - 78} ${g.t + 30} Q${300 - 90} ${g.t - 90} 300 ${g.t - 96} Q${300 + 90} ${g.t - 90} ${300 + 78} ${g.t + 30} Z" fill="url(#tecido)"/><path d="M${300 - 78} ${g.t + 30} Q${300 - 90} ${g.t - 90} 300 ${g.t - 96} Q${300 + 90} ${g.t - 90} ${300 + 78} ${g.t + 30} Z" fill="#000" opacity=".18"/>`);
      det.push(`<path d="M${300 - 70} 420 L${300 + 70} 420 L${300 + 90} 500 L${300 - 90} 500 Z" fill="#000" opacity=".10"/>`);
      det.push(`<line x1="290" y1="${g.t + 30}" x2="286" y2="${g.t + 110}" stroke="#f4f1ea" stroke-width="4"/><line x1="310" y1="${g.t + 30}" x2="314" y2="${g.t + 110}" stroke="#f4f1ea" stroke-width="4"/>`);
      ribs(g.hy, g.hx, 28);
      break;
    case 'cardiga':
      g = parteDeCima({ manga: 'longa', decote: 220, gola: 40, barra: 640, largBarra: 140 }); formas = g.formas;
      det.push(`<polygon points="${pts([[-18, g.t + 230], [18, g.t + 230], [26, g.hy], [-26, g.hy]])}" fill="#f4f1ea"/>`);
      det.push(`<rect x="${300 - 120}" y="500" width="70" height="70" rx="6" fill="#000" opacity=".1"/><rect x="${300 + 50}" y="500" width="70" height="70" rx="6" fill="#000" opacity=".1"/>`);
      ribs(g.hy, g.hx);
      break;
    case 'colete':
      formas = [espelhar([[0, 300], [44, 150], [96, 158], [100, 260], [128, 300], [130, 540], [0, 540]])];
      det.push(`<line x1="300" y1="300" x2="300" y2="540" stroke="#000" stroke-opacity=".25" stroke-width="4"/>`);
      break;
    case 'camisa':
      g = parteDeCima({ manga: 'longa', decote: 40, gola: 46, barra: 560, largBarra: 128 }); formas = g.formas;
      det.push(`<polygon points="${pts([[0, g.t + 40], [-50, g.t - 6], [-26, g.t + 58]])}" fill="url(#tecido)" stroke="${linha}" stroke-opacity=".4" stroke-width="3"/>`);
      det.push(`<polygon points="${pts([[0, g.t + 40], [50, g.t - 6], [26, g.t + 58]])}" fill="url(#tecido)" stroke="${linha}" stroke-opacity=".4" stroke-width="3"/>`);
      det.push(`<line x1="300" y1="${g.t + 40}" x2="300" y2="${g.hy}" stroke="${linha}" stroke-opacity=".35" stroke-width="3"/>`);
      [0, 1, 2, 3, 4].forEach((i) => det.push(`<circle cx="306" cy="${g.t + 80 + i * 70}" r="5" fill="#f4f1ea" stroke="${linha}" stroke-opacity=".4"/>`));
      break;
    case 'jaqueta': case 'puffer':
      g = parteDeCima({ manga: 'longa', decote: 30, gola: 52, barra: 520, largBarra: 132, ombro: 140 }); formas = g.formas;
      det.push(`<polygon points="${pts([[-54, g.t - 4], [54, g.t - 4], [64, g.t + 30], [0, g.t + 40], [-64, g.t + 30]])}" fill="url(#tecido)"/><polygon points="${pts([[-54, g.t - 4], [54, g.t - 4], [64, g.t + 30], [0, g.t + 40], [-64, g.t + 30]])}" fill="#000" opacity=".15"/>`);
      det.push(`<line x1="300" y1="${g.t + 36}" x2="300" y2="${g.hy}" stroke="#c9c2b8" stroke-width="5"/>`);
      if (forma === 'jaqueta') det.push(`<rect x="${300 - 110}" y="${g.t + 90}" width="60" height="46" rx="6" fill="#000" opacity=".12"/><rect x="${300 + 50}" y="${g.t + 90}" width="60" height="46" rx="6" fill="#000" opacity=".12"/>`);
      ribs(g.hy, g.hx, 26);
      break;
    case 'blazer': case 'casaco': {
      const longo = forma === 'casaco';
      g = parteDeCima({ manga: 'longa', decote: longo ? 180 : 200, gola: 44, barra: longo ? 720 : 560, largBarra: longo ? 150 : 132, ombro: 140 }); formas = g.formas;
      det.push(`<polygon points="${pts([[-20, g.t + g.nd], [20, g.t + g.nd], [24, g.hy], [-24, g.hy]])}" fill="#000" opacity=".12"/>`);
      [-1, 1].forEach((s) => det.push(`<polygon points="${pts([[s * 44, g.t], [s * 100, g.t + 60], [s * 64, g.t + 90], [s * 22, g.t + g.nd]])}" fill="#000" opacity=".16"/>`));
      det.push(`<circle cx="300" cy="${g.t + g.nd + 40}" r="7" fill="${escurecer(cor, 0.5)}"/><circle cx="300" cy="${g.t + g.nd + 100}" r="7" fill="${escurecer(cor, 0.5)}"/>`);
      if (longo) det.push(`<rect x="${300 - 140}" y="440" width="280" height="26" fill="#000" opacity=".14"/>`);
      break;
    }
    case 'vestido':
      formas = [espelhar([[0, 220], [70, 190], [86, 200], [92, 330], [100, 360], [205, 720], [0, 720]])];
      det.push(`<line x1="${300 - 70}" y1="190" x2="${300 - 60}" y2="120" stroke="${linha}" stroke-width="6"/><line x1="${300 + 70}" y1="190" x2="${300 + 60}" y2="120" stroke="${linha}" stroke-width="6"/>`);
      det.push(`<rect x="${300 - 96}" y="330" width="192" height="18" fill="#000" opacity=".12"/>`);
      break;
    case 'vestidoManga':
      g = parteDeCima({ manga: 'tresquartos', decote: 40, barra: 330, largBarra: 96, axila: 270 });
      formas = [...g.formas.slice(0, 2), espelhar([[0, g.t + 40], [g.nw, g.t], [g.sx, g.t + 26], [g.sx - 8, 270], [96, 330], [100, 360], [200, 730], [0, 730]])];
      det.push(`<rect x="${300 - 98}" y="330" width="196" height="20" fill="#000" opacity=".12"/>`);
      break;
    case 'saia':
      formas = [espelhar([[0, 170], [100, 170], [108, 230], [200, 660], [0, 660]])];
      det.push(`<rect x="${300 - 100}" y="170" width="200" height="32" fill="#000" opacity=".14"/>`);
      break;
    case 'short':
      formas = [[[-110, 160], [110, 160], [132, 300], [138, 420], [18, 430], [0, 330], [-18, 430], [-138, 420], [-132, 300]]];
      det.push(`<rect x="${300 - 110}" y="160" width="220" height="30" fill="#000" opacity=".14"/>`);
      break;
    case 'calca': case 'calcaWide': case 'calcaSlim': case 'calcaJogger': case 'legging': {
      const [fora, dentro, quadril] = { calca: [118, 22, 124], calcaWide: [160, 12, 126], calcaSlim: [86, 30, 118], calcaJogger: [96, 26, 124], legging: [72, 30, 110] }[forma];
      formas = [[[-108, 120], [108, 120], [quadril, 300], [fora, 740], [dentro, 740], [6, 330], [-6, 330], [-dentro, 740], [-fora, 740], [-quadril, 300]]];
      det.push(`<rect x="${300 - 108}" y="120" width="216" height="${forma === 'legging' ? 46 : 32}" fill="#000" opacity=".14"/>`);
      if (forma === 'calcaJogger') det.push(`<rect x="${300 - fora - 2}" y="708" width="${fora - dentro + 4}" height="32" fill="#000" opacity=".14"/><rect x="${300 + dentro - 2}" y="708" width="${fora - dentro + 4}" height="32" fill="#000" opacity=".14"/>`);
      if (forma !== 'legging') det.push(`<line x1="300" y1="152" x2="300" y2="300" stroke="#000" stroke-opacity=".18" stroke-width="3"/>`);
      break;
    }
    default:
      g = parteDeCima({}); formas = g.formas;
  }
  return { formas, detalhes: det.join('') };
}


/* =====================================================================
   BLOCO 04 — FOTO DE ESTÚDIO DA PEÇA (600 x 800)
   ===================================================================== */
function fotoProduto({ forma, estampa: tipo, cor, fundo = '#f3ede7', jeans = false }) {
  const { formas, detalhes } = desenharForma(forma, cor);
  const costura = tipo === 'jeans'
    ? formas.map((f) => `<polygon points="${pts(f)}" fill="none" stroke="#d9a441" stroke-width="2.5" stroke-dasharray="7 6" transform="translate(300 0) scale(.95 .985) translate(-300 0)" opacity=".8"/>`).join('')
    : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="800" viewBox="0 0 600 800">
  <defs>
    <radialGradient id="bg" cx="50%" cy="38%" r="75%"><stop offset="0" stop-color="${clarear(fundo, 0.5)}"/><stop offset="1" stop-color="${fundo}"/></radialGradient>
    ${estampa('tecido', tipo, cor)}
    <linearGradient id="luz" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/>
      <stop offset="1" stop-color="#000" stop-opacity=".18"/></linearGradient>
    <filter id="sombra" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="14" stdDeviation="16" flood-color="#3a2a22" flood-opacity=".22"/></filter>
  </defs>
  <rect width="600" height="800" fill="url(#bg)"/>
  <ellipse cx="300" cy="770" rx="210" ry="16" fill="#3a2a22" opacity=".08"/>
  <g filter="url(#sombra)">
    ${formas.map((f) => `<polygon points="${pts(f)}" fill="url(#tecido)" stroke="${escurecer(cor, 0.25)}" stroke-width="2" stroke-linejoin="round"/>`).join('')}
  </g>
  ${formas.map((f) => `<polygon points="${pts(f)}" fill="url(#luz)" stroke-linejoin="round"/>`).join('')}
  ${detalhes}
  ${costura}
</svg>`;
}


/* =====================================================================
   BLOCO 05 — LOGOS DAS MARCAS (512 x 512, pensado para recorte em círculo)
   ===================================================================== */
function logoMarca({ nome, sigla, cor, logo }) {
  const claro = luminancia(cor) > 0.6;
  const txt = claro ? '#262326' : '#ffffff';
  const nomeCurto = nome.toUpperCase();
  const base = (fundo, conteudo) => `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
    <rect width="512" height="512" fill="${fundo}"/>${conteudo}</svg>`;
  switch (logo) {
    case 'serif': return base('#f6f0e8', `<circle cx="256" cy="256" r="196" fill="none" stroke="${cor}" stroke-width="3"/>
      <circle cx="256" cy="256" r="184" fill="none" stroke="${cor}" stroke-width="1.5"/>
      <text x="256" y="292" text-anchor="middle" font-family="Caladea, 'Liberation Serif', serif" font-style="italic" font-size="150" fill="${cor}">${sigla}</text>
      <text x="256" y="360" text-anchor="middle" font-family="Inter" font-weight="500" font-size="26" letter-spacing="6" fill="${cor}">${nomeCurto}</text>`);
    case 'script': return base(cor, `<text x="256" y="300" text-anchor="middle" font-family="Caladea, serif" font-style="italic" font-weight="bold" font-size="${sigla.length > 2 ? 130 : 170}" fill="${txt}">${sigla}</text>
      <line x1="170" y1="330" x2="342" y2="330" stroke="${txt}" stroke-width="2" opacity=".7"/>
      <text x="256" y="372" text-anchor="middle" font-family="Inter" font-weight="400" font-size="24" letter-spacing="5" fill="${txt}">${nomeCurto}</text>`);
    case 'bold': return base(cor, `<text x="256" y="300" text-anchor="middle" font-family="Inter" font-weight="900" font-size="170" letter-spacing="-6" fill="${txt}">${sigla}</text>
      <rect x="${256 - (nomeCurto.length * 8 + 30)}" y="330" width="${(nomeCurto.length * 8 + 30) * 2}" height="40" rx="20" fill="${txt}"/>
      <text x="256" y="358" text-anchor="middle" font-family="Inter" font-weight="800" font-size="20" letter-spacing="3" fill="${cor}">${nomeCurto}</text>`);
    case 'mono': return base('#ffffff', `<text x="256" y="290" text-anchor="middle" font-family="Inter" font-weight="200" font-size="160" letter-spacing="18" fill="${cor}">${sigla}</text>
      <rect x="176" y="318" width="160" height="6" fill="${cor}"/>
      <text x="256" y="372" text-anchor="middle" font-family="Inter" font-weight="600" font-size="24" letter-spacing="8" fill="${cor}">${nomeCurto}</text>`);
    case 'badge': default: return base(cor, `<circle cx="256" cy="256" r="190" fill="none" stroke="${txt}" stroke-width="6"/>
      <circle cx="256" cy="256" r="172" fill="none" stroke="${txt}" stroke-width="2"/>
      <text x="256" y="190" text-anchor="middle" font-family="Inter" font-weight="600" font-size="22" letter-spacing="6" fill="${txt}">DESDE 1998</text>
      <text x="256" y="300" text-anchor="middle" font-family="Inter Display, Inter" font-weight="800" font-size="${sigla.length > 2 ? 110 : 130}" fill="${txt}">${sigla}</text>
      <text x="256" y="350" text-anchor="middle" font-family="Inter" font-weight="500" font-size="22" letter-spacing="5" fill="${txt}">${nomeCurto}</text>`);
  }
}


/* =====================================================================
   BLOCO 06 — CAPA DA LOJA (1200 x 360) E BANNERS (1200 x 480)
   ===================================================================== */
function capaMarca({ nome, cor, desc }, pecas) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="360" viewBox="0 0 1200 360">
  <defs><linearGradient id="g" x1="0" x2="1"><stop offset="0" stop-color="${escurecer(cor, 0.25)}"/><stop offset="1" stop-color="${clarear(cor, 0.15)}"/></linearGradient></defs>
  <rect width="1200" height="360" fill="url(#g)"/>
  <circle cx="1050" cy="60" r="220" fill="#fff" opacity=".06"/><circle cx="880" cy="380" r="160" fill="#fff" opacity=".05"/>
  ${pecas.map((svg, i) => `<svg x="${720 + i * 160}" y="${30 + (i % 2) * 20}" width="210" height="300" viewBox="60 60 480 720">${svg.replace(/<\?xml[^>]*>|<svg[^>]*>|<\/svg>/g, '').replace(/<rect width="600" height="800" fill="url\(#bg\)"\/>/, '').replace(/id="(\w+)"/g, `id="$1${i}"`).replace(/url\(#(\w+)\)/g, `url(#$1${i})`)}</svg>`).join('')}
</svg>`;
}

function bannerCampanha({ titulo, subtitulo, selo, cor1, cor2 }, pecas) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="480" viewBox="0 0 1200 480">
  <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${cor1}"/><stop offset="1" stop-color="${cor2}"/></linearGradient></defs>
  <rect width="1200" height="480" fill="url(#g)"/>
  <circle cx="980" cy="240" r="260" fill="#fff" opacity=".07"/><circle cx="1120" cy="40" r="120" fill="#fff" opacity=".06"/>
  ${pecas.map((svg, i) => `<svg x="${640 + i * 170}" y="${50 + (i % 2) * 30}" width="260" height="380" viewBox="60 60 480 720">${svg.replace(/<\?xml[^>]*>|<svg[^>]*>|<\/svg>/g, '').replace(/<rect width="600" height="800" fill="url\(#bg\)"\/>/, '').replace(/<ellipse[^>]*opacity=".08"\/>/, '').replace(/id="(\w+)"/g, `id="$1${i}"`).replace(/url\(#(\w+)\)/g, `url(#$1${i})`)}</svg>`).join('')}
  ${selo ? `<rect x="70" y="80" width="${selo.length * 15 + 40}" height="44" rx="22" fill="#fff"/><text x="${90}" y="110" font-family="Inter" font-weight="800" font-size="20" letter-spacing="1" fill="${cor1}">${selo}</text>` : ''}
  <text x="70" y="210" font-family="Inter Display, Inter" font-weight="800" font-size="64" fill="#fff">${titulo[0]}</text>
  <text x="70" y="282" font-family="Inter Display, Inter" font-weight="800" font-size="64" fill="#fff">${titulo[1] || ''}</text>
  <text x="70" y="340" font-family="Inter" font-weight="400" font-size="24" fill="#fff" opacity=".85">${subtitulo}</text>
</svg>`;
}

module.exports = { fotoProduto, logoMarca, capaMarca, bannerCampanha, clarear, misturar };
