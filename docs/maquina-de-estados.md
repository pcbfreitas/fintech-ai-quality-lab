# Máquina de Estados — NexaPay

## 1. Objetivo

Definir as transições de status permitidas para os pagamentos da NexaPay, garantindo consistência e integridade das operações.

## 2. Estados disponíveis

| Estado | Descrição |
|---|---|
| CREATED | Pagamento criado |
| PENDING | Pagamento aguardando resultado |
| APPROVED | Pagamento aprovado |
| REJECTED | Pagamento rejeitado |
| EXPIRED | Pagamento expirado |

## 3. Transições permitidas

| Estado atual | Próximo estado | Permitido |
|---|---|---|
| CREATED | PENDING | Sim |
| PENDING | APPROVED | Sim |
| PENDING | REJECTED | Sim |
| PENDING | EXPIRED | Sim |

## 4. Transições proibidas

| Estado atual | Próximo estado | Permitido |
|---|---|---|
| CREATED | APPROVED | Não |
| CREATED | REJECTED | Não |
| CREATED | EXPIRED | Não |
| APPROVED | REJECTED | Não |
| APPROVED | EXPIRED | Não |
| REJECTED | APPROVED | Não |
| REJECTED | EXPIRED | Não |
| EXPIRED | APPROVED | Não |
| EXPIRED | REJECTED | Não |

## 5. Regras de negócio

- Todo pagamento deverá iniciar em CREATED.
- A mudança de CREATED para PENDING será permitida.
- A partir de PENDING, o pagamento poderá ser aprovado, rejeitado ou expirado.
- APPROVED, REJECTED e EXPIRED serão estados finais.
- Qualquer tentativa de transição não permitida deverá ser rejeitada.
- Uma transição rejeitada não poderá alterar o status armazenado.

## 6. Estratégia de testes

Os testes deverão validar:

- Todas as transições permitidas.
- Todas as transições proibidas.
- Preservação do status original após uma tentativa inválida.
- Consistência entre resposta da API e registro no banco de dados.
- Comportamento diante de eventos de webhook duplicados.