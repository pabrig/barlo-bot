import { loadDotEnv } from './load-dotenv.js';
import {
  gatewayOAuthConfigured,
  googleRedirectUri,
  loadGatewayConfig,
  studioPublicUrl,
} from '../src/gateway/config.js';
import { studioStaticDirReady } from '../src/gateway/studio-static.js';
import { startBarloGateway } from '../src/gateway/server.js';

loadDotEnv();

const config = loadGatewayConfig();
const handle = await startBarloGateway(config);

const browseHost = config.host === '0.0.0.0' ? '127.0.0.1' : config.host;
const base = config.publicBaseUrl.replace(/\/$/, '');

console.log(`Barlo Gateway:  http://${browseHost}:${handle.port}/`);
console.log(`Barlo Studio:   ${studioPublicUrl(config)} (npm run studio:build:gateway)`);
const studioReady = await studioStaticDirReady(config.studioStaticDir);
if (!studioReady) {
  console.log(`Studio static:  faltante en ${config.studioStaticDir} — compilá con studio:build:gateway`);
}
console.log(`Public URL:     ${base} (BARLO_GATEWAY_PUBLIC_URL)`);
console.log(`Datos locales:  ${config.dataDir}/ (tokens — no commitear)`);
if (gatewayOAuthConfigured(config)) {
  console.log(`Google redirect: ${googleRedirectUri(config)}`);
  console.log('Panel: abrí / → Conectar Google Calendar');
} else {
  console.log('OAuth: copiá client id/secret desde Google Cloud → .env (ver services/barlo-gateway/README.md)');
}
console.log('Ctrl+C para salir.');

const shutdown = async () => {
  await handle.close();
  process.exit(0);
};
process.on('SIGINT', () => void shutdown());
process.on('SIGTERM', () => void shutdown());