# Plano de testes: BusinessFlow (demonstração pública)

## 1. Objetivo
Verificar que a demonstração do BusinessFlow funciona como prometido: entra sem senha, mostra dados coerentes, respeita permissões por perfil e **não altera nada** (somente leitura).

## 2. Escopo
**Dentro:** entrada na demonstração (gestor e cliente), painel, Início do gestor e Mapa da competência, pedidos de documentos, Pix copia e cola, clientes, financeiro e DRE, documentos, chamados, tarefas, auditoria, permissões por perfil, respostas de erro da API.
**Fora:** criar, editar e excluir dados (a demonstração bloqueia; isso é coberto pelos ~25 arquivos de teste do back-end, que rodam no CI contra PostgreSQL), envio de e-mails, desempenho sob carga.

## 3. Ambientes
| Ambiente | Endereço | Observação |
|---|---|---|
| Front-end | https://flowbusiness.vercel.app | Vercel |
| API | https://businessflow-api.onrender.com | Hospedagem gratuita: 1ª chamada pode levar ~1 min |
| Navegadores | Edge/Chrome atuais; celular via emulação | |

## 4. Estratégia
| Tipo | Como | Onde |
|---|---|---|
| Manual exploratório | Percorrer cada módulo como gestor e como cliente, anotando o que parece estranho | `casos-de-teste.md` |
| API | Coleção Postman com verificações automáticas (status, formato, regra de negócio) | `postman/` |
| E2E | Playwright nos 6 fluxos mais importantes | `e2e/` |
| Regressão | Cada bug corrigido ganha um teste que o pegaria de novo | `backend/tests/` |

## 5. Riscos e prioridades
| Risco | Impacto | Cobertura |
|---|---|---|
| Cliente ver dados de outro cliente ou do escritório | Alto (privacidade) | CT-06 a CT-10, Postman pasta 3 |
| Demonstração gravar dados | Alto (a demo é pública) | CT-05, Postman |
| Servidor "dormindo" e a demo parecer quebrada | Médio (primeira impressão) | CT-02 |
| Valores financeiros incoerentes (saldo ≠ entradas − saídas) | Alto | CT-11, Postman |
| Erros da API fora do padrão (HTML em vez de JSON) | Baixo/médio | CT-24, BUG-001 |
| Código Pix inválido ou com valor errado (o cliente paga errado) | Alto (dinheiro) | CT-35 a CT-39 |
| "Fechado" no mapa não bater com a realidade das obrigações | Alto (decisão do escritório) | CT-28, CT-29 |
| Cliente do portal sem conseguir avisar que pagou | Médio | CT-38, BUG-002 |

## 6. Critérios
**Entrada:** demonstração no ar e API respondendo em `/api/auth/config`.
**Saída:** casos de prioridade Alta automatizados passando e sem falha aberta; os casos manuais de prioridade Alta ainda pendentes (CT-02, CT-14 e CT-23) ficam listados como "A executar" e devem ser rodados antes de considerar a rodada concluída; bugs conhecidos documentados com severidade; coleção Postman sem falhas inesperadas.

## 7. Severidade e prioridade
- **Severidade** = tamanho do estrago (Crítica: vaza dados ou grava na demo; Alta: função principal quebrada; Média: função secundária ou contorno fácil; Baixa: cosmético ou padrão).
- **Prioridade** = urgência de corrigir (Alta/Média/Baixa), definida com quem decide o produto.

## 8. Ferramentas
Postman/Newman, Playwright, DevTools do navegador, Git/GitHub (relatos como arquivos Markdown versionados; em um time real, Jira).
