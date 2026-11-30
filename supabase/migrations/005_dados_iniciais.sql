-- =====================================================================
-- GRUPO SERRA MODA — 005 DADOS INICIAIS
-- =====================================================================


-- =====================================================================
-- BLOCO 01 — CATEGORIAS
-- =====================================================================
insert into serramoda.categorias (nome, ordem) values
  ('Blusas', 1), ('Camisetas', 2), ('Camisas', 3), ('Calças', 4), ('Shorts e Bermudas', 5),
  ('Saias', 6), ('Vestidos', 7), ('Macacões', 8), ('Casacos e Jaquetas', 9),
  ('Malhas e Tricô', 10), ('Moletom', 11), ('Moda Fitness', 12), ('Moda Praia', 13),
  ('Moda Íntima', 14), ('Plus Size', 15), ('Masculino', 16), ('Infantil', 17),
  ('Acessórios', 18)
on conflict (nome) do nothing;


-- =====================================================================
-- BLOCO 02 — ADMINISTRADOR DO SHOPPING
-- =====================================================================
-- Troque o e-mail abaixo pelo seu e rode só este bloco:
-- insert into serramoda.plataforma_admins (email, nome) values ('SEU_EMAIL_AQUI', 'Administrador');
