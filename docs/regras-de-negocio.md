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
2. O fornecedor **repassa ao shopping uma taxa sobre as vendas, que depende da forma de pagamento**:
   **3% em cheque e boleto** (vendas com risco) e **1,5% em Pix, cartão, dinheiro e demais formas**.
   A taxa fica no cadastro da forma (`formas_pagamento.comissao_pct`) e é gravada no pedido.
3. O afiliado ganha um percentual (padrão 2%, configurável por afiliado) sobre as compras
   dos lojistas que ele trouxe.
4. Os percentuais ficam "congelados" no pedido no momento da compra: se a comissão mudar
   depois, os pedidos antigos não mudam.
5. A plataforma calcula o extrato mensal de comissões por fornecedor e por afiliado.

### 2.1 Fechamento do mês (Shopping → Fechamento do mês)
No fim do mês cada loja repassa ao shopping:
**aluguel** + **taxa do shopping** (3% / 1,5% por forma) + **comissão dos guias** que vieram no mês
(o shopping paga o guia na hora da visita e a loja reembolsa no fechamento).
A inadimplência coberta **não** entra no fechamento da loja: o shopping paga a loja na hora e recupera do guia.
O shopping clica em **Cobrar** (congela os valores e abre o WhatsApp com o extrato), depois em **Recebido**.
**Reabrir** desfaz e recalcula. A loja acompanha em **Financeiro → Fechamento**.

### 2.2 Parcelas
Uma condição "Boleto 30/60/90" gera, quando o fornecedor confirma o pedido, **3 parcelas iguais**
que vencem 30, 60 e 90 dias depois da confirmação. A tela de condições monta os prazos
(número de parcelas, 1ª parcela, intervalo) e mostra um exemplo em reais.

## 3. Garantia de inadimplência

0. **Cheque e boleto só com guia.** Quem paga a inadimplência no fim é o **guia**: o shopping paga a loja
   (fluxo de caixa) e **desconta do guia na próxima visita**. Toda inadimplência coberta fica registrada como
   desconto pendente do guia e aparece sozinha no **Acerto da visita** (Shopping → Afiliados):
   comissões pendentes − inadimplências = valor a pagar ao guia (se der negativo, o guia deve a diferença).
   O acerto pode ser desfeito. Os percentuais (taxa por forma, % do guia, aluguel) ficam em
   **Shopping → Taxas e percentuais**.
   Por isso, lojista **sem guia** (sem afiliado vinculado e sem guia marcado na venda de balcão)
   **não pode** comprar em cheque nem boleto — o banco recusa o pedido e as telas escondem a opção.

1. O shopping **garante** as vendas **registradas** no sistema. Venda não registrada perde a garantia.
2. Toda venda feita pela plataforma já nasce registrada.
3. A venda feita no balcão é registrada pelo fornecedor como **venda presencial**.
4. **Liberação pelo shopping (regra atual):**
   - **Cheque:** todo pedido passa pela liberação do shopping antes de o fornecedor fazer qualquer coisa.
   - **Boleto:** é liberado **na hora, com garantia**, se couber no limite **pré-aprovado** do lojista
     (e ele não tiver atraso nem compras a prazo suspensas). Acima do limite, passa pela liberação.
   - Cada **forma de pagamento** tem a sua regra, definida pelo shopping em **Shopping → Pagamentos**:
     "sempre passa pelo shopping", "só acima do limite" ou "sem garantia".
   Quando o pedido precisa de liberação, ele entra em **Shopping → Liberar vendas**. Fluxo:
   1. Lojista compra no app (ou o fornecedor registra no balcão) em cheque, ou em boleto acima do limite.
   2. O pedido fica **travado** para o fornecedor ("aguardando liberação do shopping"): não dá para confirmar,
      separar, enviar nem entregar — só recusar/cancelar.
   3. O shopping **libera** → o pedido é destravado e tem **garantia**. Venda de balcão liberada já vira
      "confirmada", com parcelas contadas do dia da venda; o fornecedor só marca a entrega.
   4. O shopping **recusa** → o pedido é **cancelado** (estoque e cashback voltam) e o lojista vê o motivo
      para refazer com outra forma.
   Pix, cartão, dinheiro e as formas sem garantia não passam por liberação.
5. Título vencido e não pago → o fornecedor registra a **inadimplência** → o shopping
   analisa e **cobre**, **recusa** ou marca como **recuperada**.
6. Lojista com título inadimplente (ou coberto pelo shopping e ainda não pago)
   fica **bloqueado para comprar a prazo em todos os fornecedores**. Pix e cartão continuam liberados.

## 4. Crédito

1. Como o shopping assume o risco, é o shopping que define o **limite de crédito** de cada lojista.
2. Lojista novo começa com limite **zero**: só compra à vista até o shopping liberar.
3. O limite usado soma os títulos a prazo em aberto e os pedidos a prazo ainda não confirmados.
4. Compra online a prazo acima do limite é **bloqueada**, exceto nas formas que passam pela liberação
   do shopping (ex.: boleto e cheque): aí o pedido vai para "Liberar vendas".
5. Venda presencial a prazo acima do limite **não é bloqueada**, mas fica **marcada**
   ("excede crédito") para o shopping avaliar a garantia.
6. O shopping pode **suspender as compras a prazo** de um lojista (ficha do lojista → Crédito e regras).

## 5. Venda e pedido

1. Venda por **peça avulsa**: cada produto tem variações (cor × tamanho).
2. Estoque é opcional: variação sem estoque informado = "sob consulta".
3. **Pedido mínimo** opcional por fornecedor (em R$ e/ou em peças).
4. Um carrinho pode ter vários fornecedores. Ao finalizar, vira **um pedido por fornecedor**.
5. Cada fornecedor define as **formas e prazos** que aceita, para todos ou para um lojista
   específico (prazos como `30/60/90`). As formas vêm de um **cadastro aberto**: o shopping cria qualquer
   forma (com a regra dela) e o fornecedor pode criar formas próprias da marca — sem garantia do shopping —
   direto no seletor ("＋ Nova forma de pagamento…"), sem sair da tela de venda, do pedido ou da parcela.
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
4. **Usuários e acessos** (Lojista → Conta → Usuários e acessos; Fornecedor → Minha loja → Usuários e acessos):
   - o responsável convida pelo **e-mail** e escolhe o perfil: **Responsável** (tudo, inclusive equipe e dados da empresa)
     ou **Equipe** (dia a dia: pedidos, vendas, catálogo);
   - **não existe token nem senha provisória**: a pessoa cria a própria conta no app com **aquele e-mail** e a senha dela;
     ao entrar, o acesso aparece sozinho. Se ela já tinha conta, o acesso é liberado na hora;
   - o convite pode ser enviado pronto por WhatsApp ou e-mail, reenviado ou cancelado;
   - o responsável troca o perfil ou remove o acesso a qualquer momento. A empresa sempre mantém ao menos um responsável.
5. **Tudo o que se configura fica dentro do cadastro:**
   - **Ficha do lojista** (Shopping → Lojistas → clique na loja): dados cadastrais, indicação, situação
     (em análise / aprovado / bloqueado / recusado) com motivo, limite pré-aprovado, suspender compras a
     prazo, observação interna e as condições especiais que cada marca dá a ele.
   - **Ficha da marca** (Shopping → Fornecedores → clique na marca): situação, plano, comissão, cashback,
     pedido mínimo, condições de pagamento, formas próprias e dados cadastrais.
   - **Configurações do cliente** (Fornecedor → Clientes → cliente → Configurações): desconto especial
     (aplicado sozinho nos pedidos pelo app), cashback próprio do cliente, "só à vista", bloqueio do
     cliente, observação e condições de pagamento exclusivas.

5b. **Campanhas das marcas passam pelo shopping.** A marca monta a arte (foto, título, subtítulo, selo de desconto,
   texto do botão e cores) com prévia ao vivo e envia. A campanha só aparece no topo da tela inicial dos lojistas
   depois que o shopping **aprova** (Shopping → Marketing → Campanhas). Se recusar, a marca vê o motivo e pode reenviar.
   Mudar a arte de uma campanha aprovada volta para aprovação; mudar datas, produtos ou pausar, não.
6b. **Condições de pagamento ficam no Financeiro** (Fornecedor → Financeiro → Condições de pagamento; Lojista →
   Financeiro → Condições das marcas). Cada marca define as formas que aceita; não há mais aba "Pagamentos" no Shopping.

## 7. Decisões em aberto

- [ ] O catálogo com preços aparece para qualquer pessoa logada, ou só para lojista **aprovado**?
- [ ] Prazo de tolerância antes de o fornecedor poder registrar inadimplência (hoje: 1 dia após o vencimento).
- [ ] Gateway de pagamento para Pix/cartão com divisão automática (Asaas, Pagar.me, Mercado Pago...) — deixado para depois.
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
