# Banco de dados — explicado em português simples

Projeto Supabase **EasyAPP - Fábrica**, pasta (schema) **`serramoda`**.

## Arquivos

| Arquivo | O que faz |
|---|---|
| `001_estrutura.sql` | Cria as tabelas |
| `002_seguranca.sql` | Regras de quem vê e quem altera cada linha |
| `003_funcoes.sql` | Funções do negócio (finalizar carrinho, confirmar pedido, inadimplência...) |
| `004_arquivos.sql` | Pasta de fotos e quem pode gravar nela |
| `005_dados_iniciais.sql` | Categorias e cadastro do administrador |

## Tabelas

### Pessoas e empresas
| Tabela | Guarda |
|---|---|
| `plataforma_admins` | E-mails de quem administra o shopping |
| `fornecedores` | Confecções/malharias: CNPJ, box no shopping, pedido mínimo, % de comissão, situação |
| `lojistas` | Lojas compradoras: CNPJ, endereço, afiliado que indicou, limite de crédito, situação |
| `afiliados` | Ex-guias: código de indicação e % de comissão |
| `membros` | Liga cada pessoa (login) ao fornecedor ou lojista que ela acessa, como **dono** ou **equipe** |

### Catálogo
| Tabela | Guarda |
|---|---|
| `categorias` | Blusas, Calças, Vestidos... |
| `produtos` | Referência, nome, descrição, composição, preço e preço promocional |
| `produto_fotos` | Fotos de cada produto (pode indicar a cor) |
| `produto_variacoes` | Cada cor × tamanho, com estoque (vazio = sob consulta) |
| `promocoes` / `promocao_produtos` | Campanhas do shopping ou de um fornecedor |

### Compra
| Tabela | Guarda |
|---|---|
| `formas_pagamento` | Cadastro aberto de formas (Pix, Boleto, Cheque… e qualquer nova). Regra de cada uma: `aprovacao` (nunca / acima_limite / sempre) e `garantia`. Forma com `fornecedor_id` é própria daquela marca |
| `condicoes_pagamento` | Formas e prazos que cada fornecedor aceita (para todos ou para um lojista) |
| `cliente_condicoes` | Configurações da marca para cada cliente: desconto especial, cashback próprio, só à vista, bloqueio, observação |
| `carrinho_itens` | O carrinho do lojista (fica salvo entre celular e computador) |
| `favoritos` | Produtos favoritos do lojista |
| `pedido_grupos` | Junta os pedidos que saíram do mesmo carrinho |
| `pedidos` | Um pedido por fornecedor: situação, pagamento, valores, comissões, rastreio e a **situação da garantia** (`garantia_status`: não se aplica / pendente / aprovada / recusada) |
| `pedido_itens` | Peças do pedido (copia nome/cor/tamanho/preço do momento da compra) |
| `pedido_historico` | Linha do tempo do pedido |

### Financeiro
| Tabela | Guarda |
|---|---|
| `titulos` | Parcelas: contas a pagar do lojista / a receber do fornecedor |
| `inadimplencias` | Pedidos de garantia ao shopping e a decisão tomada |

### Equipe e campanhas (migrações 014 e 015)
| Tabela / coluna | Guarda |
|---|---|
| `convites` | Convites por e-mail para a equipe da loja/marca (aceitos sozinhos quando a pessoa cria a conta) |
| `membros.nome`, `membros.convidado_por` | Nome da pessoa e quem deu o acesso |
| `promocoes.subtitulo`, `chamada`, `cor_fundo`, `cor_texto` | Arte do card da campanha (a foto fica em `banner_url`) |
| `promocoes.aprovacao`, `motivo_recusa`, `decidida_em` | Aprovação do shopping. Gatilho `promocao_aprovacao`: campanha da marca entra **pendente**; mudar a arte volta para pendente; só o admin aprova/recusa |

## Visões prontas para as telas
| Visão | Mostra |
|---|---|
| `v_titulos` | Títulos com nome do fornecedor/lojista, situação "vencido", dias de atraso e a garantia da venda |
| `v_comissoes_shopping` | Vendas e comissão do shopping por fornecedor e mês |
| `v_comissoes_afiliados` | Comissão de cada afiliado por fornecedor e mês |

## Funções que o app chama
| Função | Quem usa | O que faz |
|---|---|---|
| `meu_acesso()` | Todos | Diz se a pessoa é admin, fornecedor, lojista e/ou afiliado |
| `cadastrar_lojista(dados, codigo_afiliado)` | Lojista | Cria o cadastro (pendente) |
| `finalizar_carrinho(lojista, pagamentos, obs)` | Lojista | Confere tudo e gera um pedido por fornecedor |
| `repetir_pedido(pedido)` | Lojista | Joga os itens de um pedido antigo no carrinho |
| `resumo_credito(lojista)` | Lojista / fornecedor / admin | Limite, usado, disponível e pendências |
| `atualizar_pedido(pedido, status, ...)` | Fornecedor / lojista | Confirma, separa, envia, entrega ou cancela |
| `buscar_lojista(fornecedor, cnpj)` | Fornecedor | Acha o lojista pelo CNPJ |
| `pre_cadastrar_lojista(fornecedor, dados)` | Fornecedor | Cadastra um lojista que ainda não está no sistema |
| `registrar_venda_presencial(...)` | Fornecedor | Registra venda do balcão (garante a cobertura) |
| `baixar_titulo(titulo, data, valor)` | Fornecedor / admin | Marca a parcela como paga |
| `registrar_inadimplencia(titulo, obs)` | Fornecedor | Aciona a garantia do shopping (cheque/boleto só se a venda foi aprovada) |
| `editar_pedido(pedido, dados)` | Fornecedor / admin | Ajusta itens (até a separação), forma, prazos, frete, desconto, envio e observação; refaz as parcelas em aberto; cheque/boleto volta para a liberação se mudar a forma ou subir o valor |
| `editar_titulo(titulo, vencimento, valor, forma)` | Fornecedor / admin | Ajusta uma parcela em aberto |
| `estornar_baixa(titulo)` | Fornecedor / admin | Desfaz uma baixa dada por engano |
| `decidir_garantia_venda(pedido, decisao, obs)` | Admin | Libera (com garantia) ou recusa (cancela) um pedido em cheque/boleto. Antes disso o pedido fica travado para o fornecedor |
| `decidir_inadimplencia(id, decisao, valor, obs)` | Admin | Cobre, recusa ou marca como recuperada |
| `vincular_membro(email, fornecedor, lojista, papel)` | Admin / dono | Dá acesso a uma pessoa |
| `convidar_membro(email, nome, fornecedor, lojista, papel)` | Responsável / admin | Libera na hora (se a pessoa já tem conta) ou cria um convite |
| `aceitar_convites()` | Todos (ao entrar) | Transforma os convites do e-mail da pessoa em acessos |
| `listar_equipe(fornecedor, lojista)` | Responsável / admin | Pessoas com acesso, último acesso e convites pendentes |
| `alterar_membro(id, papel, nome)` / `remover_membro(id)` / `cancelar_convite(id)` | Responsável / admin | Gestão da equipe (sempre fica ao menos um responsável) |
| `salvar_forma_pagamento(dados)` | Admin / fornecedor | Cria ou altera uma forma de pagamento (a marca cria só formas próprias, sem garantia) |
| `garantia_necessaria(lojista, forma, prazos, total, pedido)` | Interno | Diz se a venda é "não se aplica", "aprovada" (garantida na hora) ou "pendente" (vai para Liberar vendas) |
| `forma_disponivel(forma, fornecedor)` | Interno | Confere se a forma pode ser usada por aquela marca |

## Migração 016 — taxa por forma, guia obrigatório e fechamento
| Objeto | O que faz |
|---|---|
| `formas_pagamento.comissao_pct` | Taxa do shopping na forma (3 nas formas com garantia, 1,5 nas demais) |
| gatilho `t_pedido_regras_forma` | Grava a taxa no pedido e recusa cheque/boleto sem guia (`afiliado_id` vazio) |
| `pode_comprar_com_risco(lojista)` | Diz se o lojista tem guia ativo (usado no balcão) |
| `inadimplencias.descontado_guia_em` / `descontado_por` | Marca quando o valor coberto foi descontado do guia |
| `v_guia_descontos` / `descontar_guia(id, desfazer)` | Lista e registra o desconto do guia (só shopping) |
| `fornecedores.aluguel_mensal` | Aluguel da loja (só o shopping altera) |
| tabela `fechamentos` | Um fechamento por loja e mês: valores congelados, situação `cobrado`/`pago` |
| `apuracao_mes(mes, fornecedor)` | Calcula aluguel + taxa + guias − garantias de cada loja (shopping vê todas, loja vê a sua) |
| `fechar_mes(mes, fornecedor, 'cobrar'/'pago'/'reabrir')` | Gera a cobrança, marca recebido ou reabre (só shopping) |

## Migração 017 — acerto do guia e taxas
| Objeto | O que faz |
|---|---|
| tabela `acertos_guia` | Um registro por acerto de visita: comissões pagas, descontos, líquido |
| `pedidos.acerto_guia_id` / `inadimplencias.acerto_guia_id` | Em qual acerto a comissão foi paga / o calote foi descontado |
| `acerto_guia_pendente(afiliado)` | Comissões ainda não pagas e inadimplências ainda não descontadas de cada guia |
| `registrar_acerto_guia(afiliado, obs)` / `desfazer_acerto_guia(id)` | Fecha ou desfaz o acerto da visita (só shopping) |
| `apuracao_mes` (nova versão) | Fechamento da loja sem abater inadimplência |
| `salvar_taxa_forma(codigo, pct)` | Shopping altera a taxa de uma forma de pagamento |

## Quem vê o quê (resumo)
- **Lojista:** só o próprio cadastro, carrinho, pedidos e títulos.
- **Fornecedor:** só os próprios produtos, pedidos e títulos, e os lojistas que já compraram dele.
- **Afiliado:** os pedidos e lojistas que ele indicou.
- **Shopping (admin):** tudo.
- **Sem login:** só a lista de fornecedores ativos, categorias e promoções (sem preços).

## Administradores do shopping
Ficam na tabela `plataforma_admins` (um e-mail por linha).
