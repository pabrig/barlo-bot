import type { WeatherWidgetMock } from '../../../src/weather/types';

const DEFAULT_PROXY = 'http://127.0.0.1:8765';

export function weatherProxyBaseUrl(): string {
  const fromEnv =
    typeof process !== 'undefined' ? process.env.NEXT_PUBLIC_BARLO_WEATHER_PROXY : undefined;
  if (fromEnv?.trim()) {
    return fromEnv.trim().replace(/\/$/, '');
  }
  return DEFAULT_PROXY;
}

export async function fetchWeatherFromOpenWeatherProxy(
  city: string,
  baseUrl?: string
): Promise<WeatherWidgetMock> {
  const root = (baseUrl ?? weatherProxyBaseUrl()).replace(/\/$/, '');
  const url = `${root}/api/weather?city=${encodeURIComponent(city.trim())}`;
  const res = await fetch(url);
  const body = (await res.json()) as WeatherWidgetMock & { error?: string };
  if (!res.ok) {
    throw new Error(body.error ?? `HTTP ${res.status}`);
  }
  return body;
}