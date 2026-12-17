import type { RenderEntry } from '../../../src/mocks/display.js';

export const OLED_LOGICAL_WIDTH = 128;
export const OLED_LOGICAL_HEIGHT = 64;
export const OLED_CONTENT_BOTTOM_Y = 46;
export const OLED_CAPTION_Y = 54;
/** @deprecated usar OLED_CAPTION_Y */
export const OLED_STATUS_TEXT_Y = OLED_CAPTION_Y;
export const OLED_LEGEND_MAX_WIDTH = OLED_LOGICAL_WIDTH - 4;
export const OLED_CAPTION_FONT_SIZE = 8;
export const OLED_EYES_CENTER_Y = 22;

/** Escala por defecto en Studio (pantalla más legible en desktop). */
export const OLED_PREVIEW_PIXEL_SCALE = 3;

export const OLED_DEVICE_FG = '#ffffff';
export const OLED_STUDIO_ACCENT_GREEN = '#6dffb0';
/** @deprecated leyenda en canvas = blanco OLED_DEVICE_FG */
export const OLED_TERMINAL_GREEN = OLED_STUDIO_ACCENT_GREEN;

export function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function fitLegendLine(
  ctx: CanvasRenderingContext2D,
  line: string,
  fontSize: number,
  maxInnerWidth: number
): string {
  let text = line;
  if (ctx.measureText(text).width <= maxInnerWidth) {
    return text;
  }
  const ell = '…';
  while (text.length > 2 && ctx.measureText(text + ell).width > maxInnerWidth) {
    text = text.slice(0, -1);
  }
  return text + ell;
}

/** Una línea de pie centrada (sin pill), estilo placa 1-bit. */
export function drawOledCaption(
  ctx: CanvasRenderingContext2D,
  text: string,
  options: { y?: number; fontSize?: number; align?: 'center' | 'left' } = {}
): void {
  const line = text.trim();
  if (!line) {
    return;
  }
  const y = options.y ?? OLED_CAPTION_Y;
  const fontSize = options.fontSize ?? OLED_CAPTION_FONT_SIZE;
  const align = options.align ?? 'center';
  ctx.font = `bold ${fontSize}px ui-monospace, monospace`;
  ctx.textBaseline = 'top';
  ctx.fillStyle = OLED_DEVICE_FG;

  const display = fitLegendLine(ctx, line, fontSize, OLED_LEGEND_MAX_WIDTH);
  const textW = ctx.measureText(display).width;
  const x =
    align === 'left' ? 2 : Math.max(2, (OLED_LOGICAL_WIDTH - textW) / 2);
  ctx.fillText(display, x, y);
}

/** @deprecated usar drawOledCaption */
export const drawTerminalLegend = drawOledCaption;

export function formatLegendLine(text: string, maxChars = 17): string {
  const trimmed = text.trim();
  if (trimmed.length <= maxChars) {
    return trimmed;
  }
  return `${trimmed.slice(0, maxChars - 1)}…`;
}

export const OLED_FACE_EMOTIONS = ['neutral', 'happy', 'sad', 'angry', 'surprised'] as const;
export type OledFaceEmotion = (typeof OLED_FACE_EMOTIONS)[number];

export const OLED_ACTIVITY_MODES = ['idle', 'listening', 'thinking', 'speaking'] as const;
export type OledActivityMode = (typeof OLED_ACTIVITY_MODES)[number];

export function normalizeOledEmotion(emotion: string): OledFaceEmotion {
  if ((OLED_FACE_EMOTIONS as readonly string[]).includes(emotion)) {
    return emotion as OledFaceEmotion;
  }
  return 'neutral';
}

export function emotionForActivity(mode: OledActivityMode, baseEmotion: string): OledFaceEmotion {
  switch (mode) {
    case 'listening':
      return 'surprised';
    case 'thinking':
      return 'neutral';
    case 'speaking':
    case 'idle':
    default:
      return normalizeOledEmotion(baseEmotion);
  }
}

export function statusMessageForActivity(mode: OledActivityMode, userMessage: string): string {
  if (userMessage.trim()) {
    return userMessage.trim();
  }
  switch (mode) {
    case 'listening':
      return 'Escuchando…';
    case 'thinking':
      return 'Pensando…';
    default:
      return '';
  }
}

export function formatOledStatusLine(message: string, maxChars = 17): string {
  const trimmed = message.trim();
  if (!trimmed) {
    return '';
  }
  return trimmed.length > maxChars ? `${trimmed.slice(0, maxChars - 1)}…` : trimmed;
}

export function lastTextFromRenderLog(log: readonly RenderEntry[]): string {
  for (let i = log.length - 1; i >= 0; i--) {
    const entry = log[i];
    if (entry.type === 'text' && entry.payload.trim()) {
      return entry.payload.trim();
    }
  }
  return '';
}

export type OledDrawOptions = {
  activity?: OledActivityMode;
  timeMs?: number;
  animate?: boolean;
  /** Si existe PNG 128×64 en public/oled-sprites, reemplaza el dibujo procedural de ojos. */
  sprite?: CanvasImageSource | null;
};

function blinkAmount(timeMs: number): number {
  const period = 3400;
  const closeMs = 120;
  const phase = timeMs % period;
  if (phase < period - closeMs) {
    return 0;
  }
  const t = (phase - (period - closeMs)) / closeMs;
  return t < 0.5 ? t * 2 : (1 - t) * 2;
}

function drawFilledEllipse(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number
): void {
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawVerticalEyes(
  ctx: CanvasRenderingContext2D,
  lx: number,
  rx: number,
  cy: number,
  rxEye: number,
  ryEye: number
): void {
  ctx.fillStyle = '#ffffff';
  drawFilledEllipse(ctx, lx, cy, rxEye, ryEye);
  drawFilledEllipse(ctx, rx, cy, rxEye, ryEye);
}

function drawEyesOnly(
  ctx: CanvasRenderingContext2D,
  emotion: OledFaceEmotion,
  activity: OledActivityMode,
  timeMs: number,
  animate: boolean
): void {
  const lx = 44;
  const rx = 84;
  let cy = OLED_EYES_CENTER_Y;
  let rxEye = 7;
  let ryEye = 13;

  if (animate) {
    if (activity === 'listening') {
      ryEye = 13 + 2.5 * Math.sin(timeMs / 300);
      rxEye = 7 + 0.8 * Math.sin(timeMs / 300);
    } else if (activity === 'speaking') {
      cy += Math.sin(timeMs / 180) * 0.6;
    } else if (activity === 'thinking') {
      cy += Math.sin(timeMs / 500) * 0.4;
    }
  }

  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';

  switch (emotion) {
    case 'happy': {
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(lx, cy + 4, 9, Math.PI + 0.15, -0.15);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(rx, cy + 4, 9, Math.PI + 0.15, -0.15);
      ctx.stroke();
      break;
    }
    case 'sad': {
      drawVerticalEyes(ctx, lx, rx, cy + 2, 6, 9);
      ctx.lineWidth = 2;
      ctx.strokeStyle = 'rgba(255,255,255,0.85)';
      for (const ox of [lx + 5, rx + 5]) {
        ctx.beginPath();
        ctx.moveTo(ox, cy + 12);
        ctx.lineTo(ox, cy + 18);
        ctx.stroke();
      }
      break;
    }
    case 'angry': {
      ryEye = 9;
      rxEye = 8;
      drawVerticalEyes(ctx, lx, rx, cy + 2, rxEye, ryEye);
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(lx - 8, cy - 6);
      ctx.lineTo(lx + 10, cy + 2);
      ctx.moveTo(rx + 8, cy - 6);
      ctx.lineTo(rx - 10, cy + 2);
      ctx.stroke();
      break;
    }
    case 'surprised': {
      ryEye = activity === 'listening' ? 16 : 15;
      rxEye = 8;
      drawVerticalEyes(ctx, lx, rx, cy, rxEye, ryEye);
      break;
    }
    default: {
      drawVerticalEyes(ctx, lx, rx, cy, rxEye, ryEye);
    }
  }

  if (animate) {
    const blink = blinkAmount(timeMs);
    if (blink > 0.05) {
      ctx.fillStyle = '#000000';
      const coverH = ryEye * 2 * blink;
      ctx.fillRect(lx - rxEye - 2, cy - ryEye, rxEye * 2 + 4, coverH);
      ctx.fillRect(rx - rxEye - 2, cy - ryEye, rxEye * 2 + 4, coverH);
      ctx.fillRect(lx - rxEye - 2, cy + ryEye - coverH, rxEye * 2 + 4, coverH);
      ctx.fillRect(rx - rxEye - 2, cy + ryEye - coverH, rxEye * 2 + 4, coverH);
    }
  }
}

function drawStatusLegend(
  ctx: CanvasRenderingContext2D,
  message: string,
  activity: OledActivityMode,
  timeMs: number,
  animate: boolean
): void {
  let line = formatOledStatusLine(message);
  if (animate && activity === 'thinking' && !message.trim()) {
    const dots = (Math.floor(timeMs / 380) % 3) + 1;
    line = `Pensando${'.'.repeat(dots)}`;
  }
  if (!line) {
    return;
  }

  drawOledCaption(ctx, line);
}

/** Dibuja frame 128×64 (escala en el canvas del llamador). */
export function drawOledFrame(
  ctx: CanvasRenderingContext2D,
  emotion: string,
  message: string,
  pixelScale: number,
  options: OledDrawOptions = {}
): void {
  const activity = options.activity ?? 'idle';
  const timeMs = options.timeMs ?? 0;
  const animate = options.animate ?? false;
  const face = emotionForActivity(activity, emotion);
  const barText = statusMessageForActivity(activity, message);
  const w = OLED_LOGICAL_WIDTH * pixelScale;
  const h = OLED_LOGICAL_HEIGHT * pixelScale;

  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, w, h);
  ctx.scale(pixelScale, pixelScale);

  if (options.sprite) {
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(options.sprite, 0, 0, OLED_LOGICAL_WIDTH, OLED_LOGICAL_HEIGHT);
  } else {
    drawEyesOnly(ctx, face, activity, timeMs, animate);
  }
  if (barText || activity === 'thinking') {
    drawStatusLegend(ctx, barText, activity, timeMs, animate);
  }

  ctx.restore();
}