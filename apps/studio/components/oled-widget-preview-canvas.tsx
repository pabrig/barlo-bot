'use client';

import { useEffect, useRef } from 'react';
import { OLED_LOGICAL_HEIGHT, OLED_LOGICAL_WIDTH, OLED_PREVIEW_PIXEL_SCALE } from '../lib/oled-render';
import {
  drawOledWeatherFrame,
  drawOledWidgetPlaceholder,
  type WeatherWidgetMock,
  type WidgetSceneId,
} from '../lib/oled-widgets';

type OledWidgetPreviewCanvasProps = {
  scene: WidgetSceneId;
  weather: WeatherWidgetMock;
  pixelScale?: number;
};

export function OledWidgetPreviewCanvas({
  scene,
  weather,
  pixelScale = OLED_PREVIEW_PIXEL_SCALE,
}: OledWidgetPreviewCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef(scene);
  const weatherRef = useRef(weather);
  sceneRef.current = scene;
  weatherRef.current = weather;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0;
    const paint = (timeMs: number) => {
      const s = sceneRef.current;
      if (s === 'weather') {
        drawOledWeatherFrame(ctx, weatherRef.current, pixelScale, timeMs);
      } else if (s === 'reminders') {
        drawOledWidgetPlaceholder(ctx, 'Recordatorios', pixelScale);
      } else {
        drawOledWidgetPlaceholder(ctx, 'Cotizaciones', pixelScale);
      }
      raf = requestAnimationFrame(paint);
    };
    raf = requestAnimationFrame(paint);
    return () => cancelAnimationFrame(raf);
  }, [pixelScale, scene]);

  return (
    <canvas
      ref={canvasRef}
      width={OLED_LOGICAL_WIDTH * pixelScale}
      height={OLED_LOGICAL_HEIGHT * pixelScale}
      className="block w-full image-rendering-pixelated"
      style={{ aspectRatio: '2 / 1' }}
      role="img"
      aria-label={`Vista OLED ${scene}`}
    />
  );
}