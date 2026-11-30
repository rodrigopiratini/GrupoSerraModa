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
| `app/` | Telas (próxima etapa), publicadas pelo GitHub Pages |

## Banco de dados

- Projeto Supabase: **EasyAPP - Fábrica**
- Pasta (schema): **`serramoda`**
- Pasta de arquivos (fotos): **`serramoda`** (pública para leitura)

Detalhes em [`docs/banco-de-dados.md`](docs/banco-de-dados.md) e
[`docs/regras-de-negocio.md`](docs/regras-de-negocio.md).
