/**
 * ربات نمونهٔ کامل Node.js واریزبین (Varizbin) برای تلگرام و بله (Long Polling بدون نیاز به دامنه عمومی).
 * اجرا:
 *   PLATFORM=telegram BOT_TOKEN=... VARIZBIN_API_KEY=pk_test_... VARIZBIN_API_SECRET=sk_test_... node bot_example.mjs
 */
import { VarizbinClient } from './index.mjs';

const platform = process.env.PLATFORM || 'telegram'; // telegram | bale
const botToken = process.env.BOT_TOKEN || '';
const apiBase = platform === 'bale' ? 'https://tapi.bale.ai' : 'https://api.telegram.org';

if (!botToken) {
  console.error('لطفاً متغیر BOT_TOKEN را تنظیم کنید.');
  process.exit(1);
}

const varizbin = new VarizbinClient({
  baseUrl: process.env.VARIZBIN_BASE_URL || 'https://varizbin.ir',
  apiKey: process.env.VARIZBIN_API_KEY || '',
  apiSecret: process.env.VARIZBIN_API_SECRET || '',
});

const delivered = new Set();

async function botCall(method, payload = {}) {
  const res = await fetch(`${apiBase}/bot${botToken}/${method}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(35000),
  });
  return res.json();
}

async function main() {
  let offset = 0;
  console.log(`ربات نمونه Node.js واریزبین (${platform}) فعال شد.`);
  while (true) {
    try {
      const updates = await botCall('getUpdates', { offset, timeout: 25 });
      if (!updates?.ok) {
        await new Promise((r) => setTimeout(r, 3000));
        continue;
      }
      for (const u of updates.result || []) {
        offset = u.update_id + 1;
        if (u.message) {
          const chatId = u.message.chat?.id;
          if (!chatId) continue;
          const text = (u.message.text || '').trim();
          if (text === '/start' || text === '/buy') {
            const res = await varizbin.create({
              order_id: `node-${chatId}-${Date.now()}`,
              amount_toman: 75000,
              customer_ref: `${platform}:${chatId}`,
              description: 'خرید محصول نمونه (Node.js)',
            });
            if (res.ok) {
              const d = res.data;
              await botCall('sendMessage', {
                chat_id: chatId,
                text: `💳 فاکتور ایجاد شد\nمبلغ دقیق: ${d.payable_amount_toman.toLocaleString('en-US')} تومان\nکارت: ${d.card.number}\nبه نام: ${d.card.holder_name}\nلینک: ${d.payment_url}`,
                reply_markup: {
                  inline_keyboard: [
                    [{ text: '🔄 بررسی پرداخت', callback_data: `check:${d.id}` }],
                    [{ text: '✅ واریز کردم', callback_data: `claim:${d.id}` }],
                    [{ text: '❌ لغو', callback_data: `cancel:${d.id}` }],
                  ],
                },
              });
            } else {
              await botCall('sendMessage', { chat_id: chatId, text: `خطا: ${res.error?.message || 'نامشخص'}` });
            }
          }
        } else if (u.callback_query) {
          const cb = u.callback_query;
          const chatId = cb.message?.chat?.id;
          const rawData = String(cb.data || '');
          await botCall('answerCallbackQuery', { callback_query_id: cb.id }).catch(() => {});
          if (!chatId || !rawData.includes(':')) continue;
          const sep = rawData.indexOf(':');
          const action = rawData.slice(0, sep);
          const id = rawData.slice(sep + 1);
          if (!id) continue;
          if (action === 'check') {
            const st = await varizbin.get(id);
            if (!st.ok) {
              await botCall('sendMessage', { chat_id: chatId, text: `خطا: ${st.error?.message || 'خطا در بررسی وضعیت'}` });
            } else if (st.data?.status === 'paid' && !delivered.has(id)) {
              delivered.add(id);
              await botCall('sendMessage', { chat_id: chatId, text: `✅ پرداخت تأیید شد! سفارش ${st.data.order_id} تحویل شد.` });
            } else {
              await botCall('sendMessage', { chat_id: chatId, text: `وضعیت فعلی: ${st.data?.status || 'نامشخص'}` });
            }
          } else if (action === 'claim') {
            const cl = await varizbin.claim(id);
            await botCall('sendMessage', { chat_id: chatId, text: cl.ok ? '⏳ درخواست بررسی ثبت شد.' : `خطا: ${cl.error?.message || 'امکان ثبت وجود ندارد'}` });
          } else if (action === 'cancel') {
            const cn = await varizbin.cancel(id);
            await botCall('sendMessage', { chat_id: chatId, text: cn.ok ? 'سفارش لغو شد.' : 'امکان لغو وجود ندارد.' });
          }
        }
      }
    } catch (err) {
      console.error('Loop error:', err.message);
      await new Promise((r) => setTimeout(r, 3000));
    }
  }
}

main();
