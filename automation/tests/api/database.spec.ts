import { test as base, expect } from '@playwright/test';
import { db } from '../../db.config.js';

const test = base.extend({
  request: async ({ playwright }, use) => {
    const api = await playwright.request.newContext({
      baseURL: 'http://127.0.0.1:8000/api/',
    });

    await use(api);

    await api.dispose();
  },
});

test('deve persistir o pagamento criado pela API no banco de dados', async ({ request }) => {
  // 1. Cria um pagamento pela API.
  const response = await request.post('payments', {
    data: {
      payment_type: 'PIX',
      amount: 150.00,
      currency: 'BRL',
    },
  });

  expect(response.status()).toBe(201);

  // 2. Captura o UUID retornado pela API.
  const body = await response.json();
  const uuid = body.data.uuid;

  expect(uuid).toBeTruthy();

  // 3. Consulta o pagamento diretamente no MySQL.
  const [rows] = await db.execute(
    'SELECT * FROM payments WHERE uuid = ?',
    [uuid]
  );

  const payments = rows as {
    uuid: string;
    payment_type: string;
    amount: string;
    currency: string;
    status: string;
  }[];

  // 4. Confere a persistência dos dados.
  expect(payments).toHaveLength(1);

  const payment = payments[0];

  if (!payment) {
    throw new Error('Pagamento não encontrado no banco de dados.');
  }

  expect(payment.uuid).toBe(uuid);
  expect(payment.payment_type).toBe('PIX');
  expect(Number(payment.amount)).toBe(150);
  expect(payment.currency).toBe('BRL');
  expect(payment.status).toBe('CREATED');
});

test('deve atualizar o status do pagamento na API e refletir no banco de dados', async ({ request }) => {
  // 1. Cria um pagamento pela API.
  const createResponse = await request.post('payments', {
    data: {
      payment_type: 'PIX',
      amount: 200.00,
      currency: 'BRL',
    },
  });

  expect(createResponse.status()).toBe(201);

  const createdBody = await createResponse.json();
  const uuid = createdBody.data.uuid;

  // 2. Atualiza o status pela API.
  const updateResponse = await request.patch(`payments/${uuid}/status`, {
    data: {
      status: 'PENDING',
    },
  });

  expect(updateResponse.status()).toBe(200);

  const updatedBody = await updateResponse.json();

  expect(updatedBody.data.status).toBe('PENDING');

  // 3. Consulta novamente o pagamento diretamente no MySQL.
  const [rows] = await db.execute(
    'SELECT status FROM payments WHERE uuid = ?',
    [uuid]
  );

  const payments = rows as {
    status: string;
  }[];

  // 4. Confirma que a alteração foi persistida.
  expect(payments).toHaveLength(1);
  expect(payments[0]?.status).toBe('PENDING');
});

test('deve registrar um evento de webhook quando o status do pagamento mudar', async ({ request }) => {
  // 1. Cria um pagamento pela API.
  const createResponse = await request.post('payments', {
    data: {
      payment_type: 'PIX',
      amount: 300.00,
      currency: 'BRL',
    },
  });

  expect(createResponse.status()).toBe(201);

  const createdBody = await createResponse.json();
  const uuid = createdBody.data.uuid;

  // 2. Altera o status do pagamento.
  const updateResponse = await request.patch(`payments/${uuid}/status`, {
    data: {
      status: 'PENDING',
    },
  });

  expect(updateResponse.status()).toBe(200);

  // 3. Consulta o evento diretamente no banco.
  const [rows] = await db.execute(
    `SELECT *
     FROM webhook_events
     WHERE event_type = ?
     ORDER BY id DESC
     LIMIT 1`,
    ['PAYMENT_STATUS_CHANGED']
  );

  const events = rows as {
    payment_id: number;
    event_type: string;
    payload: {
      payment_uuid: string;
      previous_status: string;
      new_status: string;
    };
    status: string;
    attempts: number;
  }[];

  // 4. Confere os dados do evento.
  expect(events).toHaveLength(1);

  const event = events[0];

  expect(event?.event_type).toBe('PAYMENT_STATUS_CHANGED');
  expect(event?.payload.payment_uuid).toBe(uuid);
  expect(event?.payload.previous_status).toBe('CREATED');
  expect(event?.payload.new_status).toBe('PENDING');
  expect(event?.status).toBe('PENDING');
  expect(event?.attempts).toBe(0);
});

test('não deve registrar webhook quando a mudança de status for inválida', async ({ request }) => {
  // 1. Cria um pagamento.
  const createResponse = await request.post('payments', {
    data: {
      payment_type: 'PIX',
      amount: 400.00,
      currency: 'BRL',
    },
  });

  expect(createResponse.status()).toBe(201);

  const createdBody = await createResponse.json();
  const uuid = createdBody.data.uuid;

  // 2. Tenta realizar uma transição inválida.
  const updateResponse = await request.patch(`payments/${uuid}/status`, {
    data: {
      status: 'APPROVED',
    },
  });

  expect(updateResponse.status()).toBe(422);

  // 3. Consulta se algum evento foi criado para esse pagamento.
  const [rows] = await db.execute(
    `SELECT webhook_events.id
     FROM webhook_events
     INNER JOIN payments
       ON payments.id = webhook_events.payment_id
     WHERE payments.uuid = ?`,
    [uuid]
  );

  const events = rows as { id: number }[];

  // 4. Confirma que nenhum evento foi registrado.
  expect(events).toHaveLength(0);
});

test('deve processar um evento de webhook pendente', async ({ request }) => {
  // 1. Cria um pagamento.
  const createResponse = await request.post('payments', {
    data: {
      payment_type: 'PIX',
      amount: 500.00,
      currency: 'BRL',
    },
  });

  expect(createResponse.status()).toBe(201);

  const createdBody = await createResponse.json();
  const uuid = createdBody.data.uuid;

  // 2. Altera o status para gerar um evento de webhook.
  const updateResponse = await request.patch(`payments/${uuid}/status`, {
    data: {
      status: 'PENDING',
    },
  });

  expect(updateResponse.status()).toBe(200);

  // 3. Busca o ID do evento criado para esse pagamento.
  const [rows] = await db.execute(
    `SELECT webhook_events.id
     FROM webhook_events
     INNER JOIN payments
       ON payments.id = webhook_events.payment_id
     WHERE payments.uuid = ?
       AND webhook_events.status = 'PENDING'`,
    [uuid]
  );

  const events = rows as { id: number }[];

  expect(events).toHaveLength(1);

  const eventId = events[0]?.id;

  if (!eventId) {
    throw new Error('Evento de webhook não encontrado.');
  }

  // 4. Solicita o processamento pela API.
  const processResponse = await request.post(
    `webhook-events/${eventId}/process`
  );

  expect(processResponse.status()).toBe(200);

  // 5. Confere o resultado diretamente no banco.
  const [processedRows] = await db.execute(
    `SELECT status, attempts, processed_at
     FROM webhook_events
     WHERE id = ?`,
    [eventId]
  );

  const processedEvents = processedRows as {
    status: string;
    attempts: number;
    processed_at: Date | null;
  }[];

  expect(processedEvents).toHaveLength(1);
  expect(processedEvents[0]?.status).toBe('PROCESSED');
  expect(processedEvents[0]?.attempts).toBe(1);
  expect(processedEvents[0]?.processed_at).not.toBeNull();
});

test('não deve processar novamente um evento já processado', async ({ request }) => {
  // 1. Cria um pagamento.
  const createResponse = await request.post('payments', {
    data: {
      payment_type: 'PIX',
      amount: 600.00,
      currency: 'BRL',
    },
  });

  expect(createResponse.status()).toBe(201);

  const createdBody = await createResponse.json();
  const uuid = createdBody.data.uuid;

  // 2. Altera o status e gera um evento.
  const updateResponse = await request.patch(`payments/${uuid}/status`, {
    data: {
      status: 'PENDING',
    },
  });

  expect(updateResponse.status()).toBe(200);

  // 3. Busca o ID do evento.
  const [rows] = await db.execute(
    `SELECT webhook_events.id
     FROM webhook_events
     INNER JOIN payments
       ON payments.id = webhook_events.payment_id
     WHERE payments.uuid = ?`,
    [uuid]
  );

  const events = rows as { id: number }[];
  const eventId = events[0]?.id;

  if (!eventId) {
    throw new Error('Evento não encontrado.');
  }

  // 4. Processa o evento pela primeira vez.
  const firstResponse = await request.post(
    `webhook-events/${eventId}/process`
  );

  expect(firstResponse.status()).toBe(200);

  // 5. Tenta processar novamente.
  const secondResponse = await request.post(
    `webhook-events/${eventId}/process`
  );

  expect(secondResponse.status()).toBe(200);

  // 6. Confere se o contador continua em 1.
  const [processedRows] = await db.execute(
    'SELECT status, attempts FROM webhook_events WHERE id = ?',
    [eventId]
  );

  const processedEvents = processedRows as {
    status: string;
    attempts: number;
  }[];

  expect(processedEvents[0]?.status).toBe('PROCESSED');
  expect(processedEvents[0]?.attempts).toBe(1);
});

test('deve registrar erro quando o processamento do webhook falhar', async ({ request }) => {
  // 1. Cria um pagamento.
  const createResponse = await request.post('payments', {
    data: {
      payment_type: 'PIX',
      amount: 700.00,
      currency: 'BRL',
    },
  });

  expect(createResponse.status()).toBe(201);

  const createdBody = await createResponse.json();
  const uuid = createdBody.data.uuid;

  // 2. Altera o status para gerar um webhook.
  const updateResponse = await request.patch(`payments/${uuid}/status`, {
    data: {
      status: 'PENDING',
    },
  });

  expect(updateResponse.status()).toBe(200);

  // 3. Busca o ID do evento.
  const [rows] = await db.execute(
    `SELECT webhook_events.id
     FROM webhook_events
     INNER JOIN payments
       ON payments.id = webhook_events.payment_id
     WHERE payments.uuid = ?`,
    [uuid]
  );

  const events = rows as { id: number }[];
  const eventId = events[0]?.id;

  if (!eventId) {
    throw new Error('Evento de webhook não encontrado.');
  }

  // 4. Solicita o processamento simulando uma falha.
  const processResponse = await request.post(
    `webhook-events/${eventId}/process`,
    {
      data: {
        simulate_failure: true,
      },
    }
  );

  expect(processResponse.status()).toBe(200);

  // 5. Consulta o resultado no banco.
  const [processedRows] = await db.execute(
    `SELECT status, attempts, last_error, processed_at
     FROM webhook_events
     WHERE id = ?`,
    [eventId]
  );

  const processedEvents = processedRows as {
    status: string;
    attempts: number;
    last_error: string | null;
    processed_at: Date | null;
  }[];

  expect(processedEvents).toHaveLength(1);
  expect(processedEvents[0]?.status).toBe('PENDING');
  expect(processedEvents[0]?.attempts).toBe(1);
  expect(processedEvents[0]?.last_error).toBe(
    'Falha simulada no processamento do webhook.'
  );
  expect(processedEvents[0]?.processed_at).toBeNull();
});

test('deve processar webhook novamente após uma falha', async ({ request }) => {
  // 1. Cria um pagamento.
  const createResponse = await request.post('payments', {
    data: {
      payment_type: 'PIX',
      amount: 800.00,
      currency: 'BRL',
    },
  });

  expect(createResponse.status()).toBe(201);

  const createdBody = await createResponse.json();
  const uuid = createdBody.data.uuid;

  // 2. Altera o status para gerar um webhook.
  const updateResponse = await request.patch(`payments/${uuid}/status`, {
    data: {
      status: 'PENDING',
    },
  });

  expect(updateResponse.status()).toBe(200);

  // 3. Busca o ID do evento.
  const [rows] = await db.execute(
    `SELECT webhook_events.id
     FROM webhook_events
     INNER JOIN payments
       ON payments.id = webhook_events.payment_id
     WHERE payments.uuid = ?`,
    [uuid]
  );

  const events = rows as { id: number }[];
  const eventId = events[0]?.id;

  if (!eventId) {
    throw new Error('Evento de webhook não encontrado.');
  }

  // 4. Primeira tentativa: simula uma falha.
  const firstResponse = await request.post(
    `webhook-events/${eventId}/process`,
    {
      data: {
        simulate_failure: true,
      },
    }
  );

  expect(firstResponse.status()).toBe(200);

  // 5. Segunda tentativa: processamento normal.
  const secondResponse = await request.post(
    `webhook-events/${eventId}/process`
  );

  expect(secondResponse.status()).toBe(200);

  // 6. Confere o resultado final no banco.
  const [processedRows] = await db.execute(
    `SELECT status, attempts, last_error, processed_at
     FROM webhook_events
     WHERE id = ?`,
    [eventId]
  );

  const processedEvents = processedRows as {
    status: string;
    attempts: number;
    last_error: string | null;
    processed_at: Date | null;
  }[];

  expect(processedEvents).toHaveLength(1);
  expect(processedEvents[0]?.status).toBe('PROCESSED');
  expect(processedEvents[0]?.attempts).toBe(2);
  expect(processedEvents[0]?.last_error).toBeNull();
  expect(processedEvents[0]?.processed_at).not.toBeNull();
});

test.afterAll(async () => {
  await db.end();
});