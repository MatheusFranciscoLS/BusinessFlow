# BUG-002: cliente do portal não consegue enviar o comprovante de pagamento

| Campo | Valor |
|---|---|
| Ambiente | Código do `main` em 21/12/2026 (back-end local com PostgreSQL de teste) |
| Severidade | Média (função do portal que nunca funciona; o cliente paga, mas não consegue avisar o escritório) |
| Prioridade sugerida | Alta (é o passo seguinte ao Pix) |
| Caso de teste | CT-38 |
| Status | **Corrigido** (etapa 1 da reformulação: rota `POST /api/portal/receipts`, com teste automático) |

## Passos para reproduzir
1. Entrar no portal como cliente que tem uma cobrança em aberto.
2. Em Financeiro, abrir "Pagar via PIX" e, na caixa "Já pagou? Envie o comprovante", escolher um arquivo.
3. Ou, direto na API: `PUT /api/transactions/:id` com o token do cliente e um arquivo.

## Resultado esperado
O comprovante é guardado, a cobrança passa a "Em análise" e o escritório é avisado.

## Resultado obtido
`403` com `{"error":"Acesso restrito à gestão do escritório."}`. A tela mostra "Erro ao enviar comprovante."

## Causa
A tela usa `PUT /api/transactions/:id`, rota que só o gestor pode chamar (`requireManager`). O portal não tem rota própria para receber comprovante.

## Correção sugerida (não feita)
Criar `POST /api/portal/receipts` (cliente, só da própria cobrança, só em aberto), que guarda o arquivo e muda o status para "Em análise" sem deixar o cliente editar valor, título ou data. Hoje a tela reenvia esses campos, o que também seria um problema de segurança se a rota abrisse para o cliente do jeito que está.

## Evidência
Reproduzido com um teste descartável no back-end (PUT com o token do cliente: `403`). Não dá para reproduzir na demonstração pública, porque lá toda gravação responde `403 somente leitura`.
