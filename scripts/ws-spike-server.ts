import { loadDotEnv } from './load-dotenv.js';
import { startBarloWsSpike } from '../src/backend/ws-spike/server.js';

loadDotEnv();
import { DEFAULT_SPIKE_PORT } from '../src/backend/ws-spike/protocol.js';

const port = Number(process.env.BARLO_WS_PORT ?? DEFAULT_SPIKE_PORT);
const host = process.env.BARLO_WS_HOST ?? '0.0.0.0';
const token = process.env.BARLO_WS_TOKEN?.trim() || undefined;

const handle = await startBarloWsSpike({
  host,
  port,
  token,
  onLog: (line) => console.log(`[ws-spike] ${line}`),
});

console.log(
  `Barlo WebSocket spike escuchando en ws://${host === '0.0.0.0' ? '127.0.0.1' : host}:${handle.port}/`
);
if (token) {
  console.log('Autenticación: header Authorization: Bearer <BARLO_WS_TOKEN>');
} else {
  console.log('Sin BARLO_WS_TOKEN — handshake abierto (solo desarrollo).');
}
console.log('Cliente: npm run ws:spike:client');
console.log('Ctrl+C para salir.');

const shutdown = async () => {
  await handle.close();
  process.exit(0);
};

process.on('SIGINT', () => void shutdown());
process.on('SIGTERM', () => void shutdown());