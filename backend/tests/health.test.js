import test from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/app.js';

const startTestServer = (app) =>
  new Promise((resolve) => {
    const server = app.listen(0, '127.0.0.1', () => resolve(server));
  });

test('GET /api/health returns healthy status', async () => {
  const app = createApp();
  const server = await startTestServer(app);

  try {
    const { port } = server.address();
    const response = await fetch(`http://127.0.0.1:${port}/api/health`);
    const body = await response.json();

    assert.equal(response.status, 200);
    assert.equal(body.success, true);
    assert.equal(body.message, 'AI Scam Shield API is running.');
    assert.equal(body.status, 'healthy');
    assert.ok(body.timestamp);
    assert.ok(!Number.isNaN(Date.parse(body.timestamp)));
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('Unknown route returns 404 JSON error', async () => {
  const app = createApp();
  const server = await startTestServer(app);

  try {
    const { port } = server.address();
    const response = await fetch(`http://127.0.0.1:${port}/api/does-not-exist`);
    const body = await response.json();

    assert.equal(response.status, 404);
    assert.equal(body.success, false);
    assert.equal(body.error.code, 'NOT_FOUND');
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
