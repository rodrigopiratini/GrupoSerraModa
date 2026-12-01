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

## Aplicativo (`app/`) — três portais num só endereço

Endereço: https://rodrigopiratini.github.io/GrupoSerraModa/app/
Demonstração: botão **"Entrar na demonstração"** na tela de entrada (acesso aos três portais).

| Arquivo | Conteúdo |
|---|---|
| `index.html` | Página base (topo, troca de portal, menus) |
| `css/estilo.css` | Visual (cores no BLOCO 01) |
| `js/base.js` | Conexão, utilitários, portais, menus e navegação |
| `js/graficos.js` | Gráficos em SVG (área, barras, ranking, participação) |
| `js/acesso.js` | Entrar, criar conta, demonstração, cadastro da loja |
| `js/catalogo.js` | Lojista: vitrine inteligente, catálogo, produto (simulador de margem), marca |
| `js/carrinho.js` | Lojista: carrinho com várias marcas, pagamento por marca, lucro estimado |
| `js/pedidos.js` | Lojista: pedidos, repetir, cancelar |
| `js/financeiro.js` | Lojista: contas a pagar e crédito |
| `js/conta.js` | Lojista: dados da loja, markup, equipe, agendar visita |
| `js/fornecedor.js` | Fornecedor: painel, pedidos (kanban e detalhe), clientes |
| `js/fornecedor-catalogo.js` | Fornecedor: produtos, fotos, grade e estoque |
| `js/fornecedor-gestao.js` | Fornecedor: venda no balcão, financeiro, marketing, minha loja |
| `js/admin.js` | Shopping: painel executivo e simulador do modelo |
| `js/admin-gestao.js` | Shopping: lojistas, fornecedores, garantia, afiliados, marketing, comissões |
| `js/iniciar.js` | Inicialização e link de indicação (`?ref=CODIGO`) |

## Base de demonstração (`supabase/demo/`)

Marcas, lojistas, afiliados e pedidos **fictícios** (identificadores começando com `de`).
- `gerador/` gera as imagens (ilustrações das peças, logos, capas, banners) e o `dados_demo.sql`.
- `remover_demo.sql` apaga toda a demonstração sem tocar em dados reais.
