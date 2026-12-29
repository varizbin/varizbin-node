/**
 * Telegraf (Telegram Bot Framework) example for Varizbin Node.js SDK.
 *
 * Install Telegraf in your project: npm install telegraf
 * Run with env vars from .env.example:
 *   BOT_TOKEN=... VARIZBIN_API_KEY=... VARIZBIN_API_SECRET=... node examples/telegraf_bot.mjs
 */
import { Telegraf } from 'telegraf';
import { VarizbinClient } from '../index.mjs';

const bot = new Telegraf(process.env.BOT_TOKEN);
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
    description: 'Order from Telegraf bot',
  });

  await ctx.reply(
    `Order #${orderId}\nPayable: ${data.payable_amount_toman} Toman\nLink: ${data.payment_url}`
  );
});

bot.launch();
process.once('SIGINT', () => bot.stop('SIGINT'));
process.once('SIGTERM', () => bot.stop('SIGTERM'));
