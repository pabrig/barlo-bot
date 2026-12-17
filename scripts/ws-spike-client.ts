import { loadDotEnv } from './load-dotenv.js';
import fs from 'node:fs';

loadDotEnv();
import path from 'node:path';
import WebSocket from 'ws';
import { randomUUID } from 'node:crypto';
import { DEFAULT_SPIKE_PORT } from '../src/backend/ws-spike/protocol.js';

const root = process.cwd();
const port = Number(process.env.BARLO_WS_PORT ?? DEFAULT_SPIKE_PORT);
const host = process.env.BARLO_WS_HOST ?? '127.0.0.1';
const token = process.env.BARLO_WS_TOKEN?.trim();
const url = process.env.BARLO_WS_URL ?? `ws://${host}:${port}/`;

const hello = JSON.parse(
  fs.readFileSync(path.join(root, 'fixtures/protocol/hello_valid.json'), 'utf8')
) as Record<string, unknown>;

const headers: Record<string, string> = {
  'Protocol-Version': '1',
  'Device-Id': 'spike:aa:bb:cc:dd:ee:ff',
  'Client-Id': randomUUID(),
};
if (token) {
  headers.Authorization = `Bearer ${token}`;
}

console.log(`Conectando a ${url} …`);

const ws = new WebSocket(url, { headers });
let sessionId: string | null = null;
let turnComplete = false;

const timeout = setTimeout(() => {
  console.error('Timeout: no se completó handshake + turno en 10s');
  ws.close();
  process.exit(1);
}, 10_000);

ws.on('open', () => {
  console.log('→ hello (device)');
  ws.send(JSON.stringify(hello));
});

ws.on('message', (data, isBinary) => {
  if (isBinary) {
    console.log('← binary', Buffer.isBuffer(data) ? data.length : 0, 'bytes');
    return;
  }
  const text = Buffer.isBuffer(data) ? data.toString('utf8') : String(data);
  const msg = JSON.parse(text) as Record<string, unknown>;
  console.log('←', JSON.stringify(msg));

  if (msg.type === 'hello' && typeof msg.session_id === 'string') {
    sessionId = msg.session_id;
    const listen = {
      session_id: sessionId,
      type: 'listen',
      state: 'start',
      mode: 'manual',
    };
    console.log('→ listen start');
    ws.send(JSON.stringify(listen));
    return;
  }

  if (msg.type === 'tts' && msg.state === 'stop') {
    turnComplete = true;
    clearTimeout(timeout);
    console.log('\nTurno simulado OK (sin Opus). Cerrando.');
    ws.close();
  }
});

ws.on('error', (err) => {
  clearTimeout(timeout);
  console.error(err);
  process.exit(1);
});

ws.on('close', () => {
  if (!turnComplete) {
    process.exit(1);
  } else {
    process.exit(0);
  }
});