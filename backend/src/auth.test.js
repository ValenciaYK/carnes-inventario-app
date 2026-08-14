import test from 'node:test';
import assert from 'node:assert/strict';
import { createAuthMiddleware, createBusinessResolver, extractBearerToken } from './auth.js';

test('extrae únicamente tokens Bearer válidos', () => {
  assert.equal(extractBearerToken('Bearer abc123'), 'abc123');
  assert.equal(extractBearerToken('Basic abc123'), null);
  assert.equal(extractBearerToken(''), null);
});

test('rechaza una solicitud sin token', async () => {
  const middleware = createAuthMiddleware({ auth: { getUser: async () => ({ data: { user: null }, error: null }) } });
  const request = { get: () => '' }; let received;
  await middleware(request, {}, (error) => { received = error; });
  assert.equal(received.status, 401);
});

test('adjunta el usuario cuando el token es válido', async () => {
  const user = { id: 'user-1', email: 'admin@example.com' };
  const middleware = createAuthMiddleware({ auth: { getUser: async (token) => ({ data: { user: token === 'valid' ? user : null }, error: null }) } });
  const request = { get: () => 'Bearer valid' }; let called = false;
  await middleware(request, {}, () => { called = true; });
  assert.equal(called, true); assert.deepEqual(request.user, user); assert.equal(request.accessToken, 'valid');
});

test('resuelve el negocio desde una membresía activa', async () => {
  const query = { select: () => query, eq: () => query, order: () => query, limit: () => query, maybeSingle: async () => ({ data: { business_id: 'business-1', role: 'admin' }, error: null }) };
  const middleware = createBusinessResolver({ from: () => query }, undefined);
  const request = { user: { id: 'user-1' } }; let called = false;
  await middleware(request, {}, () => { called = true; });
  assert.equal(called, true); assert.equal(request.businessId, 'business-1'); assert.equal(request.businessRole, 'admin');
});

test('rechaza al usuario autenticado sin membresía activa', async () => {
  const query = { select: () => query, eq: () => query, order: () => query, limit: () => query, maybeSingle: async () => ({ data: null, error: null }) };
  const middleware = createBusinessResolver({ from: () => query }, undefined);
  let received; await middleware({ user: { id: 'user-2' } }, {}, (error) => { received = error; });
  assert.equal(received.status, 403); assert.equal(received.code, 'BUSINESS_ACCESS_DENIED');
});
