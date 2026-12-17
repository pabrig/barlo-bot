import {
  type WeatherCondition,
  type WeatherWidgetMock,
} from './types.js';

export type OpenWeatherCurrentResponse = {
  name?: string;
  main?: { temp?: number };
  weather?: Array<{ main?: string; description?: string }>;
};

const OPENWEATHER_DEFAULT_BASE = 'https://api.openweathermap.org/data/2.5';

type OpenWeatherErrorBody = { cod?: number; message?: string };

export function normalizeOpenWeatherApiKey(raw: string | undefined): string {
  if (!raw) {
    return '';
  }
  let value = raw.trim();
  if (
    (value.startsWith('"') && value.endsWith('"')) ||
    (value.startsWith("'") && value.endsWith("'"))
  ) {
    value = value.slice(1, -1).trim();
  }
  return value;
}

export async function readOpenWeatherErrorMessage(res: Response): Promise<string> {
  try {
    const body = (await res.json()) as OpenWeatherErrorBody;
    if (body.message) {
      return body.message;
    }
  } catch {
    /* ignore */
  }
  return `HTTP ${res.status}`;
}

export function mapOpenWeatherMainToCondition(main: string | undefined): WeatherCondition {
  const token = (main ?? '').toLowerCase();
  if (token === 'clear') {
    return 'soleado';
  }
  if (token === 'rain' || token === 'drizzle' || token === 'thunderstorm') {
    return 'lluvia';
  }
  return 'nublado';
}

export function openWeatherResponseToMock(
  data: OpenWeatherCurrentResponse,
  cityQuery: string
): WeatherWidgetMock {
  const temp = data.main?.temp;
  const condition = mapOpenWeatherMainToCondition(data.weather?.[0]?.main);
  return {
    city: (data.name ?? cityQuery).trim() || cityQuery,
    tempC: typeof temp === 'number' && Number.isFinite(temp) ? Math.round(temp) : 0,
    condition,
  };
}

export async function fetchOpenWeatherCurrent(
  city: string,
  apiKey: string,
  options: { baseUrl?: string; lang?: string } = {}
): Promise<WeatherWidgetMock> {
  const trimmedCity = city.trim();
  if (!trimmedCity) {
    throw new Error('city required');
  }
  const appId = normalizeOpenWeatherApiKey(apiKey);
  if (!appId) {
    throw new Error('OPENWEATHER_API_KEY missing');
  }

  const base = (options.baseUrl ?? OPENWEATHER_DEFAULT_BASE).replace(/\/$/, '');
  const url = new URL(`${base}/weather`);
  url.searchParams.set('q', trimmedCity);
  url.searchParams.set('appid', appId);
  url.searchParams.set('units', 'metric');
  url.searchParams.set('lang', options.lang ?? 'es');

  const res = await fetch(url);
  const json = (await res.json()) as OpenWeatherCurrentResponse & OpenWeatherErrorBody;
  if (!res.ok) {
    throw new Error(`OpenWeather ${res.status}: ${json.message ?? 'unknown error'}`);
  }
  return openWeatherResponseToMock(json, trimmedCity);
}