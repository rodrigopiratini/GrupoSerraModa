# Regras de negócio — Grupo Serra Moda

## 1. Quem é quem

| Termo | Quem é |
|---|---|
| **Fornecedor** | Confecção/malharia que tem loja dentro do shopping (≈150) |
| **Lojista** | Loja de ponta que compra no atacado para revender |
| **Afiliado** | Antigo guia de compras; indica lojistas e ganha comissão sobre as compras deles |
| **Shopping (admin)** | Administra a plataforma, aprova cadastros, garante a inadimplência |

## 2. Dinheiro

1. **O lojista paga direto ao fornecedor.** O shopping não recebe o dinheiro das vendas.
2. O fornecedor **repassa ao shopping a comissão** (padrão 3%, configurável por fornecedor).
3. O afiliado ganha um percentual (padrão 2%, configurável por afiliado) sobre as compras
   dos lojistas que ele trouxe.
4. Os percentuais ficam "congelados" no pedido no momento da compra: se a comissão mudar
   depois, os pedidos antigos não mudam.
5. A plataforma calcula o extrato mensal de comissões por fornecedor e por afiliado.

## 3. Garantia de inadimplência

1. O shopping **garante** as vendas **registradas** no sistema. Venda não registrada perde a garantia.
2. Toda venda feita pela plataforma já nasce registrada.
3. A venda feita no balcão é registrada pelo fornecedor como **venda presencial**.
4. Título vencido e não pago → o fornecedor registra a **inadimplência** → o shopping
   analisa e **cobre**, **recusa** ou marca como **recuperada**.
5. Lojista com título inadimplente (ou coberto pelo shopping e ainda não pago)
   fica **bloqueado para comprar a prazo em todos os fornecedores**. Pix e cartão continuam liberados.

## 4. Crédito

1. Como o shopping assume o risco, é o shopping que define o **limite de crédito** de cada lojista.
2. Lojista novo começa com limite **zero**: só compra à vista até o shopping liberar.
3. O limite usado soma os títulos a prazo em aberto e os pedidos a prazo ainda não confirmados.
4. Compra online a prazo acima do limite é **bloqueada**.
5. Venda presencial a prazo acima do limite **não é bloqueada**, mas fica **marcada**
   ("excede crédito") para o shopping avaliar a garantia.

## 5. Venda e pedido

1. Venda por **peça avulsa**: cada produto tem variações (cor × tamanho).
2. Estoque é opcional: variação sem estoque informado = "sob consulta".
3. **Pedido mínimo** opcional por fornecedor (em R$ e/ou em peças).
4. Um carrinho pode ter vários fornecedores. Ao finalizar, vira **um pedido por fornecedor**.
5. Cada fornecedor define as **formas e prazos** que aceita, para todos ou para um lojista
   específico (pix, cartão, boleto, cheque, depósito, dinheiro, outro; prazos como `30/60/90`).
6. O lojista escolhe a forma de pagamento **de cada fornecedor** no fechamento.
   No futuro, o que for Pix/cartão poderá ser pago numa única vez, com divisão automática.
7. Caminho do pedido: **novo → confirmado → em separação → enviado → entregue**.
   O fornecedor pode cancelar até antes do envio; o lojista só enquanto o pedido está "novo".
8. Frete e desconto são ajustados pelo fornecedor **ao confirmar**. A confirmação gera os
   **títulos** (parcelas), com vencimento contado a partir da data de confirmação.
9. **Repetir pedido** devolve ao carrinho os itens de um pedido antigo (os que saíram de linha ficam de fora).

## 6. Cadastros

1. O lojista se cadastra pelo app com CNPJ e fica **pendente** até o shopping aprovar.
   Pode informar o **código do afiliado** que o indicou.
2. O fornecedor pode **pré-cadastrar** um lojista (para registrar venda presencial).
   Quando o lojista entrar no app com o mesmo CNPJ, ele assume esse cadastro.
3. Fornecedores e afiliados são cadastrados pelo shopping.
4. O dono do fornecedor/lojista pode dar acesso à própria equipe.

## 7. Decisões em aberto

- [ ] O catálogo com preços aparece para qualquer pessoa logada, ou só para lojista **aprovado**?
- [ ] Prazo de tolerância antes de o fornecedor poder registrar inadimplência (hoje: 1 dia após o vencimento).
- [ ] Gateway de pagamento para Pix/cartão com divisão automática (Asaas, Pagar.me, Mercado Pago...).
- [ ] Expedição consolidada no shopping (fase 3).
