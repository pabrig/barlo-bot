import type { RenderEntry } from '../../../src/mocks/display.js';

export const OLED_LOGICAL_WIDTH = 128;
export const OLED_LOGICAL_HEIGHT = 64;

export const OLED_FACE_EMOTIONS = ['neutral', 'happy', 'sad', 'angry', 'surprised'] as const;
export type OledFaceEmotion = (typeof OLED_FACE_EMOTIONS)[number];

export function normalizeOledEmotion(emotion: string): OledFaceEmotion {
  if ((OLED_FACE_EMOTIONS as readonly string[]).includes(emotion)) {
    return emotion as OledFaceEmotion;
  }
  return 'neutral';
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

function fillPixelRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number
): void {
  ctx.fillRect(Math.floor(x), Math.floor(y), Math.floor(w), Math.floor(h));
}

function drawEyesAndMouth(ctx: CanvasRenderingContext2D, emotion: OledFaceEmotion): void {
  ctx.fillStyle = '#ffffff';
  const lx = 36;
  const rx = 80;
  const y = 18;

  switch (emotion) {
    case 'happy': {
      ctx.beginPath();
      ctx.arc(lx + 6, y + 4, 5, 0.2, Math.PI - 0.2);
      ctx.arc(rx + 6, y + 4, 5, 0.2, Math.PI - 0.2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(64, 40, 12, 0.15, Math.PI - 0.15);
      ctx.stroke();
      break;
    }
    case 'sad': {
      fillPixelRect(ctx, lx, y + 2, 10, 10);
      fillPixelRect(ctx, rx, y + 2, 10, 10);
      ctx.beginPath();
      ctx.arc(64, 46, 10, Math.PI + 0.25, -0.25);
      ctx.stroke();
      break;
    }
    case 'angry': {
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(lx, y);
      ctx.lineTo(lx + 14, y + 10);
      ctx.moveTo(rx + 14, y);
      ctx.lineTo(rx, y + 10);
      ctx.stroke();
      fillPixelRect(ctx, 52, 42, 24, 3);
      break;
    }
    case 'surprised': {
      ctx.beginPath();
      ctx.arc(lx + 6, y + 6, 7, 0, Math.PI * 2);
      ctx.arc(rx + 6, y + 6, 7, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(64, 42, 6, 0, Math.PI * 2);
      ctx.stroke();
      break;
    }
    default: {
      fillPixelRect(ctx, lx, y, 12, 12);
      fillPixelRect(ctx, rx, y, 12, 12);
      fillPixelRect(ctx, 44, 42, 40, 3);
    }
  }
}

function drawMessageBar(ctx: CanvasRenderingContext2D, message: string): void {
  if (!message) {
    return;
  }
  const barY = 50;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, barY, OLED_LOGICAL_WIDTH, OLED_LOGICAL_HEIGHT - barY);
  ctx.fillStyle = '#000000';
  ctx.font = 'bold 9px ui-monospace, monospace';
  ctx.textBaseline = 'top';
  const max = 16;
  const line = message.length > max ? `${message.slice(0, max - 1)}…` : message;
  ctx.fillText(line, 4, barY + 3);
}

/** Dibuja frame monocromo 128×64 (escala en canvas del llamador). */
export function drawOledFrame(
  ctx: CanvasRenderingContext2D,
  emotion: string,
  message: string,
  pixelScale: number
): void {
  const face = normalizeOledEmotion(emotion);
  const w = OLED_LOGICAL_WIDTH * pixelScale;
  const h = OLED_LOGICAL_HEIGHT * pixelScale;

  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, w, h);
  ctx.scale(pixelScale, pixelScale);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';

  drawEyesAndMouth(ctx, face);
  if (message) {
    drawMessageBar(ctx, message);
  } else {
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.font = '7px ui-monospace, monospace';
    ctx.fillText(face, 4, 4);
  }

  ctx.restore();
}