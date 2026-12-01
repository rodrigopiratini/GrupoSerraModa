/* =====================================================================
   GRUPO SERRA MODA — DADOS DA DEMONSTRAÇÃO (marcas e produtos fictícios)
   ===================================================================== */


/* =====================================================================
   BLOCO 01 — CORES (nome que aparece no app → cor do desenho)
   ===================================================================== */
const CORES = {
  'Off-white': '#efe8dc', 'Branco': '#f7f5f0', 'Preto': '#262326', 'Cinza mescla': '#9c9a9b',
  'Caramelo': '#b57a45', 'Bege': '#d8c3a5', 'Areia': '#d9c8ae', 'Marrom': '#6b4a35', 'Chocolate': '#4a3226',
  'Vinho': '#6e1f33', 'Bordô': '#7a2436', 'Rosa chá': '#e3b7ad', 'Rosa': '#e58fa5', 'Terracota': '#b5573a',
  'Verde musgo': '#55603a', 'Verde oliva': '#77784a', 'Verde água': '#8fc9bb', 'Azul marinho': '#1f2d4a',
  'Azul céu': '#a9c7e3', 'Azul royal': '#2c52a0', 'Mostarda': '#c99a2e', 'Lilás': '#b6a3d0', 'Grafite': '#43464b',
  'Jeans claro': '#8fa9c9', 'Jeans médio': '#56759f', 'Jeans escuro': '#2f4669', 'Camel': '#c19a6b',
  'Floral vinho': '#6e1f33', 'Floral azul': '#2c4f7c', 'Floral rosa': '#e3b7ad', 'Xadrez vermelho': '#a3313a',
  'Xadrez verde': '#3f5a45', 'Listrado marinho': '#1f2d4a', 'Estampa tropical': '#1f8a70', 'Laranja': '#e07a3f',
  'Amarelo': '#e8c547', 'Coral': '#e8735f',
};


/* =====================================================================
   BLOCO 02 — FORNECEDORES FICTÍCIOS
   logo: estilo do logo (serif, script, bold, mono, badge)
   ===================================================================== */
const FORNECEDORES = [
  { slug: 'atelie-vinhedo', nome: 'Ateliê Vinhedo', razao: 'Vinhedo Confecções Ltda', cor: '#6e1f33', logo: 'serif', sigla: 'AV',
    local: 'Bloco A • Loja 04', desc: 'Moda feminina em tecido plano: vestidos fluidos, saias e alfaiataria leve. Peças pensadas na Serra, vendidas no Brasil inteiro.',
    minValor: 400, minPecas: 0, plano: 'premium', comissao: 3 },
  { slug: 'la-e-lume', nome: 'Lã & Lume', razao: 'Lume Malhas e Tricô Ltda', cor: '#a0674b', logo: 'script', sigla: 'L&L',
    local: 'Bloco A • Loja 12', desc: 'Tricô e malharia retilínea direto da fábrica. Fios macios, tranças clássicas e cores de inverno.',
    minValor: 300, minPecas: 0, plano: 'premium', comissao: 3 },
  { slug: 'canion-jeans', nome: 'Cânion Jeans', razao: 'Cânion Indústria Têxtil Ltda', cor: '#2f4669', logo: 'bold', sigla: 'CJ',
    local: 'Bloco C • Loja 21', desc: 'Jeanswear feminino e masculino com lavanderia própria. Modelagens que vestem bem.',
    minValor: 0, minPecas: 10, plano: 'basico', comissao: 3 },
  { slug: 'move-fit', nome: 'Move Fit', razao: 'Move Moda Fitness Ltda', cor: '#1f8a70', logo: 'mono', sigla: 'MF',
    local: 'Bloco B • Loja 30', desc: 'Moda fitness em suplex e poliamida com alta compressão. Do treino ao dia a dia.',
    minValor: 250, minPecas: 0, plano: 'basico', comissao: 3 },
  { slug: 'pinhal-malhas', nome: 'Pinhal Malhas', razao: 'Pinhal Malharia Ltda', cor: '#55603a', logo: 'badge', sigla: 'PM',
    local: 'Bloco B • Loja 08', desc: 'Moletons, jogger e malhas básicas de algodão. Volume, preço e reposição rápida.',
    minValor: 0, minPecas: 12, plano: 'basico', comissao: 3 },
  { slug: 'nevoa-basic', nome: 'Névoa Basic', razao: 'Névoa Confecções Ltda', cor: '#43464b', logo: 'mono', sigla: 'NB',
    local: 'Bloco C • Loja 02', desc: 'Camisetas e básicos premium em algodão penteado. O essencial que gira todo mês.',
    minValor: 200, minPecas: 0, plano: 'basico', comissao: 3 },
  { slug: 'araucaria-kids', nome: 'Araucária Kids', razao: 'Araucária Moda Infantil Ltda', cor: '#e07a3f', logo: 'bold', sigla: 'AK',
    local: 'Bloco D • Loja 15', desc: 'Moda infantil colorida e confortável, do 1 ao 12 anos.',
    minValor: 250, minPecas: 0, plano: 'premium', comissao: 3 },
  { slug: 'casa-bento', nome: 'Casa Bento', razao: 'Bento Alfaiataria Masculina Ltda', cor: '#1f2d4a', logo: 'serif', sigla: 'CB',
    local: 'Bloco D • Loja 01', desc: 'Alfaiataria e camisaria masculina. Blazers, calças sociais e camisas de algodão egípcio.',
    minValor: 500, minPecas: 0, plano: 'basico', comissao: 3 },
  { slug: 'flor-do-vale', nome: 'Flor do Vale Plus', razao: 'Flor do Vale Confecções Ltda', cor: '#c2417a', logo: 'script', sigla: 'FV',
    local: 'Bloco A • Loja 19', desc: 'Moda plus size do 46 ao 56, com caimento e estampas exclusivas.',
    minValor: 300, minPecas: 0, plano: 'basico', comissao: 3 },
  { slug: 'gramado-co', nome: 'Gramado & Co.', razao: 'Gramado Agasalhos Ltda', cor: '#6b4226', logo: 'badge', sigla: 'G&C',
    local: 'Bloco E • Loja 07', desc: 'Casacos, jaquetas e puffers para o frio de verdade. Couro sintético, lã e nylon.',
    minValor: 600, minPecas: 0, plano: 'premium', comissao: 3 },
];


/* =====================================================================
   BLOCO 03 — PRODUTOS
   forma: desenho da peça | estampa: liso, floral, listrado, xadrez, jeans,
   canelado, trancado, plissado, poa, puffer, estampa | tam: grade de tamanhos
   ===================================================================== */
const G = { PPGG: ['PP', 'P', 'M', 'G', 'GG'], PGG: ['P', 'M', 'G', 'GG'], U: ['U'], JEANS: ['36', '38', '40', '42', '44', '46'],
            MASC: ['38', '40', '42', '44', '46', '48'], KIDS: ['2', '4', '6', '8', '10', '12'], PLUS: ['46', '48', '50', '52', '54'] };

const PRODUTOS = {
  'atelie-vinhedo': [
    ['AV-101', 'Vestido midi floral com fenda', 'Vestidos', 'vestido', 'floral', ['Floral vinho', 'Floral azul', 'Floral rosa'], G.PGG, 149.9, null, true, '100% viscose'],
    ['AV-102', 'Vestido chemise de linho', 'Vestidos', 'vestidoManga', 'liso', ['Areia', 'Verde oliva'], G.PGG, 169.9, null, false, '55% linho 45% viscose'],
    ['AV-110', 'Saia midi plissada', 'Saias', 'saia', 'plissado', ['Preto', 'Caramelo', 'Vinho'], G.PGG, 99.9, 89.9, false, '100% poliéster'],
    ['AV-120', 'Blusa ombro a ombro', 'Blusas', 'blusa', 'liso', ['Off-white', 'Rosa chá', 'Preto'], G.PGG, 69.9, null, false, '96% viscose 4% elastano'],
    ['AV-130', 'Calça pantalona alfaiataria', 'Calças', 'calcaWide', 'liso', ['Preto', 'Bege', 'Vinho'], G.PGG, 129.9, 114.9, true, '96% poliéster 4% elastano'],
    ['AV-140', 'Camisa de cetim', 'Camisas', 'camisa', 'liso', ['Off-white', 'Azul céu', 'Bordô'], G.PGG, 109.9, null, false, '100% poliéster'],
  ],
  'la-e-lume': [
    ['LL-201', 'Suéter tricô trançado', 'Malhas e Tricô', 'sueter', 'trancado', ['Off-white', 'Caramelo', 'Verde musgo'], G.U, 129.9, null, true, '70% acrílico 30% lã'],
    ['LL-205', 'Blusa gola alta canelada', 'Malhas e Tricô', 'golaAlta', 'canelado', ['Preto', 'Vinho', 'Cinza mescla', 'Off-white'], G.U, 79.9, null, true, '80% acrílico 20% poliamida'],
    ['LL-210', 'Cardigã longo com bolsos', 'Casacos e Jaquetas', 'cardiga', 'canelado', ['Bege', 'Marrom', 'Grafite'], G.U, 159.9, 139.9, true, '100% acrílico'],
    ['LL-215', 'Colete tricô trançado', 'Malhas e Tricô', 'colete', 'trancado', ['Off-white', 'Caramelo'], G.U, 89.9, null, false, '100% acrílico'],
    ['LL-220', 'Vestido tricô midi', 'Vestidos', 'vestidoManga', 'canelado', ['Caramelo', 'Preto', 'Vinho'], G.U, 169.9, null, false, '70% acrílico 30% lã'],
    ['LL-230', 'Suéter decote V', 'Malhas e Tricô', 'sueterV', 'canelado', ['Mostarda', 'Azul marinho', 'Off-white'], G.U, 99.9, null, false, '100% acrílico'],
  ],
  'canion-jeans': [
    ['CJ-300', 'Calça mom jeans', 'Calças', 'calca', 'jeans', ['Jeans claro', 'Jeans médio'], G.JEANS, 139.9, null, true, '99% algodão 1% elastano'],
    ['CJ-305', 'Calça skinny cintura alta', 'Calças', 'calcaSlim', 'jeans', ['Jeans escuro', 'Preto'], G.JEANS, 129.9, 119.9, false, '98% algodão 2% elastano'],
    ['CJ-310', 'Calça wide leg', 'Calças', 'calcaWide', 'jeans', ['Jeans claro', 'Jeans escuro'], G.JEANS, 149.9, null, true, '100% algodão'],
    ['CJ-320', 'Short jeans barra desfiada', 'Shorts e Bermudas', 'short', 'jeans', ['Jeans claro', 'Jeans médio'], G.JEANS, 79.9, null, false, '100% algodão'],
    ['CJ-330', 'Jaqueta jeans oversized', 'Casacos e Jaquetas', 'jaqueta', 'jeans', ['Jeans médio', 'Jeans escuro'], G.PGG, 179.9, null, false, '100% algodão'],
    ['CJ-340', 'Saia jeans midi', 'Saias', 'saia', 'jeans', ['Jeans médio'], G.JEANS, 109.9, null, false, '100% algodão'],
  ],
  'move-fit': [
    ['MF-401', 'Legging cintura alta', 'Moda Fitness', 'legging', 'liso', ['Preto', 'Verde musgo', 'Vinho', 'Azul marinho'], G.PPGG, 69.9, 59.9, true, '88% poliamida 12% elastano'],
    ['MF-402', 'Top nadador com bojo', 'Moda Fitness', 'top', 'liso', ['Preto', 'Verde musgo', 'Rosa'], G.PPGG, 49.9, null, false, '88% poliamida 12% elastano'],
    ['MF-405', 'Legging estampada', 'Moda Fitness', 'legging', 'estampa', ['Estampa tropical', 'Lilás'], G.PPGG, 79.9, null, false, '88% poliamida 12% elastano'],
    ['MF-410', 'Short fitness duplo', 'Moda Fitness', 'short', 'liso', ['Preto', 'Grafite'], G.PPGG, 54.9, null, false, '90% poliamida 10% elastano'],
    ['MF-420', 'Regata dry fit', 'Moda Fitness', 'regata', 'liso', ['Branco', 'Preto', 'Verde água'], G.PPGG, 39.9, null, false, '100% poliéster'],
    ['MF-430', 'Jaqueta corta-vento', 'Casacos e Jaquetas', 'jaqueta', 'liso', ['Preto', 'Azul royal'], G.PGG, 149.9, null, false, '100% poliamida'],
  ],
  'pinhal-malhas': [
    ['PM-501', 'Moletom canguru com capuz', 'Moletom', 'moletom', 'liso', ['Cinza mescla', 'Preto', 'Verde musgo', 'Off-white'], G.PGG, 119.9, null, true, '50% algodão 50% poliéster'],
    ['PM-505', 'Calça jogger moletom', 'Calças', 'calcaJogger', 'liso', ['Cinza mescla', 'Preto', 'Azul marinho'], G.PGG, 89.9, null, true, '50% algodão 50% poliéster'],
    ['PM-510', 'Moletom careca', 'Moletom', 'sueter', 'liso', ['Bege', 'Cinza mescla', 'Vinho'], G.PGG, 99.9, 84.9, false, '50% algodão 50% poliéster'],
    ['PM-520', 'Blusa manga longa básica', 'Blusas', 'sueter', 'canelado', ['Branco', 'Preto', 'Caramelo'], G.PGG, 49.9, null, false, '96% algodão 4% elastano'],
    ['PM-530', 'Conjunto moletom (blusão)', 'Moletom', 'moletom', 'liso', ['Lilás', 'Rosa chá'], G.PGG, 109.9, null, false, '50% algodão 50% poliéster'],
    ['PM-540', 'Bermuda moletom', 'Shorts e Bermudas', 'short', 'liso', ['Cinza mescla', 'Preto'], G.PGG, 59.9, null, false, '50% algodão 50% poliéster'],
  ],
  'nevoa-basic': [
    ['NB-601', 'Camiseta básica algodão penteado', 'Camisetas', 'camiseta', 'liso', ['Branco', 'Preto', 'Cinza mescla', 'Azul marinho', 'Off-white'], G.PPGG, 34.9, null, true, '100% algodão'],
    ['NB-605', 'Camiseta listrada', 'Camisetas', 'camiseta', 'listrado', ['Listrado marinho', 'Preto'], G.PPGG, 44.9, null, false, '100% algodão'],
    ['NB-610', 'Regata canelada', 'Blusas', 'regata', 'canelado', ['Branco', 'Preto', 'Caramelo'], G.PPGG, 29.9, null, false, '95% algodão 5% elastano'],
    ['NB-615', 'Camiseta oversized', 'Camisetas', 'camiseta', 'liso', ['Bege', 'Preto', 'Verde oliva'], G.PGG, 49.9, 42.9, false, '100% algodão'],
    ['NB-620', 'Body manga longa', 'Blusas', 'golaAlta', 'liso', ['Preto', 'Off-white'], G.PPGG, 54.9, null, false, '92% poliamida 8% elastano'],
    ['NB-630', 'Camiseta gola V', 'Camisetas', 'camisetaV', 'liso', ['Branco', 'Preto', 'Grafite'], G.PPGG, 36.9, null, false, '100% algodão'],
  ],
  'araucaria-kids': [
    ['AK-701', 'Moletom infantil com capuz', 'Infantil', 'moletom', 'liso', ['Amarelo', 'Azul céu', 'Coral'], G.KIDS, 69.9, null, true, '50% algodão 50% poliéster'],
    ['AK-705', 'Vestido infantil xadrez', 'Infantil', 'vestido', 'xadrez', ['Xadrez vermelho', 'Xadrez verde'], G.KIDS, 64.9, null, false, '100% algodão'],
    ['AK-710', 'Calça jogger infantil', 'Infantil', 'calcaJogger', 'liso', ['Azul marinho', 'Cinza mescla'], G.KIDS, 49.9, null, false, '50% algodão 50% poliéster'],
    ['AK-715', 'Camiseta infantil poá', 'Infantil', 'camiseta', 'poa', ['Coral', 'Azul céu', 'Amarelo'], G.KIDS, 29.9, null, false, '100% algodão'],
    ['AK-720', 'Jaqueta puffer infantil', 'Infantil', 'puffer', 'puffer', ['Laranja', 'Azul royal', 'Rosa'], G.KIDS, 119.9, 99.9, true, '100% poliamida'],
    ['AK-725', 'Legging infantil', 'Infantil', 'legging', 'liso', ['Rosa', 'Lilás', 'Preto'], G.KIDS, 29.9, null, false, '92% algodão 8% elastano'],
  ],
  'casa-bento': [
    ['CB-801', 'Blazer alfaiataria slim', 'Masculino', 'blazer', 'liso', ['Azul marinho', 'Grafite', 'Preto'], G.MASC, 289.9, null, true, '70% poliéster 30% viscose'],
    ['CB-805', 'Calça social slim', 'Masculino', 'calcaSlim', 'liso', ['Grafite', 'Azul marinho', 'Bege'], G.MASC, 139.9, null, false, '96% poliéster 4% elastano'],
    ['CB-810', 'Camisa social algodão egípcio', 'Masculino', 'camisa', 'liso', ['Branco', 'Azul céu'], G.MASC, 129.9, null, false, '100% algodão'],
    ['CB-815', 'Camisa xadrez flanela', 'Masculino', 'camisa', 'xadrez', ['Xadrez vermelho', 'Xadrez verde'], G.MASC, 119.9, 99.9, true, '100% algodão'],
    ['CB-820', 'Suéter gola V masculino', 'Masculino', 'sueterV', 'liso', ['Azul marinho', 'Grafite', 'Bordô'], G.MASC, 139.9, null, false, '100% acrílico'],
    ['CB-830', 'Calça chino', 'Masculino', 'calca', 'liso', ['Bege', 'Verde oliva', 'Azul marinho'], G.MASC, 129.9, null, false, '98% algodão 2% elastano'],
  ],
  'flor-do-vale': [
    ['FV-901', 'Vestido plus floral envelope', 'Plus Size', 'vestidoManga', 'floral', ['Floral azul', 'Floral vinho'], G.PLUS, 159.9, null, true, '100% viscose'],
    ['FV-905', 'Blusa plus com babado', 'Plus Size', 'blusa', 'liso', ['Off-white', 'Terracota', 'Preto'], G.PLUS, 89.9, null, false, '100% viscose'],
    ['FV-910', 'Calça plus wide', 'Plus Size', 'calcaWide', 'liso', ['Preto', 'Caramelo'], G.PLUS, 139.9, 124.9, false, '96% poliéster 4% elastano'],
    ['FV-915', 'Kimono floral', 'Plus Size', 'cardiga', 'floral', ['Floral rosa', 'Floral azul'], G.PLUS, 119.9, null, true, '100% viscose'],
    ['FV-920', 'Saia plus midi', 'Plus Size', 'saia', 'liso', ['Preto', 'Verde musgo'], G.PLUS, 99.9, null, false, '100% poliéster'],
    ['FV-925', 'Camisa plus de linho', 'Plus Size', 'camisa', 'liso', ['Areia', 'Branco'], G.PLUS, 129.9, null, false, '55% linho 45% viscose'],
  ],
  'gramado-co': [
    ['GC-001', 'Jaqueta couro sintético', 'Casacos e Jaquetas', 'jaqueta', 'liso', ['Preto', 'Caramelo', 'Chocolate'], G.PGG, 229.9, 199.9, true, '100% poliuretano'],
    ['GC-005', 'Casaco longo de lã', 'Casacos e Jaquetas', 'casaco', 'liso', ['Camel', 'Preto', 'Cinza mescla'], G.PGG, 389.9, null, true, '60% lã 40% poliéster'],
    ['GC-010', 'Jaqueta puffer matelassê', 'Casacos e Jaquetas', 'puffer', 'puffer', ['Preto', 'Off-white', 'Verde musgo'], G.PGG, 259.9, null, true, '100% poliamida'],
    ['GC-015', 'Colete puffer', 'Casacos e Jaquetas', 'colete', 'puffer', ['Preto', 'Caramelo'], G.PGG, 169.9, null, false, '100% poliamida'],
    ['GC-020', 'Trench coat clássico', 'Casacos e Jaquetas', 'casaco', 'liso', ['Bege', 'Preto'], G.PGG, 349.9, null, false, '65% poliéster 35% algodão'],
    ['GC-025', 'Blazer suede', 'Casacos e Jaquetas', 'blazer', 'liso', ['Caramelo', 'Chocolate'], G.PGG, 219.9, null, false, '100% poliéster'],
  ],
};


/* =====================================================================
   BLOCO 04 — LOJISTAS E AFILIADOS FICTÍCIOS
   ===================================================================== */
const LOJISTAS = [
  ['Boutique Demo', 'Curitiba', 'PR', 80000], ['Empório da Moda', 'Joinville', 'SC', 45000], ['Maria Bonita Modas', 'Londrina', 'PR', 24000],
  ['Estilo Sul', 'Pelotas', 'RS', 36000], ['Vitrine Fashion', 'Campinas', 'SP', 60000], ['Ponto Chic', 'Uberlândia', 'MG', 30000],
  ['Closet da Ju', 'Chapecó', 'SC', 18000], ['Armazém Fashion', 'Ribeirão Preto', 'SP', 54000], ['Bella Store', 'Goiânia', 'GO', 27000],
  ['Moda & Cia', 'Cascavel', 'PR', 21000], ['Fio de Ouro', 'Santa Maria', 'RS', 15000], ['Lojas Aurora', 'Blumenau', 'SC', 42000],
  ['Charme Feminino', 'Campo Grande', 'MS', 18000], ['Casa das Malhas', 'Passo Fundo', 'RS', 33000], ['Atelier Rosa', 'Sorocaba', 'SP', 24000],
  ['Kids & Teens', 'Florianópolis', 'SC', 21000], ['Elegance', 'Belo Horizonte', 'MG', 48000], ['Point da Moda', 'Cuiabá', 'MT', 15000],
  ['Look Certo', 'Maringá', 'PR', 27000], ['Ventura Modas', 'Novo Hamburgo', 'RS', 30000], ['Vila Fashion', 'Brasília', 'DF', 36000],
  ['Studio M', 'São José do Rio Preto', 'SP', 24000],
];
const LOJISTAS_PENDENTES = [['Nova Era Modas', 'Palmas', 'TO'], ['Raízes Store', 'Lages', 'SC'], ['Bossa Moda', 'Vitória', 'ES']];

const AFILIADOS = [
  ['João Excursões', 'JOAO10', 2, 'Guia de compras há 15 anos — rotas PR e SC'],
  ['Marta Turismo de Compras', 'MARTA', 2, 'Excursões semanais saindo de SP'],
  ['Rota Serra Compras', 'ROTASERRA', 1.5, 'Agência de excursões — MG e GO'],
  ['Paulo Guia', 'PAULOGUIA', 2, 'Guia independente — interior do RS'],
];

module.exports = { CORES, FORNECEDORES, PRODUTOS, LOJISTAS, LOJISTAS_PENDENTES, AFILIADOS };
