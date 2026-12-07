# Requisitos Funcionais — NexaPay

## 1. Contexto

A NexaPay é uma fintech fictícia utilizada como ambiente de laboratório para práticas de Engenharia de Qualidade.

O sistema permitirá simular operações de pagamento, consultar transações e processar eventos de webhook.

Todas as operações utilizarão dados fictícios e não terão conexão com instituições financeiras reais.

## 2. Cadastro de pagamentos

**RF001 — Criar pagamento**

O sistema deverá permitir a criação de um pagamento informando:

- Identificador do pagamento.
- Tipo de pagamento: PIX, cartão ou boleto.
- Valor.
- Moeda.

**Regras de negócio:**

- O valor deverá ser maior que zero.
- O tipo de pagamento deverá ser válido.
- O identificador deverá ser único.
- Todo pagamento deverá iniciar com status CREATED.

## 3. Consulta de pagamentos

**RF002 — Consultar pagamento**

O sistema deverá permitir consultar um pagamento pelo seu identificador.

A consulta deverá retornar:

- Identificador.
- Tipo de pagamento.
- Valor.
- Moeda.
- Status.
- Data de criação.

Caso o pagamento não exista, o sistema deverá retornar uma resposta de recurso não encontrado.

## 4. Status dos pagamentos

Os pagamentos poderão apresentar os seguintes status:

- CREATED
- PENDING
- APPROVED
- REJECTED
- EXPIRED

O sistema deverá impedir transições de status não permitidas.

## 5. Processamento de webhooks

**RF003 — Receber eventos**

O sistema deverá receber eventos relacionados às alterações dos pagamentos.

Eventos previstos:

- payment.approved
- payment.rejected
- payment.pending
- payment.expired

**Regras de negócio:**

- O evento deverá possuir um identificador único.
- O pagamento relacionado deverá existir.
- Eventos duplicados não poderão ser processados novamente.
- Eventos inválidos deverão ser rejeitados.
- O processamento deverá respeitar as transições de status permitidas.

## 6. Avaliação de documentos com IA

**RF004 — Avaliar documento fictício**

O sistema deverá avaliar dados simulados de documentos utilizando uma funcionalidade baseada em IA.

A avaliação deverá considerar:

- Documento válido.
- Informações obrigatórias presentes.
- Documento dentro da validade.
- Dados consistentes.

O resultado da IA será comparado com um mecanismo determinístico de regras de negócio.

A IA não terá autonomia para aprovar pagamentos reais ou tomar decisões financeiras.

## 7. Requisitos não funcionais

**RNF001 — Rastreabilidade**

As operações deverão possuir identificadores que permitam rastrear sua execução.

**RNF002 — Integridade**

O sistema deverá preservar a consistência dos dados armazenados.

**RNF003 — Segurança**

O ambiente deverá utilizar exclusivamente dados fictícios.

**RNF004 — Testabilidade**

As funcionalidades deverão permitir testes automatizados e validações independentes.