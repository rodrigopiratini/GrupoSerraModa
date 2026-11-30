# Grupo Serra Moda — Plataforma de Atacado

Plataforma que conecta os **lojistas** (compradores de ponta) aos **fornecedores**
(confecções e malharias) do shopping Grupo Serra Moda, na Serra Gaúcha.

- **Portal do Lojista:** catálogo, carrinho com vários fornecedores, repetir pedido,
  acompanhamento de entrega e contas a pagar.
- **Portal do Fornecedor:** produtos, pedidos, venda presencial, títulos e inadimplência.
- **Portal do Shopping:** aprovações, crédito, garantia de inadimplência, comissões,
  afiliados (ex-guias) e campanhas.

## Onde fica cada coisa

| Pasta | Conteúdo |
|---|---|
| `supabase/migrations/` | Banco de dados, em arquivos numerados (rodar na ordem 001 → 005) |
| `docs/` | Regras de negócio e explicação do banco em português simples |
| `app/` | Portal do Lojista (HTML + JavaScript), publicado pelo GitHub Pages |
| `supabase/demo/` | Catálogo de demonstração e o script para removê-lo |

## Banco de dados

- Projeto Supabase: **EasyAPP - Fábrica**
- Pasta (schema): **`serramoda`**
- Pasta de arquivos (fotos): **`serramoda`** (pública para leitura)

Detalhes em [`docs/banco-de-dados.md`](docs/banco-de-dados.md) e
[`docs/regras-de-negocio.md`](docs/regras-de-negocio.md).

## Portal do Lojista (`app/`)

| Arquivo | Telas |
|---|---|
| `index.html` | Página base (topo, menus) |
| `css/estilo.css` | Visual (cores no BLOCO 01) |
| `js/base.js` | Conexão com o Supabase, utilitários e navegação |
| `js/acesso.js` | Entrar, criar conta, recuperar senha, cadastro da loja |
| `js/catalogo.js` | Início, catálogo, busca, produto, fornecedor, favoritos |
| `js/carrinho.js` | Carrinho, formas de pagamento, finalizar pedido |
| `js/pedidos.js` | Meus pedidos, detalhe, repetir e cancelar |
| `js/financeiro.js` | Contas a pagar e crédito |
| `js/conta.js` | Dados da loja e equipe |
| `js/iniciar.js` | Inicialização e link de indicação (`?ref=CODIGO`) |
