'use client';

import { useEffect, useRef, useState } from 'react';
import {
  drawOledFrame,
  OLED_LOGICAL_HEIGHT,
  OLED_LOGICAL_WIDTH,
  OLED_PREVIEW_PIXEL_SCALE,
  type OledActivityMode,
} from '../lib/oled-render';
import { loadOledSprite } from '../lib/oled-sprite';

type OledPreviewCanvasProps = {
  emotion: string;
  message: string;
  activity?: OledActivityMode;
  assetKey?: string;
  pixelScale?: number;
  className?: string;
};

export function OledPreviewCanvas({
  emotion,
  message,
  activity = 'idle',
  assetKey = '',
  pixelScale = OLED_PREVIEW_PIXEL_SCALE,
  className = '',
}: OledPreviewCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const activityRef = useRef(activity);
  const emotionRef = useRef(emotion);
  const messageRef = useRef(message);
  const spriteRef = useRef<CanvasImageSource | null>(null);
  const [spriteEpoch, setSpriteEpoch] = useState(0);

  activityRef.current = activity;
  emotionRef.current = emotion;
  messageRef.current = message;

  useEffect(() => {
    let cancelled = false;
    void loadOledSprite(assetKey).then((img) => {
      if (cancelled) {
        return;
      }
      spriteRef.current = img;
      setSpriteEpoch((n) => n + 1);
    });
    return () => {
      cancelled = true;
    };
  }, [assetKey]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) {
      return;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return;
    }

    let raf = 0;
    const paint = (timeMs: number) => {
      drawOledFrame(ctx, emotionRef.current, messageRef.current, pixelScale, {
        activity: activityRef.current,
        timeMs,
        animate: true,
        sprite: spriteRef.current,
      });
      raf = requestAnimationFrame(paint);
    };
    raf = requestAnimationFrame(paint);
    return () => cancelAnimationFrame(raf);
  }, [pixelScale, spriteEpoch]);

  const width = OLED_LOGICAL_WIDTH * pixelScale;
  const height = OLED_LOGICAL_HEIGHT * pixelScale;

  return (
    <canvas
      ref={canvasRef}
      width={width}
      height={height}
      className={`block w-full image-rendering-pixelated ${className}`}
      style={{ aspectRatio: '2 / 1' }}
      role="img"
      aria-label={`Pantalla OLED, emoción ${emotion}, modo ${activity}${message ? `, ${message}` : ''}`}
    />
  );
}