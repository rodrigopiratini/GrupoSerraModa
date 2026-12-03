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
4. **Pedido em cheque ou boleto precisa ser LIBERADO pelo shopping antes de o fornecedor fazer qualquer coisa**
   (pelo app ou no balcão). O limite de cada lojista é o valor **pré-aprovado**; mesmo dentro dele, cada
   pedido em cheque/boleto entra em **Shopping → Liberar vendas**. Fluxo:
   1. Lojista compra no app (ou o fornecedor registra no balcão) em cheque/boleto.
   2. O pedido fica **travado** para o fornecedor ("aguardando liberação do shopping"): não dá para confirmar,
      separar, enviar nem entregar — só recusar/cancelar.
   3. O shopping **libera** → o pedido é destravado e tem **garantia**. Venda de balcão liberada já vira
      "confirmada", com parcelas contadas do dia da venda; o fornecedor só marca a entrega.
   4. O shopping **recusa** → o pedido é **cancelado** (estoque e cashback voltam) e o lojista vê o motivo
      para refazer com Pix ou cartão.
   Pix, cartão e dinheiro não passam por liberação.
5. Título vencido e não pago → o fornecedor registra a **inadimplência** → o shopping
   analisa e **cobre**, **recusa** ou marca como **recuperada**.
6. Lojista com título inadimplente (ou coberto pelo shopping e ainda não pago)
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

## 8. Funcionalidades que diferenciam a plataforma

### Lojista
- **Vitrine inteligente:** banners de campanha, "Mais vendidos do shopping" (ranking real dos últimos 30 dias),
  "Hora de repor" (baseado no histórico de compras da loja) e produtos patrocinados.
- **Simulador de margem:** em cada produto, o lojista escolhe o markup e vê o preço sugerido e o lucro por peça;
  no carrinho, o lucro bruto estimado do pedido inteiro.
- **Enviar para o cliente final:** mensagem pronta de WhatsApp com foto e preço da loja do lojista (não o de atacado).
- **Serra Pontos:** cashback de 1% das compras entregues, com níveis Bronze, Prata e Ouro (fidelização).
- **Agendar visita ao shopping:** o lojista agenda e o afiliado (ex-guia) que o indicou acompanha — o presencial continua, agora registrado.

### Fornecedor
- **Painel:** vendas do mês x mês anterior, ticket, clientes ativos, recebíveis, e "economia vs. guia".
- **Sugestões automáticas:** produto campeão para impulsionar, clientes sumidos para reativar, produtos parados para promoção.
- **Pedidos em quadro (kanban):** novos → separação → enviados → entregues, com frete, desconto, rastreio e romaneio.
- **Venda no balcão:** registra a venda presencial (com pré-cadastro do lojista) e já gera parcelas; se for cheque/boleto, fica aguardando a liberação do shopping (sem parcelas até liberar).
- **Clientes (CRM):** ativos, esfriando e sumidos, com mensagem de reativação pronta no WhatsApp.
- **Marketing:** impulsionar produto (mídia paga, com visualizações, cliques e custo por clique) e criar promoções.
- **Minha loja:** perfil, logo, pedido mínimo, condições de pagamento por cliente e plano Premium.

### Shopping
- **Painel executivo:** vendas por canal (app x presencial), receita do shopping (comissões + mídia),
  economia gerada aos fornecedores, alcance por estado, categorias em alta, crédito e mídia.
- **Simulador do modelo de negócio:** compara o modelo antigo (3% + 10% guia) com a plataforma.
- **Lojistas:** aprovação, limite de crédito com barra de uso, bloqueio com motivo.
- **Fornecedores:** plano (Básico/Premium), comissão e situação editáveis na hora.
- **Liberar vendas:** pedidos em cheque/boleto aguardando liberação (um a um ou em lote, os que estão dentro do limite e sem atraso).
- **Crédito e garantia:** exposição, atraso, fila de acionamentos (cobrir, recusar, recuperado).
- **Afiliados:** ranking, comissões e link de indicação (`?ref=CODIGO`).
- **Marketing:** campanhas com banner, aprovação de anúncios e confirmação de visitas.
- **Comissões:** fechamento mensal por fornecedor, com exportação para planilha.

## 9. Fontes de receita do shopping na plataforma
1. Comissão por venda (configurável por fornecedor).
2. Mídia no app (produtos impulsionados, cobrança por dia).
3. Plano Premium para fornecedores (mensalidade).
4. Futuro: antecipação de recebíveis e frete consolidado.
