import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import test from 'node:test';
import { VarizbinClient } from './index.mjs';

const secret = 'test_secret_key_for_unit_tests_only';
const client = new VarizbinClient({ baseUrl: 'https://varizbin.ir', apiKey: 'pk_test_demo', apiSecret: secret });

test('canonical HMAC-SHA256 signature with X-Nonce matches server contract', () => {
  const expected = crypto
    .createHmac('sha256', secret)
    .update('POST\n/api/v1/orders\n1700000000\nabc123def456\n{"a":1}', 'utf8')
    .digest('hex');
  assert.equal(client.sign('post', '/api/v1/orders', '1700000000', 'abc123def456', '{"a":1}'), expected);
});

test('verifyWebhook accepts valid X-Varizbin-* headers and rejects unknown webhook headers', () => {
  const now = String(Math.floor(Date.now() / 1000));
  const raw = '{"event":"order.paid","event_id":"evt_1","order":{"id":"ord_1","delivered_once":true}}';
  const sig = crypto.createHmac('sha256', secret).update(`${now}.${raw}`, 'utf8').digest('hex');

  assert.equal(client.verifyWebhook(raw, { 'X-Varizbin-Timestamp': now, 'X-Varizbin-Signature': sig }), true);
  assert.equal(client.verifyWebhook(raw, { 'x-varizbin-timestamp': now, 'x-varizbin-signature': sig.toUpperCase() }), true);
  assert.equal(client.verifyWebhook(raw, { 'x-unknown-timestamp': now, 'x-unknown-signature': sig }), false);
});

test('verifyWebhook rejects tampered payload, expired timestamp and malformed headers', () => {
  const now = String(Math.floor(Date.now() / 1000));
  const raw = '{"event":"order.paid","event_id":"evt_1"}';
  const sig = crypto.createHmac('sha256', secret).update(`${now}.${raw}`, 'utf8').digest('hex');

  assert.equal(client.verifyWebhook(raw + ' ', { 'X-Varizbin-Timestamp': now, 'X-Varizbin-Signature': sig }), false);

  const oldTs = String(Math.floor(Date.now() / 1000) - 600);
  const oldSig = crypto.createHmac('sha256', secret).update(`${oldTs}.${raw}`, 'utf8').digest('hex');
  assert.equal(client.verifyWebhook(raw, { 'X-Varizbin-Timestamp': oldTs, 'X-Varizbin-Signature': oldSig }), false);

  assert.equal(client.verifyWebhook(raw, { 'X-Varizbin-Timestamp': 'not-a-number', 'X-Varizbin-Signature': sig }), false);
  assert.equal(client.verifyWebhook(raw, { 'X-Varizbin-Timestamp': now, 'X-Varizbin-Signature': 'deadbeef' }), false);
});
