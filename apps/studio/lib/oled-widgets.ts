import {
  OLED_LOGICAL_HEIGHT,
  OLED_LOGICAL_WIDTH,
  drawOledCaption,
  OLED_CAPTION_FONT_SIZE,
  OLED_CONTENT_BOTTOM_Y,
  roundRectPath,
} from './oled-render';

export {
  WEATHER_CONDITIONS,
  type WeatherCondition,
  type WeatherWidgetMock,
} from '../../../src/weather/types';
import type { WeatherWidgetMock } from '../../../src/weather/types';

export type WidgetSceneId = 'weather' | 'reminders' | 'quotes';

export function formatWeatherLegend(mock: WeatherWidgetMock): string {
  const city = mock.city.trim() || '—';
  return `${city} · ${mock.condition}`;
}

function drawIconWell(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number): void {
  roundRectPath(ctx, x, y, w, h, 8);
  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  ctx.fill();
  roundRectPath(ctx, x, y, w, h, 8);
  ctx.strokeStyle = 'rgba(255,255,255,0.2)';
  ctx.lineWidth = 1;
  ctx.stroke();
}

function drawSun(ctx: CanvasRenderingContext2D, cx: number, cy: number): void {
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(cx, cy, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 10, cy + Math.sin(a) * 10);
    ctx.lineTo(cx + Math.cos(a) * 13, cy + Math.sin(a) * 13);
    ctx.stroke();
  }
}

function drawCloud(ctx: CanvasRenderingContext2D, x: number, y: number): void {
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(x + 10, y + 16, 7, 0, Math.PI * 2);
  ctx.arc(x + 20, y + 14, 9, 0, Math.PI * 2);
  ctx.arc(x + 30, y + 16, 7, 0, Math.PI * 2);
  ctx.fill();
}

function drawRain(ctx: CanvasRenderingContext2D, x: number, y: number, phase: number): void {
  drawCloud(ctx, x, y);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  for (let i = 0; i < 4; i++) {
    const ox = x + 12 + i * 6;
    const sway = Math.sin(phase / 200 + i) * 1.5;
    ctx.beginPath();
    ctx.moveTo(ox + sway, y + 26);
    ctx.lineTo(ox + sway - 1, y + 31);
    ctx.stroke();
  }
}

export function drawOledWeatherFrame(
  ctx: CanvasRenderingContext2D,
  mock: WeatherWidgetMock,
  pixelScale: number,
  timeMs = 0
): void {
  const w = OLED_LOGICAL_WIDTH * pixelScale;
  const h = OLED_LOGICAL_HEIGHT * pixelScale;

  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, w, h);
  ctx.scale(pixelScale, pixelScale);

  const wellX = 8;
  const wellY = 7;
  const wellW = 48;
  const wellH = Math.min(30, OLED_CONTENT_BOTTOM_Y - wellY - 2);
  drawIconWell(ctx, wellX, wellY, wellW, wellH);

  const iconCx = wellX + wellW / 2 - 2;
  const iconCy = wellY + wellH / 2 + 1;
  switch (mock.condition) {
    case 'nublado':
      drawCloud(ctx, iconCx - 18, iconCy - 12);
      break;
    case 'lluvia':
      drawRain(ctx, iconCx - 18, iconCy - 12, timeMs);
      break;
    default:
      drawSun(ctx, iconCx, iconCy);
  }

  const temp = Number.isFinite(mock.tempC) ? Math.round(mock.tempC) : 0;
  ctx.fillStyle = '#ffffff';
  const tempLabel = `${temp}°`;
  ctx.font = 'bold 20px ui-monospace, monospace';
  ctx.textBaseline = 'middle';
  ctx.fillText(tempLabel, 66, 24);

  drawOledCaption(ctx, formatWeatherLegend(mock), { fontSize: OLED_CAPTION_FONT_SIZE });

  ctx.restore();
}

export function drawOledWidgetPlaceholder(
  ctx: CanvasRenderingContext2D,
  title: string,
  pixelScale: number
): void {
  const w = OLED_LOGICAL_WIDTH * pixelScale;
  const h = OLED_LOGICAL_HEIGHT * pixelScale;
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, w, h);
  ctx.scale(pixelScale, pixelScale);

  roundRectPath(ctx, 20, 16, 88, 28, 10);
  ctx.strokeStyle = 'rgba(255,255,255,0.15)';
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = '11px ui-monospace, monospace';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';
  ctx.fillText(title, 64, 30);
  ctx.textAlign = 'left';

  drawOledCaption(ctx, 'próximamente');
  ctx.restore();
}