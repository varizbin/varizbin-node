/**
 * Example Varizbin signed webhook receiver in Node.js (zero external dependencies).
 * Run:
 *   VARIZBIN_API_SECRET=sk_test_... PORT=8080 node webhook_example.mjs
 */
import http from 'node:http';
import { VarizbinClient } from './index.mjs';

const client = new VarizbinClient({
  baseUrl: process.env.VARIZBIN_BASE_URL || 'https://varizbin.ir',
  apiKey: process.env.VARIZBIN_API_KEY || '',
  apiSecret: process.env.VARIZBIN_API_SECRET || '',
});

const port = Number(process.env.PORT || 8080);

const server = http.createServer((req, res) => {
  if (req.method !== 'POST') {
    res.writeHead(405);
    res.end('Method Not Allowed');
    return;
  }
  const chunks = [];
  req.on('data', (chunk) => chunks.push(chunk));
  req.on('end', () => {
    const rawBody = Buffer.concat(chunks).toString('utf8');
    if (!client.verifyWebhook(rawBody, req.headers)) {
      res.writeHead(401);
      res.end('Invalid signature');
      return;
    }
    const payload = JSON.parse(rawBody);
    const event = payload.event || '';
    const eventId = payload.event_id || '';
    const order = payload.order || {};

    // Always persist event_id and order.id in your database to guarantee one-time delivery!
    if (event === 'order.paid' && order.delivered_once) {
      console.log(`Delivered order ${order.order_id} (event ${eventId})`);
    }
    res.writeHead(200);
    res.end('ok');
  });
});

server.listen(port, () => {
  console.log(`Varizbin webhook receiver listening on http://127.0.0.1:${port}`);
});
