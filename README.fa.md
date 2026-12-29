# SDK رسمی Node.js واریزبین (`varizbin-node`)

کتابخانهٔ رسمی Node.js (نسخهٔ ۱۸ به بالا، ESM، بدون وابستگی خارجی) برای اتصال ربات‌های تلگرام و بله به **[واریزبین](https://varizbin.ir)** و تأیید خودکار پرداخت کارت‌به‌کارت.

- پول مستقیم به کارت فروشنده واریز می‌شود (صفر کارمزد)
- امضای امن `HMAC-SHA256` به‌همراه `X-Nonce` و `X-Content-SHA256` در آپلود رسید
- پشتیبانی از **Webhook** و **Long Polling** (بدون نیاز به دامنه عمومی)
- مستندات کامل آنلاین: [https://varizbin.ir/docs](https://varizbin.ir/docs)

## شروع سریع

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
```

## اجرای ربات نمونه (تلگرام و بله)

```bash
PLATFORM=telegram BOT_TOKEN=123:ABC VARIZBIN_API_KEY=pk_test_... VARIZBIN_API_SECRET=sk_test_... node bot_example.mjs
```

برای پیام‌رسان بله کافی است `PLATFORM=bale` بگذارید.

## اجرای تست‌ها

```bash
npm test
```

## سایر SDKهای رسمی واریزبین

- PHP SDK: [varizbin/varizbin-php](https://github.com/varizbin/varizbin-php)
- Python SDK: [varizbin/varizbin-python](https://github.com/varizbin/varizbin-python)
- Go SDK: [varizbin/varizbin-go](https://github.com/varizbin/varizbin-go)
- C# / .NET SDK: [varizbin/varizbin-csharp](https://github.com/varizbin/varizbin-csharp)
