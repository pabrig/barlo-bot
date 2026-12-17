'use client';

import { useEffect, useRef, useState } from 'react';
import {
  WEATHER_CONDITIONS,
  type WeatherCondition,
  type WeatherWidgetMock,
  type WidgetSceneId,
} from '../lib/oled-widgets';
import { fetchWeatherFromOpenWeatherProxy, weatherProxyBaseUrl } from '../lib/weather-client';
import { OledDeviceFrame } from './oled-device-frame';
import { OledWidgetPreviewCanvas } from './oled-widget-preview-canvas';

const SCENES: { id: WidgetSceneId; label: string; ready: boolean }[] = [
  { id: 'weather', label: 'Clima', ready: true },
  { id: 'reminders', label: 'Recordatorios', ready: false },
  { id: 'quotes', label: 'Cotizaciones', ready: false },
];

export function WidgetViewsPanel() {
  const [scene, setScene] = useState<WidgetSceneId>('weather');
  const [weather, setWeather] = useState<WeatherWidgetMock>({
    city: 'Buenos Aires',
    tempC: 24,
    condition: 'soleado',
  });
  const [weatherStatus, setWeatherStatus] = useState<string | null>(null);
  const [weatherLoading, setWeatherLoading] = useState(false);
  const autoFetchedRef = useRef(false);

  const pullOpenWeather = async () => {
    setWeatherLoading(true);
    setWeatherStatus(null);
    try {
      const data = await fetchWeatherFromOpenWeatherProxy(weather.city);
      setWeather(data);
      setWeatherStatus('Actualizado vía OpenWeather (proxy local).');
    } catch (err) {
      setWeatherStatus(
        err instanceof Error
          ? `${err.message} — ¿npm run ws:spike con OPENWEATHER_API_KEY en .env?`
          : 'Error al obtener clima'
      );
    } finally {
      setWeatherLoading(false);
    }
  };

  useEffect(() => {
    if (scene !== 'weather' || autoFetchedRef.current) {
      return;
    }
    autoFetchedRef.current = true;
    void pullOpenWeather();
  }, [scene]);

  return (
    <div className="flex flex-col gap-8 lg:flex-row lg:items-start">
      <section className="studio-panel flex-1 lg:max-w-xl">
        <div className="mb-5">
          <h2 className="studio-section-title">Vistas funcionales</h2>
          <p className="studio-section-lead">
            Layout como en placa: zona superior + **una línea** de pie (blanco, sin pill). OpenWeather vía{' '}
            <span className="font-mono text-xs text-zinc-400">{weatherProxyBaseUrl()}/api/weather</span> cuando la API
            key esté activa.
          </p>
        </div>
        <div className="mb-6 flex flex-wrap gap-2">
          {SCENES.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setScene(s.id)}
              className={`rounded-full px-4 py-2 text-sm font-medium transition ${
                scene === s.id
                  ? 'bg-indigo-500 text-white shadow-md shadow-indigo-500/30'
                  : 'border border-white/10 bg-black/30 text-zinc-400 hover:border-indigo-400/30 hover:text-zinc-200'
              }`}
            >
              {s.label}
              {!s.ready ? <span className="ml-1.5 text-xs font-normal opacity-65">mock</span> : null}
            </button>
          ))}
        </div>

        {scene === 'weather' ? (
          <div className="grid gap-4 rounded-2xl border border-white/[0.06] bg-black/20 p-4 sm:grid-cols-2">
            <label className="flex flex-col gap-1.5 studio-label">
              Ciudad
              <input
                className="studio-input"
                value={weather.city}
                maxLength={32}
                onChange={(e) => setWeather((w) => ({ ...w, city: e.target.value }))}
              />
            </label>
            <label className="flex flex-col gap-1.5 studio-label">
              Temperatura (°C)
              <input
                className="studio-input-mono"
                type="number"
                value={weather.tempC}
                onChange={(e) =>
                  setWeather((w) => ({ ...w, tempC: Number(e.target.value) || 0 }))
                }
              />
            </label>
            <label className="flex flex-col gap-1.5 studio-label sm:col-span-2">
              Condición
              <select
                className="studio-input"
                value={weather.condition}
                onChange={(e) =>
                  setWeather((w) => ({ ...w, condition: e.target.value as WeatherCondition }))
                }
              >
                {WEATHER_CONDITIONS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>
            <div className="flex flex-col gap-2 sm:col-span-2">
              <button
                type="button"
                className="studio-btn-primary w-full sm:w-auto"
                disabled={weatherLoading || !weather.city.trim()}
                onClick={() => void pullOpenWeather()}
              >
                {weatherLoading ? 'Consultando OpenWeather…' : 'Actualizar desde OpenWeather'}
              </button>
              {weatherStatus ? (
                <p className="text-xs text-zinc-500">{weatherStatus}</p>
              ) : null}
            </div>
          </div>
        ) : (
          <p className="rounded-2xl border border-white/[0.06] bg-black/20 p-4 text-sm leading-relaxed text-zinc-500">
            Mismo layout: icono, valor grande, línea de pie. Datos en preset v2. Hardware:{' '}
            <span className="font-mono text-xs text-zinc-400">apps/studio/docs/oled-hardware.md</span>.
          </p>
        )}
      </section>

      <section className="studio-panel w-full shrink-0 ring-1 ring-indigo-500/15 lg:sticky lg:top-20 lg:w-[min(100%,22rem)]">
        <OledDeviceFrame
          caption={scene === 'weather' ? `${weather.city} · ${weather.tempC}°` : `Vista ${scene}`}
          subtitle={scene === 'weather' ? weather.condition : 'Prototipo L0'}
        >
          <OledWidgetPreviewCanvas scene={scene} weather={weather} />
        </OledDeviceFrame>
      </section>
    </div>
  );
}