import { loadDotEnv } from './load-dotenv.js';
import { startBarloWsSpike } from '../src/backend/ws-spike/server.js';

loadDotEnv();
import { DEFAULT_SPIKE_PORT } from '../src/backend/ws-spike/protocol.js';
import { normalizeOpenWeatherApiKey } from '../src/weather/openweather.js';

const port = Number(process.env.BARLO_WS_PORT ?? DEFAULT_SPIKE_PORT);
const host = process.env.BARLO_WS_HOST ?? '0.0.0.0';
const token = process.env.BARLO_WS_TOKEN?.trim() || undefined;
const openWeatherApiKey = normalizeOpenWeatherApiKey(process.env.OPENWEATHER_API_KEY) || undefined;

const handle = await startBarloWsSpike({
  host,
  port,
  token,
  openWeatherApiKey,
  onLog: (line) => console.log(`[ws-spike] ${line}`),
});

const browseHost = host === '0.0.0.0' ? '127.0.0.1' : host;
console.log(`Navegador (HTTP):  http://${browseHost}:${handle.port}/`);
console.log(`WebSocket:         ws://${browseHost}:${handle.port}/`);
if (token) {
  console.log('Token: pegalo en la página web o en Studio; también ?token= en la URL del WS.');
} else {
  console.log('Sin BARLO_WS_TOKEN — handshake abierto (solo desarrollo).');
}
console.log('Terminal: npm run ws:spike:client  ·  Studio: Conectar live preview');
if (openWeatherApiKey) {
  console.log(`Clima (proxy):   http://${browseHost}:${handle.port}/api/weather?city=Buenos%20Aires`);
} else {
  console.log('Clima: añadí OPENWEATHER_API_KEY en .env para /api/weather');
}
console.log('Ctrl+C para salir.');

const shutdown = async () => {
  await handle.close();
  process.exit(0);
};

process.on('SIGINT', () => void shutdown());
process.on('SIGTERM', () => void shutdown());