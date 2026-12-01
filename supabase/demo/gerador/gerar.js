/* =====================================================================
   GRUPO SERRA MODA — GERADOR DA BASE DE DEMONSTRAÇÃO
   Uso:  node gerar.js <pasta-de-saida-das-imagens>
   Gera: imagens (JPG/PNG) na pasta informada + ../dados_demo.sql
   ===================================================================== */


/* =====================================================================
   BLOCO 01 — PREPARAÇÃO
   ===================================================================== */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { chromium } = require('playwright');
const D = require('./desenhos');
const C = require('./catalogo');

const SAIDA = process.argv[2] || path.join(__dirname, 'saida');
['produtos', 'logos', 'capas', 'banners'].forEach((p) => fs.mkdirSync(path.join(SAIDA, p), { recursive: true }));

// Identificadores fixos (sempre os mesmos a cada geração). Prefixo indica o tipo.
const uuid = (prefixo, texto) => {
  const h = crypto.createHash('md5').update(texto).digest('hex');
  const s = prefixo + h.slice(prefixo.length);
  return `${s.slice(0, 8)}-${s.slice(8, 12)}-${s.slice(12, 16)}-${s.slice(16, 20)}-${s.slice(20, 32)}`;
};
const q = (v) => (v === null || v === undefined ? 'null' : typeof v === 'number' ? String(v) : `'${String(v).replace(/'/g, "''")}'`);
const cnpj = (n) => String(91000000000000 + n * 101);


/* =====================================================================
   BLOCO 02 — MONTA OS DADOS
   ===================================================================== */
const fornecedores = C.FORNECEDORES.map((f, i) => ({ ...f, id: uuid('de0', f.slug), cnpj: String(90000000000100 + i + 1) }));
const produtos = [];
fornecedores.forEach((f) => {
  C.PRODUTOS[f.slug].forEach(([ref, nome, categoria, forma, est, cores, tams, preco, promo, destaque, comp], i) => {
    produtos.push({ id: uuid('de1', ref), ref, nome, categoria, forma, est, cores, tams, preco, promo, destaque, comp, f,
                    fotos: cores.slice(0, 3).map((c, k) => ({ cor: c, arq: `demo/produtos/${ref.toLowerCase()}-${k + 1}.jpg` })) });
  });
});
const afiliados = C.AFILIADOS.map(([nome, codigo, pct, obs]) => ({ id: uuid('de4', codigo), nome, codigo, pct, obs }));
const lojistas = C.LOJISTAS.map(([nome, cidade, uf, limite], i) => ({
  id: uuid('de3', nome), nome, cidade, uf, limite, cnpj: i === 0 ? '90000000000199' : cnpj(i), situacao: 'aprovado',
  afiliado: i === 0 ? null : (i % 3 === 0 ? null : afiliados[i % afiliados.length].id),
})).concat(C.LOJISTAS_PENDENTES.map(([nome, cidade, uf], i) => ({
  id: uuid('de3', nome), nome, cidade, uf, limite: 0, cnpj: cnpj(100 + i), situacao: 'pendente', afiliado: afiliados[i % afiliados.length].id })));


/* =====================================================================
   BLOCO 03 — DESENHA E SALVA AS IMAGENS
   ===================================================================== */
async function gerarImagens() {
  const b = await chromium.launch();
  const pg = await b.newPage();
  const foto = async (svg, arquivo, w, h, tipo = 'jpeg') => {
    await pg.setViewportSize({ width: w, height: h });
    await pg.setContent(`<html><body style="margin:0">${svg}</body></html>`);
    await pg.screenshot({ path: path.join(SAIDA, arquivo.replace(/^demo\//, '')), type: tipo, ...(tipo === 'jpeg' ? { quality: 82 } : {}) });
  };
  const fundoMarca = (f) => D.misturar('#f3ede7', f.cor, 0.07);
  const svgPeca = (p, cor) => D.fotoProduto({ forma: p.forma, estampa: p.est, cor: C.CORES[cor], fundo: fundoMarca(p.f) });

  for (const p of produtos) for (const ft of p.fotos) await foto(svgPeca(p, ft.cor), ft.arq, 600, 800);
  for (const f of fornecedores) {
    await foto(D.logoMarca(f), `demo/logos/${f.slug}.png`, 512, 512, 'png');
    const pecas = produtos.filter((p) => p.f === f).slice(0, 3).map((p) => svgPeca(p, p.cores[0]));
    await foto(D.capaMarca(f, pecas), `demo/capas/${f.slug}.jpg`, 1200, 360);
  }
  const pecaPorRef = (ref, k = 0) => { const p = produtos.find((x) => x.ref === ref); return svgPeca(p, p.cores[k]); };
  await foto(D.bannerCampanha({ titulo: ['Esquenta', 'Inverno 2027'], subtitulo: 'Tricô, casacos e lançamentos com preço de fábrica', selo: 'ATÉ 20% OFF', cor1: '#3b2129', cor2: '#a0674b' },
    [pecaPorRef('LL-201', 1), pecaPorRef('GC-005'), pecaPorRef('LL-210')]), 'demo/banners/inverno.jpg', 1200, 480);
  await foto(D.bannerCampanha({ titulo: ['Black Week', 'Serra Moda'], subtitulo: 'Uma semana de ofertas em todo o shopping', selo: 'SÓ NO APP', cor1: '#141214', cor2: '#4a3f45' },
    [pecaPorRef('GC-001'), pecaPorRef('AV-101'), pecaPorRef('CJ-310')]), 'demo/banners/black.jpg', 1200, 480);
  await foto(D.bannerCampanha({ titulo: ['Semana', 'do Jeans'], subtitulo: 'Cânion Jeans com frete grátis acima de 30 peças', selo: 'FRETE GRÁTIS', cor1: '#1e3352', cor2: '#56759f' },
    [pecaPorRef('CJ-300'), pecaPorRef('CJ-330', 1), pecaPorRef('CJ-320')]), 'demo/banners/jeans.jpg', 1200, 480);
  await b.close();
}


/* =====================================================================
   BLOCO 04 — ESCREVE O SQL DA BASE DE DEMONSTRAÇÃO
   ===================================================================== */
function gerarSql() {
  const L = [];
  const add = (s) => L.push(s);
  add(`-- =====================================================================
-- GRUPO SERRA MODA — BASE DE DEMONSTRAÇÃO (gerado por gerador/gerar.js)
-- Marcas, lojistas e afiliados FICTÍCIOS. Para apagar: remover_demo.sql
-- =====================================================================
begin;`);
  add(fs.readFileSync(path.join(__dirname, '..', 'remover_demo.sql'), 'utf8').replace(/^(begin|commit);$/gm, ''));
  add('\n-- BLOCO 01 — AFILIADOS (ex-guias)');
  afiliados.forEach((a) => add(`insert into serramoda.afiliados (id, nome, codigo, comissao_pct, whatsapp) values (${q(a.id)}, ${q(a.nome)}, ${q(a.codigo)}, ${a.pct}, '5499${String(1000000 + a.codigo.length * 7919).slice(0, 7)}');`));

  add('\n-- BLOCO 02 — FORNECEDORES');
  fornecedores.forEach((f) => add(`insert into serramoda.fornecedores (id, nome_fantasia, razao_social, cnpj, localizacao, whatsapp, instagram, descricao, logo_url, capa_url, cor, plano, pedido_minimo_valor, pedido_minimo_pecas, comissao_pct, situacao)
  values (${q(f.id)}, ${q(f.nome)}, ${q(f.razao)}, ${q(f.cnpj)}, ${q(f.local)}, '54999${f.cnpj.slice(-6)}', ${q(f.slug.replace(/-/g, ''))}, ${q(f.desc)}, ${q(`demo/logos/${f.slug}.png`)}, ${q(`demo/capas/${f.slug}.jpg`)}, ${q(f.cor)}, ${q(f.plano)}, ${f.minValor}, ${f.minPecas}, ${f.comissao}, 'ativo');`));

  add('\n-- BLOCO 03 — PRODUTOS, FOTOS E VARIAÇÕES');
  produtos.forEach((p, i) => {
    add(`insert into serramoda.produtos (id, fornecedor_id, categoria_id, referencia, nome, descricao, composicao, preco, preco_promocional, destaque, colecao, criado_em)
  values (${q(p.id)}, ${q(p.f.id)}, (select id from serramoda.categorias where nome = ${q(p.categoria)}), ${q(p.ref)}, ${q(p.nome)}, ${q(`${p.nome} da ${p.f.nome}. Modelagem testada, acabamento de fábrica e reposição contínua.`)}, ${q(p.comp)}, ${p.preco}, ${p.promo === null ? 'null' : p.promo}, ${p.destaque}, 'Inverno 2027', now() - interval '${(i * 37) % 120} days');`);
    p.fotos.forEach((ft, k) => add(`insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values (${q(p.id)}, ${q(ft.arq)}, ${q(ft.cor)}, ${k});`));
    const controla = ['la-e-lume', 'gramado-co', 'casa-bento'].includes(p.f.slug);
    p.cores.forEach((cor, ci) => p.tams.forEach((t, ti) => {
      const est = controla ? ((ci + ti + i) % 9 === 0 ? 0 : 8 + ((ci * 13 + ti * 7 + i * 3) % 50)) : null;
      add(`insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values (${q(p.id)}, ${q(cor)}, ${q(t)}, ${est === null ? 'null' : est});`);
    }));
  });

  add('\n-- BLOCO 04 — FORMAS DE PAGAMENTO');
  fornecedores.forEach((f, i) => {
    add(`insert into serramoda.condicoes_pagamento (fornecedor_id, forma, prazos, descricao) values
  (${q(f.id)}, 'pix', '0', '3% de desconto já aplicado no fechamento'), (${q(f.id)}, 'cartao', '0', 'Em até 3x sem juros no cartão'),
  (${q(f.id)}, 'boleto', ${q(i % 2 ? '30/60' : '30/60/90')}, 'Sujeito ao limite de crédito garantido pelo shopping')${i % 3 === 0 ? `, (${q(f.id)}, 'cheque', '30/60/90', 'Cheque da própria loja')` : ''};`);
  });
  add('\n-- BLOCO 05 — LOJISTAS');
  lojistas.forEach((l, i) => add(`insert into serramoda.lojistas (id, nome_fantasia, razao_social, cnpj, whatsapp, email, cidade, uf, afiliado_id, limite_credito, situacao, markup_padrao, criado_em)
  values (${q(l.id)}, ${q(l.nome)}, ${q(l.nome + ' Comércio de Roupas Ltda')}, ${q(l.cnpj)}, '${41 + (i % 30)}99${String(7000000 + i * 1337).slice(0, 7)}', ${q(l.nome.toLowerCase().normalize('NFD').replace(/[^a-z]/g, '') + '@exemplo.com.br')}, ${q(l.cidade)}, ${q(l.uf)}, ${l.afiliado ? q(l.afiliado) : 'null'}, ${l.limite}, ${q(l.situacao)}, ${[2.2, 2.4, 2, 2.5][i % 4]}, now() - interval '${l.situacao === 'pendente' ? 2 + i % 5 : 120 + i * 9} days');`));

  // Condição especial para clientes fiéis
  add(`insert into serramoda.condicoes_pagamento (fornecedor_id, lojista_id, forma, prazos, descricao) values
  (${q(fornecedores[1].id)}, ${q(lojistas[0].id)}, 'boleto', '30/60/90/120', 'Condição especial para cliente fiel'),
  (${q(fornecedores[1].id)}, ${q(lojistas[1].id)}, 'boleto', '45/75/105', 'Condição especial negociada'),
  (${q(fornecedores[0].id)}, ${q(lojistas[0].id)}, 'boleto', '28/56/84/112', 'Condição especial — compras acima de R$ 2 mil');`);

  add('\n-- BLOCO 06 — CAMPANHAS DO SHOPPING E DOS FORNECEDORES');
  const promo = (id, forn, titulo, desc, banner, pct, dias, refs) => {
    add(`insert into serramoda.promocoes (id, fornecedor_id, titulo, descricao, banner_url, desconto_pct, inicio, fim) values (${q(id)}, ${forn ? q(forn) : 'null'}, ${q(titulo)}, ${q(desc)}, ${q(banner)}, ${pct}, now() - interval '3 days', now() + interval '${dias} days');`);
    refs.forEach((r) => add(`insert into serramoda.promocao_produtos (promocao_id, produto_id) values (${q(id)}, ${q(uuid('de1', r))});`));
  };
  promo(uuid('de2', 'inverno'), null, 'Esquenta Inverno 2027', 'Tricô, casacos e lançamentos com preço de fábrica', 'demo/banners/inverno.jpg', 20, 30, ['LL-210', 'AV-130', 'GC-001', 'AK-720', 'PM-510', 'CB-815', 'MF-401']);
  promo(uuid('de2', 'black'), null, 'Black Week Serra Moda', 'Uma semana de ofertas em todo o shopping', 'demo/banners/black.jpg', 30, 6, ['AV-110', 'CJ-305', 'NB-615', 'FV-910', 'MF-401', 'GC-001']);
  promo(uuid('de2', 'jeans'), fornecedores[2].id, 'Semana do Jeans', 'Frete grátis acima de 30 peças', 'demo/banners/jeans.jpg', 10, 12, ['CJ-300', 'CJ-310', 'CJ-320', 'CJ-330']);

  add('\n-- BLOCO 07 — PRODUTOS IMPULSIONADOS (mídia paga)');
  [['LL-201', 25, 'ativo', 4120, 312], ['GC-010', 40, 'ativo', 3880, 287], ['AV-101', 30, 'ativo', 3010, 241], ['CJ-310', 20, 'ativo', 2210, 133],
   ['PM-501', 15, 'ativo', 1890, 120], ['AK-720', 20, 'pendente', 0, 0]].forEach(([ref, v, st, imp, cli]) => {
    const p = produtos.find((x) => x.ref === ref);
    add(`insert into serramoda.impulsionamentos (fornecedor_id, produto_id, inicio, fim, valor_diario, status, impressoes, cliques) values (${q(p.f.id)}, ${q(p.id)}, current_date - 10, current_date + 20, ${v}, ${q(st)}, ${imp}, ${cli});`);
  });

  add('\n-- BLOCO 08 — UM ANO DE PEDIDOS, TÍTULOS E HISTÓRICO');
  add(fs.readFileSync(path.join(__dirname, 'pedidos.sql'), 'utf8'));
  add(`
-- BLOCO 09 — ACESSOS DO LOGIN DE DEMONSTRAÇÃO (lojista + fornecedor + shopping)
insert into serramoda.membros (user_id, lojista_id, papel)
  select id, ${q(lojistas[0].id)}, 'dono' from auth.users where email = 'lojista.demo@example.com';
insert into serramoda.membros (user_id, fornecedor_id, papel)
  select id, ${q(fornecedores[1].id)}, 'dono' from auth.users where email = 'lojista.demo@example.com';
insert into serramoda.plataforma_admins (email, nome) values ('lojista.demo@example.com', 'Demonstração')
  on conflict (email) do nothing;`);
  add('\ncommit;');
  fs.writeFileSync(path.join(__dirname, '..', 'dados_demo.sql'), L.join('\n') + '\n');
}


/* =====================================================================
   BLOCO 05 — EXECUTA
   ===================================================================== */
(async () => {
  gerarSql();
  console.log('SQL gerado:', produtos.length, 'produtos,', lojistas.length, 'lojistas');
  if (!process.argv.includes('--so-sql')) {
    await gerarImagens();
    console.log('Imagens geradas em', SAIDA);
  }
})();
