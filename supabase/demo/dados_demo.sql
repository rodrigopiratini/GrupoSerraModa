-- =====================================================================
-- GRUPO SERRA MODA — DADOS DE DEMONSTRAÇÃO
-- Fornecedores "(demo)" com produtos, para testar o app.
-- Para apagar tudo: rode remover_demo.sql
-- =====================================================================


-- =====================================================================
-- BLOCO 01 — FORNECEDORES
-- =====================================================================
insert into serramoda.fornecedores (id, nome_fantasia, razao_social, cnpj, localizacao, whatsapp, instagram,
                                    descricao, pedido_minimo_valor, pedido_minimo_pecas, situacao) values
 ('de000000-0000-0000-0000-000000000001','Malharia Bella Serra (demo)','Bella Serra Malhas Ltda','90000000000101','Bloco A • Loja 12','54999990001','bellaserra',
  'Tricô e malharia retilínea direto da fábrica. Coleção outono-inverno.', 300, 0, 'ativo'),
 ('de000000-0000-0000-0000-000000000002','Ateliê Vinhedo (demo)','Vinhedo Confecções Ltda','90000000000102','Bloco B • Loja 03','54999990002','ateliervinhedo',
  'Moda feminina em tecido plano: vestidos, saias e calças.', 0, 6, 'ativo'),
 ('de000000-0000-0000-0000-000000000003','Jeans Cânion (demo)','Cânion Jeans Ltda','90000000000103','Bloco C • Loja 21','54999990003','jeanscanion',
  'Jeanswear feminino e masculino.', 0, 0, 'ativo'),
 ('de000000-0000-0000-0000-000000000004','Move Fitness (demo)','Move Fitness Ltda','90000000000104','Bloco A • Loja 30','54999990004',null,
  'Moda fitness em suplex e poliamida.', 200, 0, 'ativo');


-- =====================================================================
-- BLOCO 02 — PRODUTOS
-- =====================================================================
insert into serramoda.produtos (id, fornecedor_id, categoria_id, referencia, nome, descricao, composicao, preco, preco_promocional, destaque) values
 ('de100000-0000-0000-0000-000000000001','de000000-0000-0000-0000-000000000001',(select id from serramoda.categorias where nome='Malhas e Tricô'),'BS-101','Blusa tricô gola alta','Tricô canelado com gola alta dobrável.','70% acrílico 30% lã',89.90,null,true),
 ('de100000-0000-0000-0000-000000000002','de000000-0000-0000-0000-000000000001',(select id from serramoda.categorias where nome='Casacos e Jaquetas'),'BS-205','Cardigã longo com bolsos','Cardigã comprido, botões de madeira.','100% acrílico',129.90,109.90,true),
 ('de100000-0000-0000-0000-000000000003','de000000-0000-0000-0000-000000000001',(select id from serramoda.categorias where nome='Malhas e Tricô'),'BS-310','Colete tricô trançado',null,'100% acrílico',69.90,null,false),
 ('de100000-0000-0000-0000-000000000004','de000000-0000-0000-0000-000000000002',(select id from serramoda.categorias where nome='Vestidos'),'AV-501','Vestido midi viscose estampado','Alças reguláveis e fenda lateral.','100% viscose',99.90,null,true),
 ('de100000-0000-0000-0000-000000000005','de000000-0000-0000-0000-000000000002',(select id from serramoda.categorias where nome='Calças'),'AV-520','Calça pantalona alfaiataria',null,'96% poliéster 4% elastano',94.90,84.90,false),
 ('de100000-0000-0000-0000-000000000006','de000000-0000-0000-0000-000000000002',(select id from serramoda.categorias where nome='Saias'),'AV-533','Saia midi plissada',null,'100% poliéster',74.90,null,false),
 ('de100000-0000-0000-0000-000000000007','de000000-0000-0000-0000-000000000003',(select id from serramoda.categorias where nome='Calças'),'JC-900','Calça mom jeans','Cintura alta, lavagem clara.','99% algodão 1% elastano',109.90,null,true),
 ('de100000-0000-0000-0000-000000000008','de000000-0000-0000-0000-000000000003',(select id from serramoda.categorias where nome='Shorts e Bermudas'),'JC-915','Short jeans barra desfiada',null,'100% algodão',64.90,null,false),
 ('de100000-0000-0000-0000-000000000009','de000000-0000-0000-0000-000000000003',(select id from serramoda.categorias where nome='Masculino'),'JC-950','Calça jeans masculina slim',null,'98% algodão 2% elastano',119.90,null,false),
 ('de100000-0000-0000-0000-000000000010','de000000-0000-0000-0000-000000000004',(select id from serramoda.categorias where nome='Moda Fitness'),'MF-01','Legging cintura alta','Suplex de alta compressão.','88% poliamida 12% elastano',59.90,49.90,true),
 ('de100000-0000-0000-0000-000000000011','de000000-0000-0000-0000-000000000004',(select id from serramoda.categorias where nome='Moda Fitness'),'MF-02','Top nadador com bojo',null,'88% poliamida 12% elastano',39.90,null,false);


-- =====================================================================
-- BLOCO 03 — VARIAÇÕES (cor × tamanho)
-- =====================================================================
insert into serramoda.produto_variacoes (produto_id, cor, tamanho, estoque)
select p.id, c.cor, t.tam,
       case when p.referencia like 'BS%' then 30 when p.referencia = 'JC-900' and t.tam = '36' then 0 else null end
  from serramoda.produtos p
  cross join lateral (select unnest(case
      when p.referencia like 'BS%' then array['Off-white','Caramelo','Preto']
      when p.referencia like 'AV%' then array['Floral azul','Preto']
      when p.referencia like 'JC%' then array['Azul claro','Azul escuro']
      else array['Preto','Verde musgo','Vinho'] end) as cor) c
  cross join lateral (select unnest(case
      when p.referencia like 'JC%' then array['36','38','40','42','44']
      when p.referencia like 'BS%' then array['U']
      else array['P','M','G','GG'] end) as tam) t
 where p.id::text like 'de1%';


-- =====================================================================
-- BLOCO 04 — FORMAS DE PAGAMENTO
-- =====================================================================
insert into serramoda.condicoes_pagamento (fornecedor_id, forma, prazos, descricao)
select f.id, x.forma, x.prazos, x.descr
  from serramoda.fornecedores f
  cross join (values ('pix','0','5% de desconto já aplicado no preço'),
                     ('cartao','0',null),
                     ('boleto','30/60/90','Sujeito ao limite de crédito')) as x(forma, prazos, descr)
 where f.id::text like 'de0%';


-- =====================================================================
-- BLOCO 05 — PROMOÇÃO DO SHOPPING
-- =====================================================================
insert into serramoda.promocoes (id, titulo, descricao, desconto_pct, fim) values
 ('de200000-0000-0000-0000-000000000001','Esquenta Inverno (demo)','Peças selecionadas com preço especial',20, now() + interval '30 days');
insert into serramoda.promocao_produtos (promocao_id, produto_id) values
 ('de200000-0000-0000-0000-000000000001','de100000-0000-0000-0000-000000000002'),
 ('de200000-0000-0000-0000-000000000001','de100000-0000-0000-0000-000000000005'),
 ('de200000-0000-0000-0000-000000000001','de100000-0000-0000-0000-000000000010');
