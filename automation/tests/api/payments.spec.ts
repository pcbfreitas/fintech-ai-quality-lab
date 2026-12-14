import {
  test as base,
  expect,
  type APIRequestContext,
} from '@playwright/test';

const test = base.extend({
  request: async ({ playwright }, use) => {
    const api = await playwright.request.newContext({
      baseURL: 'http://127.0.0.1:8000/api/',
    });

    await use(api);

    await api.dispose();
  },
});

// Cria um pagamento e retorna seu UUID.
async function createPayment(request: APIRequestContext): Promise<string> {
  const response = await request.post('payments', {
    data: {
      payment_type: 'PIX',
      amount: 150,
      currency: 'BRL',
    },
  });

  expect(response.status()).toBe(201);

  const body = await response.json();

  return body.data.uuid;
}

// TESTES DE CRIAÇÃO

test('deve criar um pagamento PIX com sucesso', async ({ request }) => {
  const response = await request.post('payments', {
    data: {
      payment_type: 'PIX',
      amount: 100.00,
      currency: 'BRL',
    },
  });

  expect(response.status()).toBe(201);

  const body = await response.json();

  expect(body.message).toBe('Pagamento criado com sucesso!');
  expect(body.data.payment_type).toBe('PIX');
  expect(body.data.amount).toBe('100.00');
  expect(body.data.currency).toBe('BRL');
  expect(body.data.status).toBe('CREATED');
  expect(body.data.uuid).toBeTruthy();
});

test('deve criar um pagamento CARD com sucesso', async ({ request }) => {
  const response = await request.post('payments', {
    data: {
      payment_type: 'CARD',
      amount: 200.00,
      currency: 'BRL',
    },
  });

  expect(response.status()).toBe(201);

  const body = await response.json();

  expect(body.data.payment_type).toBe('CARD');
  expect(body.data.amount).toBe('200.00');
  expect(body.data.currency).toBe('BRL');
  expect(body.data.status).toBe('CREATED');
  expect(body.data.uuid).toBeTruthy();
});

test('deve criar um pagamento BOLETO com sucesso', async ({ request }) => {
  const response = await request.post('payments', {
    data: {
      payment_type: 'BOLETO',
      amount: 350.00,
      currency: 'BRL',
    },
  });

  expect(response.status()).toBe(201);

  const body = await response.json();

  expect(body.data.payment_type).toBe('BOLETO');
  expect(body.data.amount).toBe('350.00');
  expect(body.data.currency).toBe('BRL');
  expect(body.data.status).toBe('CREATED');
  expect(body.data.uuid).toBeTruthy();
});

// TESTES DE VALIDAÇÃO

test('não deve permitir criar pagamento sem informar o tipo', async ({ request }) => {
  const response = await request.post('payments', {
    data: {
      amount: 100,
      currency: 'BRL',
    },
  });

  expect(response.status()).toBe(422);

  const body = await response.json();

  expect(body.errors.payment_type).toBeTruthy();
});

test('não deve permitir criar pagamento sem informar o valor', async ({ request }) => {
  const response = await request.post('payments', {
    data: {
      payment_type: 'PIX',
      currency: 'BRL',
    },
  });

  expect(response.status()).toBe(422);

  const body = await response.json();

  expect(body.errors.amount).toBeTruthy();
});

test('deve assumir BRL quando a moeda não for informada', async ({ request }) => {
  const response = await request.post('payments', {
    data: {
      payment_type: 'PIX',
      amount: 100,
    },
  });

  expect(response.status()).toBe(201);

  const body = await response.json();

  expect(body.data.currency).toBe('BRL');
  expect(body.data.payment_type).toBe('PIX');
  expect(body.data.amount).toBe('100.00');
  expect(body.data.status).toBe('CREATED');
});

test('não deve permitir pagamento com valor zero', async ({ request }) => {
  const response = await request.post('payments', {
    data: {
      payment_type: 'PIX',
      amount: 0,
      currency: 'BRL',
    },
  });

  expect(response.status()).toBe(422);

  const body = await response.json();

  expect(body.errors.amount).toBeTruthy();
});

test('não deve permitir tipo de pagamento inválido', async ({ request }) => {
  const response = await request.post('payments', {
    data: {
      payment_type: 'DINHEIRO',
      amount: 100,
      currency: 'BRL',
    },
  });

  expect(response.status()).toBe(422);

  const body = await response.json();

  expect(body.errors.payment_type).toBeTruthy();
});

test('não deve permitir pagamento com valor negativo', async ({ request }) => {
  const response = await request.post('payments', {
    data: {
      payment_type: 'PIX',
      amount: -50,
      currency: 'BRL',
    },
  });

  expect(response.status()).toBe(422);

  const body = await response.json();

  expect(body.errors.amount).toBeTruthy();
});

test('não deve permitir moeda diferente de BRL', async ({ request }) => {
  const response = await request.post('payments', {
    data: {
      payment_type: 'PIX',
      amount: 100,
      currency: 'USD',
    },
  });

  expect(response.status()).toBe(422);

  const body = await response.json();

  expect(body.errors.currency).toBeTruthy();
});

// TESTES DE CONSULTA

test('deve consultar um pagamento existente pelo UUID', async ({ request }) => {
  const uuid = await createPayment(request);

  const response = await request.get(`payments/${uuid}`);

  expect(response.status()).toBe(200);

  const body = await response.json();

  expect(body.data.uuid).toBe(uuid);
  expect(body.data.payment_type).toBe('PIX');
  expect(body.data.amount).toBe('150.00');
  expect(body.data.status).toBe('CREATED');
});

test('não deve encontrar pagamento com UUID inexistente', async ({ request }) => {
  const response = await request.get(
    'payments/00000000-0000-4000-8000-000000000000'
  );

  expect(response.status()).toBe(404);

  const body = await response.json();

  expect(body.message).toBe('Pagamento não encontrado.');
});


// TESTES DE TRANSIÇÃO DE STATUS

test('deve permitir a transição de CREATED para PENDING', async ({ request }) => {
  const uuid = await createPayment(request);

  const response = await request.patch(`payments/${uuid}/status`, {
    data: {
      status: 'PENDING',
    },
  });

  expect(response.status()).toBe(200);

  const body = await response.json();

  expect(body.data.status).toBe('PENDING');
});

test('deve permitir a transição de PENDING para APPROVED', async ({ request }) => {
  const uuid = await createPayment(request);

  await request.patch(`payments/${uuid}/status`, {
    data: { status: 'PENDING' },
  });

  const response = await request.patch(`payments/${uuid}/status`, {
    data: { status: 'APPROVED' },
  });

  expect(response.status()).toBe(200);

  const body = await response.json();

  expect(body.data.status).toBe('APPROVED');
});

test('deve permitir a transição de PENDING para REJECTED', async ({ request }) => {
  const uuid = await createPayment(request);

  await request.patch(`payments/${uuid}/status`, {
    data: { status: 'PENDING' },
  });

  const response = await request.patch(`payments/${uuid}/status`, {
    data: { status: 'REJECTED' },
  });

  expect(response.status()).toBe(200);

  const body = await response.json();

  expect(body.data.status).toBe('REJECTED');
});

test('deve permitir a transição de PENDING para EXPIRED', async ({ request }) => {
  const uuid = await createPayment(request);

  await request.patch(`payments/${uuid}/status`, {
    data: { status: 'PENDING' },
  });

  const response = await request.patch(`payments/${uuid}/status`, {
    data: { status: 'EXPIRED' },
  });

  expect(response.status()).toBe(200);

  const body = await response.json();

  expect(body.data.status).toBe('EXPIRED');
});

test('não deve permitir voltar de PENDING para CREATED', async ({ request }) => {
  const uuid = await createPayment(request);

  await request.patch(`payments/${uuid}/status`, {
    data: { status: 'PENDING' },
  });

  const response = await request.patch(`payments/${uuid}/status`, {
    data: { status: 'CREATED' },
  });

  expect(response.status()).toBe(422);

  const body = await response.json();

  expect(body.message).toBe('Transição de status não permitida.');
  expect(body.current_status).toBe('PENDING');
  expect(body.requested_status).toBe('CREATED');
});

test('não deve permitir voltar de APPROVED para PENDING', async ({ request }) => {
  const uuid = await createPayment(request);

  await request.patch(`payments/${uuid}/status`, {
    data: { status: 'PENDING' },
  });

  await request.patch(`payments/${uuid}/status`, {
    data: { status: 'APPROVED' },
  });

  const response = await request.patch(`payments/${uuid}/status`, {
    data: { status: 'PENDING' },
  });

  expect(response.status()).toBe(422);

  const body = await response.json();

  expect(body.message).toBe('Transição de status não permitida.');
  expect(body.current_status).toBe('APPROVED');
  expect(body.requested_status).toBe('PENDING');
});

test('não deve atualizar status de pagamento inexistente', async ({ request }) => {
  const response = await request.patch(
    'payments/00000000-0000-4000-8000-000000000000/status',
    {
      data: { status: 'PENDING' },
    }
  );

  expect(response.status()).toBe(404);

  const body = await response.json();

  expect(body.message).toBe('Pagamento não encontrado.');
});
