/**
 * grammY (Telegram Bot Framework) example for Varizbin Node.js SDK.
 *
 * Install grammY in your project: npm install grammy
 * Run with env vars from .env.example:
 *   BOT_TOKEN=... VARIZBIN_API_KEY=... VARIZBIN_API_SECRET=... node examples/grammy_bot.mjs
 */
import { Bot } from 'grammy';
import { VarizbinClient } from '../index.mjs';

const bot = new Bot(process.env.BOT_TOKEN);
const varizbin = new VarizbinClient({
  baseUrl: process.env.VARIZBIN_BASE_URL || 'https://varizbin.ir',
  apiKey: process.env.VARIZBIN_API_KEY,
  apiSecret: process.env.VARIZBIN_API_SECRET,
});

bot.command('buy', async (ctx) => {
  const orderId = `inv-${Date.now()}-${ctx.from.id}`;
  const { data } = await varizbin.create({
    order_id: orderId,
    amount_toman: 150000,
    customer_ref: `tg:${ctx.from.id}`,
    description: 'Order from grammY bot',
  });

  await ctx.reply(
    `Order #${orderId}\n` +
    `Payable amount: ${data.payable_amount_toman.toLocaleString('en-US')} Toman\n` +
    `Card: ${data.card.number}\n` +
    `Link: ${data.payment_url}`
  );
});

bot.start();
