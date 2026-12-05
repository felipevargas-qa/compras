const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { test } = require('node:test');

const baseUrl = process.env.API_BASE_URL
  ?? `http://${process.env.HOST || '127.0.0.1'}:${process.env.PORT || '3000'}`;

async function request(path, { method = 'GET', body, token } = {}) {
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;

  const response = await fetch(new URL(path, baseUrl), {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(5000),
  });
  return { status: response.status, body: await response.json() };
}

async function login() {
  const response = await request('/login', {
    method: 'POST',
    body: { email: 'ana@example.com', password: 'Compras123!' },
  });
  assert.equal(response.status, 200);
  assert.equal(response.body.tokenType, 'Bearer');
  assert.ok(response.body.token);
  return response.body.token;
}

test('GET /health informa que a API está saudável', async () => {
  const { status, body } = await request('/health');
  assert.equal(status, 200);
  assert.deepEqual(body, { status: 'ok' });
});

test('POST /usuarios cadastra um usuário e rejeita e-mail duplicado', async () => {
  const user = {
    name: 'Usuário de teste',
    email: `teste-${randomUUID()}@example.com`,
    password: 'Cadastro123!',
  };
  const created = await request('/usuarios', { method: 'POST', body: user });
  assert.equal(created.status, 201);
  assert.ok(created.body.id);
  assert.deepEqual(created.body, { id: created.body.id, name: user.name, email: user.email });

  const duplicate = await request('/usuarios', { method: 'POST', body: user });
  assert.equal(duplicate.status, 409);
  assert.equal(duplicate.body.error.code, 'EMAIL_IN_USE');
});

test('POST /login retorna um token para um usuário cadastrado', async () => {
  await login();
});

test('GET /produtos exige autenticação e retorna o catálogo', async () => {
  const denied = await request('/produtos');
  assert.equal(denied.status, 401);

  const catalog = await request('/produtos', { token: await login() });
  assert.equal(catalog.status, 200);
  assert.ok(catalog.body.some(({ id, priceCents }) => id === 'arroz' && priceCents === 799));
});

test('POST /compras registra os itens e calcula o total em centavos', async () => {
  const { status, body } = await request('/compras', {
    method: 'POST',
    token: await login(),
    body: { items: [{ productId: 'arroz', quantity: 2 }] },
  });
  assert.equal(status, 201);
  assert.ok(body.id);
  assert.ok(body.userId);
  assert.equal(body.totalCents, 1598);
  assert.deepEqual(body.items.map(({ productId, quantity, subtotalCents }) => ({
    productId, quantity, subtotalCents,
  })), [{ productId: 'arroz', quantity: 2, subtotalCents: 1598 }]);
});
