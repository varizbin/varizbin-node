/**
 * Official Node.js SDK for Varizbin (zero external dependencies, Node 18+).
 * Automated card-to-card payment verification for Telegram and Bale bots.
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

export class VarizbinClient {
  constructor({ baseUrl = 'https://varizbin.ir', apiKey, apiSecret, timeoutMs = 15000 }) {
    this.baseUrl = String(baseUrl).replace(/\/+$/, '');
    this.apiKey = apiKey;
    this.apiSecret = apiSecret;
    this.timeoutMs = timeoutMs;
  }

  sign(method, pathWithQuery, timestamp, nonce, rawBodyOrHash = '') {
    const canonical = `${method.toUpperCase()}\n${pathWithQuery}\n${timestamp}\n${nonce}\n${rawBodyOrHash}`;
    return crypto.createHmac('sha256', this.apiSecret).update(canonical, 'utf8').digest('hex');
  }

  async request(method, pathWithQuery, body = null) {
    const upperMethod = method.toUpperCase();
    const rawBody = body && upperMethod !== 'GET' ? JSON.stringify(body) : '';
    const ts = Math.floor(Date.now() / 1000).toString();
    const nonce = crypto.randomBytes(12).toString('hex');
    const sig = this.sign(upperMethod, pathWithQuery, ts, nonce, rawBody);

    const headers = {
      Accept: 'application/json',
      'X-API-Key': this.apiKey,
      'X-Timestamp': ts,
      'X-Nonce': nonce,
      'X-Signature': sig,
    };
    if (rawBody) {
      headers['Content-Type'] = 'application/json; charset=utf-8';
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs);
    try {
      const res = await fetch(`${this.baseUrl}${pathWithQuery}`, {
        method: upperMethod,
        headers,
        body: rawBody || undefined,
        signal: controller.signal,
      });
      const text = await res.text();
      let data = {};
      try {
        data = text ? JSON.parse(text) : {};
      } catch {
        data = { ok: false, error: { code: 'INVALID_JSON', message: text || `HTTP ${res.status}` } };
      }
      return { ...data, _httpStatus: res.status };
    } finally {
      clearTimeout(timer);
    }
  }

  create(params) {
    return this.request('POST', '/api/v1/orders', params);
  }

  get(orderId, byMerchantId = false) {
    const q = byMerchantId ? '?by=merchant' : '';
    return this.request('GET', `/api/v1/orders/${encodeURIComponent(orderId)}${q}`);
  }

  async claim(orderId, receiptFilePath = null, byMerchantId = false) {
    const q = byMerchantId ? '?by=merchant' : '';
    const pathWithQuery = `/api/v1/orders/${encodeURIComponent(orderId)}/claim${q}`;
    if (!receiptFilePath) {
      return this.request('POST', pathWithQuery, {});
    }
    const ts = Math.floor(Date.now() / 1000).toString();
    const nonce = crypto.randomBytes(12).toString('hex');
    const form = new FormData();
    const bytes = fs.readFileSync(receiptFilePath);
    const bodyHash = crypto.createHash('sha256').update(bytes).digest('hex');
    const sig = this.sign('POST', pathWithQuery, ts, nonce, bodyHash);
    form.append('receipt', new Blob([bytes]), path.basename(receiptFilePath));

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), Math.max(30000, this.timeoutMs));
    try {
      const res = await fetch(`${this.baseUrl}${pathWithQuery}`, {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'X-API-Key': this.apiKey,
          'X-Timestamp': ts,
          'X-Nonce': nonce,
          'X-Content-SHA256': bodyHash,
          'X-Signature': sig,
        },
        body: form,
        signal: controller.signal,
      });
      const text = await res.text();
      let data = {};
      try {
        data = text ? JSON.parse(text) : {};
      } catch {
        data = { ok: false, error: { code: 'INVALID_JSON', message: text || `HTTP ${res.status}` } };
      }
      return { ...data, _httpStatus: res.status };
    } finally {
      clearTimeout(timer);
    }
  }

  cancel(orderId, byMerchantId = false) {
    const q = byMerchantId ? '?by=merchant' : '';
    return this.request('POST', `/api/v1/orders/${encodeURIComponent(orderId)}/cancel${q}`, {});
  }

  simulatePay(orderId, byMerchantId = false) {
    const q = byMerchantId ? '?by=merchant' : '';
    return this.request('POST', `/api/v1/orders/${encodeURIComponent(orderId)}/simulate-pay${q}`, {});
  }

  verifyWebhook(rawBody, headers, maxAgeSeconds = 300) {
    const entries = typeof headers?.entries === 'function' ? [...headers.entries()] : Object.entries(headers || {});
    const norm = Object.fromEntries(entries.map(([k, v]) => [String(k).toLowerCase(), String(v ?? '').trim()]));
    const ts = norm['x-varizbin-timestamp'] || '';
    const sig = (norm['x-varizbin-signature'] || '').toLowerCase();
    if (!/^\d+$/.test(ts) || !/^[0-9a-f]{64}$/.test(sig)) return false;
    if (Math.abs(Math.floor(Date.now() / 1000) - Number(ts)) > maxAgeSeconds) return false;
    const expected = crypto
      .createHmac('sha256', this.apiSecret)
      .update(`${ts}.${rawBody}`, 'utf8')
      .digest('hex');
    return crypto.timingSafeEqual(Buffer.from(expected, 'hex'), Buffer.from(sig, 'hex'));
  }
}
