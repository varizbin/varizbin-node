# Varizbin Node.js SDK

[![CI](https://github.com/varizbin/varizbin-node/actions/workflows/ci.yml/badge.svg)](https://github.com/varizbin/varizbin-node/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-black.svg)](LICENSE)

Official, zero-dependency Node.js 18+ (ESM) SDK for **[Varizbin (واریزبین)](https://varizbin.ir)** — automated card-to-card payment verification for Telegram and Bale bots.

- Direct deposit to seller bank card (zero commission, non-custodial)
- HMAC-SHA256 request signing with mandatory `X-Nonce` and `X-Content-SHA256` on receipt uploads
- Supports both **Webhook** (`X-Varizbin-Signature`) and **Long Polling** (`GET /api/v1/orders/{id}`)
- Full documentation: [https://varizbin.ir/docs](https://varizbin.ir/docs)
- Persian guide: [README.fa.md](README.fa.md)

## Quick Start

```js
import { VarizbinClient } from './index.mjs';

const client = new VarizbinClient({
  baseUrl: 'https://varizbin.ir',
  apiKey: process.env.VARIZBIN_API_KEY,
  apiSecret: process.env.VARIZBIN_API_SECRET,
});

const order = await client.create({
  order_id: 'inv-1001',
  amount_toman: 150000,
  customer_ref: 'tg:123456789',
});

console.log(order.data.payable_amount_toman);
```

## Included Files

- `index.mjs` — Primary client (`create`, `get`, `claim`, `cancel`, `simulatePay`, `verifyWebhook`)
- `bot_example.mjs` — Complete Telegram & Bale long-polling bot example
- `webhook_example.mjs` — Signed webhook receiver example (`node:http`)
- `examples/grammy_bot.mjs` — grammY Telegram bot framework example
- `examples/telegraf_bot.mjs` — Telegraf Telegram bot framework example
- `.env.example` — Environment variable template (never commit real secrets)
- `test_sdk.mjs` — Offline unit tests (`node:test`)

## Run Tests

```bash
npm test
```

## Links

- Website: [https://varizbin.ir](https://varizbin.ir)
- API Docs: [https://varizbin.ir/docs](https://varizbin.ir/docs)
- Guides: [https://varizbin.ir/guides](https://varizbin.ir/guides)
- PHP SDK: [varizbin/varizbin-php](https://github.com/varizbin/varizbin-php)
- Python SDK: [varizbin/varizbin-python](https://github.com/varizbin/varizbin-python)
- Go SDK: [varizbin/varizbin-go](https://github.com/varizbin/varizbin-go)
- C# SDK: [varizbin/varizbin-csharp](https://github.com/varizbin/varizbin-csharp)
