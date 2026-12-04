/* =====================================================================
   GRUPO SERRA MODA — BASE (conexão, utilitários e navegação)
   ===================================================================== */


/* =====================================================================
   BLOCO 01 — CONFIGURAÇÃO E CONEXÃO COM O SUPABASE
   (a chave abaixo é a chave pública "anon": pode ficar no site)
   ===================================================================== */
const SM = (window.SM = {});

SM.cfg = {
  url: 'https://sizbmkvzcqiukprdlxxr.supabase.co',
  chave: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InNpemJta3Z6Y3FpdWtwcmRseHhyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTM3MDc0NzIsImV4cCI6MjEwOTI4MzQ3Mn0.aFG3iFZaHBw8IdduKfg3dhkpPTHcnH0z2Gw7rpC_ivY',
  pasta: 'serramoda',
  endereco: location.origin + location.pathname,
  porPagina: 24,
};

SM.db = window.supabase.createClient(SM.cfg.url, SM.cfg.chave, {
  db: { schema: SM.cfg.pasta },
  auth: { persistSession: true, storageKey: 'serramoda-sessao' },
});

SM.estado = {
  usuario: null,   // pessoa logada
  acesso: null,    // resultado de meu_acesso()
  lojista: null,   // cadastro da loja selecionada
};


/* =====================================================================
   BLOCO 02 — UTILITÁRIOS DE TEXTO, NÚMERO E DATA
   ===================================================================== */
SM.$ = (sel, el = document) => el.querySelector(sel);
SM.$$ = (sel, el = document) => [...el.querySelectorAll(sel)];

SM.esc = (t) =>
  String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

SM.reais = (v) => Number(v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

SM.data = (d) => {
  if (!d) return '';
  const dt = d.length === 10 ? new Date(d + 'T12:00:00') : new Date(d);
  return dt.toLocaleDateString('pt-BR');
};

SM.dataHora = (d) =>
  d ? new Date(d).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '';

SM.iniciais = (t) =>
  String(t || '?').split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]).join('').toUpperCase();

SM.digitos = (t) => String(t || '').replace(/\D/g, '');

SM.mascaraCnpj = (t) => {
  const d = SM.digitos(t).slice(0, 14);
  return d.replace(/^(\d{2})(\d)/, '$1.$2').replace(/^(\d{2})\.(\d{3})(\d)/, '$1.$2.$3')
          .replace(/\.(\d{3})(\d)/, '.$1/$2').replace(/(\d{4})(\d)/, '$1-$2');
};

SM.mascaraFone = (t) => {
  const d = SM.digitos(t).slice(0, 11);
  if (d.length <= 10) return d.replace(/^(\d{2})(\d)/, '($1) $2').replace(/(\d{4})(\d)/, '$1-$2');
  return d.replace(/^(\d{2})(\d)/, '($1) $2').replace(/(\d{5})(\d)/, '$1-$2');
};

SM.linkWhats = (fone, texto = '') => {
  let d = SM.digitos(fone);
  if (!d) return null;
  if (d.length <= 11) d = '55' + d;
  return `https://wa.me/${d}${texto ? '?text=' + encodeURIComponent(texto) : ''}`;
};


/* =====================================================================
   BLOCO 03 — NOMES AMIGÁVEIS (situações e formas de pagamento)
   ===================================================================== */
SM.nomes = {
  status: {
    novo: ['Aguardando confirmação', 'alerta'],
    confirmado: ['Confirmado', 'info'],
    em_separacao: ['Em separação', 'info'],
    enviado: ['Enviado', 'info'],
    entregue: ['Entregue', 'ok'],
    cancelado: ['Cancelado', 'erro'],
  },
  titulo: {
    aberto: ['A vencer', 'info'],
    vencido: ['Vencido', 'erro'],
    pago: ['Pago', 'ok'],
    inadimplente: ['Em atraso (registrado)', 'erro'],
    coberto: ['Em atraso (com o shopping)', 'erro'],
    cancelado: ['Cancelado', ''],
  },
  forma: {
    pix: 'Pix', cartao: 'Cartão', boleto: 'Boleto', cheque: 'Cheque',
    deposito: 'Depósito', dinheiro: 'Dinheiro', outro: 'Outro',
  },
};

SM.etiqueta = (tipo, valor) => {
  const [texto, cor] = (SM.nomes[tipo] || {})[valor] || [valor, ''];
  return `<span class="etiqueta ${cor}">${SM.esc(texto)}</span>`;
};

// Garantia do shopping na venda (cheque sempre; boleto acima do limite)
SM.nomes.garantia = {
  pendente: ['Aguardando liberação do shopping', 'alerta'],
  aprovada: ['Com garantia do shopping', 'ok'],
  recusada: ['Recusada pelo shopping', 'erro'],
};
SM.etiquetaGarantia = (st) => (SM.nomes.garantia[st] ? SM.etiqueta('garantia', st) : '<span class="pequeno suave">não se aplica</span>');

SM.ehAPrazo = (prazos) => String(prazos || '0').split('/').some((d) => Number(d) > 0);

SM.textoCondicao = (forma, prazos) => {
  const nome = SM.nomes.forma[forma] || forma;
  if (!SM.ehAPrazo(prazos)) return `${nome} à vista`;
  const dias = String(prazos).split('/').map((d) => d.trim()).filter(Boolean);
  return dias.length > 1 ? `${nome} ${dias.length}x (${dias.join('/')} dias)` : `${nome} ${dias[0]} dias`;
};


/* =====================================================================
   BLOCO 04 — FOTOS
   ===================================================================== */
SM.urlFoto = (caminho) => {
  if (!caminho) return null;
  if (/^https?:\/\//.test(caminho)) return caminho;
  return SM.db.storage.from(SM.cfg.pasta).getPublicUrl(caminho).data.publicUrl;
};

SM.foto = (caminho, nome, classe = '') => {
  const url = SM.urlFoto(caminho);
  if (url) return `<img class="foto ${classe}" src="${SM.esc(url)}" alt="${SM.esc(nome)}" loading="lazy">`;
  return `<div class="foto foto-vazia ${classe}">${SM.esc(SM.iniciais(nome))}</div>`;
};

SM.primeiraFoto = (fotos) => {
  const lista = (fotos || []).slice().sort((a, b) => (a.ordem || 0) - (b.ordem || 0));
  return lista[0] ? lista[0].url : null;
};


/* =====================================================================
   BLOCO 05 — AVISOS, CARREGANDO, ERROS E JANELAS
   ===================================================================== */
SM.aviso = (msg, tipo = '') => {
  const el = document.createElement('div');
  el.className = `aviso ${tipo}`;
  el.textContent = msg;
  SM.$('#avisos').appendChild(el);
  setTimeout(() => el.remove(), tipo === 'erro' ? 6000 : 3500);
};

SM.erro = (e) => {
  console.error(e);
  let msg = (e && (e.message || e.error_description)) || 'Algo deu errado. Tente de novo.';
  if (/Failed to fetch|NetworkError/i.test(msg)) msg = 'Sem conexão com a internet.';
  if (/JWT expired/i.test(msg)) msg = 'Sua sessão expirou. Entre novamente.';
  SM.aviso(msg, 'erro');
};

SM.carregando = () => '<div class="carregando-pagina"><span class="spinner"></span></div>';

SM.vazio = (texto, acao = '') =>
  `<div class="vazio"><svg viewBox="0 0 24 24"><path d="M4 7h16l-1 13H5zM9 7a3 3 0 0 1 6 0"/></svg>
   <p>${texto}</p>${acao}</div>`;

// Executa uma consulta e já trata o erro. Uso: const dados = await SM.q(SM.db.from(...)...)
SM.q = async (consulta) => {
  const { data, error } = await consulta;
  if (error) throw error;
  return data;
};

// Janela de confirmação. Devolve o texto digitado (se pedir) ou true; null se cancelar.
SM.confirmar = (titulo, texto, { pedirTexto = false, botao = 'Confirmar', perigo = false } = {}) =>
  new Promise((resolve) => {
    const fundo = document.createElement('div');
    fundo.className = 'janela-fundo';
    fundo.innerHTML = `<div class="janela">
        <h2>${SM.esc(titulo)}</h2><p class="suave">${SM.esc(texto)}</p>
        ${pedirTexto ? '<div class="campo"><textarea rows="3" class="entrada" placeholder="Motivo (opcional)"></textarea></div>' : ''}
        <div class="linha-flex"><span class="espaco"></span>
          <button class="botao secundario" data-r="nao">Voltar</button>
          <button class="botao ${perigo ? 'perigo' : ''}" data-r="sim">${SM.esc(botao)}</button></div></div>`;
    document.body.appendChild(fundo);
    fundo.addEventListener('click', (ev) => {
      const r = ev.target.dataset.r;
      if (!r && ev.target !== fundo) return;
      const txt = pedirTexto ? SM.$('textarea', fundo).value.trim() : true;
      fundo.remove();
      resolve(r === 'sim' ? txt : null);
    });
  });

// Trava um botão enquanto a ação roda
SM.ocupado = async (botao, acao) => {
  const texto = botao.innerHTML;
  botao.disabled = true;
  botao.innerHTML = '<span class="spinner" style="width:18px;height:18px;border-width:2px"></span>';
  try { return await acao(); }
  finally { botao.disabled = false; botao.innerHTML = texto; }
};


/* =====================================================================
   BLOCO 06 — PORTAIS E MENUS (Lojista, Fornecedor, Shopping)
   Endereços: #/catalogo (lojista)  #/f/pedidos (fornecedor)  #/a/painel (shopping)
   ===================================================================== */
SM.icones = {
  inicio: 'M3 11 12 4l9 7v9h-6v-6H9v6H3z', catalogo: 'M4 4h7v7H4zm9 0h7v7h-7zM4 13h7v7H4zm9 0h7v7h-7z',
  pedidos: 'M6 3h12v18H6zM9 8h6M9 12h6M9 16h4', financeiro: 'M3 6h18v12H3zM3 10h18M7 15h3',
  conta: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm-8 9a8 8 0 0 1 16 0', painel: 'M4 20V10m6 10V4m6 16v-7m4 7H2',
  produtos: 'M20 7 12 3 4 7v10l8 4 8-4zM4 7l8 4 8-4M12 11v10', vender: 'M3 3h18v4H3zM5 7v14h14V7M9 12h6',
  clientes: 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21a7 7 0 0 1 14 0M17 11a3 3 0 1 0 0-6M22 21a6 6 0 0 0-4-5.6',
  marketing: 'M3 11v2a2 2 0 0 0 2 2h2l5 4V5L7 9H5a2 2 0 0 0-2 2zM16 8a5 5 0 0 1 0 8M19 5a9 9 0 0 1 0 14',
  loja: 'M3 9l1.5-5h15L21 9M3 9v11h18V9M3 9h18M9 20v-6h6v6', lojistas: 'M3 9l1.5-5h15L21 9M3 9h18v11H3zM8 13h8',
  fornecedores: 'M2 20h20M4 20V9l5-3v4l5-3v4l5-3v12', garantia: 'M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6zM9 12l2 2 4-4',
  afiliados: 'M17 20v-2a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v2M10 10a4 4 0 1 0 0-8 4 4 0 0 0 0 8M20 8v6M23 11h-6',
  aprovacoes: 'M9 11l3 3 8-8M20 12v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h9',
  formas: 'M2 7h20v12H2zM2 11h20M6 15h4M16 3l3 4M8 3 5 7',
  credito: 'M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6zM9 12l2 2 4-4',
  comissoes: 'M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6',
  fechamento: 'M8 2v4M16 2v4M3 8h18M3 4h18v17H3zM8 14l3 3 5-6',
  taxas: 'M19 5 5 19M7.5 9a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zM16.5 18a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z',
};
SM.svgIcone = (nome) => `<svg viewBox="0 0 24 24"><path d="${SM.icones[nome] || SM.icones.inicio}"/></svg>`;

SM.portais = {
  lojista: { nome: 'Lojista', sub: 'Atacado', prefixo: '', inicio: 'inicio',
    menu: [['inicio', 'Início'], ['catalogo', 'Catálogo'], ['pedidos', 'Pedidos'], ['financeiro', 'Financeiro'], ['conta', 'Conta']] },
  fornecedor: { nome: 'Fornecedor', sub: 'Fornecedor', prefixo: 'f/', inicio: 'painel',
    menu: [['painel', 'Painel'], ['pedidos', 'Pedidos'], ['produtos', 'Produtos'], ['vender', 'Venda no balcão', 'Balcão'],
           ['clientes', 'Clientes'], ['financeiro', 'Financeiro'], ['marketing', 'Marketing'], ['loja', 'Minha loja']] },
  admin: { nome: 'Shopping', sub: 'Gestão do shopping', prefixo: 'a/', inicio: 'painel',
    menu: [['painel', 'Painel'], ['credito', 'Crédito e liberação', 'Crédito'], ['lojistas', 'Lojistas'], ['fornecedores', 'Fornecedores', 'Marcas'],
           ['afiliados', 'Afiliados'], ['marketing', 'Marketing'], ['comissoes', 'Comissões'], ['fechamento', 'Fechamento do mês', 'Fechamento'], ['taxas', 'Taxas e percentuais', 'Taxas']] },
};

// Quais portais esta pessoa pode usar
SM.meusPortais = () => {
  const a = SM.estado.acesso || {};
  return [SM.estado.lojista && 'lojista', (a.fornecedores || []).length && 'fornecedor', a.admin && 'admin'].filter(Boolean);
};

SM.montarMenus = (portal) => {
  const P = SM.portais[portal];
  const link = ([rota, nome, curto], usarCurto) => `<a href="#/${P.prefixo}${rota}" data-rota="${P.prefixo}${rota}">${SM.svgIcone(rota)}<span>${usarCurto && curto ? curto : nome}</span></a>`;
  SM.$('#marca-sub').textContent = P.sub;
  SM.$('#menu-topo').innerHTML = portal === 'lojista' ? P.menu.map((m) => link(m)).join('') : '';
  SM.$('#menu-lateral').innerHTML = portal === 'lojista' ? '' : `
    <div class="lateral-titulo">${portal === 'admin' ? 'Grupo Serra Moda' : SM.esc(SM.estado.fornecedor?.nome_fantasia || '')}</div>
    ${P.menu.map((m) => link(m)).join('')}`;
  // Celular: até 5 itens; se houver mais, os 4 primeiros + "Mais" (abre o restante)
  const cabe = P.menu.length <= 5;
  SM.$('#menu-baixo').innerHTML = (cabe ? P.menu : P.menu.slice(0, 4)).map((m) => link(m, true)).join('')
    + (cabe ? '' : `<a href="#" id="botao-mais"><svg viewBox="0 0 24 24"><path d="M5 12h.01M12 12h.01M19 12h.01"/></svg><span>Mais</span></a>
       <div id="menu-mais" class="menu-mais" hidden>${P.menu.slice(4).map((m) => link(m)).join('')}</div>`);
  SM.$('#botao-mais')?.addEventListener('click', (ev) => { ev.preventDefault(); SM.$('#menu-mais').hidden = !SM.$('#menu-mais').hidden; });
  SM.$('#menu-mais')?.addEventListener('click', () => { SM.$('#menu-mais').hidden = true; });
  document.body.dataset.portal = portal;
  SM.$('#busca-topo input').placeholder = portal === 'lojista' ? 'Buscar nesta tela ou no catálogo' : 'Buscar nesta tela…';
  SM.$('.botao-carrinho').hidden = portal !== 'lojista';
  const portais = SM.meusPortais();
  SM.$('#troca-portal').hidden = portais.length < 2;
  SM.$('#troca-portal').innerHTML = portais.map((p) =>
    `<button data-portal="${p}" class="${p === portal ? 'ativo' : ''}">${SM.portais[p].nome}</button>`).join('');
};

SM.$('#troca-portal').addEventListener('click', (ev) => {
  const p = ev.target.dataset.portal;
  if (!p) return;
  localStorage.setItem('serramoda-portal', p);
  SM.ir(`#/${SM.portais[p].prefixo}${SM.portais[p].inicio}`);
});


/* =====================================================================
   BLOCO 07 — NAVEGAÇÃO ENTRE TELAS
   ===================================================================== */
SM.rotas = {};
SM.rota = (nome, funcao) => { SM.rotas[nome] = funcao; };

SM.lerEndereco = () => {
  const [caminho, busca] = location.hash.replace(/^#\/?/, '').split('?');
  const partes = caminho.split('/').filter(Boolean);
  let portal = 'lojista';
  if (partes[0] === 'f') { portal = 'fornecedor'; partes.shift(); }
  else if (partes[0] === 'a') { portal = 'admin'; partes.shift(); }
  const P = SM.portais[portal];
  const nome = partes[0] && !partes[0].includes('=') ? partes[0] : P.inicio;
  return { portal, nome, chave: P.prefixo + nome, param: partes[1] ? decodeURIComponent(partes[1]) : null,
           busca: new URLSearchParams(busca || '') };
};

SM.ir = (endereco) => {
  if (location.hash === endereco) SM.mostrarTela();
  else location.hash = endereco;
};

SM.mostrarTela = async () => {
  // Cada troca de tela usa uma área nova: se uma tela anterior terminar de carregar
  // depois, ela escreve numa área que já saiu da página e não sobrescreve a atual.
  const antiga = SM.$('#tela');
  const tela = antiga.cloneNode(false);
  antiga.replaceWith(tela);
  if (!SM.estado.usuario) return SM.telaEntrada(tela);
  const portais = SM.meusPortais();
  if (!portais.length) return SM.telaCadastroLoja(tela);

  const { portal, chave, param, busca } = SM.lerEndereco();
  if (!portais.includes(portal)) {                    // portal sem acesso: vai para o primeiro permitido
    const p = portais.includes(localStorage.getItem('serramoda-portal')) ? localStorage.getItem('serramoda-portal') : portais[0];
    return SM.ir(`#/${SM.portais[p].prefixo}${SM.portais[p].inicio}`);
  }
  localStorage.setItem('serramoda-portal', portal);
  SM.modoTelaCheia(false);
  if (document.body.dataset.portal !== portal) SM.montarMenus(portal);
  SM.atualizarFaixa(portal);
  const funcao = SM.rotas[chave] || SM.rotas[SM.portais[portal].prefixo + SM.portais[portal].inicio];
  SM.$$('[data-rota]').forEach((a) => a.classList.toggle('ativo', a.dataset.rota === chave));
  tela.innerHTML = SM.carregando();
  window.scrollTo(0, 0);
  try { await funcao(tela, param, busca); if (tela.isConnected) SM.filtrarTela?.(); }
  catch (e) { if (!tela.isConnected) return; SM.erro(e); tela.innerHTML = SM.vazio('Não foi possível carregar esta tela.',
    '<button class="botao secundario" onclick="SM.mostrarTela()">Tentar de novo</button>'); }
};

window.addEventListener('hashchange', () => {
  // Ao trocar de tela: some com avisos de erro antigos e limpa a busca fora do catálogo
  SM.$$('.aviso.erro').forEach((a) => a.remove());
  if (SM.lerEndereco().chave !== 'catalogo') { SM.$('#busca-topo input').value = ''; SM.$('#busca-cont').hidden = true; }
  SM.mostrarTela();
});


/* =====================================================================
   BLOCO 08 — PEÇAS DE TELA REAPROVEITÁVEIS (indicadores, títulos, números)
   ===================================================================== */
SM.variacao = (atual, anterior) => {
  if (!Number(anterior)) return '';
  const v = ((atual - anterior) / anterior) * 100;
  return `<span class="variacao ${v >= 0 ? 'sobe' : 'desce'}">${v >= 0 ? '▲' : '▼'} ${Math.abs(v).toFixed(0)}% vs 30 dias anteriores</span>`;
};
// abrir = "tipo|valor": o indicador vira clicável e abre o detalhamento (ver detalhes.js)
SM.indicador = (rotulo, valor, extra = '', classe = '', abrir = '') =>
  `<div class="indicador ${classe}${abrir ? ' clicavel' : ''}"${abrir ? ` data-abrir="${SM.esc(abrir)}" title="Clique para detalhar"` : ''}><small>${rotulo}${abrir ? ' <span class="seta-detalhe">›</span>' : ''}</small><b>${valor}</b>${extra ? `<div class="pequeno suave">${extra}</div>` : ''}</div>`;
SM.compacto = (v) => {
  const n = Number(v || 0);
  if (Math.abs(n) >= 1e6) return 'R$ ' + (n / 1e6).toLocaleString('pt-BR', { maximumFractionDigits: 2 }) + ' mi';
  if (Math.abs(n) >= 1e4) return 'R$ ' + (n / 1e3).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + ' mil';
  return SM.reais(n);
};
SM.mesCurto = (aaaamm) => {
  const [a, m] = aaaamm.split('-');
  return ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'][Number(m) - 1] + '/' + a.slice(2);
};
SM.cabecalho = (titulo, sub = '', acoes = '') => `<div class="titulo-tela"><div><h1>${titulo}</h1>${sub ? `<p class="suave" style="margin:0">${sub}</p>` : ''}</div>
  <span class="espaco"></span>${acoes}</div>`;


/* =====================================================================
   BLOCO 09 — MÁSCARA DE VALOR EM REAIS
   Uso no HTML:  <input data-moeda value="${SM.moeda.formatar(v)}">
   Leitura:      SM.moeda.ler(campo.value)  →  número (ex.: "1.259,90" → 1259.9)
   ===================================================================== */
SM.moeda = {
  formatar: (n) => (n === null || n === undefined || n === '' ? ''
    : Number(n).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })),
  ler: (txt) => {
    const d = String(txt ?? '').replace(/\D/g, '');
    return d ? Number(d) / 100 : null;
  },
  // Campo pronto: SM.moeda.campo('preco', 129.9, 'required')
  campo: (nome, valor, extra = '') =>
    `<input name="${nome}" id="${nome}" type="text" inputmode="numeric" data-moeda autocomplete="off"
      placeholder="0,00" value="${SM.moeda.formatar(valor)}" ${extra}>`,
};

// Formata enquanto digita: os dígitos entram pela direita (centavos)
document.addEventListener('input', (ev) => {
  const el = ev.target;
  if (!el.matches || !el.matches('[data-moeda]')) return;
  const d = el.value.replace(/\D/g, '').replace(/^0+(?=\d)/, '');
  el.value = d ? SM.moeda.formatar(Number(d) / 100) : '';
});


/* =====================================================================
   BLOCO 99 — PRAZOS EM PORTUGUÊS CLARO ("30/60/90" vira 3 parcelas)
   ===================================================================== */
SM.diasPrazos = (prazos) => String(prazos || '0').split('/').map((d) => parseInt(d, 10)).filter((d) => !Number.isNaN(d));
SM.explicaPrazos = (prazos, total = 0) => {
  const dias = SM.diasPrazos(prazos);
  if (!dias.length || (dias.length === 1 && dias[0] === 0)) return 'À vista: 1 parcela, vence no dia da venda.';
  const n = dias.length, lista = dias.length > 1 ? `${dias.slice(0, -1).join(', ')} e ${dias[dias.length - 1]}` : `${dias[0]}`;
  const valor = Number(total) ? ` de ${SM.reais(Number(total) / n)}` : ' iguais';
  return `${n === 1 ? '1 parcela' : `${n} parcelas`}${valor}, vencendo ${lista} dias depois da confirmação do pedido.`;
};
