import { OLED_LOGICAL_HEIGHT, OLED_LOGICAL_WIDTH } from './oled-render';

const cache = new Map<string, HTMLImageElement>();

export function oledSpritePublicPath(assetKey: string): string {
  const safe = assetKey.replace(/[^a-zA-Z0-9._-]/g, '');
  return `/oled-sprites/${safe}.png`;
}

export function loadOledSprite(assetKey: string): Promise<HTMLImageElement | null> {
  if (typeof window === 'undefined' || !assetKey.trim()) {
    return Promise.resolve(null);
  }
  const path = oledSpritePublicPath(assetKey);
  const hit = cache.get(path);
  if (hit?.complete && hit.naturalWidth > 0) {
    return Promise.resolve(hit);
  }

  return new Promise((resolve) => {
    const img = new window.Image();
    img.onload = () => {
      cache.set(path, img);
      resolve(img);
    };
    img.onerror = () => resolve(null);
    img.src = path;
  });
}

export function drawSpriteFrame(
  ctx: CanvasRenderingContext2D,
  img: CanvasImageSource,
  pixelScale: number
): void {
  const w = OLED_LOGICAL_WIDTH * pixelScale;
  const h = OLED_LOGICAL_HEIGHT * pixelScale;
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(img, 0, 0, w, h);
  ctx.restore();
}