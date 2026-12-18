import type { IncomingMessage, ServerResponse } from 'node:http';

const DEFAULT_STUDIO_DEV_ORIGINS = [
  'http://127.0.0.1:3000',
  'http://localhost:3000',
  'http://127.0.0.1:3001',
  'http://localhost:3001',
];

export function studioDevOrigins(env: NodeJS.ProcessEnv = process.env): string[] {
  const extra = env.BARLO_GATEWAY_STUDIO_CORS_ORIGINS?.trim();
  if (!extra) {
    return DEFAULT_STUDIO_DEV_ORIGINS;
  }
  return [...DEFAULT_STUDIO_DEV_ORIGINS, ...extra.split(/[\s,]+/).filter(Boolean)];
}

export function applyStudioCors(req: IncomingMessage, res: ServerResponse, origins: string[]): boolean {
  const origin = req.headers.origin;
  if (!origin || !origins.includes(origin)) {
    return false;
  }
  res.setHeader('Access-Control-Allow-Origin', origin);
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Vary', 'Origin');
  return true;
}

export function handleStudioCorsPreflight(
  req: IncomingMessage,
  res: ServerResponse,
  origins: string[]
): boolean {
  if (req.method !== 'OPTIONS') {
    return false;
  }
  if (!applyStudioCors(req, res, origins)) {
    res.statusCode = 204;
    res.end();
    return true;
  }
  res.statusCode = 204;
  res.end();
  return true;
}