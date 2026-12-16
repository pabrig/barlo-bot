'use client';

import { useEffect, useRef } from 'react';
import { drawOledFrame, OLED_LOGICAL_HEIGHT, OLED_LOGICAL_WIDTH } from '../lib/oled-render';

type OledPreviewCanvasProps = {
  emotion: string;
  message: string;
  pixelScale?: number;
};

export function OledPreviewCanvas({ emotion, message, pixelScale = 2 }: OledPreviewCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) {
      return;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return;
    }
    drawOledFrame(ctx, emotion, message, pixelScale);
  }, [emotion, message, pixelScale]);

  const width = OLED_LOGICAL_WIDTH * pixelScale;
  const height = OLED_LOGICAL_HEIGHT * pixelScale;

  return (
    <canvas
      ref={canvasRef}
      width={width}
      height={height}
      className="w-full max-w-md rounded-2xl border border-indigo-500/25 bg-black image-rendering-pixelated"
      style={{ aspectRatio: '2 / 1' }}
      role="img"
      aria-label={`Vista OLED: emoción ${emotion}${message ? `, mensaje ${message}` : ''}`}
    />
  );
}