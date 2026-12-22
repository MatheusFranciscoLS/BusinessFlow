# Casos de teste: BusinessFlow (demonstração)

Prioridade: **A** alta, **M** média, **B** baixa.
Status: **Passou** (executado e conferido em 13/11/2026; "Passou (local, 21/12)" = conferido em 21/12/2026 contra o código novo rodando local), **Falhou**, **A executar** (manual, ainda não rodado passo a passo).
"Automação" indica onde há teste automático: `PM` = Postman, `E2E` = Playwright.

## Entrada e sessão
| ID | Caso | Passos | Esperado | Prior. | Automação | Status |
|---|---|---|---|---|---|---|
| CT-01 | Página de entrada oferece a demonstração | Abrir `/` sem sessão | Aparece "Quer só conhecer o sistema?" com 2 botões (gestor, cliente) | A | E2E-01 | Passou |
| CT-02 | Primeira entrada com o servidor dormindo | Abrir a demo após ~15 min sem uso; clicar em "Como gestor" | Mostra aviso de espera, tenta de novo e abre em até ~1 min, sem tela quebrada | A | - | A executar |
| CT-03 | Entrar como gestor | Clicar "Como gestor do escritório" | Aviso "Modo demonstração…", usuário "Ana Souza (demo)", menu completo | A | E2E-01, PM | Passou |
| CT-04 | Entrar como cliente | Clicar "Como cliente (portal)" | Portal do cliente, sem menus de gestão | A | E2E-03, PM | Passou |
| CT-05 | Demonstração não grava | Como gestor, tentar criar/editar/excluir cliente, lançamento ou tarefa | Mensagem "somente leitura" e nada muda após recarregar (API devolve 403) | A | PM | Passou só na API (POST devolve 403 "somente leitura"); a parte pela interface fica **A executar** |

## Permissões e isolamento
| ID | Caso | Passos | Esperado | Prior. | Automação | Status |
|---|---|---|---|---|---|---|
| CT-06 | Sem token | Chamar `GET /api/clients` sem login | 401 | A | PM | Passou |
| CT-07 | Token inválido | Chamar com `Bearer abc` | 401 | A | PM | Passou |
| CT-08 | Cliente não lista clientes do escritório | Login cliente; `GET /api/clients` | 403 | A | PM | Passou |
| CT-09 | Cliente não vê auditoria nem equipe | Login cliente; `GET /api/audit` e `/api/team` | 403 nos dois | A | PM | Passou |
| CT-10 | Cliente vê só os próprios lançamentos | Login cliente; `GET /api/transactions` (também com `?role=ADMIN`) | Só lançamentos de um cliente (6 de 93); o parâmetro na URL não amplia o acesso | A | PM | Passou |

## Painel, financeiro e DRE
| ID | Caso | Passos | Esperado | Prior. | Automação | Status |
|---|---|---|---|---|---|---|
| CT-11 | Coerência do painel | Como gestor, abrir Início | Saldo = entradas − saídas | A | PM | Passou |
| CT-12 | Lista de lançamentos | Abrir Financeiro | Mais de 80 lançamentos, cada um com tipo, valor, categoria e data | M | PM | Passou |
| CT-13 | Navegar até o DRE | Menu "Resultados (DRE)" | Abre "Análise de Dados e DRE" | M | E2E-02 | Passou |
| CT-14 | DRE bate com o Financeiro | Comparar totais por categoria no DRE com a lista do Financeiro | Mesmos totais | A | - | A executar |
| CT-15 | Filtros e paginação do Financeiro | Filtrar por tipo e período; mudar de página | Resultados coerentes, sem repetir nem pular itens; `page=0&limit=-5` não quebra | M | - | A executar |

## CRM, documentos, chamados, tarefas, auditoria
| ID | Caso | Passos | Esperado | Prior. | Automação | Status |
|---|---|---|---|---|---|---|
| CT-16 | Lista de clientes | Abrir Clientes (CRM) | 12 clientes fictícios com status | M | PM | Passou |
| CT-17 | Busca de cliente | Buscar por parte do nome, com e sem acento | Encontra; sem resultado mostra mensagem amigável | M | - | A executar |
| CT-18 | Documentos abrem | Abrir cada um dos 5 documentos | PDF abre, sem erro | M | PM (lista) | A executar |
| CT-19 | Chamados | Abrir um chamado e ler as mensagens | Conversa em ordem cronológica, autor identificado | M | PM (lista) | A executar |
| CT-20 | Tarefas e prazos | Abrir Tarefas e Prazos | Prazos fiscais coerentes; atrasadas destacadas | M | PM (lista) | A executar |
| CT-21 | Auditoria | Abrir Segurança (Logs) | Registros com quem, o quê e quando | M | PM (lista) | A executar |

## Interface
| ID | Caso | Passos | Esperado | Prior. | Automação | Status |
|---|---|---|---|---|---|---|
| CT-22 | Celular (375 px) | Abrir a demo em tela estreita | Menu acessível, sem rolagem horizontal, textos legíveis | M | - | A executar |
| CT-23 | Sair do sistema | "Sair do Sistema" e tentar voltar | Volta à entrada; voltar no navegador não reabre área logada | A | - | A executar |

## Erros da API
| ID | Caso | Passos | Esperado | Prior. | Automação | Status |
|---|---|---|---|---|---|---|
| CT-24 | Rota inexistente | `GET /api/rota-que-nao-existe` | 404 em JSON (`{"error": …}`), como os outros erros | B | PM | **Falhou** (BUG-001), corrigido |
| CT-25 | Login com senha errada | `POST /api/auth/login` com dados falsos | 401 com mensagem em JSON | A | PM | Passou |
| CT-26 | Login com corpo vazio | `POST /api/auth/login` com `{}` | 400 com lista de campos inválidos | M | PM | Passou |

## Início do gestor e Mapa da competência
| ID | Caso | Passos | Esperado | Prior. | Automação | Status |
|---|---|---|---|---|---|---|
| CT-27 | Início do gestor | Como gestor, abrir Início | Números do mês (recebido, a receber, em atraso) e "Para fazer hoje" | A | PM | Passou (local, 21/12) |
| CT-28 | Mapa da competência | Menu "Competência do mês" | 5 colunas (Fechamento, DAS e PGDAS-D, DCTFWeb, Honorário, Documentos) e resumo "N de M clientes fechados" | A | PM, E2E-04 | Passou (local, 21/12) |
| CT-29 | Regra de "fechado" | Comparar clientes do mapa com as obrigações de cada regime | Fechado só quando todas as obrigações do regime no mês estão concluídas; MEI/sem regime nunca aparece como fechado | A | Vitest (`home.test.js`) | Passou no back-end; conferência pela tela **A executar** |
| CT-30 | Cliente não abre o mapa | Login cliente; `GET /api/home/competence` | 403 | A | PM | Passou (local, 21/12) |

## Pedidos de documentos
| ID | Caso | Passos | Esperado | Prior. | Automação | Status |
|---|---|---|---|---|---|---|
| CT-31 | Tela Pedidos | Menu "Pedidos de documentos" | Abre na competência atual, com navegação para o mês anterior e o próximo | M | PM, E2E-05 | Passou (local, 21/12) |
| CT-32 | Cliente envia o arquivo no item pedido | No portal, enviar arquivo em "Documentos pedidos pelo escritório" | Item vira "Recebido", arquivo ligado ao item, escritório vê no mapa | A | Vitest (`document-requests.test.js`) | Passou no back-end; pela interface **A executar** (na demo não dá: somente leitura) |
| CT-33 | Pedido de outra empresa | Gestor/cliente de uma empresa tenta ver ou alterar pedido de outra | 404 e nada muda | A | Vitest | Passou |
| CT-34 | Cliente não abre os pedidos do escritório | Login cliente; `GET /api/document-requests` | 403 | A | PM | Passou (local, 21/12) |

## Pix copia e cola
| ID | Caso | Passos | Esperado | Prior. | Automação | Status |
|---|---|---|---|---|---|---|
| CT-35 | Pix de cobrança em aberto | Financeiro > botão Pix de uma cobrança não paga | Código copia e cola com valor certo, botão "Copiar código Pix" e QR | A | PM, E2E-06 | Passou (local, 21/12) |
| CT-36 | Só cobrança em aberto, só com chave | Pedir Pix de cobrança paga, ou de empresa sem chave cadastrada | 409 com mensagem clara, sem gerar código | A | Vitest (`pix-endpoint.test.js`) | Passou |
| CT-37 | Código confere com o padrão | Montar o código com a chave do exemplo do manual do Banco Central | Texto idêntico ao do manual, CRC `1D3D` | A | Vitest (`pix.test.js`) | Passou |
| CT-38 | Cliente envia o comprovante | No modal do Pix, enviar o comprovante | Comprovante guardado e cobrança "Em análise" | A | - | **Falhou** (BUG-002), corrigido |
| CT-39 | Colar o código no app de um banco | Copiar o código e colar em "Pix copia e cola" num banco real | O banco mostra o recebedor e o valor | A | - | **A executar** (nunca foi feito com banco real) |

## Demonstração sempre atual
| ID | Caso | Passos | Esperado | Prior. | Automação | Status |
|---|---|---|---|---|---|---|
| CT-40 | Demo acompanha o mês | Entrar na demo em um mês sem honorário gerado | A demo se refaz sozinha e o painel não fica zerado | A | Vitest (`demo.test.js`) | Passou |

## Observações (não são bugs, mas valem registro)
- **OBS-01:** (resolvido) a rota do DRE era `#/app/servicos`; agora é `#/app/dre`, e o endereço antigo redireciona.
- **OBS-02:** o front-end envia `role` e `userEmail` na URL. A API ignora esses valores (CT-10 confirma), mas o ideal é nem enviá-los, para não sugerir que o perfil vem do navegador.
- **OBS-03:** o painel do perfil cliente devolve zeros (`200`), enquanto outros recursos devolvem 403. Pode ser intencional; vale confirmar com quem decide o produto.
- **OBS-04:** (resolvido: o limite agora conta por usuário logado) o limite geral da API é 300 requisições por 15 minutos por IP. Ao rodar Newman e Playwright em seguida, o limite estourou e a demo respondeu "Muitas requisições desta rede". Um escritório com vários usuários na mesma rede (mesmo IP) pode bater nesse limite no uso normal.
- **OBS-05:** (resolvido: o log é aguardado) o log de auditoria é gravado sem a resposta esperar por ele (27 pontos do código). Se o servidor cair nesse intervalo, o registro some. Já causou um teste instável (`team.test.js`), corrigido esperando o registro aparecer.
