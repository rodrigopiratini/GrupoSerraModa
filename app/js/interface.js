/* =====================================================================
   GRUPO SERRA MODA — INTERFACE GLOBAL
   Busca que filtra a tela enquanto digita, colunas que ordenam ao clicar
   e o menu suspenso (select) com visual próprio. Vale em toda a plataforma.
   ===================================================================== */


/* =====================================================================
   BLOCO 01 — BUSCA NA TELA (filtra enquanto digita)
   - Campo do topo: filtra a tela em que você está (no lojista, Enter
     também busca no catálogo inteiro).
   - Campos com data-filtro: filtram só a área deles
     (data-filtro="#id-da-area" ou o cartão/tela onde estão).
   ===================================================================== */
SM.normalizar = (t) => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
  .replace(/[./-]/g, '');

// O que conta como "um item" para a busca
SM.itensFiltraveis = 'tbody > tr, .pedido-mini, .produto-card, .ranking > li, .barrash > .lin, [data-item]';

SM.filtrarArea = (raiz, texto) => {
  if (!raiz) return 0;
  const termos = SM.normalizar(texto).split(/\s+/).filter(Boolean);
  let visiveis = 0;
  SM.$$(SM.itensFiltraveis, raiz).forEach((el) => {
    if (el.closest('.gaveta') && !raiz.closest('.gaveta')) return;
    const alvo = el.dataset.buscaTexto ??= SM.normalizar(el.textContent + ' ' + (el.dataset.busca || ''));
    const ok = termos.every((t) => alvo.includes(t));
    el.classList.toggle('oculto-busca', !ok);
    if (ok) visiveis += 1;
  });
  // Grupos que ficaram vazios (ex.: colunas do quadro) mostram um aviso
  SM.$$('.kanban .coluna', raiz).forEach((col) => {
    const tem = SM.$$('.pedido-mini:not(.oculto-busca)', col).length;
    const aviso = SM.$('.vazio-coluna', col);
    if (aviso) aviso.hidden = tem > 0;
  });
  return visiveis;
};

SM.filtrarTela = () => {
  const campo = SM.$('#busca-topo input');
  const tela = SM.$('#tela');
  if (!campo || !tela) return;
  if (SM.lerEndereco().chave === 'catalogo' && document.body.dataset.portal === 'lojista') return SM.filtrarArea(tela, campo.value);
  const n = SM.filtrarArea(tela, campo.value);
  const cont = SM.$('#busca-cont');
  if (cont) { cont.hidden = !campo.value.trim(); cont.textContent = `${n} resultado${n === 1 ? '' : 's'}`; }
};

SM.$('#busca-topo input').addEventListener('input', () => SM.filtrarTela());

document.addEventListener('input', (ev) => {
  const el = ev.target;
  if (!el.matches || !el.matches('[data-filtro]')) return;
  const raiz = (el.dataset.filtro && SM.$(el.dataset.filtro)) || el.closest('[data-filtravel]') || SM.$('#tela');
  SM.filtrarArea(raiz, el.value);
});

// Atalho: "/" ou Ctrl+K vai direto para a busca do topo
document.addEventListener('keydown', (ev) => {
  const digitando = /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || '');
  if ((ev.key === '/' && !digitando) || (ev.key.toLowerCase() === 'k' && (ev.ctrlKey || ev.metaKey))) {
    const c = SM.$('#busca-topo input');
    if (c && !SM.$('#busca-topo').hidden) { ev.preventDefault(); c.focus(); c.select(); }
  }
  if (ev.key === 'Escape' && document.activeElement === SM.$('#busca-topo input')) {
    SM.$('#busca-topo input').value = ''; SM.filtrarTela();
  }
});


/* =====================================================================
   BLOCO 02 — COLUNAS CLICÁVEIS PARA ORDENAR (todas as tabelas)
   Clique no título da coluna: ordena; clique de novo: inverte.
   Para ordenar por um valor diferente do texto, use data-ordem na célula.
   ===================================================================== */
SM.valorOrdem = (td) => {
  if (!td) return null;
  if (td.dataset.ordem !== undefined) { const n = Number(td.dataset.ordem); return Number.isNaN(n) ? SM.normalizar(td.dataset.ordem) : n; }
  const s = td.textContent.replace(/\s+/g, ' ').trim();
  if (!s || s === '—') return null;
  let m = s.match(/^(\d{2})\/(\d{2})\/(\d{4})(?:,?\s*(\d{2}):(\d{2}))?/);
  if (m) return Number(`${m[3]}${m[2]}${m[1]}${m[4] || '00'}${m[5] || '00'}`);
  m = s.match(/^(?:nº\s*|n°\s*|há\s*)?([+−-])?\s*(?:R\$\s*)?([\d.]+(?:,\d+)?)\s*(mil|mi)?/i);
  if (m && /\d/.test(m[2])) {
    let n = Number(m[2].replace(/\./g, '').replace(',', '.'));
    if (m[3] === 'mil') n *= 1e3; if (m[3] === 'mi') n *= 1e6;
    return m[1] && m[1] !== '+' ? -n : n;
  }
  return SM.normalizar(s);
};

document.addEventListener('click', (ev) => {
  const th = ev.target.closest('table.tabela thead th');
  if (!th || th.classList.contains('sem-ordem') || !th.textContent.trim() || ev.target.closest('a,button,input,select')) return;
  const tabela = th.closest('table');
  const corpo = tabela.tBodies[0];
  if (!corpo) return;
  const col = [...th.parentElement.children].indexOf(th);
  const sobe = !th.classList.contains('ord-asc');
  SM.$$('th', tabela.tHead).forEach((x) => x.classList.remove('ord-asc', 'ord-desc'));
  th.classList.add(sobe ? 'ord-asc' : 'ord-desc');
  const linhas = [...corpo.rows];
  linhas.sort((a, b) => {
    const va = SM.valorOrdem(a.cells[col]), vb = SM.valorOrdem(b.cells[col]);
    if (va === null && vb === null) return 0;
    if (va === null) return 1;
    if (vb === null) return -1;
    const r = typeof va === 'number' && typeof vb === 'number' ? va - vb : String(va).localeCompare(String(vb), 'pt-BR');
    return sobe ? r : -r;
  });
  linhas.forEach((tr) => corpo.appendChild(tr));
});


/* =====================================================================
   BLOCO 03 — MENU SUSPENSO COM VISUAL PRÓPRIO (substitui o do navegador)
   O <select> original continua na página (escondido): formulários e o
   resto do código funcionam igual. Para manter o do navegador: data-nativo.
   ===================================================================== */
SM.sel = { painel: null, dono: null };

SM.sel.fechar = () => {
  SM.sel.painel?.remove();
  SM.sel.dono?.classList.remove('aberto');
  SM.sel.painel = null; SM.sel.dono = null;
};

SM.sel.abrir = (s, w) => {
  if (SM.sel.dono === w) return SM.sel.fechar();
  SM.sel.fechar();
  if (s.disabled) return;
  const opcoes = [...s.options];
  const p = document.createElement('div');
  p.className = 'sel-painel';
  const muitas = opcoes.length > 8;
  p.innerHTML = `${muitas ? '<input class="sel-busca" placeholder="Digite para filtrar…" autocomplete="off">' : ''}
    <div class="sel-lista" role="listbox">${opcoes.map((o, i) => {
      const grupo = o.parentElement.tagName === 'OPTGROUP' && o === o.parentElement.firstElementChild
        ? `<div class="sel-grupo">${SM.esc(o.parentElement.label)}</div>` : '';
      return `${grupo}<div class="sel-op${i === s.selectedIndex ? ' ativo' : ''}${o.disabled ? ' desab' : ''}${o.value === '__nova' ? ' sel-nova' : ''}"
        data-i="${i}" data-txt="${SM.esc(SM.normalizar(o.text))}" role="option">${SM.esc(o.text)}</div>`;
    }).join('')}</div>`;
  document.body.appendChild(p);
  const r = w.getBoundingClientRect();
  p.style.minWidth = Math.max(r.width, 180) + 'px';
  const alto = p.offsetHeight;
  const cabeEmbaixo = r.bottom + alto + 8 < window.innerHeight || r.top < alto;
  p.style.left = Math.min(r.left, window.innerWidth - p.offsetWidth - 8) + 'px';
  p.style.top = (cabeEmbaixo ? r.bottom + 6 : r.top - alto - 6) + 'px';
  SM.sel.painel = p; SM.sel.dono = w;
  w.classList.add('aberto');

  let foco = s.selectedIndex;
  const marcar = () => SM.$$('.sel-op', p).forEach((el) => {
    el.classList.toggle('foco', Number(el.dataset.i) === foco);
    if (Number(el.dataset.i) === foco) el.scrollIntoView({ block: 'nearest' });
  });
  const escolher = (i) => {
    const o = s.options[i];
    if (!o || o.disabled) return;
    SM.sel.fechar();
    if (s.selectedIndex !== i) {
      s.selectedIndex = i;
      s.dispatchEvent(new Event('input', { bubbles: true }));
      s.dispatchEvent(new Event('change', { bubbles: true }));
    }
    SM.$('.sel-botao', w)?.focus();
  };
  p.addEventListener('pointerdown', (ev) => ev.stopPropagation());
  p.addEventListener('click', (ev) => { const op = ev.target.closest('.sel-op'); if (op) escolher(Number(op.dataset.i)); });
  const busca = SM.$('.sel-busca', p);
  const visiveis = () => SM.$$('.sel-op', p).filter((el) => !el.hidden && !el.classList.contains('desab')).map((el) => Number(el.dataset.i));
  p.addEventListener('keydown', (ev) => {
    const v = visiveis();
    if (ev.key === 'ArrowDown') { ev.preventDefault(); foco = v[Math.min(v.length - 1, v.indexOf(foco) + 1)] ?? v[0]; marcar(); }
    if (ev.key === 'ArrowUp') { ev.preventDefault(); foco = v[Math.max(0, v.indexOf(foco) - 1)] ?? v[0]; marcar(); }
    if (ev.key === 'Enter') { ev.preventDefault(); escolher(v.includes(foco) ? foco : v[0]); }
    if (ev.key === 'Escape') { SM.sel.fechar(); SM.$('.sel-botao', w)?.focus(); }
  });
  busca?.addEventListener('input', () => {
    const q = SM.normalizar(busca.value);
    SM.$$('.sel-op', p).forEach((el) => { el.hidden = !!q && !el.dataset.txt.includes(q) && !el.classList.contains('sel-nova'); });
  });
  if (busca) busca.focus(); else { p.tabIndex = -1; p.focus(); }
  marcar();
};

SM.sel.melhorar = (s) => {
  if (s.dataset.sel || s.multiple || s.size > 1 || s.hasAttribute('data-nativo')) return;
  s.dataset.sel = '1';
  const w = document.createElement('span');
  w.className = 'sel';
  if (s.style.cssText) { w.style.cssText = s.style.cssText; s.style.cssText = ''; }
  if (s.classList.contains('entrada')) w.classList.add('sel-entrada');
  s.parentNode.insertBefore(w, s);
  w.innerHTML = '<button type="button" class="sel-botao"><span class="sel-texto"></span><svg viewBox="0 0 24 24"><path d="m6 9 6 6 6-6"/></svg></button>';
  w.appendChild(s);
  s.tabIndex = -1;
  const botao = SM.$('.sel-botao', w), texto = SM.$('.sel-texto', w);
  const atualizar = () => {
    const o = s.options[s.selectedIndex];
    texto.textContent = o ? o.text : '';
    texto.classList.toggle('suave', !o || o.value === '');
    botao.disabled = s.disabled;
    if (s.id) botao.setAttribute('aria-labelledby', s.id);
  };
  // Mudanças feitas pelo código (s.value = ...) também atualizam o rótulo
  ['value', 'selectedIndex'].forEach((prop) => {
    const d = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, prop);
    Object.defineProperty(s, prop, { configurable: true, get() { return d.get.call(s); }, set(v) { d.set.call(s, v); atualizar(); } });
  });
  s.addEventListener('change', atualizar);
  new MutationObserver(atualizar).observe(s, { childList: true, subtree: true, attributes: true, attributeFilter: ['disabled', 'selected', 'label'] });
  botao.addEventListener('click', () => SM.sel.abrir(s, w));
  botao.addEventListener('keydown', (ev) => {
    if (['ArrowDown', 'ArrowUp', ' ', 'Enter'].includes(ev.key)) { ev.preventDefault(); SM.sel.abrir(s, w); }
  });
  // Se o formulário reclamar de campo obrigatório, mostra no botão
  s.addEventListener('invalid', () => { w.classList.add('invalido'); botao.focus(); });
  s.addEventListener('change', () => w.classList.remove('invalido'));
  atualizar();
};

SM.sel.varrer = (raiz) => {
  if (raiz.tagName === 'SELECT') return SM.sel.melhorar(raiz);
  raiz.querySelectorAll?.('select').forEach(SM.sel.melhorar);
};
new MutationObserver((mud) => mud.forEach((m) => m.addedNodes.forEach((n) => { if (n.nodeType === 1) SM.sel.varrer(n); })))
  .observe(document.body, { childList: true, subtree: true });
SM.sel.varrer(document.body);

document.addEventListener('pointerdown', (ev) => { if (SM.sel.painel && !ev.target.closest('.sel')) SM.sel.fechar(); });
window.addEventListener('resize', SM.sel.fechar);
window.addEventListener('hashchange', SM.sel.fechar);
document.addEventListener('scroll', (ev) => { if (SM.sel.painel && !SM.sel.painel.contains(ev.target)) SM.sel.fechar(); }, true);


/* =====================================================================
   BLOCO 04 — LINHAS DE TABELA QUE LEVAM PARA OUTRA TELA (data-href)
   ===================================================================== */
document.addEventListener('click', (ev) => {
  const tr = ev.target.closest('tr[data-href]');
  if (!tr || ev.target.closest('a,button,input,select,label,.sel')) return;
  SM.ir(tr.dataset.href);
});


/* =====================================================================
   BLOCO 05 — ARTE DA CAMPANHA (o mesmo card na vitrine, na prévia e na
   aprovação do shopping): foto à direita, título, subtítulo, selo e botão
   ===================================================================== */
SM.artePromo = (p, marca = '') => {
  const foto = p.fotoLocal || (p.banner_url ? SM.urlFoto(p.banner_url) : '');
  const desc = Number(p.desconto_pct || 0);
  return `<div class="arte-promo${foto ? ' com-foto' : ''}" style="--fundo:${SM.esc(p.cor_fundo || '#0b0a0b')};--texto:${SM.esc(p.cor_texto || '#ffffff')}">
    ${foto ? `<img class="arte-foto" src="${SM.esc(foto)}" alt="">` : ''}
    <div class="arte-txt"><small>${SM.esc(marca || p.fornecedores?.nome_fantasia || 'Campanha')}</small>
      <h3>${SM.esc(p.titulo || '')}</h3>${p.subtitulo ? `<p>${SM.esc(p.subtitulo)}</p>` : ''}
      <div class="arte-linha">${desc ? `<span class="arte-desc">até ${desc.toLocaleString('pt-BR')}% OFF</span>` : ''}<span class="arte-cta">${SM.esc(p.chamada || 'Ver ofertas')} →</span></div></div></div>`;
};
