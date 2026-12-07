# Cenários de Teste — NexaPay

## 1. Criação de pagamentos

| ID | Cenário | Resultado esperado |
|---|---|---|
| CT001 | Criar pagamento PIX com valor válido | Pagamento criado com status CREATED |
| CT002 | Criar pagamento com cartão | Pagamento criado com status CREATED |
| CT003 | Criar pagamento com boleto | Pagamento criado com status CREATED |
| CT004 | Criar pagamento com valor zero | Operação rejeitada |
| CT005 | Criar pagamento com valor negativo | Operação rejeitada |
| CT006 | Criar pagamento com tipo inválido | Operação rejeitada |
| CT007 | Criar pagamento com identificador duplicado | Operação rejeitada |

## 2. Consulta de pagamentos

| ID | Cenário | Resultado esperado |
|---|---|---|
| CT008 | Consultar pagamento existente | Dados retornados corretamente |
| CT009 | Consultar pagamento inexistente | Recurso não encontrado |

## 3. Transições de status

| ID | Cenário | Resultado esperado |
|---|---|---|
| CT010 | Alterar CREATED para PENDING | Transição permitida |
| CT011 | Alterar PENDING para APPROVED | Transição permitida |
| CT012 | Alterar PENDING para REJECTED | Transição permitida |
| CT013 | Alterar PENDING para EXPIRED | Transição permitida |
| CT014 | Alterar APPROVED para REJECTED | Transição rejeitada |
| CT015 | Alterar REJECTED para APPROVED | Transição rejeitada |

## 4. Webhooks

| ID | Cenário | Resultado esperado |
|---|---|---|
| CT016 | Receber webhook válido | Evento processado |
| CT017 | Receber webhook duplicado | Evento não processado novamente |
| CT018 | Receber webhook com pagamento inexistente | Evento rejeitado |
| CT019 | Receber webhook com payload inválido | Evento rejeitado |
| CT020 | Receber evento com transição inválida | Status preservado |

## 5. Avaliação de IA

| ID | Cenário | Resultado esperado |
|---|---|---|
| CT021 | Documento válido e consistente | Resultado esperado: APPROVED |
| CT022 | Documento inválido | Resultado esperado: REJECTED |
| CT023 | Documento expirado | Resultado esperado: REJECTED |
| CT024 | Informações obrigatórias ausentes | Resultado esperado: PENDING |
| CT025 | Dados inconsistentes | Resultado esperado: PENDING |
| CT026 | Resposta da IA diferente da regra determinística | Divergência identificada e registrada |

## 6. Observações

- Os cenários serão utilizados como base para testes manuais e automatizados.
- Os resultados deverão ser registrados durante a execução.
- Todos os dados utilizados serão fictícios.
- Os cenários poderão evoluir conforme os requisitos forem refinados.