import { loadDotEnv } from './load-dotenv.js';
import {
  fetchOpenWeatherCurrent,
  normalizeOpenWeatherApiKey,
} from '../src/weather/openweather.js';

loadDotEnv();

const key = normalizeOpenWeatherApiKey(process.env.OPENWEATHER_API_KEY);
const city = process.argv[2]?.trim() || 'Buenos Aires';

if (!key) {
  console.error(
    'OPENWEATHER_API_KEY no está en el entorno.\n' +
      '  - Archivo .env en la raíz del repo: OPENWEATHER_API_KEY=tu_appid\n' +
      '  - Si exportaste OPENWEATHER_API_KEY="" en la shell, quitá esa variable o abrí terminal nueva.\n' +
      '  - No uses el token de WebSocket (BARLO_WS_TOKEN); es otra clave.'
  );
  process.exit(1);
}

console.log(`Ciudad: ${city}`);
console.log(`Key cargada: sí (${key.length} caracteres; no se imprime el valor)`);

try {
  const mock = await fetchOpenWeatherCurrent(city, key);
  console.log('OK OpenWeather:', JSON.stringify(mock, null, 2));
  process.exit(0);
} catch (err) {
  const msg = err instanceof Error ? err.message : String(err);
  console.error('FAIL:', msg);
  if (msg.includes('401')) {
    console.error(`
Causas frecuentes del 401:
  1. App ID incorrecto (copiá "API key" del dashboard, no el nombre del proyecto).
  2. Cuenta nueva: la key puede tardar hasta ~2 h en activarse.
  3. Suscripción: necesitás acceso a "Current Weather Data" (plan Free suele alcanzar).
  4. Variable equivocada: debe ser OPENWEATHER_API_KEY, no BARLO_WS_TOKEN.
Ver: https://openweathermap.org/faq#error401
`);
  }
  process.exit(1);
}