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

SM.ehAPrazo = (prazos) => String(prazos || '0').split('/').some((d) => Number(d) > 0);

SM.textoCondicao = (forma, prazos) => {
  const nome = SM.nomes.forma[forma] || forma;
  if (!SM.ehAPrazo(prazos)) return `${nome} à vista`;
  return `${nome} ${String(prazos).split('/').map((d) => d.trim()).join('/')} dias`;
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
   BLOCO 06 — NAVEGAÇÃO ENTRE TELAS (endereços com #/)
   Ex.: #/produto/ID   #/catalogo?cat=ID&q=blusa
   ===================================================================== */
SM.rotas = {};
SM.rota = (nome, funcao) => { SM.rotas[nome] = funcao; };

SM.lerEndereco = () => {
  const [caminho, busca] = location.hash.replace(/^#\/?/, '').split('?');
  const [nome, param] = caminho.split('/');
  return { nome: nome || 'inicio', param: param ? decodeURIComponent(param) : null,
           busca: new URLSearchParams(busca || '') };
};

SM.ir = (endereco) => {
  if (location.hash === endereco) SM.mostrarTela();
  else location.hash = endereco;
};

SM.mostrarTela = async () => {
  const tela = SM.$('#tela');
  if (!SM.estado.usuario) return SM.telaEntrada(tela);
  if (!SM.estado.lojista) return SM.telaCadastroLoja(tela);

  const { nome, param, busca } = SM.lerEndereco();
  const funcao = SM.rotas[nome] || SM.rotas.inicio;
  SM.$$('[data-rota]').forEach((a) => a.classList.toggle('ativo', a.dataset.rota === nome));
  tela.innerHTML = SM.carregando();
  window.scrollTo(0, 0);
  try { await funcao(tela, param, busca); }
  catch (e) { SM.erro(e); tela.innerHTML = SM.vazio('Não foi possível carregar esta tela.',
    '<button class="botao secundario" onclick="SM.mostrarTela()">Tentar de novo</button>'); }
};

window.addEventListener('hashchange', () => {
  // Ao trocar de tela: some com avisos de erro antigos e limpa a busca fora do catálogo
  SM.$$('.aviso.erro').forEach((a) => a.remove());
  if (SM.lerEndereco().nome !== 'catalogo') SM.$('#busca-topo input').value = '';
  SM.mostrarTela();
});
