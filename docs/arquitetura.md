# Arquitetura Técnica — NexaPay

## 1. Visão geral

A NexaPay será uma aplicação fictícia desenvolvida com Laravel, com foco em testes de qualidade de APIs, persistência de dados, processamento de eventos e avaliação de funcionalidades baseadas em IA.

A arquitetura será organizada em componentes com responsabilidades separadas.

## 2. Componentes

### Backend — Laravel

Responsável por:

- Expor endpoints REST.
- Receber solicitações de criação e consulta de pagamentos.
- Aplicar regras de negócio.
- Controlar transições de status.
- Receber e processar webhooks.
- Disponibilizar a funcionalidade simulada de avaliação de documentos.

### Banco de dados — MySQL

Responsável por armazenar:

- Pagamentos.
- Eventos de webhook.
- Histórico de alterações de status.
- Resultados das avaliações de IA.

### Automação — Playwright e TypeScript

Responsável por:

- Testar endpoints da API.
- Validar códigos HTTP e contratos de resposta.
- Validar regras de negócio.
- Executar cenários positivos e negativos.
- Verificar comportamentos de integração.

### AI Quality

Responsável por:

- Executar avaliações com dados sintéticos.
- Comparar respostas da IA com regras determinísticas.
- Identificar divergências.
- Registrar resultados e métricas de qualidade.

## 3. Fluxo de uma operação de pagamento

1. A automação envia uma requisição para a API.
2. A API valida os dados recebidos.
3. As regras de negócio são executadas.
4. O pagamento é persistido no banco.
5. A API retorna o resultado da operação.
6. Os testes verificam a resposta e a consistência dos dados.

## 4. Fluxo de avaliação de IA

1. A API recebe dados fictícios de um documento.
2. O serviço de regras determinísticas calcula o resultado esperado.
3. O componente de IA produz uma classificação estruturada.
4. Os dois resultados são comparados.
5. Divergências são registradas para análise.

## 5. Princípios técnicos

- Separação de responsabilidades.
- Rastreabilidade das operações.
- Dados exclusivamente fictícios.
- Regras de negócio independentes da camada de apresentação.
- Testabilidade dos componentes.
- Registro de evidências e resultados.

## 6. Tecnologias

- PHP 8.5
- Laravel
- MySQL
- Playwright
- TypeScript
- Promptfoo
- GitHub Actions