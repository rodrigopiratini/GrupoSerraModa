-- =====================================================================
-- GRUPO SERRA MODA — BASE DE DEMONSTRAÇÃO (gerado por gerador/gerar.js)
-- Marcas, lojistas e afiliados FICTÍCIOS. Para apagar: remover_demo.sql
-- =====================================================================
begin;
-- =====================================================================
-- GRUPO SERRA MODA — REMOVER A BASE DE DEMONSTRAÇÃO
-- Apaga marcas, lojistas, afiliados, pedidos, títulos e campanhas fictícios
-- (todos têm identificador começando com "de"). Não mexe em dados reais.
-- =====================================================================

-- BLOCO 01 — APAGAR

delete from serramoda.titulos  where fornecedor_id::text like 'de0%' or lojista_id::text like 'de3%'
   or lojista_id in (select id from serramoda.lojistas where cnpj = '90000000000199');
delete from serramoda.pedidos  where fornecedor_id::text like 'de0%' or lojista_id::text like 'de3%'
   or lojista_id in (select id from serramoda.lojistas where cnpj = '90000000000199');
delete from serramoda.pedido_grupos where not exists (select 1 from serramoda.pedidos p where p.grupo_id = pedido_grupos.id);
delete from serramoda.promocoes where id::text like 'de2%';
delete from serramoda.fornecedores where id::text like 'de0%';
delete from serramoda.lojistas where id::text like 'de3%' or cnpj = '90000000000199';
delete from serramoda.afiliados where id::text like 'de4%';



-- BLOCO 01 — AFILIADOS (ex-guias)
insert into serramoda.afiliados (id, nome, codigo, comissao_pct, whatsapp) values ('de47f8a4-812a-360c-a21c-9278b5771283', 'João Excursões', 'JOAO10', 2, '54991047514');
insert into serramoda.afiliados (id, nome, codigo, comissao_pct, whatsapp) values ('de442da1-f0df-aa93-5553-9dfcdc0165ff', 'Marta Turismo de Compras', 'MARTA', 2, '54991039595');
insert into serramoda.afiliados (id, nome, codigo, comissao_pct, whatsapp) values ('de487120-5d5b-3a9f-9fd2-4a4c41d26606', 'Rota Serra Compras', 'ROTASERRA', 1.5, '54991071271');
insert into serramoda.afiliados (id, nome, codigo, comissao_pct, whatsapp) values ('de46f863-9729-dc19-ea87-1cba57641db8', 'Paulo Guia', 'PAULOGUIA', 2, '54991071271');

-- BLOCO 02 — FORNECEDORES
insert into serramoda.fornecedores (id, nome_fantasia, razao_social, cnpj, localizacao, whatsapp, instagram, descricao, logo_url, capa_url, cor, plano, pedido_minimo_valor, pedido_minimo_pecas, comissao_pct, situacao)
  values ('de0b4807-e699-8d30-50b9-0f83f5fa4a0e', 'Ateliê Vinhedo', 'Vinhedo Confecções Ltda', '90000000000101', 'Bloco A • Loja 04', '54999000101', 'atelievinhedo', 'Moda feminina em tecido plano: vestidos fluidos, saias e alfaiataria leve. Peças pensadas na Serra, vendidas no Brasil inteiro.', 'demo/logos/atelie-vinhedo.png', 'demo/capas/atelie-vinhedo.jpg', '#6e1f33', 'premium', 400, 0, 3, 'ativo');
insert into serramoda.fornecedores (id, nome_fantasia, razao_social, cnpj, localizacao, whatsapp, instagram, descricao, logo_url, capa_url, cor, plano, pedido_minimo_valor, pedido_minimo_pecas, comissao_pct, situacao)
  values ('de096860-a3a2-da62-68c4-2795acd16019', 'Lã & Lume', 'Lume Malhas e Tricô Ltda', '90000000000102', 'Bloco A • Loja 12', '54999000102', 'laelume', 'Tricô e malharia retilínea direto da fábrica. Fios macios, tranças clássicas e cores de inverno.', 'demo/logos/la-e-lume.png', 'demo/capas/la-e-lume.jpg', '#a0674b', 'premium', 300, 0, 3, 'ativo');
insert into serramoda.fornecedores (id, nome_fantasia, razao_social, cnpj, localizacao, whatsapp, instagram, descricao, logo_url, capa_url, cor, plano, pedido_minimo_valor, pedido_minimo_pecas, comissao_pct, situacao)
  values ('de03627f-4ead-2167-dded-0aa91dc7e1bd', 'Cânion Jeans', 'Cânion Indústria Têxtil Ltda', '90000000000103', 'Bloco C • Loja 21', '54999000103', 'canionjeans', 'Jeanswear feminino e masculino com lavanderia própria. Modelagens que vestem bem.', 'demo/logos/canion-jeans.png', 'demo/capas/canion-jeans.jpg', '#2f4669', 'basico', 0, 10, 3, 'ativo');
insert into serramoda.fornecedores (id, nome_fantasia, razao_social, cnpj, localizacao, whatsapp, instagram, descricao, logo_url, capa_url, cor, plano, pedido_minimo_valor, pedido_minimo_pecas, comissao_pct, situacao)
  values ('de0d7445-c584-e44b-b9be-b9510b7bac32', 'Move Fit', 'Move Moda Fitness Ltda', '90000000000104', 'Bloco B • Loja 30', '54999000104', 'movefit', 'Moda fitness em suplex e poliamida com alta compressão. Do treino ao dia a dia.', 'demo/logos/move-fit.png', 'demo/capas/move-fit.jpg', '#1f8a70', 'basico', 250, 0, 3, 'ativo');
insert into serramoda.fornecedores (id, nome_fantasia, razao_social, cnpj, localizacao, whatsapp, instagram, descricao, logo_url, capa_url, cor, plano, pedido_minimo_valor, pedido_minimo_pecas, comissao_pct, situacao)
  values ('de0c2464-c369-c9c4-6c86-741dfa8e2c47', 'Pinhal Malhas', 'Pinhal Malharia Ltda', '90000000000105', 'Bloco B • Loja 08', '54999000105', 'pinhalmalhas', 'Moletons, jogger e malhas básicas de algodão. Volume, preço e reposição rápida.', 'demo/logos/pinhal-malhas.png', 'demo/capas/pinhal-malhas.jpg', '#55603a', 'basico', 0, 12, 3, 'ativo');
insert into serramoda.fornecedores (id, nome_fantasia, razao_social, cnpj, localizacao, whatsapp, instagram, descricao, logo_url, capa_url, cor, plano, pedido_minimo_valor, pedido_minimo_pecas, comissao_pct, situacao)
  values ('de056932-2624-ca0d-0290-62ea1897baa5', 'Névoa Basic', 'Névoa Confecções Ltda', '90000000000106', 'Bloco C • Loja 02', '54999000106', 'nevoabasic', 'Camisetas e básicos premium em algodão penteado. O essencial que gira todo mês.', 'demo/logos/nevoa-basic.png', 'demo/capas/nevoa-basic.jpg', '#43464b', 'basico', 200, 0, 3, 'ativo');
insert into serramoda.fornecedores (id, nome_fantasia, razao_social, cnpj, localizacao, whatsapp, instagram, descricao, logo_url, capa_url, cor, plano, pedido_minimo_valor, pedido_minimo_pecas, comissao_pct, situacao)
  values ('de0ef386-71fe-998a-4395-0ef7d69c82f5', 'Araucária Kids', 'Araucária Moda Infantil Ltda', '90000000000107', 'Bloco D • Loja 15', '54999000107', 'araucariakids', 'Moda infantil colorida e confortável, do 1 ao 12 anos.', 'demo/logos/araucaria-kids.png', 'demo/capas/araucaria-kids.jpg', '#e07a3f', 'premium', 250, 0, 3, 'ativo');
insert into serramoda.fornecedores (id, nome_fantasia, razao_social, cnpj, localizacao, whatsapp, instagram, descricao, logo_url, capa_url, cor, plano, pedido_minimo_valor, pedido_minimo_pecas, comissao_pct, situacao)
  values ('de0b0a64-f0f4-5717-b212-4c6085a0a134', 'Casa Bento', 'Bento Alfaiataria Masculina Ltda', '90000000000108', 'Bloco D • Loja 01', '54999000108', 'casabento', 'Alfaiataria e camisaria masculina. Blazers, calças sociais e camisas de algodão egípcio.', 'demo/logos/casa-bento.png', 'demo/capas/casa-bento.jpg', '#1f2d4a', 'basico', 500, 0, 3, 'ativo');
insert into serramoda.fornecedores (id, nome_fantasia, razao_social, cnpj, localizacao, whatsapp, instagram, descricao, logo_url, capa_url, cor, plano, pedido_minimo_valor, pedido_minimo_pecas, comissao_pct, situacao)
  values ('de0e8c34-5eea-2bd1-9784-899590eec799', 'Flor do Vale Plus', 'Flor do Vale Confecções Ltda', '90000000000109', 'Bloco A • Loja 19', '54999000109', 'flordovale', 'Moda plus size do 46 ao 56, com caimento e estampas exclusivas.', 'demo/logos/flor-do-vale.png', 'demo/capas/flor-do-vale.jpg', '#c2417a', 'basico', 300, 0, 3, 'ativo');
insert into serramoda.fornecedores (id, nome_fantasia, razao_social, cnpj, localizacao, whatsapp, instagram, descricao, logo_url, capa_url, cor, plano, pedido_minimo_valor, pedido_minimo_pecas, comissao_pct, situacao)
  values ('de01587d-db2c-e0c4-b5f7-bb41774398dc', 'Gramado & Co.', 'Gramado Agasalhos Ltda', '90000000000110', 'Bloco E • Loja 07', '54999000110', 'gramadoco', 'Casacos, jaquetas e puffers para o frio de verdade. Couro sintético, lã e nylon.', 'demo/logos/gramado-co.png', 'demo/capas/gramado-co.jpg', '#6b4226', 'premium', 600, 0, 3, 'ativo');

-- BLOCO 03 — PRODUTOS, FOTOS E VARIAÇÕES
insert into serramoda.produtos (id, fornecedor_id, categoria_id, referencia, nome, descricao, composicao, preco, preco_promocional, destaque, colecao, criado_em)
  values ('de12da06-e958-43d9-846e-9017f648c1ff', 'de0b4807-e699-8d30-50b9-0f83f5fa4a0e', (select id from serramoda.categorias where nome = 'Vestidos'), 'AV-101', 'Vestido midi floral com fenda', 'Vestido midi floral com fenda da Ateliê Vinhedo. Modelagem testada, acabamento de fábrica e reposição contínua.', '100% viscose', 149.9, null, true, 'Inverno 2027', now() - interval '0 days');
insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values ('de12da06-e958-43d9-846e-9017f648c1ff', 'demo/produtos/av-101-1.jpg', 'Floral vinho', 0);
insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values ('de12da06-e958-43d9-846e-9017f648c1ff', 'demo/produtos/av-101-2.jpg', 'Floral azul', 1);
insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values ('de12da06-e958-43d9-846e-9017f648c1ff', 'demo/produtos/av-101-3.jpg', 'Floral rosa', 2);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de12da06-e958-43d9-846e-9017f648c1ff', 'Floral vinho', 'P', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de12da06-e958-43d9-846e-9017f648c1ff', 'Floral vinho', 'M', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de12da06-e958-43d9-846e-9017f648c1ff', 'Floral vinho', 'G', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de12da06-e958-43d9-846e-9017f648c1ff', 'Floral vinho', 'GG', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de12da06-e958-43d9-846e-9017f648c1ff', 'Floral azul', 'P', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de12da06-e958-43d9-846e-9017f648c1ff', 'Floral azul', 'M', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de12da06-e958-43d9-846e-9017f648c1ff', 'Floral azul', 'G', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de12da06-e958-43d9-846e-9017f648c1ff', 'Floral azul', 'GG', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de12da06-e958-43d9-846e-9017f648c1ff', 'Floral rosa', 'P', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de12da06-e958-43d9-846e-9017f648c1ff', 'Floral rosa', 'M', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de12da06-e958-43d9-846e-9017f648c1ff', 'Floral rosa', 'G', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de12da06-e958-43d9-846e-9017f648c1ff', 'Floral rosa', 'GG', null);
insert into serramoda.produtos (id, fornecedor_id, categoria_id, referencia, nome, descricao, composicao, preco, preco_promocional, destaque, colecao, criado_em)
  values ('de14cdc4-6815-daf2-8b05-3f6a92d9bddb', 'de0b4807-e699-8d30-50b9-0f83f5fa4a0e', (select id from serramoda.categorias where nome = 'Vestidos'), 'AV-102', 'Vestido chemise de linho', 'Vestido chemise de linho da Ateliê Vinhedo. Modelagem testada, acabamento de fábrica e reposição contínua.', '55% linho 45% viscose', 169.9, null, false, 'Inverno 2027', now() - interval '37 days');
insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values ('de14cdc4-6815-daf2-8b05-3f6a92d9bddb', 'demo/produtos/av-102-1.jpg', 'Areia', 0);
insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values ('de14cdc4-6815-daf2-8b05-3f6a92d9bddb', 'demo/produtos/av-102-2.jpg', 'Verde oliva', 1);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de14cdc4-6815-daf2-8b05-3f6a92d9bddb', 'Areia', 'P', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de14cdc4-6815-daf2-8b05-3f6a92d9bddb', 'Areia', 'M', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de14cdc4-6815-daf2-8b05-3f6a92d9bddb', 'Areia', 'G', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de14cdc4-6815-daf2-8b05-3f6a92d9bddb', 'Areia', 'GG', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de14cdc4-6815-daf2-8b05-3f6a92d9bddb', 'Verde oliva', 'P', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de14cdc4-6815-daf2-8b05-3f6a92d9bddb', 'Verde oliva', 'M', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de14cdc4-6815-daf2-8b05-3f6a92d9bddb', 'Verde oliva', 'G', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de14cdc4-6815-daf2-8b05-3f6a92d9bddb', 'Verde oliva', 'GG', null);
insert into serramoda.produtos (id, fornecedor_id, categoria_id, referencia, nome, descricao, composicao, preco, preco_promocional, destaque, colecao, criado_em)
  values ('de1842db-ad4d-48b5-98ae-9a621788bab7', 'de0b4807-e699-8d30-50b9-0f83f5fa4a0e', (select id from serramoda.categorias where nome = 'Saias'), 'AV-110', 'Saia midi plissada', 'Saia midi plissada da Ateliê Vinhedo. Modelagem testada, acabamento de fábrica e reposição contínua.', '100% poliéster', 99.9, 89.9, false, 'Inverno 2027', now() - interval '74 days');
insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values ('de1842db-ad4d-48b5-98ae-9a621788bab7', 'demo/produtos/av-110-1.jpg', 'Preto', 0);
insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values ('de1842db-ad4d-48b5-98ae-9a621788bab7', 'demo/produtos/av-110-2.jpg', 'Caramelo', 1);
insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values ('de1842db-ad4d-48b5-98ae-9a621788bab7', 'demo/produtos/av-110-3.jpg', 'Vinho', 2);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1842db-ad4d-48b5-98ae-9a621788bab7', 'Preto', 'P', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1842db-ad4d-48b5-98ae-9a621788bab7', 'Preto', 'M', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1842db-ad4d-48b5-98ae-9a621788bab7', 'Preto', 'G', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1842db-ad4d-48b5-98ae-9a621788bab7', 'Preto', 'GG', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1842db-ad4d-48b5-98ae-9a621788bab7', 'Caramelo', 'P', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1842db-ad4d-48b5-98ae-9a621788bab7', 'Caramelo', 'M', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1842db-ad4d-48b5-98ae-9a621788bab7', 'Caramelo', 'G', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1842db-ad4d-48b5-98ae-9a621788bab7', 'Caramelo', 'GG', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1842db-ad4d-48b5-98ae-9a621788bab7', 'Vinho', 'P', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1842db-ad4d-48b5-98ae-9a621788bab7', 'Vinho', 'M', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1842db-ad4d-48b5-98ae-9a621788bab7', 'Vinho', 'G', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1842db-ad4d-48b5-98ae-9a621788bab7', 'Vinho', 'GG', null);
insert into serramoda.produtos (id, fornecedor_id, categoria_id, referencia, nome, descricao, composicao, preco, preco_promocional, destaque, colecao, criado_em)
  values ('de12bf39-c62d-c8e1-7826-51f21532e879', 'de0b4807-e699-8d30-50b9-0f83f5fa4a0e', (select id from serramoda.categorias where nome = 'Blusas'), 'AV-120', 'Blusa ombro a ombro', 'Blusa ombro a ombro da Ateliê Vinhedo. Modelagem testada, acabamento de fábrica e reposição contínua.', '96% viscose 4% elastano', 69.9, null, false, 'Inverno 2027', now() - interval '111 days');
insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values ('de12bf39-c62d-c8e1-7826-51f21532e879', 'demo/produtos/av-120-1.jpg', 'Off-white', 0);
insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values ('de12bf39-c62d-c8e1-7826-51f21532e879', 'demo/produtos/av-120-2.jpg', 'Rosa chá', 1);
insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values ('de12bf39-c62d-c8e1-7826-51f21532e879', 'demo/produtos/av-120-3.jpg', 'Preto', 2);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de12bf39-c62d-c8e1-7826-51f21532e879', 'Off-white', 'P', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de12bf39-c62d-c8e1-7826-51f21532e879', 'Off-white', 'M', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de12bf39-c62d-c8e1-7826-51f21532e879', 'Off-white', 'G', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de12bf39-c62d-c8e1-7826-51f21532e879', 'Off-white', 'GG', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de12bf39-c62d-c8e1-7826-51f21532e879', 'Rosa chá', 'P', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de12bf39-c62d-c8e1-7826-51f21532e879', 'Rosa chá', 'M', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de12bf39-c62d-c8e1-7826-51f21532e879', 'Rosa chá', 'G', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de12bf39-c62d-c8e1-7826-51f21532e879', 'Rosa chá', 'GG', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de12bf39-c62d-c8e1-7826-51f21532e879', 'Preto', 'P', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de12bf39-c62d-c8e1-7826-51f21532e879', 'Preto', 'M', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de12bf39-c62d-c8e1-7826-51f21532e879', 'Preto', 'G', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de12bf39-c62d-c8e1-7826-51f21532e879', 'Preto', 'GG', null);
insert into serramoda.produtos (id, fornecedor_id, categoria_id, referencia, nome, descricao, composicao, preco, preco_promocional, destaque, colecao, criado_em)
  values ('de1dc425-ae44-7768-ced5-1934d1a20e09', 'de0b4807-e699-8d30-50b9-0f83f5fa4a0e', (select id from serramoda.categorias where nome = 'Calças'), 'AV-130', 'Calça pantalona alfaiataria', 'Calça pantalona alfaiataria da Ateliê Vinhedo. Modelagem testada, acabamento de fábrica e reposição contínua.', '96% poliéster 4% elastano', 129.9, 114.9, true, 'Inverno 2027', now() - interval '28 days');
insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values ('de1dc425-ae44-7768-ced5-1934d1a20e09', 'demo/produtos/av-130-1.jpg', 'Preto', 0);
insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values ('de1dc425-ae44-7768-ced5-1934d1a20e09', 'demo/produtos/av-130-2.jpg', 'Bege', 1);
insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values ('de1dc425-ae44-7768-ced5-1934d1a20e09', 'demo/produtos/av-130-3.jpg', 'Vinho', 2);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1dc425-ae44-7768-ced5-1934d1a20e09', 'Preto', 'P', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1dc425-ae44-7768-ced5-1934d1a20e09', 'Preto', 'M', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1dc425-ae44-7768-ced5-1934d1a20e09', 'Preto', 'G', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1dc425-ae44-7768-ced5-1934d1a20e09', 'Preto', 'GG', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1dc425-ae44-7768-ced5-1934d1a20e09', 'Bege', 'P', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1dc425-ae44-7768-ced5-1934d1a20e09', 'Bege', 'M', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1dc425-ae44-7768-ced5-1934d1a20e09', 'Bege', 'G', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1dc425-ae44-7768-ced5-1934d1a20e09', 'Bege', 'GG', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1dc425-ae44-7768-ced5-1934d1a20e09', 'Vinho', 'P', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1dc425-ae44-7768-ced5-1934d1a20e09', 'Vinho', 'M', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1dc425-ae44-7768-ced5-1934d1a20e09', 'Vinho', 'G', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1dc425-ae44-7768-ced5-1934d1a20e09', 'Vinho', 'GG', null);
insert into serramoda.produtos (id, fornecedor_id, categoria_id, referencia, nome, descricao, composicao, preco, preco_promocional, destaque, colecao, criado_em)
  values ('de1653d8-33ab-8492-0a20-95cb7a4588bd', 'de0b4807-e699-8d30-50b9-0f83f5fa4a0e', (select id from serramoda.categorias where nome = 'Camisas'), 'AV-140', 'Camisa de cetim', 'Camisa de cetim da Ateliê Vinhedo. Modelagem testada, acabamento de fábrica e reposição contínua.', '100% poliéster', 109.9, null, false, 'Inverno 2027', now() - interval '65 days');
insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values ('de1653d8-33ab-8492-0a20-95cb7a4588bd', 'demo/produtos/av-140-1.jpg', 'Off-white', 0);
insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values ('de1653d8-33ab-8492-0a20-95cb7a4588bd', 'demo/produtos/av-140-2.jpg', 'Azul céu', 1);
insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values ('de1653d8-33ab-8492-0a20-95cb7a4588bd', 'demo/produtos/av-140-3.jpg', 'Bordô', 2);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1653d8-33ab-8492-0a20-95cb7a4588bd', 'Off-white', 'P', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1653d8-33ab-8492-0a20-95cb7a4588bd', 'Off-white', 'M', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1653d8-33ab-8492-0a20-95cb7a4588bd', 'Off-white', 'G', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1653d8-33ab-8492-0a20-95cb7a4588bd', 'Off-white', 'GG', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1653d8-33ab-8492-0a20-95cb7a4588bd', 'Azul céu', 'P', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1653d8-33ab-8492-0a20-95cb7a4588bd', 'Azul céu', 'M', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1653d8-33ab-8492-0a20-95cb7a4588bd', 'Azul céu', 'G', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1653d8-33ab-8492-0a20-95cb7a4588bd', 'Azul céu', 'GG', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1653d8-33ab-8492-0a20-95cb7a4588bd', 'Bordô', 'P', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1653d8-33ab-8492-0a20-95cb7a4588bd', 'Bordô', 'M', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1653d8-33ab-8492-0a20-95cb7a4588bd', 'Bordô', 'G', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1653d8-33ab-8492-0a20-95cb7a4588bd', 'Bordô', 'GG', null);
insert into serramoda.produtos (id, fornecedor_id, categoria_id, referencia, nome, descricao, composicao, preco, preco_promocional, destaque, colecao, criado_em)
  values ('de13c10a-891b-305e-56b1-9e8dc5a8b7db', 'de096860-a3a2-da62-68c4-2795acd16019', (select id from serramoda.categorias where nome = 'Malhas e Tricô'), 'LL-201', 'Suéter tricô trançado', 'Suéter tricô trançado da Lã & Lume. Modelagem testada, acabamento de fábrica e reposição contínua.', '70% acrílico 30% lã', 129.9, null, true, 'Inverno 2027', now() - interval '102 days');
insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values ('de13c10a-891b-305e-56b1-9e8dc5a8b7db', 'demo/produtos/ll-201-1.jpg', 'Off-white', 0);
insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values ('de13c10a-891b-305e-56b1-9e8dc5a8b7db', 'demo/produtos/ll-201-2.jpg', 'Caramelo', 1);
insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values ('de13c10a-891b-305e-56b1-9e8dc5a8b7db', 'demo/produtos/ll-201-3.jpg', 'Verde musgo', 2);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de13c10a-891b-305e-56b1-9e8dc5a8b7db', 'Off-white', 'U', 26);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de13c10a-891b-305e-56b1-9e8dc5a8b7db', 'Caramelo', 'U', 39);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de13c10a-891b-305e-56b1-9e8dc5a8b7db', 'Verde musgo', 'U', 52);
insert into serramoda.produtos (id, fornecedor_id, categoria_id, referencia, nome, descricao, composicao, preco, preco_promocional, destaque, colecao, criado_em)
  values ('de1cafd0-e2c1-a1d1-2749-b1484f24f5d4', 'de096860-a3a2-da62-68c4-2795acd16019', (select id from serramoda.categorias where nome = 'Malhas e Tricô'), 'LL-205', 'Blusa gola alta canelada', 'Blusa gola alta canelada da Lã & Lume. Modelagem testada, acabamento de fábrica e reposição contínua.', '80% acrílico 20% poliamida', 79.9, null, true, 'Inverno 2027', now() - interval '19 days');
insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values ('de1cafd0-e2c1-a1d1-2749-b1484f24f5d4', 'demo/produtos/ll-205-1.jpg', 'Preto', 0);
insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values ('de1cafd0-e2c1-a1d1-2749-b1484f24f5d4', 'demo/produtos/ll-205-2.jpg', 'Vinho', 1);
insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values ('de1cafd0-e2c1-a1d1-2749-b1484f24f5d4', 'demo/produtos/ll-205-3.jpg', 'Cinza mescla', 2);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1cafd0-e2c1-a1d1-2749-b1484f24f5d4', 'Preto', 'U', 29);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1cafd0-e2c1-a1d1-2749-b1484f24f5d4', 'Vinho', 'U', 42);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1cafd0-e2c1-a1d1-2749-b1484f24f5d4', 'Cinza mescla', 'U', 0);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1cafd0-e2c1-a1d1-2749-b1484f24f5d4', 'Off-white', 'U', 18);
insert into serramoda.produtos (id, fornecedor_id, categoria_id, referencia, nome, descricao, composicao, preco, preco_promocional, destaque, colecao, criado_em)
  values ('de11014c-2fef-9cfd-2a04-abed736369ea', 'de096860-a3a2-da62-68c4-2795acd16019', (select id from serramoda.categorias where nome = 'Casacos e Jaquetas'), 'LL-210', 'Cardigã longo com bolsos', 'Cardigã longo com bolsos da Lã & Lume. Modelagem testada, acabamento de fábrica e reposição contínua.', '100% acrílico', 159.9, 139.9, true, 'Inverno 2027', now() - interval '56 days');
insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values ('de11014c-2fef-9cfd-2a04-abed736369ea', 'demo/produtos/ll-210-1.jpg', 'Bege', 0);
insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values ('de11014c-2fef-9cfd-2a04-abed736369ea', 'demo/produtos/ll-210-2.jpg', 'Marrom', 1);
insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values ('de11014c-2fef-9cfd-2a04-abed736369ea', 'demo/produtos/ll-210-3.jpg', 'Grafite', 2);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de11014c-2fef-9cfd-2a04-abed736369ea', 'Bege', 'U', 32);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de11014c-2fef-9cfd-2a04-abed736369ea', 'Marrom', 'U', 0);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de11014c-2fef-9cfd-2a04-abed736369ea', 'Grafite', 'U', 8);
insert into serramoda.produtos (id, fornecedor_id, categoria_id, referencia, nome, descricao, composicao, preco, preco_promocional, destaque, colecao, criado_em)
  values ('de1bfc2c-f32d-1805-0d1b-c8d80a3d7ae2', 'de096860-a3a2-da62-68c4-2795acd16019', (select id from serramoda.categorias where nome = 'Malhas e Tricô'), 'LL-215', 'Colete tricô trançado', 'Colete tricô trançado da Lã & Lume. Modelagem testada, acabamento de fábrica e reposição contínua.', '100% acrílico', 89.9, null, false, 'Inverno 2027', now() - interval '93 days');
insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values ('de1bfc2c-f32d-1805-0d1b-c8d80a3d7ae2', 'demo/produtos/ll-215-1.jpg', 'Off-white', 0);
insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values ('de1bfc2c-f32d-1805-0d1b-c8d80a3d7ae2', 'demo/produtos/ll-215-2.jpg', 'Caramelo', 1);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1bfc2c-f32d-1805-0d1b-c8d80a3d7ae2', 'Off-white', 'U', 0);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1bfc2c-f32d-1805-0d1b-c8d80a3d7ae2', 'Caramelo', 'U', 48);
insert into serramoda.produtos (id, fornecedor_id, categoria_id, referencia, nome, descricao, composicao, preco, preco_promocional, destaque, colecao, criado_em)
  values ('de171256-6b19-8767-7a84-a95ceb7f1671', 'de096860-a3a2-da62-68c4-2795acd16019', (select id from serramoda.categorias where nome = 'Vestidos'), 'LL-220', 'Vestido tricô midi', 'Vestido tricô midi da Lã & Lume. Modelagem testada, acabamento de fábrica e reposição contínua.', '70% acrílico 30% lã', 169.9, null, false, 'Inverno 2027', now() - interval '10 days');
insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values ('de171256-6b19-8767-7a84-a95ceb7f1671', 'demo/produtos/ll-220-1.jpg', 'Caramelo', 0);
insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values ('de171256-6b19-8767-7a84-a95ceb7f1671', 'demo/produtos/ll-220-2.jpg', 'Preto', 1);
insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values ('de171256-6b19-8767-7a84-a95ceb7f1671', 'demo/produtos/ll-220-3.jpg', 'Vinho', 2);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de171256-6b19-8767-7a84-a95ceb7f1671', 'Caramelo', 'U', 38);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de171256-6b19-8767-7a84-a95ceb7f1671', 'Preto', 'U', 51);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de171256-6b19-8767-7a84-a95ceb7f1671', 'Vinho', 'U', 14);
insert into serramoda.produtos (id, fornecedor_id, categoria_id, referencia, nome, descricao, composicao, preco, preco_promocional, destaque, colecao, criado_em)
  values ('de123e2c-6392-8d0e-4439-e552f37731a6', 'de096860-a3a2-da62-68c4-2795acd16019', (select id from serramoda.categorias where nome = 'Malhas e Tricô'), 'LL-230', 'Suéter decote V', 'Suéter decote V da Lã & Lume. Modelagem testada, acabamento de fábrica e reposição contínua.', '100% acrílico', 99.9, null, false, 'Inverno 2027', now() - interval '47 days');
insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values ('de123e2c-6392-8d0e-4439-e552f37731a6', 'demo/produtos/ll-230-1.jpg', 'Mostarda', 0);
insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values ('de123e2c-6392-8d0e-4439-e552f37731a6', 'demo/produtos/ll-230-2.jpg', 'Azul marinho', 1);
insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values ('de123e2c-6392-8d0e-4439-e552f37731a6', 'demo/produtos/ll-230-3.jpg', 'Off-white', 2);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de123e2c-6392-8d0e-4439-e552f37731a6', 'Mostarda', 'U', 41);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de123e2c-6392-8d0e-4439-e552f37731a6', 'Azul marinho', 'U', 54);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de123e2c-6392-8d0e-4439-e552f37731a6', 'Off-white', 'U', 17);
insert into serramoda.produtos (id, fornecedor_id, categoria_id, referencia, nome, descricao, composicao, preco, preco_promocional, destaque, colecao, criado_em)
  values ('de159e00-cb3b-78b9-40eb-27553caa778f', 'de03627f-4ead-2167-dded-0aa91dc7e1bd', (select id from serramoda.categorias where nome = 'Calças'), 'CJ-300', 'Calça mom jeans', 'Calça mom jeans da Cânion Jeans. Modelagem testada, acabamento de fábrica e reposição contínua.', '99% algodão 1% elastano', 139.9, null, true, 'Inverno 2027', now() - interval '84 days');
insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values ('de159e00-cb3b-78b9-40eb-27553caa778f', 'demo/produtos/cj-300-1.jpg', 'Jeans claro', 0);
insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values ('de159e00-cb3b-78b9-40eb-27553caa778f', 'demo/produtos/cj-300-2.jpg', 'Jeans médio', 1);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de159e00-cb3b-78b9-40eb-27553caa778f', 'Jeans claro', '36', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de159e00-cb3b-78b9-40eb-27553caa778f', 'Jeans claro', '38', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de159e00-cb3b-78b9-40eb-27553caa778f', 'Jeans claro', '40', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de159e00-cb3b-78b9-40eb-27553caa778f', 'Jeans claro', '42', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de159e00-cb3b-78b9-40eb-27553caa778f', 'Jeans claro', '44', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de159e00-cb3b-78b9-40eb-27553caa778f', 'Jeans claro', '46', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de159e00-cb3b-78b9-40eb-27553caa778f', 'Jeans médio', '36', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de159e00-cb3b-78b9-40eb-27553caa778f', 'Jeans médio', '38', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de159e00-cb3b-78b9-40eb-27553caa778f', 'Jeans médio', '40', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de159e00-cb3b-78b9-40eb-27553caa778f', 'Jeans médio', '42', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de159e00-cb3b-78b9-40eb-27553caa778f', 'Jeans médio', '44', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de159e00-cb3b-78b9-40eb-27553caa778f', 'Jeans médio', '46', null);
insert into serramoda.produtos (id, fornecedor_id, categoria_id, referencia, nome, descricao, composicao, preco, preco_promocional, destaque, colecao, criado_em)
  values ('de12101b-9ba3-ad2a-87b3-b9a0d4723623', 'de03627f-4ead-2167-dded-0aa91dc7e1bd', (select id from serramoda.categorias where nome = 'Calças'), 'CJ-305', 'Calça skinny cintura alta', 'Calça skinny cintura alta da Cânion Jeans. Modelagem testada, acabamento de fábrica e reposição contínua.', '98% algodão 2% elastano', 129.9, 119.9, false, 'Inverno 2027', now() - interval '1 days');
insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values ('de12101b-9ba3-ad2a-87b3-b9a0d4723623', 'demo/produtos/cj-305-1.jpg', 'Jeans escuro', 0);
insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values ('de12101b-9ba3-ad2a-87b3-b9a0d4723623', 'demo/produtos/cj-305-2.jpg', 'Preto', 1);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de12101b-9ba3-ad2a-87b3-b9a0d4723623', 'Jeans escuro', '36', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de12101b-9ba3-ad2a-87b3-b9a0d4723623', 'Jeans escuro', '38', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de12101b-9ba3-ad2a-87b3-b9a0d4723623', 'Jeans escuro', '40', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de12101b-9ba3-ad2a-87b3-b9a0d4723623', 'Jeans escuro', '42', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de12101b-9ba3-ad2a-87b3-b9a0d4723623', 'Jeans escuro', '44', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de12101b-9ba3-ad2a-87b3-b9a0d4723623', 'Jeans escuro', '46', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de12101b-9ba3-ad2a-87b3-b9a0d4723623', 'Preto', '36', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de12101b-9ba3-ad2a-87b3-b9a0d4723623', 'Preto', '38', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de12101b-9ba3-ad2a-87b3-b9a0d4723623', 'Preto', '40', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de12101b-9ba3-ad2a-87b3-b9a0d4723623', 'Preto', '42', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de12101b-9ba3-ad2a-87b3-b9a0d4723623', 'Preto', '44', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de12101b-9ba3-ad2a-87b3-b9a0d4723623', 'Preto', '46', null);
insert into serramoda.produtos (id, fornecedor_id, categoria_id, referencia, nome, descricao, composicao, preco, preco_promocional, destaque, colecao, criado_em)
  values ('de15833d-7ee9-8012-48a4-05f2dfbac402', 'de03627f-4ead-2167-dded-0aa91dc7e1bd', (select id from serramoda.categorias where nome = 'Calças'), 'CJ-310', 'Calça wide leg', 'Calça wide leg da Cânion Jeans. Modelagem testada, acabamento de fábrica e reposição contínua.', '100% algodão', 149.9, null, true, 'Inverno 2027', now() - interval '38 days');
insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values ('de15833d-7ee9-8012-48a4-05f2dfbac402', 'demo/produtos/cj-310-1.jpg', 'Jeans claro', 0);
insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values ('de15833d-7ee9-8012-48a4-05f2dfbac402', 'demo/produtos/cj-310-2.jpg', 'Jeans escuro', 1);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de15833d-7ee9-8012-48a4-05f2dfbac402', 'Jeans claro', '36', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de15833d-7ee9-8012-48a4-05f2dfbac402', 'Jeans claro', '38', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de15833d-7ee9-8012-48a4-05f2dfbac402', 'Jeans claro', '40', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de15833d-7ee9-8012-48a4-05f2dfbac402', 'Jeans claro', '42', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de15833d-7ee9-8012-48a4-05f2dfbac402', 'Jeans claro', '44', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de15833d-7ee9-8012-48a4-05f2dfbac402', 'Jeans claro', '46', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de15833d-7ee9-8012-48a4-05f2dfbac402', 'Jeans escuro', '36', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de15833d-7ee9-8012-48a4-05f2dfbac402', 'Jeans escuro', '38', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de15833d-7ee9-8012-48a4-05f2dfbac402', 'Jeans escuro', '40', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de15833d-7ee9-8012-48a4-05f2dfbac402', 'Jeans escuro', '42', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de15833d-7ee9-8012-48a4-05f2dfbac402', 'Jeans escuro', '44', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de15833d-7ee9-8012-48a4-05f2dfbac402', 'Jeans escuro', '46', null);
insert into serramoda.produtos (id, fornecedor_id, categoria_id, referencia, nome, descricao, composicao, preco, preco_promocional, destaque, colecao, criado_em)
  values ('de197c4e-7344-ec1d-6531-6a4d829538d9', 'de03627f-4ead-2167-dded-0aa91dc7e1bd', (select id from serramoda.categorias where nome = 'Shorts e Bermudas'), 'CJ-320', 'Short jeans barra desfiada', 'Short jeans barra desfiada da Cânion Jeans. Modelagem testada, acabamento de fábrica e reposição contínua.', '100% algodão', 79.9, null, false, 'Inverno 2027', now() - interval '75 days');
insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values ('de197c4e-7344-ec1d-6531-6a4d829538d9', 'demo/produtos/cj-320-1.jpg', 'Jeans claro', 0);
insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values ('de197c4e-7344-ec1d-6531-6a4d829538d9', 'demo/produtos/cj-320-2.jpg', 'Jeans médio', 1);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de197c4e-7344-ec1d-6531-6a4d829538d9', 'Jeans claro', '36', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de197c4e-7344-ec1d-6531-6a4d829538d9', 'Jeans claro', '38', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de197c4e-7344-ec1d-6531-6a4d829538d9', 'Jeans claro', '40', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de197c4e-7344-ec1d-6531-6a4d829538d9', 'Jeans claro', '42', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de197c4e-7344-ec1d-6531-6a4d829538d9', 'Jeans claro', '44', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de197c4e-7344-ec1d-6531-6a4d829538d9', 'Jeans claro', '46', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de197c4e-7344-ec1d-6531-6a4d829538d9', 'Jeans médio', '36', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de197c4e-7344-ec1d-6531-6a4d829538d9', 'Jeans médio', '38', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de197c4e-7344-ec1d-6531-6a4d829538d9', 'Jeans médio', '40', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de197c4e-7344-ec1d-6531-6a4d829538d9', 'Jeans médio', '42', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de197c4e-7344-ec1d-6531-6a4d829538d9', 'Jeans médio', '44', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de197c4e-7344-ec1d-6531-6a4d829538d9', 'Jeans médio', '46', null);
insert into serramoda.produtos (id, fornecedor_id, categoria_id, referencia, nome, descricao, composicao, preco, preco_promocional, destaque, colecao, criado_em)
  values ('de10f1fa-f407-b7e5-5951-1b4b57fcdd04', 'de03627f-4ead-2167-dded-0aa91dc7e1bd', (select id from serramoda.categorias where nome = 'Casacos e Jaquetas'), 'CJ-330', 'Jaqueta jeans oversized', 'Jaqueta jeans oversized da Cânion Jeans. Modelagem testada, acabamento de fábrica e reposição contínua.', '100% algodão', 179.9, null, false, 'Inverno 2027', now() - interval '112 days');
insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values ('de10f1fa-f407-b7e5-5951-1b4b57fcdd04', 'demo/produtos/cj-330-1.jpg', 'Jeans médio', 0);
insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values ('de10f1fa-f407-b7e5-5951-1b4b57fcdd04', 'demo/produtos/cj-330-2.jpg', 'Jeans escuro', 1);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de10f1fa-f407-b7e5-5951-1b4b57fcdd04', 'Jeans médio', 'P', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de10f1fa-f407-b7e5-5951-1b4b57fcdd04', 'Jeans médio', 'M', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de10f1fa-f407-b7e5-5951-1b4b57fcdd04', 'Jeans médio', 'G', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de10f1fa-f407-b7e5-5951-1b4b57fcdd04', 'Jeans médio', 'GG', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de10f1fa-f407-b7e5-5951-1b4b57fcdd04', 'Jeans escuro', 'P', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de10f1fa-f407-b7e5-5951-1b4b57fcdd04', 'Jeans escuro', 'M', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de10f1fa-f407-b7e5-5951-1b4b57fcdd04', 'Jeans escuro', 'G', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de10f1fa-f407-b7e5-5951-1b4b57fcdd04', 'Jeans escuro', 'GG', null);
insert into serramoda.produtos (id, fornecedor_id, categoria_id, referencia, nome, descricao, composicao, preco, preco_promocional, destaque, colecao, criado_em)
  values ('de18970d-887d-3af3-6c9d-cdc6a26fc6d8', 'de03627f-4ead-2167-dded-0aa91dc7e1bd', (select id from serramoda.categorias where nome = 'Saias'), 'CJ-340', 'Saia jeans midi', 'Saia jeans midi da Cânion Jeans. Modelagem testada, acabamento de fábrica e reposição contínua.', '100% algodão', 109.9, null, false, 'Inverno 2027', now() - interval '29 days');
insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values ('de18970d-887d-3af3-6c9d-cdc6a26fc6d8', 'demo/produtos/cj-340-1.jpg', 'Jeans médio', 0);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de18970d-887d-3af3-6c9d-cdc6a26fc6d8', 'Jeans médio', '36', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de18970d-887d-3af3-6c9d-cdc6a26fc6d8', 'Jeans médio', '38', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de18970d-887d-3af3-6c9d-cdc6a26fc6d8', 'Jeans médio', '40', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de18970d-887d-3af3-6c9d-cdc6a26fc6d8', 'Jeans médio', '42', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de18970d-887d-3af3-6c9d-cdc6a26fc6d8', 'Jeans médio', '44', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de18970d-887d-3af3-6c9d-cdc6a26fc6d8', 'Jeans médio', '46', null);
insert into serramoda.produtos (id, fornecedor_id, categoria_id, referencia, nome, descricao, composicao, preco, preco_promocional, destaque, colecao, criado_em)
  values ('de1c7ca4-2cf8-c21c-dc5e-091747dc6192', 'de0d7445-c584-e44b-b9be-b9510b7bac32', (select id from serramoda.categorias where nome = 'Moda Fitness'), 'MF-401', 'Legging cintura alta', 'Legging cintura alta da Move Fit. Modelagem testada, acabamento de fábrica e reposição contínua.', '88% poliamida 12% elastano', 69.9, 59.9, true, 'Inverno 2027', now() - interval '66 days');
insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values ('de1c7ca4-2cf8-c21c-dc5e-091747dc6192', 'demo/produtos/mf-401-1.jpg', 'Preto', 0);
insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values ('de1c7ca4-2cf8-c21c-dc5e-091747dc6192', 'demo/produtos/mf-401-2.jpg', 'Verde musgo', 1);
insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values ('de1c7ca4-2cf8-c21c-dc5e-091747dc6192', 'demo/produtos/mf-401-3.jpg', 'Vinho', 2);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1c7ca4-2cf8-c21c-dc5e-091747dc6192', 'Preto', 'PP', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1c7ca4-2cf8-c21c-dc5e-091747dc6192', 'Preto', 'P', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1c7ca4-2cf8-c21c-dc5e-091747dc6192', 'Preto', 'M', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1c7ca4-2cf8-c21c-dc5e-091747dc6192', 'Preto', 'G', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1c7ca4-2cf8-c21c-dc5e-091747dc6192', 'Preto', 'GG', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1c7ca4-2cf8-c21c-dc5e-091747dc6192', 'Verde musgo', 'PP', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1c7ca4-2cf8-c21c-dc5e-091747dc6192', 'Verde musgo', 'P', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1c7ca4-2cf8-c21c-dc5e-091747dc6192', 'Verde musgo', 'M', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1c7ca4-2cf8-c21c-dc5e-091747dc6192', 'Verde musgo', 'G', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1c7ca4-2cf8-c21c-dc5e-091747dc6192', 'Verde musgo', 'GG', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1c7ca4-2cf8-c21c-dc5e-091747dc6192', 'Vinho', 'PP', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1c7ca4-2cf8-c21c-dc5e-091747dc6192', 'Vinho', 'P', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1c7ca4-2cf8-c21c-dc5e-091747dc6192', 'Vinho', 'M', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1c7ca4-2cf8-c21c-dc5e-091747dc6192', 'Vinho', 'G', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1c7ca4-2cf8-c21c-dc5e-091747dc6192', 'Vinho', 'GG', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1c7ca4-2cf8-c21c-dc5e-091747dc6192', 'Azul marinho', 'PP', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1c7ca4-2cf8-c21c-dc5e-091747dc6192', 'Azul marinho', 'P', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1c7ca4-2cf8-c21c-dc5e-091747dc6192', 'Azul marinho', 'M', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1c7ca4-2cf8-c21c-dc5e-091747dc6192', 'Azul marinho', 'G', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1c7ca4-2cf8-c21c-dc5e-091747dc6192', 'Azul marinho', 'GG', null);
insert into serramoda.produtos (id, fornecedor_id, categoria_id, referencia, nome, descricao, composicao, preco, preco_promocional, destaque, colecao, criado_em)
  values ('de118aec-b7e2-6048-6475-659f1b472a80', 'de0d7445-c584-e44b-b9be-b9510b7bac32', (select id from serramoda.categorias where nome = 'Moda Fitness'), 'MF-402', 'Top nadador com bojo', 'Top nadador com bojo da Move Fit. Modelagem testada, acabamento de fábrica e reposição contínua.', '88% poliamida 12% elastano', 49.9, null, false, 'Inverno 2027', now() - interval '103 days');
insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values ('de118aec-b7e2-6048-6475-659f1b472a80', 'demo/produtos/mf-402-1.jpg', 'Preto', 0);
insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values ('de118aec-b7e2-6048-6475-659f1b472a80', 'demo/produtos/mf-402-2.jpg', 'Verde musgo', 1);
insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values ('de118aec-b7e2-6048-6475-659f1b472a80', 'demo/produtos/mf-402-3.jpg', 'Rosa', 2);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de118aec-b7e2-6048-6475-659f1b472a80', 'Preto', 'PP', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de118aec-b7e2-6048-6475-659f1b472a80', 'Preto', 'P', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de118aec-b7e2-6048-6475-659f1b472a80', 'Preto', 'M', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de118aec-b7e2-6048-6475-659f1b472a80', 'Preto', 'G', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de118aec-b7e2-6048-6475-659f1b472a80', 'Preto', 'GG', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de118aec-b7e2-6048-6475-659f1b472a80', 'Verde musgo', 'PP', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de118aec-b7e2-6048-6475-659f1b472a80', 'Verde musgo', 'P', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de118aec-b7e2-6048-6475-659f1b472a80', 'Verde musgo', 'M', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de118aec-b7e2-6048-6475-659f1b472a80', 'Verde musgo', 'G', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de118aec-b7e2-6048-6475-659f1b472a80', 'Verde musgo', 'GG', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de118aec-b7e2-6048-6475-659f1b472a80', 'Rosa', 'PP', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de118aec-b7e2-6048-6475-659f1b472a80', 'Rosa', 'P', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de118aec-b7e2-6048-6475-659f1b472a80', 'Rosa', 'M', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de118aec-b7e2-6048-6475-659f1b472a80', 'Rosa', 'G', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de118aec-b7e2-6048-6475-659f1b472a80', 'Rosa', 'GG', null);
insert into serramoda.produtos (id, fornecedor_id, categoria_id, referencia, nome, descricao, composicao, preco, preco_promocional, destaque, colecao, criado_em)
  values ('de1f2cb5-9802-5558-4a4b-84ef7156330d', 'de0d7445-c584-e44b-b9be-b9510b7bac32', (select id from serramoda.categorias where nome = 'Moda Fitness'), 'MF-405', 'Legging estampada', 'Legging estampada da Move Fit. Modelagem testada, acabamento de fábrica e reposição contínua.', '88% poliamida 12% elastano', 79.9, null, false, 'Inverno 2027', now() - interval '20 days');
insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values ('de1f2cb5-9802-5558-4a4b-84ef7156330d', 'demo/produtos/mf-405-1.jpg', 'Estampa tropical', 0);
insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values ('de1f2cb5-9802-5558-4a4b-84ef7156330d', 'demo/produtos/mf-405-2.jpg', 'Lilás', 1);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1f2cb5-9802-5558-4a4b-84ef7156330d', 'Estampa tropical', 'PP', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1f2cb5-9802-5558-4a4b-84ef7156330d', 'Estampa tropical', 'P', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1f2cb5-9802-5558-4a4b-84ef7156330d', 'Estampa tropical', 'M', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1f2cb5-9802-5558-4a4b-84ef7156330d', 'Estampa tropical', 'G', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1f2cb5-9802-5558-4a4b-84ef7156330d', 'Estampa tropical', 'GG', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1f2cb5-9802-5558-4a4b-84ef7156330d', 'Lilás', 'PP', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1f2cb5-9802-5558-4a4b-84ef7156330d', 'Lilás', 'P', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1f2cb5-9802-5558-4a4b-84ef7156330d', 'Lilás', 'M', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1f2cb5-9802-5558-4a4b-84ef7156330d', 'Lilás', 'G', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1f2cb5-9802-5558-4a4b-84ef7156330d', 'Lilás', 'GG', null);
insert into serramoda.produtos (id, fornecedor_id, categoria_id, referencia, nome, descricao, composicao, preco, preco_promocional, destaque, colecao, criado_em)
  values ('de128eda-27da-7da7-4764-f0d6f5a99e1c', 'de0d7445-c584-e44b-b9be-b9510b7bac32', (select id from serramoda.categorias where nome = 'Moda Fitness'), 'MF-410', 'Short fitness duplo', 'Short fitness duplo da Move Fit. Modelagem testada, acabamento de fábrica e reposição contínua.', '90% poliamida 10% elastano', 54.9, null, false, 'Inverno 2027', now() - interval '57 days');
insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values ('de128eda-27da-7da7-4764-f0d6f5a99e1c', 'demo/produtos/mf-410-1.jpg', 'Preto', 0);
insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values ('de128eda-27da-7da7-4764-f0d6f5a99e1c', 'demo/produtos/mf-410-2.jpg', 'Grafite', 1);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de128eda-27da-7da7-4764-f0d6f5a99e1c', 'Preto', 'PP', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de128eda-27da-7da7-4764-f0d6f5a99e1c', 'Preto', 'P', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de128eda-27da-7da7-4764-f0d6f5a99e1c', 'Preto', 'M', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de128eda-27da-7da7-4764-f0d6f5a99e1c', 'Preto', 'G', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de128eda-27da-7da7-4764-f0d6f5a99e1c', 'Preto', 'GG', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de128eda-27da-7da7-4764-f0d6f5a99e1c', 'Grafite', 'PP', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de128eda-27da-7da7-4764-f0d6f5a99e1c', 'Grafite', 'P', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de128eda-27da-7da7-4764-f0d6f5a99e1c', 'Grafite', 'M', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de128eda-27da-7da7-4764-f0d6f5a99e1c', 'Grafite', 'G', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de128eda-27da-7da7-4764-f0d6f5a99e1c', 'Grafite', 'GG', null);
insert into serramoda.produtos (id, fornecedor_id, categoria_id, referencia, nome, descricao, composicao, preco, preco_promocional, destaque, colecao, criado_em)
  values ('de1d20ab-9a38-da8a-f98a-a3d3c66d3e41', 'de0d7445-c584-e44b-b9be-b9510b7bac32', (select id from serramoda.categorias where nome = 'Moda Fitness'), 'MF-420', 'Regata dry fit', 'Regata dry fit da Move Fit. Modelagem testada, acabamento de fábrica e reposição contínua.', '100% poliéster', 39.9, null, false, 'Inverno 2027', now() - interval '94 days');
insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values ('de1d20ab-9a38-da8a-f98a-a3d3c66d3e41', 'demo/produtos/mf-420-1.jpg', 'Branco', 0);
insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values ('de1d20ab-9a38-da8a-f98a-a3d3c66d3e41', 'demo/produtos/mf-420-2.jpg', 'Preto', 1);
insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values ('de1d20ab-9a38-da8a-f98a-a3d3c66d3e41', 'demo/produtos/mf-420-3.jpg', 'Verde água', 2);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1d20ab-9a38-da8a-f98a-a3d3c66d3e41', 'Branco', 'PP', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1d20ab-9a38-da8a-f98a-a3d3c66d3e41', 'Branco', 'P', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1d20ab-9a38-da8a-f98a-a3d3c66d3e41', 'Branco', 'M', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1d20ab-9a38-da8a-f98a-a3d3c66d3e41', 'Branco', 'G', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1d20ab-9a38-da8a-f98a-a3d3c66d3e41', 'Branco', 'GG', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1d20ab-9a38-da8a-f98a-a3d3c66d3e41', 'Preto', 'PP', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1d20ab-9a38-da8a-f98a-a3d3c66d3e41', 'Preto', 'P', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1d20ab-9a38-da8a-f98a-a3d3c66d3e41', 'Preto', 'M', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1d20ab-9a38-da8a-f98a-a3d3c66d3e41', 'Preto', 'G', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1d20ab-9a38-da8a-f98a-a3d3c66d3e41', 'Preto', 'GG', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1d20ab-9a38-da8a-f98a-a3d3c66d3e41', 'Verde água', 'PP', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1d20ab-9a38-da8a-f98a-a3d3c66d3e41', 'Verde água', 'P', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1d20ab-9a38-da8a-f98a-a3d3c66d3e41', 'Verde água', 'M', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1d20ab-9a38-da8a-f98a-a3d3c66d3e41', 'Verde água', 'G', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1d20ab-9a38-da8a-f98a-a3d3c66d3e41', 'Verde água', 'GG', null);
insert into serramoda.produtos (id, fornecedor_id, categoria_id, referencia, nome, descricao, composicao, preco, preco_promocional, destaque, colecao, criado_em)
  values ('de188d17-9138-e8b5-5bd5-5c92f7adb4a4', 'de0d7445-c584-e44b-b9be-b9510b7bac32', (select id from serramoda.categorias where nome = 'Casacos e Jaquetas'), 'MF-430', 'Jaqueta corta-vento', 'Jaqueta corta-vento da Move Fit. Modelagem testada, acabamento de fábrica e reposição contínua.', '100% poliamida', 149.9, null, false, 'Inverno 2027', now() - interval '11 days');
insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values ('de188d17-9138-e8b5-5bd5-5c92f7adb4a4', 'demo/produtos/mf-430-1.jpg', 'Preto', 0);
insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values ('de188d17-9138-e8b5-5bd5-5c92f7adb4a4', 'demo/produtos/mf-430-2.jpg', 'Azul royal', 1);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de188d17-9138-e8b5-5bd5-5c92f7adb4a4', 'Preto', 'P', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de188d17-9138-e8b5-5bd5-5c92f7adb4a4', 'Preto', 'M', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de188d17-9138-e8b5-5bd5-5c92f7adb4a4', 'Preto', 'G', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de188d17-9138-e8b5-5bd5-5c92f7adb4a4', 'Preto', 'GG', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de188d17-9138-e8b5-5bd5-5c92f7adb4a4', 'Azul royal', 'P', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de188d17-9138-e8b5-5bd5-5c92f7adb4a4', 'Azul royal', 'M', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de188d17-9138-e8b5-5bd5-5c92f7adb4a4', 'Azul royal', 'G', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de188d17-9138-e8b5-5bd5-5c92f7adb4a4', 'Azul royal', 'GG', null);
insert into serramoda.produtos (id, fornecedor_id, categoria_id, referencia, nome, descricao, composicao, preco, preco_promocional, destaque, colecao, criado_em)
  values ('de171345-fe63-4064-479b-4939ec65af7d', 'de0c2464-c369-c9c4-6c86-741dfa8e2c47', (select id from serramoda.categorias where nome = 'Moletom'), 'PM-501', 'Moletom canguru com capuz', 'Moletom canguru com capuz da Pinhal Malhas. Modelagem testada, acabamento de fábrica e reposição contínua.', '50% algodão 50% poliéster', 119.9, null, true, 'Inverno 2027', now() - interval '48 days');
insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values ('de171345-fe63-4064-479b-4939ec65af7d', 'demo/produtos/pm-501-1.jpg', 'Cinza mescla', 0);
insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values ('de171345-fe63-4064-479b-4939ec65af7d', 'demo/produtos/pm-501-2.jpg', 'Preto', 1);
insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values ('de171345-fe63-4064-479b-4939ec65af7d', 'demo/produtos/pm-501-3.jpg', 'Verde musgo', 2);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de171345-fe63-4064-479b-4939ec65af7d', 'Cinza mescla', 'P', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de171345-fe63-4064-479b-4939ec65af7d', 'Cinza mescla', 'M', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de171345-fe63-4064-479b-4939ec65af7d', 'Cinza mescla', 'G', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de171345-fe63-4064-479b-4939ec65af7d', 'Cinza mescla', 'GG', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de171345-fe63-4064-479b-4939ec65af7d', 'Preto', 'P', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de171345-fe63-4064-479b-4939ec65af7d', 'Preto', 'M', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de171345-fe63-4064-479b-4939ec65af7d', 'Preto', 'G', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de171345-fe63-4064-479b-4939ec65af7d', 'Preto', 'GG', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de171345-fe63-4064-479b-4939ec65af7d', 'Verde musgo', 'P', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de171345-fe63-4064-479b-4939ec65af7d', 'Verde musgo', 'M', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de171345-fe63-4064-479b-4939ec65af7d', 'Verde musgo', 'G', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de171345-fe63-4064-479b-4939ec65af7d', 'Verde musgo', 'GG', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de171345-fe63-4064-479b-4939ec65af7d', 'Off-white', 'P', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de171345-fe63-4064-479b-4939ec65af7d', 'Off-white', 'M', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de171345-fe63-4064-479b-4939ec65af7d', 'Off-white', 'G', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de171345-fe63-4064-479b-4939ec65af7d', 'Off-white', 'GG', null);
insert into serramoda.produtos (id, fornecedor_id, categoria_id, referencia, nome, descricao, composicao, preco, preco_promocional, destaque, colecao, criado_em)
  values ('de1f29a8-61b2-29ff-729f-d2968efaa093', 'de0c2464-c369-c9c4-6c86-741dfa8e2c47', (select id from serramoda.categorias where nome = 'Calças'), 'PM-505', 'Calça jogger moletom', 'Calça jogger moletom da Pinhal Malhas. Modelagem testada, acabamento de fábrica e reposição contínua.', '50% algodão 50% poliéster', 89.9, null, true, 'Inverno 2027', now() - interval '85 days');
insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values ('de1f29a8-61b2-29ff-729f-d2968efaa093', 'demo/produtos/pm-505-1.jpg', 'Cinza mescla', 0);
insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values ('de1f29a8-61b2-29ff-729f-d2968efaa093', 'demo/produtos/pm-505-2.jpg', 'Preto', 1);
insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values ('de1f29a8-61b2-29ff-729f-d2968efaa093', 'demo/produtos/pm-505-3.jpg', 'Azul marinho', 2);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1f29a8-61b2-29ff-729f-d2968efaa093', 'Cinza mescla', 'P', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1f29a8-61b2-29ff-729f-d2968efaa093', 'Cinza mescla', 'M', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1f29a8-61b2-29ff-729f-d2968efaa093', 'Cinza mescla', 'G', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1f29a8-61b2-29ff-729f-d2968efaa093', 'Cinza mescla', 'GG', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1f29a8-61b2-29ff-729f-d2968efaa093', 'Preto', 'P', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1f29a8-61b2-29ff-729f-d2968efaa093', 'Preto', 'M', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1f29a8-61b2-29ff-729f-d2968efaa093', 'Preto', 'G', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1f29a8-61b2-29ff-729f-d2968efaa093', 'Preto', 'GG', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1f29a8-61b2-29ff-729f-d2968efaa093', 'Azul marinho', 'P', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1f29a8-61b2-29ff-729f-d2968efaa093', 'Azul marinho', 'M', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1f29a8-61b2-29ff-729f-d2968efaa093', 'Azul marinho', 'G', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1f29a8-61b2-29ff-729f-d2968efaa093', 'Azul marinho', 'GG', null);
insert into serramoda.produtos (id, fornecedor_id, categoria_id, referencia, nome, descricao, composicao, preco, preco_promocional, destaque, colecao, criado_em)
  values ('de15449a-90d3-ca72-6490-a9b1f0a5e3a4', 'de0c2464-c369-c9c4-6c86-741dfa8e2c47', (select id from serramoda.categorias where nome = 'Moletom'), 'PM-510', 'Moletom careca', 'Moletom careca da Pinhal Malhas. Modelagem testada, acabamento de fábrica e reposição contínua.', '50% algodão 50% poliéster', 99.9, 84.9, false, 'Inverno 2027', now() - interval '2 days');
insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values ('de15449a-90d3-ca72-6490-a9b1f0a5e3a4', 'demo/produtos/pm-510-1.jpg', 'Bege', 0);
insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values ('de15449a-90d3-ca72-6490-a9b1f0a5e3a4', 'demo/produtos/pm-510-2.jpg', 'Cinza mescla', 1);
insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values ('de15449a-90d3-ca72-6490-a9b1f0a5e3a4', 'demo/produtos/pm-510-3.jpg', 'Vinho', 2);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de15449a-90d3-ca72-6490-a9b1f0a5e3a4', 'Bege', 'P', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de15449a-90d3-ca72-6490-a9b1f0a5e3a4', 'Bege', 'M', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de15449a-90d3-ca72-6490-a9b1f0a5e3a4', 'Bege', 'G', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de15449a-90d3-ca72-6490-a9b1f0a5e3a4', 'Bege', 'GG', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de15449a-90d3-ca72-6490-a9b1f0a5e3a4', 'Cinza mescla', 'P', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de15449a-90d3-ca72-6490-a9b1f0a5e3a4', 'Cinza mescla', 'M', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de15449a-90d3-ca72-6490-a9b1f0a5e3a4', 'Cinza mescla', 'G', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de15449a-90d3-ca72-6490-a9b1f0a5e3a4', 'Cinza mescla', 'GG', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de15449a-90d3-ca72-6490-a9b1f0a5e3a4', 'Vinho', 'P', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de15449a-90d3-ca72-6490-a9b1f0a5e3a4', 'Vinho', 'M', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de15449a-90d3-ca72-6490-a9b1f0a5e3a4', 'Vinho', 'G', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de15449a-90d3-ca72-6490-a9b1f0a5e3a4', 'Vinho', 'GG', null);
insert into serramoda.produtos (id, fornecedor_id, categoria_id, referencia, nome, descricao, composicao, preco, preco_promocional, destaque, colecao, criado_em)
  values ('de139083-6f99-43f9-06d4-73efa1099713', 'de0c2464-c369-c9c4-6c86-741dfa8e2c47', (select id from serramoda.categorias where nome = 'Blusas'), 'PM-520', 'Blusa manga longa básica', 'Blusa manga longa básica da Pinhal Malhas. Modelagem testada, acabamento de fábrica e reposição contínua.', '96% algodão 4% elastano', 49.9, null, false, 'Inverno 2027', now() - interval '39 days');
insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values ('de139083-6f99-43f9-06d4-73efa1099713', 'demo/produtos/pm-520-1.jpg', 'Branco', 0);
insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values ('de139083-6f99-43f9-06d4-73efa1099713', 'demo/produtos/pm-520-2.jpg', 'Preto', 1);
insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values ('de139083-6f99-43f9-06d4-73efa1099713', 'demo/produtos/pm-520-3.jpg', 'Caramelo', 2);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de139083-6f99-43f9-06d4-73efa1099713', 'Branco', 'P', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de139083-6f99-43f9-06d4-73efa1099713', 'Branco', 'M', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de139083-6f99-43f9-06d4-73efa1099713', 'Branco', 'G', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de139083-6f99-43f9-06d4-73efa1099713', 'Branco', 'GG', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de139083-6f99-43f9-06d4-73efa1099713', 'Preto', 'P', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de139083-6f99-43f9-06d4-73efa1099713', 'Preto', 'M', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de139083-6f99-43f9-06d4-73efa1099713', 'Preto', 'G', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de139083-6f99-43f9-06d4-73efa1099713', 'Preto', 'GG', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de139083-6f99-43f9-06d4-73efa1099713', 'Caramelo', 'P', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de139083-6f99-43f9-06d4-73efa1099713', 'Caramelo', 'M', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de139083-6f99-43f9-06d4-73efa1099713', 'Caramelo', 'G', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de139083-6f99-43f9-06d4-73efa1099713', 'Caramelo', 'GG', null);
insert into serramoda.produtos (id, fornecedor_id, categoria_id, referencia, nome, descricao, composicao, preco, preco_promocional, destaque, colecao, criado_em)
  values ('de1a18e5-76e7-a195-8bca-770cc9764347', 'de0c2464-c369-c9c4-6c86-741dfa8e2c47', (select id from serramoda.categorias where nome = 'Moletom'), 'PM-530', 'Conjunto moletom (blusão)', 'Conjunto moletom (blusão) da Pinhal Malhas. Modelagem testada, acabamento de fábrica e reposição contínua.', '50% algodão 50% poliéster', 109.9, null, false, 'Inverno 2027', now() - interval '76 days');
insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values ('de1a18e5-76e7-a195-8bca-770cc9764347', 'demo/produtos/pm-530-1.jpg', 'Lilás', 0);
insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values ('de1a18e5-76e7-a195-8bca-770cc9764347', 'demo/produtos/pm-530-2.jpg', 'Rosa chá', 1);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1a18e5-76e7-a195-8bca-770cc9764347', 'Lilás', 'P', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1a18e5-76e7-a195-8bca-770cc9764347', 'Lilás', 'M', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1a18e5-76e7-a195-8bca-770cc9764347', 'Lilás', 'G', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1a18e5-76e7-a195-8bca-770cc9764347', 'Lilás', 'GG', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1a18e5-76e7-a195-8bca-770cc9764347', 'Rosa chá', 'P', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1a18e5-76e7-a195-8bca-770cc9764347', 'Rosa chá', 'M', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1a18e5-76e7-a195-8bca-770cc9764347', 'Rosa chá', 'G', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1a18e5-76e7-a195-8bca-770cc9764347', 'Rosa chá', 'GG', null);
insert into serramoda.produtos (id, fornecedor_id, categoria_id, referencia, nome, descricao, composicao, preco, preco_promocional, destaque, colecao, criado_em)
  values ('de1443b5-58d8-e8c0-99fa-50fe4691bd3e', 'de0c2464-c369-c9c4-6c86-741dfa8e2c47', (select id from serramoda.categorias where nome = 'Shorts e Bermudas'), 'PM-540', 'Bermuda moletom', 'Bermuda moletom da Pinhal Malhas. Modelagem testada, acabamento de fábrica e reposição contínua.', '50% algodão 50% poliéster', 59.9, null, false, 'Inverno 2027', now() - interval '113 days');
insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values ('de1443b5-58d8-e8c0-99fa-50fe4691bd3e', 'demo/produtos/pm-540-1.jpg', 'Cinza mescla', 0);
insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values ('de1443b5-58d8-e8c0-99fa-50fe4691bd3e', 'demo/produtos/pm-540-2.jpg', 'Preto', 1);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1443b5-58d8-e8c0-99fa-50fe4691bd3e', 'Cinza mescla', 'P', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1443b5-58d8-e8c0-99fa-50fe4691bd3e', 'Cinza mescla', 'M', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1443b5-58d8-e8c0-99fa-50fe4691bd3e', 'Cinza mescla', 'G', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1443b5-58d8-e8c0-99fa-50fe4691bd3e', 'Cinza mescla', 'GG', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1443b5-58d8-e8c0-99fa-50fe4691bd3e', 'Preto', 'P', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1443b5-58d8-e8c0-99fa-50fe4691bd3e', 'Preto', 'M', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1443b5-58d8-e8c0-99fa-50fe4691bd3e', 'Preto', 'G', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1443b5-58d8-e8c0-99fa-50fe4691bd3e', 'Preto', 'GG', null);
insert into serramoda.produtos (id, fornecedor_id, categoria_id, referencia, nome, descricao, composicao, preco, preco_promocional, destaque, colecao, criado_em)
  values ('de11970f-97fb-8233-1a26-ad062daa4e81', 'de056932-2624-ca0d-0290-62ea1897baa5', (select id from serramoda.categorias where nome = 'Camisetas'), 'NB-601', 'Camiseta básica algodão penteado', 'Camiseta básica algodão penteado da Névoa Basic. Modelagem testada, acabamento de fábrica e reposição contínua.', '100% algodão', 34.9, null, true, 'Inverno 2027', now() - interval '30 days');
insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values ('de11970f-97fb-8233-1a26-ad062daa4e81', 'demo/produtos/nb-601-1.jpg', 'Branco', 0);
insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values ('de11970f-97fb-8233-1a26-ad062daa4e81', 'demo/produtos/nb-601-2.jpg', 'Preto', 1);
insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values ('de11970f-97fb-8233-1a26-ad062daa4e81', 'demo/produtos/nb-601-3.jpg', 'Cinza mescla', 2);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de11970f-97fb-8233-1a26-ad062daa4e81', 'Branco', 'PP', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de11970f-97fb-8233-1a26-ad062daa4e81', 'Branco', 'P', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de11970f-97fb-8233-1a26-ad062daa4e81', 'Branco', 'M', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de11970f-97fb-8233-1a26-ad062daa4e81', 'Branco', 'G', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de11970f-97fb-8233-1a26-ad062daa4e81', 'Branco', 'GG', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de11970f-97fb-8233-1a26-ad062daa4e81', 'Preto', 'PP', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de11970f-97fb-8233-1a26-ad062daa4e81', 'Preto', 'P', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de11970f-97fb-8233-1a26-ad062daa4e81', 'Preto', 'M', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de11970f-97fb-8233-1a26-ad062daa4e81', 'Preto', 'G', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de11970f-97fb-8233-1a26-ad062daa4e81', 'Preto', 'GG', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de11970f-97fb-8233-1a26-ad062daa4e81', 'Cinza mescla', 'PP', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de11970f-97fb-8233-1a26-ad062daa4e81', 'Cinza mescla', 'P', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de11970f-97fb-8233-1a26-ad062daa4e81', 'Cinza mescla', 'M', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de11970f-97fb-8233-1a26-ad062daa4e81', 'Cinza mescla', 'G', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de11970f-97fb-8233-1a26-ad062daa4e81', 'Cinza mescla', 'GG', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de11970f-97fb-8233-1a26-ad062daa4e81', 'Azul marinho', 'PP', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de11970f-97fb-8233-1a26-ad062daa4e81', 'Azul marinho', 'P', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de11970f-97fb-8233-1a26-ad062daa4e81', 'Azul marinho', 'M', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de11970f-97fb-8233-1a26-ad062daa4e81', 'Azul marinho', 'G', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de11970f-97fb-8233-1a26-ad062daa4e81', 'Azul marinho', 'GG', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de11970f-97fb-8233-1a26-ad062daa4e81', 'Off-white', 'PP', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de11970f-97fb-8233-1a26-ad062daa4e81', 'Off-white', 'P', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de11970f-97fb-8233-1a26-ad062daa4e81', 'Off-white', 'M', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de11970f-97fb-8233-1a26-ad062daa4e81', 'Off-white', 'G', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de11970f-97fb-8233-1a26-ad062daa4e81', 'Off-white', 'GG', null);
insert into serramoda.produtos (id, fornecedor_id, categoria_id, referencia, nome, descricao, composicao, preco, preco_promocional, destaque, colecao, criado_em)
  values ('de128176-997d-a07d-3c06-6919a08c317e', 'de056932-2624-ca0d-0290-62ea1897baa5', (select id from serramoda.categorias where nome = 'Camisetas'), 'NB-605', 'Camiseta listrada', 'Camiseta listrada da Névoa Basic. Modelagem testada, acabamento de fábrica e reposição contínua.', '100% algodão', 44.9, null, false, 'Inverno 2027', now() - interval '67 days');
insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values ('de128176-997d-a07d-3c06-6919a08c317e', 'demo/produtos/nb-605-1.jpg', 'Listrado marinho', 0);
insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values ('de128176-997d-a07d-3c06-6919a08c317e', 'demo/produtos/nb-605-2.jpg', 'Preto', 1);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de128176-997d-a07d-3c06-6919a08c317e', 'Listrado marinho', 'PP', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de128176-997d-a07d-3c06-6919a08c317e', 'Listrado marinho', 'P', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de128176-997d-a07d-3c06-6919a08c317e', 'Listrado marinho', 'M', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de128176-997d-a07d-3c06-6919a08c317e', 'Listrado marinho', 'G', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de128176-997d-a07d-3c06-6919a08c317e', 'Listrado marinho', 'GG', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de128176-997d-a07d-3c06-6919a08c317e', 'Preto', 'PP', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de128176-997d-a07d-3c06-6919a08c317e', 'Preto', 'P', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de128176-997d-a07d-3c06-6919a08c317e', 'Preto', 'M', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de128176-997d-a07d-3c06-6919a08c317e', 'Preto', 'G', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de128176-997d-a07d-3c06-6919a08c317e', 'Preto', 'GG', null);
insert into serramoda.produtos (id, fornecedor_id, categoria_id, referencia, nome, descricao, composicao, preco, preco_promocional, destaque, colecao, criado_em)
  values ('de1c6865-120e-4402-f4b9-f723c7c359a2', 'de056932-2624-ca0d-0290-62ea1897baa5', (select id from serramoda.categorias where nome = 'Blusas'), 'NB-610', 'Regata canelada', 'Regata canelada da Névoa Basic. Modelagem testada, acabamento de fábrica e reposição contínua.', '95% algodão 5% elastano', 29.9, null, false, 'Inverno 2027', now() - interval '104 days');
insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values ('de1c6865-120e-4402-f4b9-f723c7c359a2', 'demo/produtos/nb-610-1.jpg', 'Branco', 0);
insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values ('de1c6865-120e-4402-f4b9-f723c7c359a2', 'demo/produtos/nb-610-2.jpg', 'Preto', 1);
insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values ('de1c6865-120e-4402-f4b9-f723c7c359a2', 'demo/produtos/nb-610-3.jpg', 'Caramelo', 2);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1c6865-120e-4402-f4b9-f723c7c359a2', 'Branco', 'PP', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1c6865-120e-4402-f4b9-f723c7c359a2', 'Branco', 'P', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1c6865-120e-4402-f4b9-f723c7c359a2', 'Branco', 'M', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1c6865-120e-4402-f4b9-f723c7c359a2', 'Branco', 'G', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1c6865-120e-4402-f4b9-f723c7c359a2', 'Branco', 'GG', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1c6865-120e-4402-f4b9-f723c7c359a2', 'Preto', 'PP', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1c6865-120e-4402-f4b9-f723c7c359a2', 'Preto', 'P', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1c6865-120e-4402-f4b9-f723c7c359a2', 'Preto', 'M', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1c6865-120e-4402-f4b9-f723c7c359a2', 'Preto', 'G', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1c6865-120e-4402-f4b9-f723c7c359a2', 'Preto', 'GG', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1c6865-120e-4402-f4b9-f723c7c359a2', 'Caramelo', 'PP', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1c6865-120e-4402-f4b9-f723c7c359a2', 'Caramelo', 'P', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1c6865-120e-4402-f4b9-f723c7c359a2', 'Caramelo', 'M', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1c6865-120e-4402-f4b9-f723c7c359a2', 'Caramelo', 'G', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1c6865-120e-4402-f4b9-f723c7c359a2', 'Caramelo', 'GG', null);
insert into serramoda.produtos (id, fornecedor_id, categoria_id, referencia, nome, descricao, composicao, preco, preco_promocional, destaque, colecao, criado_em)
  values ('de11c357-94d6-7526-2cb3-fe58c1e18ded', 'de056932-2624-ca0d-0290-62ea1897baa5', (select id from serramoda.categorias where nome = 'Camisetas'), 'NB-615', 'Camiseta oversized', 'Camiseta oversized da Névoa Basic. Modelagem testada, acabamento de fábrica e reposição contínua.', '100% algodão', 49.9, 42.9, false, 'Inverno 2027', now() - interval '21 days');
insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values ('de11c357-94d6-7526-2cb3-fe58c1e18ded', 'demo/produtos/nb-615-1.jpg', 'Bege', 0);
insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values ('de11c357-94d6-7526-2cb3-fe58c1e18ded', 'demo/produtos/nb-615-2.jpg', 'Preto', 1);
insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values ('de11c357-94d6-7526-2cb3-fe58c1e18ded', 'demo/produtos/nb-615-3.jpg', 'Verde oliva', 2);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de11c357-94d6-7526-2cb3-fe58c1e18ded', 'Bege', 'P', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de11c357-94d6-7526-2cb3-fe58c1e18ded', 'Bege', 'M', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de11c357-94d6-7526-2cb3-fe58c1e18ded', 'Bege', 'G', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de11c357-94d6-7526-2cb3-fe58c1e18ded', 'Bege', 'GG', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de11c357-94d6-7526-2cb3-fe58c1e18ded', 'Preto', 'P', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de11c357-94d6-7526-2cb3-fe58c1e18ded', 'Preto', 'M', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de11c357-94d6-7526-2cb3-fe58c1e18ded', 'Preto', 'G', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de11c357-94d6-7526-2cb3-fe58c1e18ded', 'Preto', 'GG', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de11c357-94d6-7526-2cb3-fe58c1e18ded', 'Verde oliva', 'P', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de11c357-94d6-7526-2cb3-fe58c1e18ded', 'Verde oliva', 'M', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de11c357-94d6-7526-2cb3-fe58c1e18ded', 'Verde oliva', 'G', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de11c357-94d6-7526-2cb3-fe58c1e18ded', 'Verde oliva', 'GG', null);
insert into serramoda.produtos (id, fornecedor_id, categoria_id, referencia, nome, descricao, composicao, preco, preco_promocional, destaque, colecao, criado_em)
  values ('de13245f-ff2f-d2a0-63fa-387a3408120c', 'de056932-2624-ca0d-0290-62ea1897baa5', (select id from serramoda.categorias where nome = 'Blusas'), 'NB-620', 'Body manga longa', 'Body manga longa da Névoa Basic. Modelagem testada, acabamento de fábrica e reposição contínua.', '92% poliamida 8% elastano', 54.9, null, false, 'Inverno 2027', now() - interval '58 days');
insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values ('de13245f-ff2f-d2a0-63fa-387a3408120c', 'demo/produtos/nb-620-1.jpg', 'Preto', 0);
insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values ('de13245f-ff2f-d2a0-63fa-387a3408120c', 'demo/produtos/nb-620-2.jpg', 'Off-white', 1);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de13245f-ff2f-d2a0-63fa-387a3408120c', 'Preto', 'PP', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de13245f-ff2f-d2a0-63fa-387a3408120c', 'Preto', 'P', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de13245f-ff2f-d2a0-63fa-387a3408120c', 'Preto', 'M', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de13245f-ff2f-d2a0-63fa-387a3408120c', 'Preto', 'G', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de13245f-ff2f-d2a0-63fa-387a3408120c', 'Preto', 'GG', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de13245f-ff2f-d2a0-63fa-387a3408120c', 'Off-white', 'PP', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de13245f-ff2f-d2a0-63fa-387a3408120c', 'Off-white', 'P', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de13245f-ff2f-d2a0-63fa-387a3408120c', 'Off-white', 'M', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de13245f-ff2f-d2a0-63fa-387a3408120c', 'Off-white', 'G', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de13245f-ff2f-d2a0-63fa-387a3408120c', 'Off-white', 'GG', null);
insert into serramoda.produtos (id, fornecedor_id, categoria_id, referencia, nome, descricao, composicao, preco, preco_promocional, destaque, colecao, criado_em)
  values ('de106328-0fe4-b8b5-7fd1-2c47405ba624', 'de056932-2624-ca0d-0290-62ea1897baa5', (select id from serramoda.categorias where nome = 'Camisetas'), 'NB-630', 'Camiseta gola V', 'Camiseta gola V da Névoa Basic. Modelagem testada, acabamento de fábrica e reposição contínua.', '100% algodão', 36.9, null, false, 'Inverno 2027', now() - interval '95 days');
insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values ('de106328-0fe4-b8b5-7fd1-2c47405ba624', 'demo/produtos/nb-630-1.jpg', 'Branco', 0);
insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values ('de106328-0fe4-b8b5-7fd1-2c47405ba624', 'demo/produtos/nb-630-2.jpg', 'Preto', 1);
insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values ('de106328-0fe4-b8b5-7fd1-2c47405ba624', 'demo/produtos/nb-630-3.jpg', 'Grafite', 2);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de106328-0fe4-b8b5-7fd1-2c47405ba624', 'Branco', 'PP', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de106328-0fe4-b8b5-7fd1-2c47405ba624', 'Branco', 'P', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de106328-0fe4-b8b5-7fd1-2c47405ba624', 'Branco', 'M', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de106328-0fe4-b8b5-7fd1-2c47405ba624', 'Branco', 'G', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de106328-0fe4-b8b5-7fd1-2c47405ba624', 'Branco', 'GG', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de106328-0fe4-b8b5-7fd1-2c47405ba624', 'Preto', 'PP', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de106328-0fe4-b8b5-7fd1-2c47405ba624', 'Preto', 'P', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de106328-0fe4-b8b5-7fd1-2c47405ba624', 'Preto', 'M', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de106328-0fe4-b8b5-7fd1-2c47405ba624', 'Preto', 'G', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de106328-0fe4-b8b5-7fd1-2c47405ba624', 'Preto', 'GG', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de106328-0fe4-b8b5-7fd1-2c47405ba624', 'Grafite', 'PP', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de106328-0fe4-b8b5-7fd1-2c47405ba624', 'Grafite', 'P', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de106328-0fe4-b8b5-7fd1-2c47405ba624', 'Grafite', 'M', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de106328-0fe4-b8b5-7fd1-2c47405ba624', 'Grafite', 'G', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de106328-0fe4-b8b5-7fd1-2c47405ba624', 'Grafite', 'GG', null);
insert into serramoda.produtos (id, fornecedor_id, categoria_id, referencia, nome, descricao, composicao, preco, preco_promocional, destaque, colecao, criado_em)
  values ('de1b4adc-2741-cc4e-b385-3f7218475b46', 'de0ef386-71fe-998a-4395-0ef7d69c82f5', (select id from serramoda.categorias where nome = 'Infantil'), 'AK-701', 'Moletom infantil com capuz', 'Moletom infantil com capuz da Araucária Kids. Modelagem testada, acabamento de fábrica e reposição contínua.', '50% algodão 50% poliéster', 69.9, null, true, 'Inverno 2027', now() - interval '12 days');
insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values ('de1b4adc-2741-cc4e-b385-3f7218475b46', 'demo/produtos/ak-701-1.jpg', 'Amarelo', 0);
insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values ('de1b4adc-2741-cc4e-b385-3f7218475b46', 'demo/produtos/ak-701-2.jpg', 'Azul céu', 1);
insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values ('de1b4adc-2741-cc4e-b385-3f7218475b46', 'demo/produtos/ak-701-3.jpg', 'Coral', 2);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1b4adc-2741-cc4e-b385-3f7218475b46', 'Amarelo', '2', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1b4adc-2741-cc4e-b385-3f7218475b46', 'Amarelo', '4', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1b4adc-2741-cc4e-b385-3f7218475b46', 'Amarelo', '6', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1b4adc-2741-cc4e-b385-3f7218475b46', 'Amarelo', '8', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1b4adc-2741-cc4e-b385-3f7218475b46', 'Amarelo', '10', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1b4adc-2741-cc4e-b385-3f7218475b46', 'Amarelo', '12', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1b4adc-2741-cc4e-b385-3f7218475b46', 'Azul céu', '2', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1b4adc-2741-cc4e-b385-3f7218475b46', 'Azul céu', '4', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1b4adc-2741-cc4e-b385-3f7218475b46', 'Azul céu', '6', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1b4adc-2741-cc4e-b385-3f7218475b46', 'Azul céu', '8', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1b4adc-2741-cc4e-b385-3f7218475b46', 'Azul céu', '10', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1b4adc-2741-cc4e-b385-3f7218475b46', 'Azul céu', '12', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1b4adc-2741-cc4e-b385-3f7218475b46', 'Coral', '2', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1b4adc-2741-cc4e-b385-3f7218475b46', 'Coral', '4', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1b4adc-2741-cc4e-b385-3f7218475b46', 'Coral', '6', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1b4adc-2741-cc4e-b385-3f7218475b46', 'Coral', '8', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1b4adc-2741-cc4e-b385-3f7218475b46', 'Coral', '10', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1b4adc-2741-cc4e-b385-3f7218475b46', 'Coral', '12', null);
insert into serramoda.produtos (id, fornecedor_id, categoria_id, referencia, nome, descricao, composicao, preco, preco_promocional, destaque, colecao, criado_em)
  values ('de1bfba1-ca6a-6c0d-a7e1-640f301338fd', 'de0ef386-71fe-998a-4395-0ef7d69c82f5', (select id from serramoda.categorias where nome = 'Infantil'), 'AK-705', 'Vestido infantil xadrez', 'Vestido infantil xadrez da Araucária Kids. Modelagem testada, acabamento de fábrica e reposição contínua.', '100% algodão', 64.9, null, false, 'Inverno 2027', now() - interval '49 days');
insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values ('de1bfba1-ca6a-6c0d-a7e1-640f301338fd', 'demo/produtos/ak-705-1.jpg', 'Xadrez vermelho', 0);
insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values ('de1bfba1-ca6a-6c0d-a7e1-640f301338fd', 'demo/produtos/ak-705-2.jpg', 'Xadrez verde', 1);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1bfba1-ca6a-6c0d-a7e1-640f301338fd', 'Xadrez vermelho', '2', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1bfba1-ca6a-6c0d-a7e1-640f301338fd', 'Xadrez vermelho', '4', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1bfba1-ca6a-6c0d-a7e1-640f301338fd', 'Xadrez vermelho', '6', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1bfba1-ca6a-6c0d-a7e1-640f301338fd', 'Xadrez vermelho', '8', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1bfba1-ca6a-6c0d-a7e1-640f301338fd', 'Xadrez vermelho', '10', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1bfba1-ca6a-6c0d-a7e1-640f301338fd', 'Xadrez vermelho', '12', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1bfba1-ca6a-6c0d-a7e1-640f301338fd', 'Xadrez verde', '2', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1bfba1-ca6a-6c0d-a7e1-640f301338fd', 'Xadrez verde', '4', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1bfba1-ca6a-6c0d-a7e1-640f301338fd', 'Xadrez verde', '6', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1bfba1-ca6a-6c0d-a7e1-640f301338fd', 'Xadrez verde', '8', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1bfba1-ca6a-6c0d-a7e1-640f301338fd', 'Xadrez verde', '10', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1bfba1-ca6a-6c0d-a7e1-640f301338fd', 'Xadrez verde', '12', null);
insert into serramoda.produtos (id, fornecedor_id, categoria_id, referencia, nome, descricao, composicao, preco, preco_promocional, destaque, colecao, criado_em)
  values ('de14c9d2-bf1e-1d0b-606c-c0db8bc17756', 'de0ef386-71fe-998a-4395-0ef7d69c82f5', (select id from serramoda.categorias where nome = 'Infantil'), 'AK-710', 'Calça jogger infantil', 'Calça jogger infantil da Araucária Kids. Modelagem testada, acabamento de fábrica e reposição contínua.', '50% algodão 50% poliéster', 49.9, null, false, 'Inverno 2027', now() - interval '86 days');
insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values ('de14c9d2-bf1e-1d0b-606c-c0db8bc17756', 'demo/produtos/ak-710-1.jpg', 'Azul marinho', 0);
insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values ('de14c9d2-bf1e-1d0b-606c-c0db8bc17756', 'demo/produtos/ak-710-2.jpg', 'Cinza mescla', 1);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de14c9d2-bf1e-1d0b-606c-c0db8bc17756', 'Azul marinho', '2', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de14c9d2-bf1e-1d0b-606c-c0db8bc17756', 'Azul marinho', '4', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de14c9d2-bf1e-1d0b-606c-c0db8bc17756', 'Azul marinho', '6', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de14c9d2-bf1e-1d0b-606c-c0db8bc17756', 'Azul marinho', '8', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de14c9d2-bf1e-1d0b-606c-c0db8bc17756', 'Azul marinho', '10', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de14c9d2-bf1e-1d0b-606c-c0db8bc17756', 'Azul marinho', '12', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de14c9d2-bf1e-1d0b-606c-c0db8bc17756', 'Cinza mescla', '2', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de14c9d2-bf1e-1d0b-606c-c0db8bc17756', 'Cinza mescla', '4', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de14c9d2-bf1e-1d0b-606c-c0db8bc17756', 'Cinza mescla', '6', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de14c9d2-bf1e-1d0b-606c-c0db8bc17756', 'Cinza mescla', '8', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de14c9d2-bf1e-1d0b-606c-c0db8bc17756', 'Cinza mescla', '10', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de14c9d2-bf1e-1d0b-606c-c0db8bc17756', 'Cinza mescla', '12', null);
insert into serramoda.produtos (id, fornecedor_id, categoria_id, referencia, nome, descricao, composicao, preco, preco_promocional, destaque, colecao, criado_em)
  values ('de1c7962-7462-2668-a250-10e50f00a812', 'de0ef386-71fe-998a-4395-0ef7d69c82f5', (select id from serramoda.categorias where nome = 'Infantil'), 'AK-715', 'Camiseta infantil poá', 'Camiseta infantil poá da Araucária Kids. Modelagem testada, acabamento de fábrica e reposição contínua.', '100% algodão', 29.9, null, false, 'Inverno 2027', now() - interval '3 days');
insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values ('de1c7962-7462-2668-a250-10e50f00a812', 'demo/produtos/ak-715-1.jpg', 'Coral', 0);
insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values ('de1c7962-7462-2668-a250-10e50f00a812', 'demo/produtos/ak-715-2.jpg', 'Azul céu', 1);
insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values ('de1c7962-7462-2668-a250-10e50f00a812', 'demo/produtos/ak-715-3.jpg', 'Amarelo', 2);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1c7962-7462-2668-a250-10e50f00a812', 'Coral', '2', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1c7962-7462-2668-a250-10e50f00a812', 'Coral', '4', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1c7962-7462-2668-a250-10e50f00a812', 'Coral', '6', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1c7962-7462-2668-a250-10e50f00a812', 'Coral', '8', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1c7962-7462-2668-a250-10e50f00a812', 'Coral', '10', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1c7962-7462-2668-a250-10e50f00a812', 'Coral', '12', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1c7962-7462-2668-a250-10e50f00a812', 'Azul céu', '2', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1c7962-7462-2668-a250-10e50f00a812', 'Azul céu', '4', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1c7962-7462-2668-a250-10e50f00a812', 'Azul céu', '6', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1c7962-7462-2668-a250-10e50f00a812', 'Azul céu', '8', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1c7962-7462-2668-a250-10e50f00a812', 'Azul céu', '10', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1c7962-7462-2668-a250-10e50f00a812', 'Azul céu', '12', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1c7962-7462-2668-a250-10e50f00a812', 'Amarelo', '2', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1c7962-7462-2668-a250-10e50f00a812', 'Amarelo', '4', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1c7962-7462-2668-a250-10e50f00a812', 'Amarelo', '6', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1c7962-7462-2668-a250-10e50f00a812', 'Amarelo', '8', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1c7962-7462-2668-a250-10e50f00a812', 'Amarelo', '10', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1c7962-7462-2668-a250-10e50f00a812', 'Amarelo', '12', null);
insert into serramoda.produtos (id, fornecedor_id, categoria_id, referencia, nome, descricao, composicao, preco, preco_promocional, destaque, colecao, criado_em)
  values ('de1c5ccf-4912-f5ca-cb14-f6d98bb35191', 'de0ef386-71fe-998a-4395-0ef7d69c82f5', (select id from serramoda.categorias where nome = 'Infantil'), 'AK-720', 'Jaqueta puffer infantil', 'Jaqueta puffer infantil da Araucária Kids. Modelagem testada, acabamento de fábrica e reposição contínua.', '100% poliamida', 119.9, 99.9, true, 'Inverno 2027', now() - interval '40 days');
insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values ('de1c5ccf-4912-f5ca-cb14-f6d98bb35191', 'demo/produtos/ak-720-1.jpg', 'Laranja', 0);
insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values ('de1c5ccf-4912-f5ca-cb14-f6d98bb35191', 'demo/produtos/ak-720-2.jpg', 'Azul royal', 1);
insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values ('de1c5ccf-4912-f5ca-cb14-f6d98bb35191', 'demo/produtos/ak-720-3.jpg', 'Rosa', 2);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1c5ccf-4912-f5ca-cb14-f6d98bb35191', 'Laranja', '2', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1c5ccf-4912-f5ca-cb14-f6d98bb35191', 'Laranja', '4', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1c5ccf-4912-f5ca-cb14-f6d98bb35191', 'Laranja', '6', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1c5ccf-4912-f5ca-cb14-f6d98bb35191', 'Laranja', '8', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1c5ccf-4912-f5ca-cb14-f6d98bb35191', 'Laranja', '10', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1c5ccf-4912-f5ca-cb14-f6d98bb35191', 'Laranja', '12', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1c5ccf-4912-f5ca-cb14-f6d98bb35191', 'Azul royal', '2', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1c5ccf-4912-f5ca-cb14-f6d98bb35191', 'Azul royal', '4', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1c5ccf-4912-f5ca-cb14-f6d98bb35191', 'Azul royal', '6', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1c5ccf-4912-f5ca-cb14-f6d98bb35191', 'Azul royal', '8', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1c5ccf-4912-f5ca-cb14-f6d98bb35191', 'Azul royal', '10', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1c5ccf-4912-f5ca-cb14-f6d98bb35191', 'Azul royal', '12', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1c5ccf-4912-f5ca-cb14-f6d98bb35191', 'Rosa', '2', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1c5ccf-4912-f5ca-cb14-f6d98bb35191', 'Rosa', '4', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1c5ccf-4912-f5ca-cb14-f6d98bb35191', 'Rosa', '6', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1c5ccf-4912-f5ca-cb14-f6d98bb35191', 'Rosa', '8', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1c5ccf-4912-f5ca-cb14-f6d98bb35191', 'Rosa', '10', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1c5ccf-4912-f5ca-cb14-f6d98bb35191', 'Rosa', '12', null);
insert into serramoda.produtos (id, fornecedor_id, categoria_id, referencia, nome, descricao, composicao, preco, preco_promocional, destaque, colecao, criado_em)
  values ('de19b1c4-a2fd-6fdd-5ced-197c60326aa4', 'de0ef386-71fe-998a-4395-0ef7d69c82f5', (select id from serramoda.categorias where nome = 'Infantil'), 'AK-725', 'Legging infantil', 'Legging infantil da Araucária Kids. Modelagem testada, acabamento de fábrica e reposição contínua.', '92% algodão 8% elastano', 29.9, null, false, 'Inverno 2027', now() - interval '77 days');
insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values ('de19b1c4-a2fd-6fdd-5ced-197c60326aa4', 'demo/produtos/ak-725-1.jpg', 'Rosa', 0);
insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values ('de19b1c4-a2fd-6fdd-5ced-197c60326aa4', 'demo/produtos/ak-725-2.jpg', 'Lilás', 1);
insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values ('de19b1c4-a2fd-6fdd-5ced-197c60326aa4', 'demo/produtos/ak-725-3.jpg', 'Preto', 2);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de19b1c4-a2fd-6fdd-5ced-197c60326aa4', 'Rosa', '2', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de19b1c4-a2fd-6fdd-5ced-197c60326aa4', 'Rosa', '4', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de19b1c4-a2fd-6fdd-5ced-197c60326aa4', 'Rosa', '6', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de19b1c4-a2fd-6fdd-5ced-197c60326aa4', 'Rosa', '8', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de19b1c4-a2fd-6fdd-5ced-197c60326aa4', 'Rosa', '10', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de19b1c4-a2fd-6fdd-5ced-197c60326aa4', 'Rosa', '12', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de19b1c4-a2fd-6fdd-5ced-197c60326aa4', 'Lilás', '2', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de19b1c4-a2fd-6fdd-5ced-197c60326aa4', 'Lilás', '4', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de19b1c4-a2fd-6fdd-5ced-197c60326aa4', 'Lilás', '6', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de19b1c4-a2fd-6fdd-5ced-197c60326aa4', 'Lilás', '8', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de19b1c4-a2fd-6fdd-5ced-197c60326aa4', 'Lilás', '10', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de19b1c4-a2fd-6fdd-5ced-197c60326aa4', 'Lilás', '12', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de19b1c4-a2fd-6fdd-5ced-197c60326aa4', 'Preto', '2', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de19b1c4-a2fd-6fdd-5ced-197c60326aa4', 'Preto', '4', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de19b1c4-a2fd-6fdd-5ced-197c60326aa4', 'Preto', '6', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de19b1c4-a2fd-6fdd-5ced-197c60326aa4', 'Preto', '8', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de19b1c4-a2fd-6fdd-5ced-197c60326aa4', 'Preto', '10', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de19b1c4-a2fd-6fdd-5ced-197c60326aa4', 'Preto', '12', null);
insert into serramoda.produtos (id, fornecedor_id, categoria_id, referencia, nome, descricao, composicao, preco, preco_promocional, destaque, colecao, criado_em)
  values ('de1f3b09-c321-1576-2f96-00d4b309b603', 'de0b0a64-f0f4-5717-b212-4c6085a0a134', (select id from serramoda.categorias where nome = 'Masculino'), 'CB-801', 'Blazer alfaiataria slim', 'Blazer alfaiataria slim da Casa Bento. Modelagem testada, acabamento de fábrica e reposição contínua.', '70% poliéster 30% viscose', 289.9, null, true, 'Inverno 2027', now() - interval '114 days');
insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values ('de1f3b09-c321-1576-2f96-00d4b309b603', 'demo/produtos/cb-801-1.jpg', 'Azul marinho', 0);
insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values ('de1f3b09-c321-1576-2f96-00d4b309b603', 'demo/produtos/cb-801-2.jpg', 'Grafite', 1);
insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values ('de1f3b09-c321-1576-2f96-00d4b309b603', 'demo/produtos/cb-801-3.jpg', 'Preto', 2);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1f3b09-c321-1576-2f96-00d4b309b603', 'Azul marinho', '38', 34);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1f3b09-c321-1576-2f96-00d4b309b603', 'Azul marinho', '40', 41);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1f3b09-c321-1576-2f96-00d4b309b603', 'Azul marinho', '42', 48);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1f3b09-c321-1576-2f96-00d4b309b603', 'Azul marinho', '44', 0);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1f3b09-c321-1576-2f96-00d4b309b603', 'Azul marinho', '46', 12);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1f3b09-c321-1576-2f96-00d4b309b603', 'Azul marinho', '48', 19);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1f3b09-c321-1576-2f96-00d4b309b603', 'Grafite', '38', 47);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1f3b09-c321-1576-2f96-00d4b309b603', 'Grafite', '40', 54);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1f3b09-c321-1576-2f96-00d4b309b603', 'Grafite', '42', 0);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1f3b09-c321-1576-2f96-00d4b309b603', 'Grafite', '44', 18);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1f3b09-c321-1576-2f96-00d4b309b603', 'Grafite', '46', 25);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1f3b09-c321-1576-2f96-00d4b309b603', 'Grafite', '48', 32);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1f3b09-c321-1576-2f96-00d4b309b603', 'Preto', '38', 10);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1f3b09-c321-1576-2f96-00d4b309b603', 'Preto', '40', 0);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1f3b09-c321-1576-2f96-00d4b309b603', 'Preto', '42', 24);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1f3b09-c321-1576-2f96-00d4b309b603', 'Preto', '44', 31);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1f3b09-c321-1576-2f96-00d4b309b603', 'Preto', '46', 38);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1f3b09-c321-1576-2f96-00d4b309b603', 'Preto', '48', 45);
insert into serramoda.produtos (id, fornecedor_id, categoria_id, referencia, nome, descricao, composicao, preco, preco_promocional, destaque, colecao, criado_em)
  values ('de16cc40-3047-9b92-f09e-ed6bf398f059', 'de0b0a64-f0f4-5717-b212-4c6085a0a134', (select id from serramoda.categorias where nome = 'Masculino'), 'CB-805', 'Calça social slim', 'Calça social slim da Casa Bento. Modelagem testada, acabamento de fábrica e reposição contínua.', '96% poliéster 4% elastano', 139.9, null, false, 'Inverno 2027', now() - interval '31 days');
insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values ('de16cc40-3047-9b92-f09e-ed6bf398f059', 'demo/produtos/cb-805-1.jpg', 'Grafite', 0);
insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values ('de16cc40-3047-9b92-f09e-ed6bf398f059', 'demo/produtos/cb-805-2.jpg', 'Azul marinho', 1);
insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values ('de16cc40-3047-9b92-f09e-ed6bf398f059', 'demo/produtos/cb-805-3.jpg', 'Bege', 2);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de16cc40-3047-9b92-f09e-ed6bf398f059', 'Grafite', '38', 37);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de16cc40-3047-9b92-f09e-ed6bf398f059', 'Grafite', '40', 44);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de16cc40-3047-9b92-f09e-ed6bf398f059', 'Grafite', '42', 0);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de16cc40-3047-9b92-f09e-ed6bf398f059', 'Grafite', '44', 8);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de16cc40-3047-9b92-f09e-ed6bf398f059', 'Grafite', '46', 15);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de16cc40-3047-9b92-f09e-ed6bf398f059', 'Grafite', '48', 22);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de16cc40-3047-9b92-f09e-ed6bf398f059', 'Azul marinho', '38', 50);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de16cc40-3047-9b92-f09e-ed6bf398f059', 'Azul marinho', '40', 0);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de16cc40-3047-9b92-f09e-ed6bf398f059', 'Azul marinho', '42', 14);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de16cc40-3047-9b92-f09e-ed6bf398f059', 'Azul marinho', '44', 21);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de16cc40-3047-9b92-f09e-ed6bf398f059', 'Azul marinho', '46', 28);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de16cc40-3047-9b92-f09e-ed6bf398f059', 'Azul marinho', '48', 35);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de16cc40-3047-9b92-f09e-ed6bf398f059', 'Bege', '38', 0);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de16cc40-3047-9b92-f09e-ed6bf398f059', 'Bege', '40', 20);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de16cc40-3047-9b92-f09e-ed6bf398f059', 'Bege', '42', 27);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de16cc40-3047-9b92-f09e-ed6bf398f059', 'Bege', '44', 34);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de16cc40-3047-9b92-f09e-ed6bf398f059', 'Bege', '46', 41);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de16cc40-3047-9b92-f09e-ed6bf398f059', 'Bege', '48', 48);
insert into serramoda.produtos (id, fornecedor_id, categoria_id, referencia, nome, descricao, composicao, preco, preco_promocional, destaque, colecao, criado_em)
  values ('de189c44-6a82-3b5d-08e1-e814e36acd2d', 'de0b0a64-f0f4-5717-b212-4c6085a0a134', (select id from serramoda.categorias where nome = 'Masculino'), 'CB-810', 'Camisa social algodão egípcio', 'Camisa social algodão egípcio da Casa Bento. Modelagem testada, acabamento de fábrica e reposição contínua.', '100% algodão', 129.9, null, false, 'Inverno 2027', now() - interval '68 days');
insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values ('de189c44-6a82-3b5d-08e1-e814e36acd2d', 'demo/produtos/cb-810-1.jpg', 'Branco', 0);
insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values ('de189c44-6a82-3b5d-08e1-e814e36acd2d', 'demo/produtos/cb-810-2.jpg', 'Azul céu', 1);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de189c44-6a82-3b5d-08e1-e814e36acd2d', 'Branco', '38', 40);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de189c44-6a82-3b5d-08e1-e814e36acd2d', 'Branco', '40', 0);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de189c44-6a82-3b5d-08e1-e814e36acd2d', 'Branco', '42', 54);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de189c44-6a82-3b5d-08e1-e814e36acd2d', 'Branco', '44', 11);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de189c44-6a82-3b5d-08e1-e814e36acd2d', 'Branco', '46', 18);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de189c44-6a82-3b5d-08e1-e814e36acd2d', 'Branco', '48', 25);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de189c44-6a82-3b5d-08e1-e814e36acd2d', 'Azul céu', '38', 0);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de189c44-6a82-3b5d-08e1-e814e36acd2d', 'Azul céu', '40', 10);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de189c44-6a82-3b5d-08e1-e814e36acd2d', 'Azul céu', '42', 17);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de189c44-6a82-3b5d-08e1-e814e36acd2d', 'Azul céu', '44', 24);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de189c44-6a82-3b5d-08e1-e814e36acd2d', 'Azul céu', '46', 31);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de189c44-6a82-3b5d-08e1-e814e36acd2d', 'Azul céu', '48', 38);
insert into serramoda.produtos (id, fornecedor_id, categoria_id, referencia, nome, descricao, composicao, preco, preco_promocional, destaque, colecao, criado_em)
  values ('de1bb3fb-cea4-2529-b06f-6d357dbba1b9', 'de0b0a64-f0f4-5717-b212-4c6085a0a134', (select id from serramoda.categorias where nome = 'Masculino'), 'CB-815', 'Camisa xadrez flanela', 'Camisa xadrez flanela da Casa Bento. Modelagem testada, acabamento de fábrica e reposição contínua.', '100% algodão', 119.9, 99.9, true, 'Inverno 2027', now() - interval '105 days');
insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values ('de1bb3fb-cea4-2529-b06f-6d357dbba1b9', 'demo/produtos/cb-815-1.jpg', 'Xadrez vermelho', 0);
insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values ('de1bb3fb-cea4-2529-b06f-6d357dbba1b9', 'demo/produtos/cb-815-2.jpg', 'Xadrez verde', 1);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1bb3fb-cea4-2529-b06f-6d357dbba1b9', 'Xadrez vermelho', '38', 0);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1bb3fb-cea4-2529-b06f-6d357dbba1b9', 'Xadrez vermelho', '40', 50);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1bb3fb-cea4-2529-b06f-6d357dbba1b9', 'Xadrez vermelho', '42', 57);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1bb3fb-cea4-2529-b06f-6d357dbba1b9', 'Xadrez vermelho', '44', 14);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1bb3fb-cea4-2529-b06f-6d357dbba1b9', 'Xadrez vermelho', '46', 21);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1bb3fb-cea4-2529-b06f-6d357dbba1b9', 'Xadrez vermelho', '48', 28);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1bb3fb-cea4-2529-b06f-6d357dbba1b9', 'Xadrez verde', '38', 56);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1bb3fb-cea4-2529-b06f-6d357dbba1b9', 'Xadrez verde', '40', 13);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1bb3fb-cea4-2529-b06f-6d357dbba1b9', 'Xadrez verde', '42', 20);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1bb3fb-cea4-2529-b06f-6d357dbba1b9', 'Xadrez verde', '44', 27);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1bb3fb-cea4-2529-b06f-6d357dbba1b9', 'Xadrez verde', '46', 34);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1bb3fb-cea4-2529-b06f-6d357dbba1b9', 'Xadrez verde', '48', 41);
insert into serramoda.produtos (id, fornecedor_id, categoria_id, referencia, nome, descricao, composicao, preco, preco_promocional, destaque, colecao, criado_em)
  values ('de17a0c9-6e0e-9f96-4593-cd3fb543f52d', 'de0b0a64-f0f4-5717-b212-4c6085a0a134', (select id from serramoda.categorias where nome = 'Masculino'), 'CB-820', 'Suéter gola V masculino', 'Suéter gola V masculino da Casa Bento. Modelagem testada, acabamento de fábrica e reposição contínua.', '100% acrílico', 139.9, null, false, 'Inverno 2027', now() - interval '22 days');
insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values ('de17a0c9-6e0e-9f96-4593-cd3fb543f52d', 'demo/produtos/cb-820-1.jpg', 'Azul marinho', 0);
insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values ('de17a0c9-6e0e-9f96-4593-cd3fb543f52d', 'demo/produtos/cb-820-2.jpg', 'Grafite', 1);
insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values ('de17a0c9-6e0e-9f96-4593-cd3fb543f52d', 'demo/produtos/cb-820-3.jpg', 'Bordô', 2);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de17a0c9-6e0e-9f96-4593-cd3fb543f52d', 'Azul marinho', '38', 46);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de17a0c9-6e0e-9f96-4593-cd3fb543f52d', 'Azul marinho', '40', 53);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de17a0c9-6e0e-9f96-4593-cd3fb543f52d', 'Azul marinho', '42', 10);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de17a0c9-6e0e-9f96-4593-cd3fb543f52d', 'Azul marinho', '44', 17);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de17a0c9-6e0e-9f96-4593-cd3fb543f52d', 'Azul marinho', '46', 24);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de17a0c9-6e0e-9f96-4593-cd3fb543f52d', 'Azul marinho', '48', 31);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de17a0c9-6e0e-9f96-4593-cd3fb543f52d', 'Grafite', '38', 9);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de17a0c9-6e0e-9f96-4593-cd3fb543f52d', 'Grafite', '40', 16);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de17a0c9-6e0e-9f96-4593-cd3fb543f52d', 'Grafite', '42', 23);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de17a0c9-6e0e-9f96-4593-cd3fb543f52d', 'Grafite', '44', 30);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de17a0c9-6e0e-9f96-4593-cd3fb543f52d', 'Grafite', '46', 37);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de17a0c9-6e0e-9f96-4593-cd3fb543f52d', 'Grafite', '48', 44);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de17a0c9-6e0e-9f96-4593-cd3fb543f52d', 'Bordô', '38', 22);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de17a0c9-6e0e-9f96-4593-cd3fb543f52d', 'Bordô', '40', 29);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de17a0c9-6e0e-9f96-4593-cd3fb543f52d', 'Bordô', '42', 36);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de17a0c9-6e0e-9f96-4593-cd3fb543f52d', 'Bordô', '44', 43);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de17a0c9-6e0e-9f96-4593-cd3fb543f52d', 'Bordô', '46', 50);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de17a0c9-6e0e-9f96-4593-cd3fb543f52d', 'Bordô', '48', 57);
insert into serramoda.produtos (id, fornecedor_id, categoria_id, referencia, nome, descricao, composicao, preco, preco_promocional, destaque, colecao, criado_em)
  values ('de132682-4365-1049-d5e1-3d7bfde8b98f', 'de0b0a64-f0f4-5717-b212-4c6085a0a134', (select id from serramoda.categorias where nome = 'Masculino'), 'CB-830', 'Calça chino', 'Calça chino da Casa Bento. Modelagem testada, acabamento de fábrica e reposição contínua.', '98% algodão 2% elastano', 129.9, null, false, 'Inverno 2027', now() - interval '59 days');
insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values ('de132682-4365-1049-d5e1-3d7bfde8b98f', 'demo/produtos/cb-830-1.jpg', 'Bege', 0);
insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values ('de132682-4365-1049-d5e1-3d7bfde8b98f', 'demo/produtos/cb-830-2.jpg', 'Verde oliva', 1);
insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values ('de132682-4365-1049-d5e1-3d7bfde8b98f', 'demo/produtos/cb-830-3.jpg', 'Azul marinho', 2);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de132682-4365-1049-d5e1-3d7bfde8b98f', 'Bege', '38', 49);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de132682-4365-1049-d5e1-3d7bfde8b98f', 'Bege', '40', 56);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de132682-4365-1049-d5e1-3d7bfde8b98f', 'Bege', '42', 13);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de132682-4365-1049-d5e1-3d7bfde8b98f', 'Bege', '44', 20);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de132682-4365-1049-d5e1-3d7bfde8b98f', 'Bege', '46', 27);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de132682-4365-1049-d5e1-3d7bfde8b98f', 'Bege', '48', 34);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de132682-4365-1049-d5e1-3d7bfde8b98f', 'Verde oliva', '38', 12);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de132682-4365-1049-d5e1-3d7bfde8b98f', 'Verde oliva', '40', 19);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de132682-4365-1049-d5e1-3d7bfde8b98f', 'Verde oliva', '42', 26);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de132682-4365-1049-d5e1-3d7bfde8b98f', 'Verde oliva', '44', 33);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de132682-4365-1049-d5e1-3d7bfde8b98f', 'Verde oliva', '46', 40);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de132682-4365-1049-d5e1-3d7bfde8b98f', 'Verde oliva', '48', 47);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de132682-4365-1049-d5e1-3d7bfde8b98f', 'Azul marinho', '38', 25);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de132682-4365-1049-d5e1-3d7bfde8b98f', 'Azul marinho', '40', 32);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de132682-4365-1049-d5e1-3d7bfde8b98f', 'Azul marinho', '42', 39);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de132682-4365-1049-d5e1-3d7bfde8b98f', 'Azul marinho', '44', 46);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de132682-4365-1049-d5e1-3d7bfde8b98f', 'Azul marinho', '46', 53);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de132682-4365-1049-d5e1-3d7bfde8b98f', 'Azul marinho', '48', 0);
insert into serramoda.produtos (id, fornecedor_id, categoria_id, referencia, nome, descricao, composicao, preco, preco_promocional, destaque, colecao, criado_em)
  values ('de10dd99-6ee3-b965-8e95-7a296af293e1', 'de0e8c34-5eea-2bd1-9784-899590eec799', (select id from serramoda.categorias where nome = 'Plus Size'), 'FV-901', 'Vestido plus floral envelope', 'Vestido plus floral envelope da Flor do Vale Plus. Modelagem testada, acabamento de fábrica e reposição contínua.', '100% viscose', 159.9, null, true, 'Inverno 2027', now() - interval '96 days');
insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values ('de10dd99-6ee3-b965-8e95-7a296af293e1', 'demo/produtos/fv-901-1.jpg', 'Floral azul', 0);
insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values ('de10dd99-6ee3-b965-8e95-7a296af293e1', 'demo/produtos/fv-901-2.jpg', 'Floral vinho', 1);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de10dd99-6ee3-b965-8e95-7a296af293e1', 'Floral azul', '46', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de10dd99-6ee3-b965-8e95-7a296af293e1', 'Floral azul', '48', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de10dd99-6ee3-b965-8e95-7a296af293e1', 'Floral azul', '50', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de10dd99-6ee3-b965-8e95-7a296af293e1', 'Floral azul', '52', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de10dd99-6ee3-b965-8e95-7a296af293e1', 'Floral azul', '54', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de10dd99-6ee3-b965-8e95-7a296af293e1', 'Floral vinho', '46', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de10dd99-6ee3-b965-8e95-7a296af293e1', 'Floral vinho', '48', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de10dd99-6ee3-b965-8e95-7a296af293e1', 'Floral vinho', '50', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de10dd99-6ee3-b965-8e95-7a296af293e1', 'Floral vinho', '52', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de10dd99-6ee3-b965-8e95-7a296af293e1', 'Floral vinho', '54', null);
insert into serramoda.produtos (id, fornecedor_id, categoria_id, referencia, nome, descricao, composicao, preco, preco_promocional, destaque, colecao, criado_em)
  values ('de1b6f55-6aa7-5a2f-b3f8-fe672624285b', 'de0e8c34-5eea-2bd1-9784-899590eec799', (select id from serramoda.categorias where nome = 'Plus Size'), 'FV-905', 'Blusa plus com babado', 'Blusa plus com babado da Flor do Vale Plus. Modelagem testada, acabamento de fábrica e reposição contínua.', '100% viscose', 89.9, null, false, 'Inverno 2027', now() - interval '13 days');
insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values ('de1b6f55-6aa7-5a2f-b3f8-fe672624285b', 'demo/produtos/fv-905-1.jpg', 'Off-white', 0);
insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values ('de1b6f55-6aa7-5a2f-b3f8-fe672624285b', 'demo/produtos/fv-905-2.jpg', 'Terracota', 1);
insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values ('de1b6f55-6aa7-5a2f-b3f8-fe672624285b', 'demo/produtos/fv-905-3.jpg', 'Preto', 2);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1b6f55-6aa7-5a2f-b3f8-fe672624285b', 'Off-white', '46', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1b6f55-6aa7-5a2f-b3f8-fe672624285b', 'Off-white', '48', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1b6f55-6aa7-5a2f-b3f8-fe672624285b', 'Off-white', '50', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1b6f55-6aa7-5a2f-b3f8-fe672624285b', 'Off-white', '52', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1b6f55-6aa7-5a2f-b3f8-fe672624285b', 'Off-white', '54', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1b6f55-6aa7-5a2f-b3f8-fe672624285b', 'Terracota', '46', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1b6f55-6aa7-5a2f-b3f8-fe672624285b', 'Terracota', '48', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1b6f55-6aa7-5a2f-b3f8-fe672624285b', 'Terracota', '50', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1b6f55-6aa7-5a2f-b3f8-fe672624285b', 'Terracota', '52', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1b6f55-6aa7-5a2f-b3f8-fe672624285b', 'Terracota', '54', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1b6f55-6aa7-5a2f-b3f8-fe672624285b', 'Preto', '46', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1b6f55-6aa7-5a2f-b3f8-fe672624285b', 'Preto', '48', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1b6f55-6aa7-5a2f-b3f8-fe672624285b', 'Preto', '50', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1b6f55-6aa7-5a2f-b3f8-fe672624285b', 'Preto', '52', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1b6f55-6aa7-5a2f-b3f8-fe672624285b', 'Preto', '54', null);
insert into serramoda.produtos (id, fornecedor_id, categoria_id, referencia, nome, descricao, composicao, preco, preco_promocional, destaque, colecao, criado_em)
  values ('de147f1b-fb81-809a-1971-5c1ddc08c430', 'de0e8c34-5eea-2bd1-9784-899590eec799', (select id from serramoda.categorias where nome = 'Plus Size'), 'FV-910', 'Calça plus wide', 'Calça plus wide da Flor do Vale Plus. Modelagem testada, acabamento de fábrica e reposição contínua.', '96% poliéster 4% elastano', 139.9, 124.9, false, 'Inverno 2027', now() - interval '50 days');
insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values ('de147f1b-fb81-809a-1971-5c1ddc08c430', 'demo/produtos/fv-910-1.jpg', 'Preto', 0);
insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values ('de147f1b-fb81-809a-1971-5c1ddc08c430', 'demo/produtos/fv-910-2.jpg', 'Caramelo', 1);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de147f1b-fb81-809a-1971-5c1ddc08c430', 'Preto', '46', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de147f1b-fb81-809a-1971-5c1ddc08c430', 'Preto', '48', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de147f1b-fb81-809a-1971-5c1ddc08c430', 'Preto', '50', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de147f1b-fb81-809a-1971-5c1ddc08c430', 'Preto', '52', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de147f1b-fb81-809a-1971-5c1ddc08c430', 'Preto', '54', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de147f1b-fb81-809a-1971-5c1ddc08c430', 'Caramelo', '46', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de147f1b-fb81-809a-1971-5c1ddc08c430', 'Caramelo', '48', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de147f1b-fb81-809a-1971-5c1ddc08c430', 'Caramelo', '50', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de147f1b-fb81-809a-1971-5c1ddc08c430', 'Caramelo', '52', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de147f1b-fb81-809a-1971-5c1ddc08c430', 'Caramelo', '54', null);
insert into serramoda.produtos (id, fornecedor_id, categoria_id, referencia, nome, descricao, composicao, preco, preco_promocional, destaque, colecao, criado_em)
  values ('de146fac-6042-1608-8a56-1ea23949d1f4', 'de0e8c34-5eea-2bd1-9784-899590eec799', (select id from serramoda.categorias where nome = 'Plus Size'), 'FV-915', 'Kimono floral', 'Kimono floral da Flor do Vale Plus. Modelagem testada, acabamento de fábrica e reposição contínua.', '100% viscose', 119.9, null, true, 'Inverno 2027', now() - interval '87 days');
insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values ('de146fac-6042-1608-8a56-1ea23949d1f4', 'demo/produtos/fv-915-1.jpg', 'Floral rosa', 0);
insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values ('de146fac-6042-1608-8a56-1ea23949d1f4', 'demo/produtos/fv-915-2.jpg', 'Floral azul', 1);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de146fac-6042-1608-8a56-1ea23949d1f4', 'Floral rosa', '46', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de146fac-6042-1608-8a56-1ea23949d1f4', 'Floral rosa', '48', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de146fac-6042-1608-8a56-1ea23949d1f4', 'Floral rosa', '50', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de146fac-6042-1608-8a56-1ea23949d1f4', 'Floral rosa', '52', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de146fac-6042-1608-8a56-1ea23949d1f4', 'Floral rosa', '54', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de146fac-6042-1608-8a56-1ea23949d1f4', 'Floral azul', '46', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de146fac-6042-1608-8a56-1ea23949d1f4', 'Floral azul', '48', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de146fac-6042-1608-8a56-1ea23949d1f4', 'Floral azul', '50', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de146fac-6042-1608-8a56-1ea23949d1f4', 'Floral azul', '52', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de146fac-6042-1608-8a56-1ea23949d1f4', 'Floral azul', '54', null);
insert into serramoda.produtos (id, fornecedor_id, categoria_id, referencia, nome, descricao, composicao, preco, preco_promocional, destaque, colecao, criado_em)
  values ('de13c7c7-e558-d12c-f7e9-c3f1bd396fe0', 'de0e8c34-5eea-2bd1-9784-899590eec799', (select id from serramoda.categorias where nome = 'Plus Size'), 'FV-920', 'Saia plus midi', 'Saia plus midi da Flor do Vale Plus. Modelagem testada, acabamento de fábrica e reposição contínua.', '100% poliéster', 99.9, null, false, 'Inverno 2027', now() - interval '4 days');
insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values ('de13c7c7-e558-d12c-f7e9-c3f1bd396fe0', 'demo/produtos/fv-920-1.jpg', 'Preto', 0);
insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values ('de13c7c7-e558-d12c-f7e9-c3f1bd396fe0', 'demo/produtos/fv-920-2.jpg', 'Verde musgo', 1);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de13c7c7-e558-d12c-f7e9-c3f1bd396fe0', 'Preto', '46', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de13c7c7-e558-d12c-f7e9-c3f1bd396fe0', 'Preto', '48', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de13c7c7-e558-d12c-f7e9-c3f1bd396fe0', 'Preto', '50', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de13c7c7-e558-d12c-f7e9-c3f1bd396fe0', 'Preto', '52', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de13c7c7-e558-d12c-f7e9-c3f1bd396fe0', 'Preto', '54', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de13c7c7-e558-d12c-f7e9-c3f1bd396fe0', 'Verde musgo', '46', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de13c7c7-e558-d12c-f7e9-c3f1bd396fe0', 'Verde musgo', '48', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de13c7c7-e558-d12c-f7e9-c3f1bd396fe0', 'Verde musgo', '50', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de13c7c7-e558-d12c-f7e9-c3f1bd396fe0', 'Verde musgo', '52', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de13c7c7-e558-d12c-f7e9-c3f1bd396fe0', 'Verde musgo', '54', null);
insert into serramoda.produtos (id, fornecedor_id, categoria_id, referencia, nome, descricao, composicao, preco, preco_promocional, destaque, colecao, criado_em)
  values ('de1c5819-c4b4-3c3f-8243-16345da2618c', 'de0e8c34-5eea-2bd1-9784-899590eec799', (select id from serramoda.categorias where nome = 'Plus Size'), 'FV-925', 'Camisa plus de linho', 'Camisa plus de linho da Flor do Vale Plus. Modelagem testada, acabamento de fábrica e reposição contínua.', '55% linho 45% viscose', 129.9, null, false, 'Inverno 2027', now() - interval '41 days');
insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values ('de1c5819-c4b4-3c3f-8243-16345da2618c', 'demo/produtos/fv-925-1.jpg', 'Areia', 0);
insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values ('de1c5819-c4b4-3c3f-8243-16345da2618c', 'demo/produtos/fv-925-2.jpg', 'Branco', 1);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1c5819-c4b4-3c3f-8243-16345da2618c', 'Areia', '46', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1c5819-c4b4-3c3f-8243-16345da2618c', 'Areia', '48', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1c5819-c4b4-3c3f-8243-16345da2618c', 'Areia', '50', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1c5819-c4b4-3c3f-8243-16345da2618c', 'Areia', '52', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1c5819-c4b4-3c3f-8243-16345da2618c', 'Areia', '54', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1c5819-c4b4-3c3f-8243-16345da2618c', 'Branco', '46', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1c5819-c4b4-3c3f-8243-16345da2618c', 'Branco', '48', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1c5819-c4b4-3c3f-8243-16345da2618c', 'Branco', '50', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1c5819-c4b4-3c3f-8243-16345da2618c', 'Branco', '52', null);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1c5819-c4b4-3c3f-8243-16345da2618c', 'Branco', '54', null);
insert into serramoda.produtos (id, fornecedor_id, categoria_id, referencia, nome, descricao, composicao, preco, preco_promocional, destaque, colecao, criado_em)
  values ('de14a130-8209-924a-2667-c0cfe7c42e0f', 'de01587d-db2c-e0c4-b5f7-bb41774398dc', (select id from serramoda.categorias where nome = 'Casacos e Jaquetas'), 'GC-001', 'Jaqueta couro sintético', 'Jaqueta couro sintético da Gramado & Co.. Modelagem testada, acabamento de fábrica e reposição contínua.', '100% poliuretano', 229.9, 199.9, true, 'Inverno 2027', now() - interval '78 days');
insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values ('de14a130-8209-924a-2667-c0cfe7c42e0f', 'demo/produtos/gc-001-1.jpg', 'Preto', 0);
insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values ('de14a130-8209-924a-2667-c0cfe7c42e0f', 'demo/produtos/gc-001-2.jpg', 'Caramelo', 1);
insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values ('de14a130-8209-924a-2667-c0cfe7c42e0f', 'demo/produtos/gc-001-3.jpg', 'Chocolate', 2);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de14a130-8209-924a-2667-c0cfe7c42e0f', 'Preto', 'P', 0);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de14a130-8209-924a-2667-c0cfe7c42e0f', 'Preto', 'M', 27);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de14a130-8209-924a-2667-c0cfe7c42e0f', 'Preto', 'G', 34);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de14a130-8209-924a-2667-c0cfe7c42e0f', 'Preto', 'GG', 41);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de14a130-8209-924a-2667-c0cfe7c42e0f', 'Caramelo', 'P', 33);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de14a130-8209-924a-2667-c0cfe7c42e0f', 'Caramelo', 'M', 40);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de14a130-8209-924a-2667-c0cfe7c42e0f', 'Caramelo', 'G', 47);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de14a130-8209-924a-2667-c0cfe7c42e0f', 'Caramelo', 'GG', 54);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de14a130-8209-924a-2667-c0cfe7c42e0f', 'Chocolate', 'P', 46);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de14a130-8209-924a-2667-c0cfe7c42e0f', 'Chocolate', 'M', 53);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de14a130-8209-924a-2667-c0cfe7c42e0f', 'Chocolate', 'G', 10);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de14a130-8209-924a-2667-c0cfe7c42e0f', 'Chocolate', 'GG', 17);
insert into serramoda.produtos (id, fornecedor_id, categoria_id, referencia, nome, descricao, composicao, preco, preco_promocional, destaque, colecao, criado_em)
  values ('de153627-fc21-291b-0851-d16526cbe1ac', 'de01587d-db2c-e0c4-b5f7-bb41774398dc', (select id from serramoda.categorias where nome = 'Casacos e Jaquetas'), 'GC-005', 'Casaco longo de lã', 'Casaco longo de lã da Gramado & Co.. Modelagem testada, acabamento de fábrica e reposição contínua.', '60% lã 40% poliéster', 389.9, null, true, 'Inverno 2027', now() - interval '115 days');
insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values ('de153627-fc21-291b-0851-d16526cbe1ac', 'demo/produtos/gc-005-1.jpg', 'Camel', 0);
insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values ('de153627-fc21-291b-0851-d16526cbe1ac', 'demo/produtos/gc-005-2.jpg', 'Preto', 1);
insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values ('de153627-fc21-291b-0851-d16526cbe1ac', 'demo/produtos/gc-005-3.jpg', 'Cinza mescla', 2);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de153627-fc21-291b-0851-d16526cbe1ac', 'Camel', 'P', 23);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de153627-fc21-291b-0851-d16526cbe1ac', 'Camel', 'M', 30);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de153627-fc21-291b-0851-d16526cbe1ac', 'Camel', 'G', 37);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de153627-fc21-291b-0851-d16526cbe1ac', 'Camel', 'GG', 44);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de153627-fc21-291b-0851-d16526cbe1ac', 'Preto', 'P', 36);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de153627-fc21-291b-0851-d16526cbe1ac', 'Preto', 'M', 43);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de153627-fc21-291b-0851-d16526cbe1ac', 'Preto', 'G', 50);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de153627-fc21-291b-0851-d16526cbe1ac', 'Preto', 'GG', 57);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de153627-fc21-291b-0851-d16526cbe1ac', 'Cinza mescla', 'P', 49);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de153627-fc21-291b-0851-d16526cbe1ac', 'Cinza mescla', 'M', 56);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de153627-fc21-291b-0851-d16526cbe1ac', 'Cinza mescla', 'G', 13);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de153627-fc21-291b-0851-d16526cbe1ac', 'Cinza mescla', 'GG', 20);
insert into serramoda.produtos (id, fornecedor_id, categoria_id, referencia, nome, descricao, composicao, preco, preco_promocional, destaque, colecao, criado_em)
  values ('de1398de-f382-8d75-e066-5dd0fde3f822', 'de01587d-db2c-e0c4-b5f7-bb41774398dc', (select id from serramoda.categorias where nome = 'Casacos e Jaquetas'), 'GC-010', 'Jaqueta puffer matelassê', 'Jaqueta puffer matelassê da Gramado & Co.. Modelagem testada, acabamento de fábrica e reposição contínua.', '100% poliamida', 259.9, null, true, 'Inverno 2027', now() - interval '32 days');
insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values ('de1398de-f382-8d75-e066-5dd0fde3f822', 'demo/produtos/gc-010-1.jpg', 'Preto', 0);
insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values ('de1398de-f382-8d75-e066-5dd0fde3f822', 'demo/produtos/gc-010-2.jpg', 'Off-white', 1);
insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values ('de1398de-f382-8d75-e066-5dd0fde3f822', 'demo/produtos/gc-010-3.jpg', 'Verde musgo', 2);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1398de-f382-8d75-e066-5dd0fde3f822', 'Preto', 'P', 26);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1398de-f382-8d75-e066-5dd0fde3f822', 'Preto', 'M', 33);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1398de-f382-8d75-e066-5dd0fde3f822', 'Preto', 'G', 40);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1398de-f382-8d75-e066-5dd0fde3f822', 'Preto', 'GG', 47);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1398de-f382-8d75-e066-5dd0fde3f822', 'Off-white', 'P', 39);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1398de-f382-8d75-e066-5dd0fde3f822', 'Off-white', 'M', 46);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1398de-f382-8d75-e066-5dd0fde3f822', 'Off-white', 'G', 53);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1398de-f382-8d75-e066-5dd0fde3f822', 'Off-white', 'GG', 10);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1398de-f382-8d75-e066-5dd0fde3f822', 'Verde musgo', 'P', 52);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1398de-f382-8d75-e066-5dd0fde3f822', 'Verde musgo', 'M', 9);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1398de-f382-8d75-e066-5dd0fde3f822', 'Verde musgo', 'G', 16);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1398de-f382-8d75-e066-5dd0fde3f822', 'Verde musgo', 'GG', 23);
insert into serramoda.produtos (id, fornecedor_id, categoria_id, referencia, nome, descricao, composicao, preco, preco_promocional, destaque, colecao, criado_em)
  values ('de1236a9-16eb-ec5d-b8cb-6e57b4a4b556', 'de01587d-db2c-e0c4-b5f7-bb41774398dc', (select id from serramoda.categorias where nome = 'Casacos e Jaquetas'), 'GC-015', 'Colete puffer', 'Colete puffer da Gramado & Co.. Modelagem testada, acabamento de fábrica e reposição contínua.', '100% poliamida', 169.9, null, false, 'Inverno 2027', now() - interval '69 days');
insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values ('de1236a9-16eb-ec5d-b8cb-6e57b4a4b556', 'demo/produtos/gc-015-1.jpg', 'Preto', 0);
insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values ('de1236a9-16eb-ec5d-b8cb-6e57b4a4b556', 'demo/produtos/gc-015-2.jpg', 'Caramelo', 1);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1236a9-16eb-ec5d-b8cb-6e57b4a4b556', 'Preto', 'P', 29);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1236a9-16eb-ec5d-b8cb-6e57b4a4b556', 'Preto', 'M', 36);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1236a9-16eb-ec5d-b8cb-6e57b4a4b556', 'Preto', 'G', 43);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1236a9-16eb-ec5d-b8cb-6e57b4a4b556', 'Preto', 'GG', 50);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1236a9-16eb-ec5d-b8cb-6e57b4a4b556', 'Caramelo', 'P', 42);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1236a9-16eb-ec5d-b8cb-6e57b4a4b556', 'Caramelo', 'M', 49);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1236a9-16eb-ec5d-b8cb-6e57b4a4b556', 'Caramelo', 'G', 56);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1236a9-16eb-ec5d-b8cb-6e57b4a4b556', 'Caramelo', 'GG', 13);
insert into serramoda.produtos (id, fornecedor_id, categoria_id, referencia, nome, descricao, composicao, preco, preco_promocional, destaque, colecao, criado_em)
  values ('de1d783d-b376-22f6-e660-8152833e92d7', 'de01587d-db2c-e0c4-b5f7-bb41774398dc', (select id from serramoda.categorias where nome = 'Casacos e Jaquetas'), 'GC-020', 'Trench coat clássico', 'Trench coat clássico da Gramado & Co.. Modelagem testada, acabamento de fábrica e reposição contínua.', '65% poliéster 35% algodão', 349.9, null, false, 'Inverno 2027', now() - interval '106 days');
insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values ('de1d783d-b376-22f6-e660-8152833e92d7', 'demo/produtos/gc-020-1.jpg', 'Bege', 0);
insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values ('de1d783d-b376-22f6-e660-8152833e92d7', 'demo/produtos/gc-020-2.jpg', 'Preto', 1);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1d783d-b376-22f6-e660-8152833e92d7', 'Bege', 'P', 32);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1d783d-b376-22f6-e660-8152833e92d7', 'Bege', 'M', 39);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1d783d-b376-22f6-e660-8152833e92d7', 'Bege', 'G', 46);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1d783d-b376-22f6-e660-8152833e92d7', 'Bege', 'GG', 53);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1d783d-b376-22f6-e660-8152833e92d7', 'Preto', 'P', 45);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1d783d-b376-22f6-e660-8152833e92d7', 'Preto', 'M', 52);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1d783d-b376-22f6-e660-8152833e92d7', 'Preto', 'G', 9);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1d783d-b376-22f6-e660-8152833e92d7', 'Preto', 'GG', 16);
insert into serramoda.produtos (id, fornecedor_id, categoria_id, referencia, nome, descricao, composicao, preco, preco_promocional, destaque, colecao, criado_em)
  values ('de1d29b4-0ce0-4723-e5bf-1784db5f9690', 'de01587d-db2c-e0c4-b5f7-bb41774398dc', (select id from serramoda.categorias where nome = 'Casacos e Jaquetas'), 'GC-025', 'Blazer suede', 'Blazer suede da Gramado & Co.. Modelagem testada, acabamento de fábrica e reposição contínua.', '100% poliéster', 219.9, null, false, 'Inverno 2027', now() - interval '23 days');
insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values ('de1d29b4-0ce0-4723-e5bf-1784db5f9690', 'demo/produtos/gc-025-1.jpg', 'Caramelo', 0);
insert into serramoda.produto_fotos (produto_id, url, cor, ordem) values ('de1d29b4-0ce0-4723-e5bf-1784db5f9690', 'demo/produtos/gc-025-2.jpg', 'Chocolate', 1);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1d29b4-0ce0-4723-e5bf-1784db5f9690', 'Caramelo', 'P', 35);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1d29b4-0ce0-4723-e5bf-1784db5f9690', 'Caramelo', 'M', 42);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1d29b4-0ce0-4723-e5bf-1784db5f9690', 'Caramelo', 'G', 49);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1d29b4-0ce0-4723-e5bf-1784db5f9690', 'Caramelo', 'GG', 56);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1d29b4-0ce0-4723-e5bf-1784db5f9690', 'Chocolate', 'P', 48);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1d29b4-0ce0-4723-e5bf-1784db5f9690', 'Chocolate', 'M', 55);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1d29b4-0ce0-4723-e5bf-1784db5f9690', 'Chocolate', 'G', 12);
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque) values ('de1d29b4-0ce0-4723-e5bf-1784db5f9690', 'Chocolate', 'GG', 0);

-- BLOCO 04 — FORMAS DE PAGAMENTO
insert into serramoda.condicoes_pagamento (fornecedor_id, forma, prazos, descricao) values
  ('de0b4807-e699-8d30-50b9-0f83f5fa4a0e', 'pix', '0', '3% de desconto já aplicado no fechamento'), ('de0b4807-e699-8d30-50b9-0f83f5fa4a0e', 'cartao', '0', 'Em até 3x sem juros no cartão'),
  ('de0b4807-e699-8d30-50b9-0f83f5fa4a0e', 'boleto', '30/60/90', 'Sujeito ao limite de crédito garantido pelo shopping'), ('de0b4807-e699-8d30-50b9-0f83f5fa4a0e', 'cheque', '30/60/90', 'Cheque da própria loja');
insert into serramoda.condicoes_pagamento (fornecedor_id, forma, prazos, descricao) values
  ('de096860-a3a2-da62-68c4-2795acd16019', 'pix', '0', '3% de desconto já aplicado no fechamento'), ('de096860-a3a2-da62-68c4-2795acd16019', 'cartao', '0', 'Em até 3x sem juros no cartão'),
  ('de096860-a3a2-da62-68c4-2795acd16019', 'boleto', '30/60', 'Sujeito ao limite de crédito garantido pelo shopping');
insert into serramoda.condicoes_pagamento (fornecedor_id, forma, prazos, descricao) values
  ('de03627f-4ead-2167-dded-0aa91dc7e1bd', 'pix', '0', '3% de desconto já aplicado no fechamento'), ('de03627f-4ead-2167-dded-0aa91dc7e1bd', 'cartao', '0', 'Em até 3x sem juros no cartão'),
  ('de03627f-4ead-2167-dded-0aa91dc7e1bd', 'boleto', '30/60/90', 'Sujeito ao limite de crédito garantido pelo shopping');
insert into serramoda.condicoes_pagamento (fornecedor_id, forma, prazos, descricao) values
  ('de0d7445-c584-e44b-b9be-b9510b7bac32', 'pix', '0', '3% de desconto já aplicado no fechamento'), ('de0d7445-c584-e44b-b9be-b9510b7bac32', 'cartao', '0', 'Em até 3x sem juros no cartão'),
  ('de0d7445-c584-e44b-b9be-b9510b7bac32', 'boleto', '30/60', 'Sujeito ao limite de crédito garantido pelo shopping'), ('de0d7445-c584-e44b-b9be-b9510b7bac32', 'cheque', '30/60/90', 'Cheque da própria loja');
insert into serramoda.condicoes_pagamento (fornecedor_id, forma, prazos, descricao) values
  ('de0c2464-c369-c9c4-6c86-741dfa8e2c47', 'pix', '0', '3% de desconto já aplicado no fechamento'), ('de0c2464-c369-c9c4-6c86-741dfa8e2c47', 'cartao', '0', 'Em até 3x sem juros no cartão'),
  ('de0c2464-c369-c9c4-6c86-741dfa8e2c47', 'boleto', '30/60/90', 'Sujeito ao limite de crédito garantido pelo shopping');
insert into serramoda.condicoes_pagamento (fornecedor_id, forma, prazos, descricao) values
  ('de056932-2624-ca0d-0290-62ea1897baa5', 'pix', '0', '3% de desconto já aplicado no fechamento'), ('de056932-2624-ca0d-0290-62ea1897baa5', 'cartao', '0', 'Em até 3x sem juros no cartão'),
  ('de056932-2624-ca0d-0290-62ea1897baa5', 'boleto', '30/60', 'Sujeito ao limite de crédito garantido pelo shopping');
insert into serramoda.condicoes_pagamento (fornecedor_id, forma, prazos, descricao) values
  ('de0ef386-71fe-998a-4395-0ef7d69c82f5', 'pix', '0', '3% de desconto já aplicado no fechamento'), ('de0ef386-71fe-998a-4395-0ef7d69c82f5', 'cartao', '0', 'Em até 3x sem juros no cartão'),
  ('de0ef386-71fe-998a-4395-0ef7d69c82f5', 'boleto', '30/60/90', 'Sujeito ao limite de crédito garantido pelo shopping'), ('de0ef386-71fe-998a-4395-0ef7d69c82f5', 'cheque', '30/60/90', 'Cheque da própria loja');
insert into serramoda.condicoes_pagamento (fornecedor_id, forma, prazos, descricao) values
  ('de0b0a64-f0f4-5717-b212-4c6085a0a134', 'pix', '0', '3% de desconto já aplicado no fechamento'), ('de0b0a64-f0f4-5717-b212-4c6085a0a134', 'cartao', '0', 'Em até 3x sem juros no cartão'),
  ('de0b0a64-f0f4-5717-b212-4c6085a0a134', 'boleto', '30/60', 'Sujeito ao limite de crédito garantido pelo shopping');
insert into serramoda.condicoes_pagamento (fornecedor_id, forma, prazos, descricao) values
  ('de0e8c34-5eea-2bd1-9784-899590eec799', 'pix', '0', '3% de desconto já aplicado no fechamento'), ('de0e8c34-5eea-2bd1-9784-899590eec799', 'cartao', '0', 'Em até 3x sem juros no cartão'),
  ('de0e8c34-5eea-2bd1-9784-899590eec799', 'boleto', '30/60/90', 'Sujeito ao limite de crédito garantido pelo shopping');
insert into serramoda.condicoes_pagamento (fornecedor_id, forma, prazos, descricao) values
  ('de01587d-db2c-e0c4-b5f7-bb41774398dc', 'pix', '0', '3% de desconto já aplicado no fechamento'), ('de01587d-db2c-e0c4-b5f7-bb41774398dc', 'cartao', '0', 'Em até 3x sem juros no cartão'),
  ('de01587d-db2c-e0c4-b5f7-bb41774398dc', 'boleto', '30/60', 'Sujeito ao limite de crédito garantido pelo shopping'), ('de01587d-db2c-e0c4-b5f7-bb41774398dc', 'cheque', '30/60/90', 'Cheque da própria loja');

-- BLOCO 05 — LOJISTAS
insert into serramoda.lojistas (id, nome_fantasia, razao_social, cnpj, whatsapp, email, cidade, uf, afiliado_id, limite_credito, situacao, markup_padrao, criado_em)
  values ('de3cc56f-6d2b-605a-84f9-d47ed34785e7', 'Boutique Demo', 'Boutique Demo Comércio de Roupas Ltda', '90000000000199', '41997000000', 'boutiquedemo@exemplo.com.br', 'Curitiba', 'PR', null, 80000, 'aprovado', 2.2, now() - interval '120 days');
insert into serramoda.lojistas (id, nome_fantasia, razao_social, cnpj, whatsapp, email, cidade, uf, afiliado_id, limite_credito, situacao, markup_padrao, criado_em)
  values ('de30a982-9d1e-ca84-620d-fad9fc454ae3', 'Empório da Moda', 'Empório da Moda Comércio de Roupas Ltda', '91000000000101', '42997001337', 'emporiodamoda@exemplo.com.br', 'Joinville', 'SC', 'de442da1-f0df-aa93-5553-9dfcdc0165ff', 45000, 'aprovado', 2.4, now() - interval '129 days');
insert into serramoda.lojistas (id, nome_fantasia, razao_social, cnpj, whatsapp, email, cidade, uf, afiliado_id, limite_credito, situacao, markup_padrao, criado_em)
  values ('de37368c-5716-b431-8fa9-7e48acf03c71', 'Maria Bonita Modas', 'Maria Bonita Modas Comércio de Roupas Ltda', '91000000000202', '43997002674', 'mariabonitamodas@exemplo.com.br', 'Londrina', 'PR', 'de487120-5d5b-3a9f-9fd2-4a4c41d26606', 24000, 'aprovado', 2, now() - interval '138 days');
insert into serramoda.lojistas (id, nome_fantasia, razao_social, cnpj, whatsapp, email, cidade, uf, afiliado_id, limite_credito, situacao, markup_padrao, criado_em)
  values ('de3fc7f6-4066-ec56-eb90-20964777546e', 'Estilo Sul', 'Estilo Sul Comércio de Roupas Ltda', '91000000000303', '44997004011', 'estilosul@exemplo.com.br', 'Pelotas', 'RS', null, 36000, 'aprovado', 2.5, now() - interval '147 days');
insert into serramoda.lojistas (id, nome_fantasia, razao_social, cnpj, whatsapp, email, cidade, uf, afiliado_id, limite_credito, situacao, markup_padrao, criado_em)
  values ('de3e1f3d-4a99-ec8e-4d2d-78de09cd28a1', 'Vitrine Fashion', 'Vitrine Fashion Comércio de Roupas Ltda', '91000000000404', '45997005348', 'vitrinefashion@exemplo.com.br', 'Campinas', 'SP', 'de47f8a4-812a-360c-a21c-9278b5771283', 60000, 'aprovado', 2.2, now() - interval '156 days');
insert into serramoda.lojistas (id, nome_fantasia, razao_social, cnpj, whatsapp, email, cidade, uf, afiliado_id, limite_credito, situacao, markup_padrao, criado_em)
  values ('de3dd293-fb5e-3ae1-23be-7eef26b714ff', 'Ponto Chic', 'Ponto Chic Comércio de Roupas Ltda', '91000000000505', '46997006685', 'pontochic@exemplo.com.br', 'Uberlândia', 'MG', 'de442da1-f0df-aa93-5553-9dfcdc0165ff', 30000, 'aprovado', 2.4, now() - interval '165 days');
insert into serramoda.lojistas (id, nome_fantasia, razao_social, cnpj, whatsapp, email, cidade, uf, afiliado_id, limite_credito, situacao, markup_padrao, criado_em)
  values ('de36242e-2762-eb66-fde9-96fa354d5487', 'Closet da Ju', 'Closet da Ju Comércio de Roupas Ltda', '91000000000606', '47997008022', 'closetdaju@exemplo.com.br', 'Chapecó', 'SC', null, 18000, 'aprovado', 2, now() - interval '174 days');
insert into serramoda.lojistas (id, nome_fantasia, razao_social, cnpj, whatsapp, email, cidade, uf, afiliado_id, limite_credito, situacao, markup_padrao, criado_em)
  values ('de3b8376-8541-99e3-0514-64279f1eaf2c', 'Armazém Fashion', 'Armazém Fashion Comércio de Roupas Ltda', '91000000000707', '48997009359', 'armazemfashion@exemplo.com.br', 'Ribeirão Preto', 'SP', 'de46f863-9729-dc19-ea87-1cba57641db8', 54000, 'aprovado', 2.5, now() - interval '183 days');
insert into serramoda.lojistas (id, nome_fantasia, razao_social, cnpj, whatsapp, email, cidade, uf, afiliado_id, limite_credito, situacao, markup_padrao, criado_em)
  values ('de3ab8ba-0b06-a95e-f896-f3122a54add3', 'Bella Store', 'Bella Store Comércio de Roupas Ltda', '91000000000808', '49997010696', 'bellastore@exemplo.com.br', 'Goiânia', 'GO', 'de47f8a4-812a-360c-a21c-9278b5771283', 27000, 'aprovado', 2.2, now() - interval '192 days');
insert into serramoda.lojistas (id, nome_fantasia, razao_social, cnpj, whatsapp, email, cidade, uf, afiliado_id, limite_credito, situacao, markup_padrao, criado_em)
  values ('de315552-c734-092b-aed6-4c97cd4ca1a6', 'Moda & Cia', 'Moda & Cia Comércio de Roupas Ltda', '91000000000909', '50997012033', 'modacia@exemplo.com.br', 'Cascavel', 'PR', null, 21000, 'aprovado', 2.4, now() - interval '201 days');
insert into serramoda.lojistas (id, nome_fantasia, razao_social, cnpj, whatsapp, email, cidade, uf, afiliado_id, limite_credito, situacao, markup_padrao, criado_em)
  values ('de326c46-cb6d-9fb8-662b-26176c119b71', 'Fio de Ouro', 'Fio de Ouro Comércio de Roupas Ltda', '91000000001010', '51997013370', 'fiodeouro@exemplo.com.br', 'Santa Maria', 'RS', 'de487120-5d5b-3a9f-9fd2-4a4c41d26606', 15000, 'aprovado', 2, now() - interval '210 days');
insert into serramoda.lojistas (id, nome_fantasia, razao_social, cnpj, whatsapp, email, cidade, uf, afiliado_id, limite_credito, situacao, markup_padrao, criado_em)
  values ('de3776c9-5a3e-3d76-3ec3-dcfea2d14521', 'Lojas Aurora', 'Lojas Aurora Comércio de Roupas Ltda', '91000000001111', '52997014707', 'lojasaurora@exemplo.com.br', 'Blumenau', 'SC', 'de46f863-9729-dc19-ea87-1cba57641db8', 42000, 'aprovado', 2.5, now() - interval '219 days');
insert into serramoda.lojistas (id, nome_fantasia, razao_social, cnpj, whatsapp, email, cidade, uf, afiliado_id, limite_credito, situacao, markup_padrao, criado_em)
  values ('de34d4ea-27e8-106a-0c3c-167822d06726', 'Charme Feminino', 'Charme Feminino Comércio de Roupas Ltda', '91000000001212', '53997016044', 'charmefeminino@exemplo.com.br', 'Campo Grande', 'MS', null, 18000, 'aprovado', 2.2, now() - interval '228 days');
insert into serramoda.lojistas (id, nome_fantasia, razao_social, cnpj, whatsapp, email, cidade, uf, afiliado_id, limite_credito, situacao, markup_padrao, criado_em)
  values ('de3c6149-aef4-1dbb-f3a9-3a9376fd01be', 'Casa das Malhas', 'Casa das Malhas Comércio de Roupas Ltda', '91000000001313', '54997017381', 'casadasmalhas@exemplo.com.br', 'Passo Fundo', 'RS', 'de442da1-f0df-aa93-5553-9dfcdc0165ff', 33000, 'aprovado', 2.4, now() - interval '237 days');
insert into serramoda.lojistas (id, nome_fantasia, razao_social, cnpj, whatsapp, email, cidade, uf, afiliado_id, limite_credito, situacao, markup_padrao, criado_em)
  values ('de372165-356d-a039-42dd-c2c54f40a281', 'Atelier Rosa', 'Atelier Rosa Comércio de Roupas Ltda', '91000000001414', '55997018718', 'atelierrosa@exemplo.com.br', 'Sorocaba', 'SP', 'de487120-5d5b-3a9f-9fd2-4a4c41d26606', 24000, 'aprovado', 2, now() - interval '246 days');
insert into serramoda.lojistas (id, nome_fantasia, razao_social, cnpj, whatsapp, email, cidade, uf, afiliado_id, limite_credito, situacao, markup_padrao, criado_em)
  values ('de3aa4e9-51b2-2ea4-6e5e-2424c0a9a499', 'Kids & Teens', 'Kids & Teens Comércio de Roupas Ltda', '91000000001515', '56997020055', 'kidsteens@exemplo.com.br', 'Florianópolis', 'SC', null, 21000, 'aprovado', 2.5, now() - interval '255 days');
insert into serramoda.lojistas (id, nome_fantasia, razao_social, cnpj, whatsapp, email, cidade, uf, afiliado_id, limite_credito, situacao, markup_padrao, criado_em)
  values ('de3cda15-e57a-4e7e-ecbe-55eac04d56f9', 'Elegance', 'Elegance Comércio de Roupas Ltda', '91000000001616', '57997021392', 'elegance@exemplo.com.br', 'Belo Horizonte', 'MG', 'de47f8a4-812a-360c-a21c-9278b5771283', 48000, 'aprovado', 2.2, now() - interval '264 days');
insert into serramoda.lojistas (id, nome_fantasia, razao_social, cnpj, whatsapp, email, cidade, uf, afiliado_id, limite_credito, situacao, markup_padrao, criado_em)
  values ('de3dc28c-64d8-3eb3-622d-5677b2a26989', 'Point da Moda', 'Point da Moda Comércio de Roupas Ltda', '91000000001717', '58997022729', 'pointdamoda@exemplo.com.br', 'Cuiabá', 'MT', 'de442da1-f0df-aa93-5553-9dfcdc0165ff', 15000, 'aprovado', 2.4, now() - interval '273 days');
insert into serramoda.lojistas (id, nome_fantasia, razao_social, cnpj, whatsapp, email, cidade, uf, afiliado_id, limite_credito, situacao, markup_padrao, criado_em)
  values ('de35d6a6-f111-c9fa-9f0d-3c5471f130b4', 'Look Certo', 'Look Certo Comércio de Roupas Ltda', '91000000001818', '59997024066', 'lookcerto@exemplo.com.br', 'Maringá', 'PR', null, 27000, 'aprovado', 2, now() - interval '282 days');
insert into serramoda.lojistas (id, nome_fantasia, razao_social, cnpj, whatsapp, email, cidade, uf, afiliado_id, limite_credito, situacao, markup_padrao, criado_em)
  values ('de353030-9732-d9fc-2876-b72bf48227b2', 'Ventura Modas', 'Ventura Modas Comércio de Roupas Ltda', '91000000001919', '60997025403', 'venturamodas@exemplo.com.br', 'Novo Hamburgo', 'RS', 'de46f863-9729-dc19-ea87-1cba57641db8', 30000, 'aprovado', 2.5, now() - interval '291 days');
insert into serramoda.lojistas (id, nome_fantasia, razao_social, cnpj, whatsapp, email, cidade, uf, afiliado_id, limite_credito, situacao, markup_padrao, criado_em)
  values ('de33460e-dbec-4faf-408c-098048922d73', 'Vila Fashion', 'Vila Fashion Comércio de Roupas Ltda', '91000000002020', '61997026740', 'vilafashion@exemplo.com.br', 'Brasília', 'DF', 'de47f8a4-812a-360c-a21c-9278b5771283', 36000, 'aprovado', 2.2, now() - interval '300 days');
insert into serramoda.lojistas (id, nome_fantasia, razao_social, cnpj, whatsapp, email, cidade, uf, afiliado_id, limite_credito, situacao, markup_padrao, criado_em)
  values ('de3ae0f9-47f8-761c-7adc-484f8f88ea44', 'Studio M', 'Studio M Comércio de Roupas Ltda', '91000000002121', '62997028077', 'studiom@exemplo.com.br', 'São José do Rio Preto', 'SP', null, 24000, 'aprovado', 2.4, now() - interval '309 days');
insert into serramoda.lojistas (id, nome_fantasia, razao_social, cnpj, whatsapp, email, cidade, uf, afiliado_id, limite_credito, situacao, markup_padrao, criado_em)
  values ('de346e2e-d58e-b5ed-632f-9a88d74bb630', 'Nova Era Modas', 'Nova Era Modas Comércio de Roupas Ltda', '91000000010100', '63997029414', 'novaeramodas@exemplo.com.br', 'Palmas', 'TO', 'de47f8a4-812a-360c-a21c-9278b5771283', 0, 'pendente', 2, now() - interval '4 days');
insert into serramoda.lojistas (id, nome_fantasia, razao_social, cnpj, whatsapp, email, cidade, uf, afiliado_id, limite_credito, situacao, markup_padrao, criado_em)
  values ('de336a63-e360-0746-ab5f-b29566869b13', 'Raízes Store', 'Raízes Store Comércio de Roupas Ltda', '91000000010201', '64997030751', 'raizesstore@exemplo.com.br', 'Lages', 'SC', 'de442da1-f0df-aa93-5553-9dfcdc0165ff', 0, 'pendente', 2.5, now() - interval '5 days');
insert into serramoda.lojistas (id, nome_fantasia, razao_social, cnpj, whatsapp, email, cidade, uf, afiliado_id, limite_credito, situacao, markup_padrao, criado_em)
  values ('de36bf35-fe64-231c-8d25-e5fd0c899a4a', 'Bossa Moda', 'Bossa Moda Comércio de Roupas Ltda', '91000000010302', '65997032088', 'bossamoda@exemplo.com.br', 'Vitória', 'ES', 'de487120-5d5b-3a9f-9fd2-4a4c41d26606', 0, 'pendente', 2.2, now() - interval '6 days');
insert into serramoda.condicoes_pagamento (fornecedor_id, lojista_id, forma, prazos, descricao) values
  ('de096860-a3a2-da62-68c4-2795acd16019', 'de3cc56f-6d2b-605a-84f9-d47ed34785e7', 'boleto', '30/60/90/120', 'Condição especial para cliente fiel'),
  ('de096860-a3a2-da62-68c4-2795acd16019', 'de30a982-9d1e-ca84-620d-fad9fc454ae3', 'boleto', '45/75/105', 'Condição especial negociada'),
  ('de0b4807-e699-8d30-50b9-0f83f5fa4a0e', 'de3cc56f-6d2b-605a-84f9-d47ed34785e7', 'boleto', '28/56/84/112', 'Condição especial — compras acima de R$ 2 mil');

-- BLOCO 06 — CAMPANHAS DO SHOPPING E DOS FORNECEDORES
insert into serramoda.promocoes (id, fornecedor_id, titulo, descricao, banner_url, desconto_pct, inicio, fim) values ('de2f5c1a-0b52-2327-4a7c-19a3f272a765', null, 'Esquenta Inverno 2027', 'Tricô, casacos e lançamentos com preço de fábrica', 'demo/banners/inverno.jpg', 20, now() - interval '3 days', now() + interval '30 days');
insert into serramoda.promocao_produtos (promocao_id, produto_id) values ('de2f5c1a-0b52-2327-4a7c-19a3f272a765', 'de11014c-2fef-9cfd-2a04-abed736369ea');
insert into serramoda.promocao_produtos (promocao_id, produto_id) values ('de2f5c1a-0b52-2327-4a7c-19a3f272a765', 'de1dc425-ae44-7768-ced5-1934d1a20e09');
insert into serramoda.promocao_produtos (promocao_id, produto_id) values ('de2f5c1a-0b52-2327-4a7c-19a3f272a765', 'de14a130-8209-924a-2667-c0cfe7c42e0f');
insert into serramoda.promocao_produtos (promocao_id, produto_id) values ('de2f5c1a-0b52-2327-4a7c-19a3f272a765', 'de1c5ccf-4912-f5ca-cb14-f6d98bb35191');
insert into serramoda.promocao_produtos (promocao_id, produto_id) values ('de2f5c1a-0b52-2327-4a7c-19a3f272a765', 'de15449a-90d3-ca72-6490-a9b1f0a5e3a4');
insert into serramoda.promocao_produtos (promocao_id, produto_id) values ('de2f5c1a-0b52-2327-4a7c-19a3f272a765', 'de1bb3fb-cea4-2529-b06f-6d357dbba1b9');
insert into serramoda.promocao_produtos (promocao_id, produto_id) values ('de2f5c1a-0b52-2327-4a7c-19a3f272a765', 'de1c7ca4-2cf8-c21c-dc5e-091747dc6192');
insert into serramoda.promocoes (id, fornecedor_id, titulo, descricao, banner_url, desconto_pct, inicio, fim) values ('de2d9e75-3c80-54cc-6145-6ac7fac1ac89', null, 'Black Week Serra Moda', 'Uma semana de ofertas em todo o shopping', 'demo/banners/black.jpg', 30, now() - interval '3 days', now() + interval '6 days');
insert into serramoda.promocao_produtos (promocao_id, produto_id) values ('de2d9e75-3c80-54cc-6145-6ac7fac1ac89', 'de1842db-ad4d-48b5-98ae-9a621788bab7');
insert into serramoda.promocao_produtos (promocao_id, produto_id) values ('de2d9e75-3c80-54cc-6145-6ac7fac1ac89', 'de12101b-9ba3-ad2a-87b3-b9a0d4723623');
insert into serramoda.promocao_produtos (promocao_id, produto_id) values ('de2d9e75-3c80-54cc-6145-6ac7fac1ac89', 'de11c357-94d6-7526-2cb3-fe58c1e18ded');
insert into serramoda.promocao_produtos (promocao_id, produto_id) values ('de2d9e75-3c80-54cc-6145-6ac7fac1ac89', 'de147f1b-fb81-809a-1971-5c1ddc08c430');
insert into serramoda.promocao_produtos (promocao_id, produto_id) values ('de2d9e75-3c80-54cc-6145-6ac7fac1ac89', 'de1c7ca4-2cf8-c21c-dc5e-091747dc6192');
insert into serramoda.promocao_produtos (promocao_id, produto_id) values ('de2d9e75-3c80-54cc-6145-6ac7fac1ac89', 'de14a130-8209-924a-2667-c0cfe7c42e0f');
insert into serramoda.promocoes (id, fornecedor_id, titulo, descricao, banner_url, desconto_pct, inicio, fim) values ('de22589b-1ced-4dec-bf88-78d0c3b7986f', 'de03627f-4ead-2167-dded-0aa91dc7e1bd', 'Semana do Jeans', 'Frete grátis acima de 30 peças', 'demo/banners/jeans.jpg', 10, now() - interval '3 days', now() + interval '12 days');
insert into serramoda.promocao_produtos (promocao_id, produto_id) values ('de22589b-1ced-4dec-bf88-78d0c3b7986f', 'de159e00-cb3b-78b9-40eb-27553caa778f');
insert into serramoda.promocao_produtos (promocao_id, produto_id) values ('de22589b-1ced-4dec-bf88-78d0c3b7986f', 'de15833d-7ee9-8012-48a4-05f2dfbac402');
insert into serramoda.promocao_produtos (promocao_id, produto_id) values ('de22589b-1ced-4dec-bf88-78d0c3b7986f', 'de197c4e-7344-ec1d-6531-6a4d829538d9');
insert into serramoda.promocao_produtos (promocao_id, produto_id) values ('de22589b-1ced-4dec-bf88-78d0c3b7986f', 'de10f1fa-f407-b7e5-5951-1b4b57fcdd04');

-- BLOCO 07 — PRODUTOS IMPULSIONADOS (mídia paga)
insert into serramoda.impulsionamentos (fornecedor_id, produto_id, inicio, fim, valor_diario, status, impressoes, cliques) values ('de096860-a3a2-da62-68c4-2795acd16019', 'de13c10a-891b-305e-56b1-9e8dc5a8b7db', current_date - 10, current_date + 20, 25, 'ativo', 4120, 312);
insert into serramoda.impulsionamentos (fornecedor_id, produto_id, inicio, fim, valor_diario, status, impressoes, cliques) values ('de01587d-db2c-e0c4-b5f7-bb41774398dc', 'de1398de-f382-8d75-e066-5dd0fde3f822', current_date - 10, current_date + 20, 40, 'ativo', 3880, 287);
insert into serramoda.impulsionamentos (fornecedor_id, produto_id, inicio, fim, valor_diario, status, impressoes, cliques) values ('de0b4807-e699-8d30-50b9-0f83f5fa4a0e', 'de12da06-e958-43d9-846e-9017f648c1ff', current_date - 10, current_date + 20, 30, 'ativo', 3010, 241);
insert into serramoda.impulsionamentos (fornecedor_id, produto_id, inicio, fim, valor_diario, status, impressoes, cliques) values ('de03627f-4ead-2167-dded-0aa91dc7e1bd', 'de15833d-7ee9-8012-48a4-05f2dfbac402', current_date - 10, current_date + 20, 20, 'ativo', 2210, 133);
insert into serramoda.impulsionamentos (fornecedor_id, produto_id, inicio, fim, valor_diario, status, impressoes, cliques) values ('de0c2464-c369-c9c4-6c86-741dfa8e2c47', 'de171345-fe63-4064-479b-4939ec65af7d', current_date - 10, current_date + 20, 15, 'ativo', 1890, 120);
insert into serramoda.impulsionamentos (fornecedor_id, produto_id, inicio, fim, valor_diario, status, impressoes, cliques) values ('de0ef386-71fe-998a-4395-0ef7d69c82f5', 'de1c5ccf-4912-f5ca-cb14-f6d98bb35191', current_date - 10, current_date + 20, 20, 'pendente', 0, 0);

-- BLOCO 08 — UM ANO DE PEDIDOS, TÍTULOS E HISTÓRICO
-- =====================================================================
-- SIMULADOR DE 12 MESES DE OPERAÇÃO (usado pelo gerador da demonstração)
-- =====================================================================

-- 8.1 Função temporária que cria um pedido completo
create or replace function serramoda._demo_pedido(p_loj uuid, p_forn uuid, p_idade double precision, p_status text default null)
returns uuid language plpgsql as $$
declare
  v_loj  serramoda.lojistas%rowtype;
  v_forn serramoda.fornecedores%rowtype;
  v_prod record; v_var record;
  v_ped uuid; v_d timestamptz; v_st text; v_forma text; v_prazos text; v_orig text; v_r numeric; v_afil numeric := 0;
begin
  select * into v_loj from serramoda.lojistas where id = p_loj;
  select * into v_forn from serramoda.fornecedores where id = p_forn;
  v_d := now() - make_interval(secs => (p_idade * 86400)::int);

  -- status conforme a idade do pedido
  v_r := random();
  v_st := coalesce(p_status, case
    when p_idade > 25 then case when v_r < 0.04 then 'cancelado' else 'entregue' end
    when p_idade > 10 then case when v_r < 0.65 then 'entregue' else 'enviado' end
    when p_idade > 4  then case when v_r < 0.4 then 'enviado' when v_r < 0.75 then 'em_separacao' else 'confirmado' end
    else case when v_r < 0.55 then 'novo' else 'confirmado' end end);

  -- canal: a participação online cresce de ~35% para ~85% ao longo do ano
  v_orig := case when random() < 0.35 + 0.5 * (1 - least(p_idade, 365) / 365.0) then 'plataforma' else 'presencial' end;

  v_r := random();
  if v_r < 0.33 then v_forma := 'pix'; v_prazos := '0';
  elsif v_r < 0.48 then v_forma := 'cartao'; v_prazos := '0';
  elsif v_r < 0.9 then v_forma := 'boleto'; v_prazos := (array['30/60/90','30/60','28/56/84'])[1 + floor(random() * 3)::int];
  else v_forma := 'cheque'; v_prazos := '30/60/90'; end if;

  if v_loj.afiliado_id is not null then
    select comissao_pct into v_afil from serramoda.afiliados where id = v_loj.afiliado_id;
  end if;

  insert into serramoda.pedidos (lojista_id, fornecedor_id, afiliado_id, origem, status, forma_pagamento, prazos, subtotal,
                                 comissao_shopping_pct, comissao_afiliado_pct, criado_em, atualizado_em,
                                 confirmado_em, enviado_em, entregue_em, cancelado_em, transportadora, codigo_rastreio)
  values (p_loj, p_forn, v_loj.afiliado_id, v_orig, v_st, v_forma, v_prazos, 0, v_forn.comissao_pct, coalesce(v_afil, 0), v_d, v_d,
          case when v_st not in ('novo','cancelado') then v_d + interval '5 hours' end,
          case when v_st in ('enviado','entregue') then v_d + interval '2 days' end,
          case when v_st = 'entregue' then v_d + interval '7 days' end,
          case when v_st = 'cancelado' then v_d + interval '1 day' end,
          case when v_st in ('enviado','entregue') then (array['Correios','Jamef','Braspress','Rodonaves'])[1 + floor(random() * 4)::int] end,
          case when v_st in ('enviado','entregue') then 'BR' || (100000000 + floor(random() * 899999999))::bigint end)
  returning id into v_ped;

  for v_prod in select * from serramoda.produtos where fornecedor_id = p_forn and ativo order by random() limit 2 + floor(random() * 4)::int loop
    for v_var in select * from serramoda.produto_variacoes where produto_id = v_prod.id order by random() limit 1 + floor(random() * 3)::int loop
      insert into serramoda.pedido_itens (pedido_id, produto_id, variacao_id, referencia, nome, cor, tamanho, quantidade, preco_unitario)
      values (v_ped, v_prod.id, v_var.id, v_prod.referencia, v_prod.nome, v_var.cor, v_var.tamanho,
              (array[2,3,4,4,5,6,6,8,10,12])[1 + floor(random() * 10)::int], coalesce(v_prod.preco_promocional, v_prod.preco));
    end loop;
  end loop;

  update serramoda.pedidos set
    subtotal = (select coalesce(sum(total), 0) from serramoda.pedido_itens where pedido_id = v_ped),
    frete = case when v_st not in ('novo','cancelado') then round((15 + random() * 55)::numeric, 0) else 0 end
  where id = v_ped;

  insert into serramoda.pedido_historico (pedido_id, status, observacao, criado_em, criado_por)
  values (v_ped, 'novo', case when v_orig = 'plataforma' then 'Pedido feito pelo app' else 'Venda presencial registrada' end, v_d, null);
  if v_st not in ('novo','cancelado') then
    insert into serramoda.pedido_historico (pedido_id, status, criado_em, criado_por) values (v_ped, 'confirmado', v_d + interval '5 hours', null);
    perform serramoda.gerar_titulos(v_ped);
  end if;
  if v_st in ('em_separacao','enviado','entregue') then
    insert into serramoda.pedido_historico (pedido_id, status, criado_em, criado_por) values (v_ped, 'em_separacao', v_d + interval '1 day', null); end if;
  if v_st in ('enviado','entregue') then
    insert into serramoda.pedido_historico (pedido_id, status, observacao, criado_em, criado_por) values (v_ped, 'enviado', 'Mercadoria despachada', v_d + interval '2 days', null); end if;
  if v_st = 'entregue' then
    insert into serramoda.pedido_historico (pedido_id, status, criado_em, criado_por) values (v_ped, 'entregue', v_d + interval '7 days', null); end if;
  if v_st = 'cancelado' then
    update serramoda.pedidos set motivo_cancelamento = 'Lojista desistiu da compra' where id = v_ped;
    insert into serramoda.pedido_historico (pedido_id, status, observacao, criado_em, criado_por) values (v_ped, 'cancelado', 'Lojista desistiu da compra', v_d + interval '1 day', null); end if;
  return v_ped;
end $$;

-- 8.2 Gera os pedidos
do $$
declare
  v_lojas uuid[]; v_forns uuid[]; v_demo uuid; v_la uuid; i int; v_idade double precision;
begin
  perform setseed(0.27);
  select array_agg(id order by nome_fantasia) into v_lojas from serramoda.lojistas where id::text like 'de3%' and situacao = 'aprovado';
  select array_agg(id order by nome_fantasia) into v_forns from serramoda.fornecedores where id::text like 'de0%';
  select id into v_demo from serramoda.lojistas where cnpj = '90000000000199';
  select id into v_la from serramoda.fornecedores where nome_fantasia = 'Lã & Lume';

  -- ~700 pedidos no ano, com mais volume nos meses recentes (crescimento)
  for i in 1..700 loop
    v_idade := 365 * power(random(), 1.5);
    perform serramoda._demo_pedido(v_lojas[1 + floor(random() * array_length(v_lojas, 1))::int],
                                   v_forns[1 + floor(random() * array_length(v_forns, 1))::int], v_idade);
  end loop;
  -- Histórico da Boutique Demo (a loja do login de demonstração)
  for i in 1..22 loop
    perform serramoda._demo_pedido(v_demo, v_forns[1 + floor(random() * array_length(v_forns, 1))::int], 6 + random() * 300);
  end loop;
  perform serramoda._demo_pedido(v_demo, v_la, 1.5, 'novo');
  perform serramoda._demo_pedido(v_demo, v_forns[3], 6, 'enviado');
  -- Pedidos novos e para enviar na Lã & Lume (o fornecedor do login de demonstração)
  for i in 1..4 loop perform serramoda._demo_pedido(v_lojas[2 + i * 3], v_la, random() * 2, 'novo'); end loop;
  for i in 1..3 loop perform serramoda._demo_pedido(v_lojas[3 + i * 4], v_la, 2 + random() * 3, 'confirmado'); end loop;
end $$;

-- 8.3 Pagamentos: quase tudo que venceu foi pago; sobram alguns atrasos
update serramoda.titulos set status = 'pago', valor_pago = valor,
       pago_em = vencimento + (floor(random() * 6) - 2)::int
 where status = 'aberto' and vencimento < current_date - 1
   and (random() < 0.995 or lojista_id = (select id from serramoda.lojistas where cnpj = '90000000000199'));

-- 8.4 Garantia do shopping: 2 inadimplências em análise e 1 já coberta
with v as (select t.id, row_number() over (order by t.vencimento) n from serramoda.titulos t
            where t.status = 'aberto' and t.vencimento < current_date - 10
              and t.lojista_id <> (select id from serramoda.lojistas where cnpj = '90000000000199') limit 3)
update serramoda.titulos t set status = case when v.n = 3 then 'coberto' else 'inadimplente' end from v where v.id = t.id;
insert into serramoda.inadimplencias (titulo_id, observacao, registrada_em, status, valor_coberto, decisao, decidida_em)
select id, 'Boleto não pago e cliente sem retorno no WhatsApp', now() - interval '3 days',
       case when status = 'coberto' then 'coberta' else 'em_analise' end,
       case when status = 'coberto' then valor end,
       case when status = 'coberto' then 'Garantia acionada — venda registrada no sistema' end,
       case when status = 'coberto' then now() - interval '1 day' end
  from serramoda.titulos where status in ('inadimplente','coberto') and fornecedor_id::text like 'de0%';

-- 8.5 Visitas agendadas ao shopping
insert into serramoda.visitas (lojista_id, afiliado_id, data, pessoas, observacao, status)
select id, afiliado_id, current_date + (row_number() over (order by nome_fantasia))::int * 3, 2, 'Excursão de compras de inverno',
       case when random() < 0.5 then 'confirmada' else 'solicitada' end
  from serramoda.lojistas where id::text like 'de3%' and afiliado_id is not null and situacao = 'aprovado' limit 5;

-- 8.6 Carrinho e favoritos da Boutique Demo
insert into serramoda.favoritos (lojista_id, produto_id)
select (select id from serramoda.lojistas where cnpj = '90000000000199'), id from serramoda.produtos
 where referencia in ('LL-201','GC-005','AV-101','CJ-310','FV-915');

-- 8.7 Cashback dos pedidos entregues (pago por cada marca, regra da migração 009)
insert into serramoda.cashback_movimentos (lojista_id, fornecedor_id, pedido_id, tipo, valor, descricao, criado_em)
select p.lojista_id, p.fornecedor_id, p.id, 'credito', round((p.subtotal - p.desconto) * coalesce(p.cashback_pct, f.cashback_pct) / 100, 2),
       'Cashback do pedido nº ' || p.numero, coalesce(p.entregue_em, p.criado_em)
  from serramoda.pedidos p join serramoda.fornecedores f on f.id = p.fornecedor_id
 where p.status = 'entregue' and p.fornecedor_id::text like 'de0%'
   and round((p.subtotal - p.desconto) * coalesce(p.cashback_pct, f.cashback_pct) / 100, 2) > 0
on conflict do nothing;

-- 8.8 Garantia das vendas em cheque/boleto (regra da migração 010):
--     as que já andaram ficam aprovadas; as novas ficam na fila do shopping
update serramoda.pedidos
   set garantia_status = case when status = 'novo' then 'pendente' else 'aprovada' end,
       garantia_observacao = case when status = 'novo' then null else 'Aprovada pelo shopping' end,
       garantia_decidida_em = case when status = 'novo' then null else coalesce(confirmado_em, criado_em) end
 where fornecedor_id::text like 'de0%' and serramoda.precisa_aprovar_garantia(forma_pagamento) and status <> 'cancelado';

drop function serramoda._demo_pedido(uuid, uuid, double precision, text);


-- BLOCO 09 — ACESSOS DO LOGIN DE DEMONSTRAÇÃO (lojista + fornecedor + shopping)
insert into serramoda.membros (user_id, lojista_id, papel)
  select id, 'de3cc56f-6d2b-605a-84f9-d47ed34785e7', 'dono' from auth.users where email = 'lojista.demo@example.com';
insert into serramoda.membros (user_id, fornecedor_id, papel)
  select id, 'de096860-a3a2-da62-68c4-2795acd16019', 'dono' from auth.users where email = 'lojista.demo@example.com';
insert into serramoda.plataforma_admins (email, nome) values ('lojista.demo@example.com', 'Demonstração')
  on conflict (email) do nothing;

-- Campanhas no formato de arte (cor, subtítulo e chamada; sem banner pronto)
set local session_replication_role = replica;   -- sem o gatilho de aprovação: campanhas de demonstração já aprovadas
update serramoda.promocoes set banner_url = null, subtitulo = descricao, chamada = 'Ver ofertas', aprovacao = 'aprovada', cor_fundo = '#5a3330' where id = 'de2f5c1a-0b52-2327-4a7c-19a3f272a765';
update serramoda.promocoes set banner_url = null, subtitulo = descricao, chamada = 'Aproveitar', aprovacao = 'aprovada', cor_fundo = '#0b0a0b' where id = 'de2d9e75-3c80-54cc-6145-6ac7fac1ac89';
update serramoda.promocoes set banner_url = null, subtitulo = descricao, chamada = 'Ver jeans', aprovacao = 'aprovada', cor_fundo = '#1f3a5f' where id = 'de22589b-1ced-4dec-bf88-78d0c3b7986f';

-- Aluguel das lojas e guia da loja de demonstração (016)
update serramoda.fornecedores set aluguel_mensal = case plano when 'premium' then 6800 else 4200 end where aluguel_mensal = 0;
update serramoda.lojistas set afiliado_id = (select id from serramoda.afiliados where nome = 'Paulo Guia') where nome_fantasia = 'Boutique Demo' and afiliado_id is null;

-- Demo 016b: vendas antigas com risco (cheque/boleto) passam a ter guia, como manda a regra nova
set local session_replication_role = replica;
with ag as (select id, comissao_pct, row_number() over (order by nome) - 1 as i, count(*) over () as n from serramoda.afiliados where situacao = 'ativo')
update serramoda.lojistas l set afiliado_id = ag.id
  from ag
 where l.afiliado_id is null and ag.i = abs(hashtext(l.id::text)) % ag.n
   and exists (select 1 from serramoda.pedidos p join serramoda.formas_pagamento fp on fp.codigo = p.forma_pagamento
                where p.lojista_id = l.id and fp.garantia and p.afiliado_id is null and p.origem <> 'presencial');
update serramoda.pedidos p set afiliado_id = l.afiliado_id, comissao_afiliado_pct = a.comissao_pct
  from serramoda.lojistas l, serramoda.afiliados a, serramoda.formas_pagamento fp
 where l.id = p.lojista_id and a.id = l.afiliado_id and fp.codigo = p.forma_pagamento
   and fp.garantia and p.afiliado_id is null and p.origem <> 'presencial';
with ag as (select id, comissao_presencial_pct, row_number() over (order by nome) - 1 as i, count(*) over () as n from serramoda.afiliados where situacao = 'ativo')
update serramoda.pedidos p set afiliado_id = ag.id, comissao_afiliado_pct = ag.comissao_presencial_pct
  from ag, serramoda.formas_pagamento fp
 where fp.codigo = p.forma_pagamento and fp.garantia and p.afiliado_id is null and p.origem = 'presencial'
   and ag.i = abs(hashtext(p.id::text)) % ag.n;

-- Demo 016c: inadimplências da demo viram vendas com risco (boleto) com guia
set local session_replication_role = replica;
with alvo as (select distinct t.pedido_id from serramoda.inadimplencias i join serramoda.titulos t on t.id = i.titulo_id)
update serramoda.pedidos p set forma_pagamento = 'boleto', comissao_shopping_pct = 3,
       afiliado_id = coalesce(p.afiliado_id, 'de46f863-9729-dc19-ea87-1cba57641db8'),
       comissao_afiliado_pct = case when p.afiliado_id is null then 2 else p.comissao_afiliado_pct end
  from alvo where p.id = alvo.pedido_id and p.forma_pagamento not in (select codigo from serramoda.formas_pagamento where garantia);
update serramoda.titulos t set forma = 'boleto'
  from serramoda.pedidos p where p.id = t.pedido_id and p.forma_pagamento = 'boleto' and t.forma <> 'boleto'
   and t.pedido_id in (select t2.pedido_id from serramoda.inadimplencias i join serramoda.titulos t2 on t2.id = i.titulo_id);
set local session_replication_role = origin;

-- Demo 017: acertos antigos dos guias (um por mês), deixando pendentes as vendas desde 20/11/2026
insert into serramoda.acertos_guia (afiliado_id, data, comissao, descontos, liquido, pedidos, observacao)
select p.afiliado_id, (date_trunc('month', p.confirmado_em) + interval '1 month - 1 day')::date,
       round(sum(p.total * p.comissao_afiliado_pct / 100), 2), 0, round(sum(p.total * p.comissao_afiliado_pct / 100), 2), count(*),
       'Acerto das visitas do mês (histórico)'
  from serramoda.pedidos p
 where p.afiliado_id is not null and p.acerto_guia_id is null and coalesce(p.comissao_afiliado_pct, 0) > 0
   and p.status in ('confirmado','em_separacao','enviado','entregue') and p.confirmado_em < '2026-11-20'
 group by p.afiliado_id, date_trunc('month', p.confirmado_em);
update serramoda.pedidos p set acerto_guia_id = g.id
  from serramoda.acertos_guia g
 where g.afiliado_id = p.afiliado_id and g.observacao = 'Acerto das visitas do mês (histórico)'
   and g.data = (date_trunc('month', p.confirmado_em) + interval '1 month - 1 day')::date
   and p.acerto_guia_id is null and coalesce(p.comissao_afiliado_pct, 0) > 0
   and p.status in ('confirmado','em_separacao','enviado','entregue') and p.confirmado_em < '2026-11-20';

commit;
