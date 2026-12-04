# Guia da plataforma Serra Moda — funcionalidades, regras e roteiro de teste

**Endereço:** https://rodrigopiratini.github.io/GrupoSerraModa/app/
**Como entrar:** na tela inicial, clique em **"Entrar na demonstração"**.
(Ou digite: `lojista.demo@example.com` / senha `demo-serramoda-26`.)

O login de demonstração tem os **três papéis ao mesmo tempo**. No topo da tela aparece a chave
**Lojista | Fornecedor | Shopping** para trocar de portal:

| Portal | Quem você "é" na demonstração |
|---|---|
| Lojista | **Boutique Demo**, loja de Curitiba/PR, aprovada, limite de crédito de R$ 80 mil |
| Fornecedor | **Lã & Lume**, malharia de tricô do Bloco A |
| Shopping | Administração do Grupo Serra Moda (vê tudo) |

> Tudo o que aparece é **fictício**: 10 marcas, 60 produtos, 25 lojistas, 4 afiliados e um ano de pedidos simulados.
> O que você fizer no teste fica gravado. Se quiser recomeçar do zero depois, é só pedir que eu recrio a base.

---

## PARTE 1 — AS REGRAS DO NEGÓCIO

### 1.1 Quem é quem
| Termo | O que é |
|---|---|
| **Fornecedor** (ou marca) | Confecção/malharia dentro do shopping |
| **Lojista** | Loja de ponta que compra no atacado para revender |
| **Afiliado** | O antigo guia: indica lojistas e ganha comissão sobre as compras deles |
| **Shopping** | Administra a plataforma, aprova cadastros, dá crédito e garante a inadimplência |

### 1.2 Como o dinheiro circula
1. **O lojista paga direto ao fornecedor.** O shopping não recebe o dinheiro das vendas.
2. O fornecedor **repassa ao shopping a comissão** do mês (o sistema calcula e mostra o extrato).
3. Se o lojista foi indicado por um afiliado, o afiliado também tem comissão sobre aquela compra.

### 1.3 Comissões
| Item | Regra |
|---|---|
| Comissão do shopping | Percentual **por fornecedor** (padrão **3%**). O shopping pode mudar em *Shopping → Fornecedores*. |
| Comissão do afiliado pelo app | Percentual **por afiliado** (na demo: 2% ou 1,5%), sobre as compras pelo app dos lojistas vinculados a ele. |
| Comissão presencial do guia | Quando o guia **acompanha o lojista na loja física**, o fornecedor marca o guia na venda no balcão e vale a comissão presencial dele (padrão **10%**, como hoje). |
| Quando o afiliado ganha | Só nas compras de lojistas **vinculados a ele** (pelo código de indicação no cadastro). |
| Percentual "congelado" | O percentual fica gravado no pedido na hora da compra. Se mudar depois, os pedidos antigos não mudam. |
| Base de cálculo | **Total do pedido** (produtos − desconto + frete). ⚠️ *Ponto para decidir: frete deve entrar na base?* |
| Quando conta | Pedidos **confirmados em diante** (confirmado, em separação, enviado, entregue), no mês da confirmação. Pedido novo ou cancelado não gera comissão. |

**Exemplo:** pedido de R$ 10.000 de um lojista indicado por afiliado de 2%:
- Shopping: 3% = **R$ 300**
- Afiliado: 2% = **R$ 200**
- Custo total do fornecedor: **5% = R$ 500** (no modelo antigo com guia seriam 13% = R$ 1.300)

### 1.4 Crédito (compra a prazo)
| Regra | Como funciona |
|---|---|
| Quem define o limite | **O shopping**, porque é ele quem garante. Lojista novo começa com limite **zero** (só compra à vista). |
| O que é "a prazo" | Qualquer condição com prazo maior que zero (ex.: boleto 30/60/90). Pix/cartão à vista não usam limite. |
| Limite usado | Parcelas a prazo **em aberto** + pedidos a prazo ainda **não confirmados**. |
| Compra pelo app acima do limite | **Bloqueada.** A opção aparece apagada no carrinho com o motivo. |
| Venda no balcão acima do limite | **Não bloqueia**, mas o pedido fica marcado **"acima do limite"** para o shopping avaliar a garantia. |
| Lojista com atraso registrado | Fica **bloqueado para comprar a prazo em TODAS as marcas** do shopping. Pix e cartão continuam liberados. |

### 1.5 Pedido
1. Um carrinho pode ter **várias marcas**; ao finalizar vira **um pedido por marca**.
2. O lojista escolhe a **forma de pagamento de cada marca** separadamente.
3. **Pedido mínimo** (opcional, por marca): em R$ e/ou em peças. Se a marca definir os dois, **valem os dois**.
4. **Preço:** se o produto tem preço promocional, vale o promocional.
5. **Estoque:** cada cor × tamanho pode ter estoque. Em branco = "sob consulta" (não controla).
   O estoque baixa quando o pedido é feito e volta se for cancelado.
6. **Caminho do pedido:** Novo → Confirmado → Em separação → Enviado → Entregue. No portal do fornecedor, o pedido é movido **arrastando o cartão** no quadro; cada movimentação registra a **data e hora** em que aconteceu (vem preenchida com "agora" e pode ser ajustada).
7. **Quem cancela:** o lojista só enquanto o pedido está "Novo"; o fornecedor até antes de enviar.
8. **Frete e desconto** são definidos pelo fornecedor **na confirmação**.

### 1.6 Parcelas (títulos)
- São geradas **quando o fornecedor confirma** o pedido.
- Vencimentos contados **a partir da data de confirmação** (ex.: 30/60/90 → 3 parcelas).
- As parcelas são iguais; a última absorve os centavos do arredondamento.
- Pagamento à vista também gera 1 parcela (vence no dia), para o controle financeiro.
- Quem dá **baixa** (marca como pago) é o **fornecedor**, quando recebe.

### 1.7 Garantia do shopping (inadimplência)
1. Só vale para vendas **registradas no sistema** (pelo app ou "Venda no balcão").
2. Pedido em **cheque ou boleto** fica **travado** para o fornecedor até o shopping **liberar**
   (em **Shopping → Liberar vendas**). Liberado: segue e tem garantia. Recusado: é cancelado.
   O limite do lojista é o valor pré-aprovado; a liberação é pedido a pedido. Pix, cartão e dinheiro não passam por isso.
3. Parcela **vencida e não paga** → o fornecedor clica **"Acionar garantia"**.
4. O lojista fica bloqueado para compras a prazo no shopping inteiro.
5. O shopping decide:
   - **Cobrir:** o shopping paga o fornecedor e assume a cobrança do lojista;
   - **Recusar:** sem cobertura (ex.: venda fora das regras);
   - **Recuperado:** o lojista pagou.

### 1.8 Cadastros
- O **lojista se cadastra** pelo app com CNPJ e fica **"Em análise"**: já vê o catálogo e monta o carrinho, mas **só finaliza depois da aprovação** do shopping.
- O **fornecedor pode pré-cadastrar** um lojista (na venda no balcão). Quando esse lojista criar a conta com o mesmo CNPJ, assume o cadastro.
- **Link do afiliado:** quem entra pelo link `.../app/?ref=CODIGO` já chega com o código preenchido e fica vinculado ao afiliado.

### 1.9 Margens e indicadores (como cada número é calculado)
| Número | Fórmula |
|---|---|
| **Markup** | Preço de venda na loja ÷ preço de atacado. Padrão 2,2 (o lojista muda em *Conta*). |
| **Preço sugerido** (produto) | Preço de atacado × markup, arredondado para terminar em **,90**. |
| **Lucro por peça** | Preço sugerido − preço de atacado. |
| **Lucro bruto do pedido** (carrinho) | Total do carrinho × (markup − 1). |
| **Cashback (Serra Pontos)** | **Pago pela marca.** Cada marca define seu % (padrão **1%**). Quando um pedido é **entregue**, o lojista ganha cashback **daquela marca**, sobre os produtos (sem frete). O saldo de cada marca **só pode ser usado nas compras da mesma marca**: no carrinho, "Usar meu cashback desta marca" vira desconto no pedido dela. Pedido cancelado devolve o cashback usado. Níveis pelas compras dos últimos 12 meses: Bronze (até R$ 15 mil), Prata (a partir de R$ 15 mil), Ouro (a partir de R$ 50 mil). |
| **Economia vs. guia** (fornecedor) | Vendas do mês × 13% − comissão do shopping − estimativa de 2% de afiliado. |
| **Economia gerada** (shopping) | Vendas de 12 meses × 13% − comissões reais do shopping − comissões reais dos afiliados. |
| **Receita de mídia** | Valor por dia do anúncio × dias em que ficou no ar no mês. |
| **Situação do cliente** (fornecedor) | Ativo: comprou nos últimos 30 dias • Esfriando: 31 a 60 dias • Sumido: mais de 60 dias e pelo menos 2 pedidos. |
| **Mais vendidos** | Peças vendidas nos últimos 30 dias, somando todas as marcas (pedidos não cancelados). |
| **Hora de repor** | Produtos que **esta loja** já comprou, priorizando os comprados mais vezes. |

### 1.10 Fontes de receita do shopping
1. **Comissão** sobre as vendas (por marca).
2. **Mídia no app:** marcas pagam por dia para impulsionar produtos.
3. **Plano Premium** das marcas: selo, prioridade na vitrine. ⚠️ *A mensalidade ainda não é cobrada pelo sistema; o plano é só uma marcação.*
4. Futuro: antecipação de recebíveis e frete consolidado.

---

## PARTE 2 — O QUE CADA PORTAL FAZ

### 2.1 Portal do Lojista
| Tela | O que tem |
|---|---|
| **Início** | Banners rotativos das campanhas • Serra Pontos • atalhos (repetir pedido, reposição, favoritos, visita) • 🔥 Mais vendidos do shopping • Hora de repor • Em destaque (patrocinados) • Marcas • Lançamentos |
| **Catálogo** | Busca (também no topo), filtro por categoria, ordenação, selo "Oferta" |
| **Produto** | Fotos • **Simulador de margem** (régua de markup) • **Enviar para meu cliente no WhatsApp** (com o preço da SUA loja) • grade cor × tamanho com estoque • favoritar |
| **Página da marca** | Capa, logo, apresentação, pedido mínimo, selo "Compra garantida pelo shopping", promoções da marca |
| **Carrinho** | Agrupado por marca • falta para o pedido mínimo • forma de pagamento por marca (condições especiais em verde) • crédito disponível • **lucro bruto estimado** |
| **Pedidos** | Lista com filtros • detalhe com andamento, rastreio e parcelas • **Repetir pedido** • cancelar (se ainda novo) • WhatsApp da marca |
| **Financeiro** | Total a pagar, vencendo em 30 dias, vencido, crédito disponível • lista de parcelas |
| **Conta** | Dados da loja • **markup padrão** • dar acesso a funcionários • Favoritos • **Visitar o shopping** (agendamento) |

### 2.2 Portal do Fornecedor
> **Clique para detalhar:** quase toda informação abre uma janela lateral com o detalhe — indicadores, rankings, meses do gráfico,
> clientes, pedidos, produtos e parcelas. Dentro dela, clique de novo para aprofundar (pedido → cliente → produto…) e use **Voltar**
> ou a trilha no topo para retornar. Ao trocar de tela, a janela fecha.

| Tela | O que tem |
|---|---|
| **Painel** | Alertas (novos, para enviar, atraso, clientes para reativar) • vendas do mês × mês anterior • ticket médio • clientes ativos • a receber • economia vs. guia • gráfico de 12 meses • **sugestões automáticas** • produtos campeões • melhores clientes • vendas por estado |
| **Pedidos** | **Quadro** em 4 colunas (Novos, Confirmados/separação, Enviados, Entregues) • busca por número • **clique no cartão: gestão completa** — movimentar, **✎ Editar pedido** (itens: quantidade, preço, incluir/remover; forma de pagamento e prazos; frete; desconto; transportadora; rastreio; observação — as parcelas em aberto são refeitas sozinhas), parcelas e histórico • no detalhe: confirmar com frete/desconto, separar, enviar com rastreio, entregar, cancelar, imprimir romaneio, dar baixa, acionar garantia |
| **Produtos** | Lista com estoque, esgotados e desempenho ("🔥 X peças em 90d" / "Parado há 60d") • editor: dados, **fotos pelo celular**, grade de cores e tamanhos com estoque |
| **Venda no balcão** | Busca o lojista pelo CNPJ (ou pré-cadastra) • adiciona itens • forma e prazos • mostra se está dentro do limite • registra e gera as parcelas |
| **Clientes** | Todos / Ativos / Esfriando / Sumidos • total comprado e última compra • botão **Reativar** (mensagem pronta no WhatsApp) |
| **Financeiro** | A receber • em atraso • recebidos • **clique na parcela: ajustar vencimento, valor e forma, dar baixa com data e valor, estornar baixa, acionar garantia** • **Garantia** (acionamentos e decisões) • **Comissões** mês a mês com a comparação "se fosse com guia" |
| **Marketing** | **Impulsionar produto** (dias × valor por dia, com estimativa) • relatório de visualizações, cliques e custo por clique • **criar promoção** • **clique na promoção para editar** (título, descrição, %, datas, produtos, pausar, encerrar hoje, excluir) e ver quanto ela vendeu |
| **Minha loja** | Perfil, logo, pedido mínimo • formas de pagamento (para todos ou condição especial por CNPJ) • plano Premium |

### 2.3 Portal do Shopping
| Tela | O que tem |
|---|---|
| **Painel** | Alertas (cadastros, pedidos para liberar, garantias, anúncios, visitas) • vendas do mês • receita do shopping • vendas 12 meses • economia gerada • gráfico **App × Presencial** • adoção do digital • rankings de marcas, lojistas, estados e categorias • crédito • mídia • **Simulador do modelo de negócio** |
| **Lojistas** | Filtro por situação • compras 12 meses • barra de uso do crédito • **Gerir**: aprovar, bloquear, definir limite, motivo |
| **Fornecedores** | Plano, comissão (%) e situação editáveis direto na tabela |
| **Liberar vendas** | Pedidos em cheque/boleto travados até o shopping decidir: **Liberar** / **Recusar** (cancela) / liberar em lote • crédito usado de cada lojista • últimas decisões |
| **Crédito e garantia** | Exposição a prazo, atraso, valor coberto • fila de garantias com **Cobrir / Recusar / Recuperado** • parcelas vencidas ainda não acionadas |
| **Afiliados** | Ranking (lojistas indicados, vendas, comissão) • **copiar link de indicação** • cadastrar afiliado |
| **Marketing** | Aprovar/recusar/encerrar anúncios • campanhas com banner (criar, pausar) • confirmar visitas |
| **Comissões** | Fechamento por mês e por marca • **Exportar planilha** |

**Simulador do modelo de negócio** (no fim do painel): você altera vendas anuais, % de comissão, % de vendas via afiliados, % do afiliado, mídia por mês, nº de marcas Premium, mensalidade e crescimento esperado. Ele mostra:
- **Receita anual do shopping** = comissões + mídia × 12 + Premium × mensalidade × 12, comparada com os 3% de hoje;
- **Custo dos fornecedores** em % das vendas, comparado com os 13% do modelo com guia.

---

## PARTE 3 — ROTEIRO DE TESTE (passo a passo)

Marque ✅ ou ❌ em cada item. Se algo der errado, tire um print e me mande dizendo o número do passo.

### Teste A — Vitrine e margem (Lojista) • 5 min
1. Entre na demonstração. → Abre o **Início** da Boutique Demo, com banner rodando sozinho.
2. Veja o cartão **Serra Pontos** (nível Ouro, saldo em R$).
3. Role até **🔥 Mais vendidos**: cada produto mostra a posição e as peças vendidas.
4. Clique em uma marca em **Marcas do shopping**. → Página com capa, logo e produtos.
5. Abra o **Suéter tricô trançado** (Lã & Lume). Mexa na régua do **Simulador de margem**. → Preço sugerido e lucro mudam (terminam em ,90).
6. Clique **Enviar para meu cliente no WhatsApp**. → Abre o WhatsApp com a mensagem pronta, sem o preço de atacado.

### Teste B — Compra com várias marcas e condição especial (Lojista) • 7 min
1. No suéter, digite quantidades em 2 cores e clique **Adicionar ao carrinho**. → Aviso verde; o número do carrinho no topo sobe.
2. Abra um produto da **Ateliê Vinhedo** (pedido mínimo R$ 400) e adicione só 1 peça.
3. Vá ao **Carrinho**. → Duas marcas separadas; a Ateliê mostra **"Pedido mínimo: falta R$ …"**.
4. Clique **Finalizar** sem escolher pagamento. → Aviso pedindo a forma de pagamento.
5. Aumente a quantidade da Ateliê até passar de R$ 400.
6. Na Lã & Lume, escolha **Boleto 30/60/90/120 — condição especial**. Na Ateliê, escolha Pix.
7. Veja no resumo o **lucro bruto estimado**.
8. **Finalizar pedido.** → Tela "Pedido enviado!" com **um pedido por marca**.
9. Em **Pedidos**, abra o da Lã & Lume. → Situação "Aguardando confirmação".

### Teste C — Atender o pedido (Fornecedor) • 6 min
1. No topo, troque para **Fornecedor**. → Painel da Lã & Lume.
2. Leia as **Sugestões para vender mais**.
3. Vá em **Pedidos**. → Seu pedido do Teste B está na coluna **Novos**.
4. **Arraste o cartão** para **Confirmados**. → Abre uma janela: frete (digite 4500 → vira 45,00), desconto e data. Confirme. → Viram 4 parcelas (30/60/90/120 dias).
5. Arraste para **Em separação** e depois para **Enviados** (pede transportadora e rastreio). Tente arrastar de volta: o app não deixa.
6. Volte ao portal **Lojista → Pedidos**. → O pedido aparece "Enviado", com rastreio e parcelas; em **Financeiro**, as parcelas aparecem a vencer.

### Teste D — Venda no balcão com garantia (Fornecedor) • 4 min
1. **Fornecedor → Venda no balcão.**
2. Digite o CNPJ **91.000.000/0001-01** (Empório da Moda) e clique **Buscar**.
3. Escolha um produto, cor/tamanho e quantidade 8 → **Adicionar item**.
4. Forma **Cheque**, prazos **30/60**. → Aparece "Cheque: a venda fica aguardando a liberação do shopping" e a opção "entregue no balcão" fica desligada.
   Troque para **Boleto** → como cabe no limite, aparece "Boleto dentro do limite: liberado na hora, com garantia do shopping".
   No seletor de forma escolha **"＋ Nova forma de pagamento…"**, crie "Duplicata" → ela já fica selecionada, sem sair da tela.
   Volte para **Cheque** para seguir o teste.
5. Confira **Data da venda** (hoje), deixe marcado **"Mercadoria entregue no balcão"** e, se quiser, escolha um **guia** que acompanhou o lojista (comissão presencial de 10%).
6. **Registrar venda.** → Abre o pedido **"Aguardando liberação do shopping"**, sem botão de confirmar (só recusar). Faça o **Teste G, passo 5** e volte: o pedido aparece **Confirmado**, com parcelas — agora é só marcar a entrega.
   (Com Pix ou cartão a venda é registrada como **Entregue** na hora.)
7. Teste também um **CNPJ novo** qualquer (14 dígitos). → O app oferece o **pré-cadastro**.

### Teste E — Cadastro de produto (Fornecedor) • 5 min
1. **Produtos → + Novo produto.** Preencha nome, referência, categoria e preço.
2. Em **Grade**, digite cores `Preto, Off-white` e tamanhos `P, M, G`. → Aparece a grade; preencha alguns estoques.
3. **Salvar.** Depois envie 1 ou 2 fotos (do celular ou do computador).
4. Clique **Ver no app**. → O produto aparece para o lojista.

### Teste F — Clientes e marketing (Fornecedor) • 4 min
1. **Clientes → Sumidos.** Clique **Reativar**. → WhatsApp com a mensagem de coleção nova.
2. **Marketing → Impulsionar um produto:** 7 dias × R$ 20. → Mostra a estimativa; **Solicitar**. → Fica "Aguardando aprovação".
3. **Marketing → ＋ Nova campanha:** escolha uma foto, título, subtítulo, cor e produtos. → A prévia muda enquanto você digita.
   **Enviar para aprovação.** → O card aparece como "Aguardando o shopping".
4. **Financeiro → Visão geral.** → Fluxo de caixa, entradas das próximas semanas, atrasos por idade e quem mais deve.
   Abas **Comissões** (quanto custa vender aqui) e **Condições de pagamento** (formas que a marca aceita).
5. **Minha loja → Usuários e acessos:** convide um e-mail. → Abre o convite pronto para WhatsApp/e-mail.
   A pessoa cria a conta com esse e-mail e o acesso aparece sozinho (não há token nem senha provisória).
6. Em qualquer tela, digite na **busca do topo**: a lista filtra enquanto você digita. Clique no título de uma coluna para ordenar.

### Teste G — Gestão do shopping (Shopping) • 10 min
1. Troque para **Shopping**. Leia o painel: vendas por canal, formas de pagamento, categorias, mapa de calor, lojistas novos × recorrentes.
2. **Marketing → Campanhas:** aprove (ou recuse com motivo) a campanha do Teste F. → Aprovada, ela entra no topo da tela inicial do lojista.
   **Marketing → Anúncios:** aprove o anúncio que você pediu no Teste F.
3. Volte ao **Lojista → Início**. → O produto aparece em **"Em destaque"** com o selo Patrocinado.
4. **Lojistas → Em análise:** clique em **Nova Era Modas** → aba **Crédito e regras** → situação **Aprovado**, limite **R$ 10.000** → Salvar regras.
   Veja também as abas **Visão geral** e **Dados cadastrais**.
5. **Crédito e liberação → Liberar vendas:** clique **Liberar** na venda em cheque do Teste D e **Recusar** em outra. → A liberada destrava no quadro do fornecedor; a recusada vira **Cancelado** e o lojista vê o motivo.
   Teste também **"Liberar esses de uma vez"**.
6. **Crédito e liberação → Garantias:** clique **Cobrir** em um dos 2 "Em análise". → Situação muda para "Coberta".
7. **Fornecedores:** clique numa marca → aba **Comercial** → comissão **2,5%** → Salvar. → Vale para os **próximos** pedidos.
   **Fornecedor → Clientes → (cliente) → Configurações:** desconto especial **5%** → Salvar. No app do lojista, o carrinho dessa marca mostra o desconto.
8. **Afiliados:** **Copiar link** de um afiliado e cadastre um afiliado novo.
9. **Comissões:** veja o "Como funciona", escolha o mês e **Exportar planilha**. → Baixa um arquivo que abre no Excel.
10. **Painel → Simulador do modelo:** arraste a comissão para 4% e as marcas Premium para 50. → Receita do shopping e custo das marcas (hoje × com o app) se atualizam na hora.

### Teste H — No celular • 5 min
1. Abra o link no celular e entre na demonstração.
2. Navegue pelo menu de baixo. No Fornecedor e no Shopping, use **"Mais"** para as outras telas.
3. Faça uma compra rápida e um cadastro de produto com foto **tirada pela câmera**.
4. Dica: no navegador do celular, use "Adicionar à tela inicial" para o app abrir como aplicativo.

---

### Novas regras (taxa por forma, guia, fechamento)
1. **Fornecedor → Financeiro → Condições de pagamento:** escolha Boleto, 3x, 1ª parcela em 30, a cada 30.
   Veja a prévia "pedido de R$ 3.000 → 3 parcelas de R$ 1.000". Adicione.
2. **Fornecedor → Venda no balcão:** busque um lojista sem guia, escolha Boleto: o botão fica bloqueado com o aviso.
   Marque um guia na venda e o botão libera.
3. **Shopping → Fechamento do mês:** abra o mês passado, clique numa loja para ver o extrato, clique em **Cobrar**
   (abre o WhatsApp), depois em **Recebido**. Use **Reabrir** para voltar.
4. **Shopping → Afiliados → Acerto da visita do guia:** abra o Paulo Guia: R$ 961,50 de comissões − R$ 558,80 de
   inadimplência = R$ 402,70. Clique em **Registrar acerto** (e depois **Desfazer**, se quiser repetir).
7. **Shopping → Taxas e percentuais:** altere a taxa de uma forma, a % de um guia ou o aluguel de uma loja.
5. **Fornecedor → Financeiro → Fechamento:** a loja vê a conta do mês passado, a parcial do mês e o histórico.
6. **Shopping → Fornecedores → (marca) → Comercial:** altere o **Aluguel mensal**.

## PARTE 4 — O QUE AINDA NÃO EXISTE (para não estranhar no teste)
| Item | Situação |
|---|---|
| Pagamento online (Pix/cartão dentro do app) | Ainda não. O pagamento é combinado direto com a marca. |
| Aviso automático por e-mail/WhatsApp | Ainda não. Os botões de WhatsApp abrem a conversa pronta, mas quem envia é a pessoa. |
| Resgate dos Serra Pontos | Só mostra o saldo. |
| Cobrança da mensalidade Premium e da mídia | O sistema calcula, mas não cobra. |
| Frete calculado | É digitado pelo fornecedor na confirmação. |
| Logo oficial do Grupo Serra Moda | Marca provisória até você me mandar o arquivo. |
| Estimativas do anúncio (visualizações e cliques) | Números de referência para a demonstração. |
| E-mails de confirmação de conta | Funcionam, mas com o limite baixo do envio padrão do Supabase (só para teste). |

## PARTE 5 — DECISÕES PARA VOCÊ TOMAR COM O SHOPPING
1. **Frete entra na base da comissão?** Hoje entra.
2. **Percentuais finais:** comissão do shopping (3%?) e dos afiliados (2%?).
3. **Serra Pontos:** vale a pena? Quem paga o cashback (shopping ou marca)? Como se resgata?
4. **Venda no balcão acima do limite:** continuar só marcando, ou bloquear?
5. **Catálogo com preço:** visível para qualquer pessoa logada, ou só para lojista aprovado?
6. **Prazo de tolerância** antes de acionar a garantia (hoje: 1 dia após o vencimento).
7. **Valores do Premium e da mídia.**
