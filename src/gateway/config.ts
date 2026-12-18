import { normalizeStudioMountPath, resolveStudioStaticRoot } from './studio-static.js';

export const DEFAULT_GATEWAY_PORT = 8787;

export const GOOGLE_CALENDAR_SCOPES = [
  'https://www.googleapis.com/auth/calendar.events',
  'https://www.googleapis.com/auth/userinfo.email',
];

export interface GatewayConfig {
  host: string;
  port: number;
  publicBaseUrl: string;
  googleClientId: string;
  googleClientSecret: string;
  googleRedirectPath: string;
  dataDir: string;
  studioMountPath: string;
  studioStaticDir: string;
  wsSpikeHttpUrl: string;
}

export function loadGatewayConfig(env: NodeJS.ProcessEnv = process.env): GatewayConfig {
  const port = Number(env.BARLO_GATEWAY_PORT ?? DEFAULT_GATEWAY_PORT);
  const host = env.BARLO_GATEWAY_HOST ?? '127.0.0.1';
  const publicBaseUrl = (env.BARLO_GATEWAY_PUBLIC_URL ?? `http://127.0.0.1:${port}`).replace(
    /\/$/,
    ''
  );

  return {
    host,
    port,
    publicBaseUrl,
    googleClientId: env.GOOGLE_OAUTH_CLIENT_ID?.trim() ?? '',
    googleClientSecret: env.GOOGLE_OAUTH_CLIENT_SECRET?.trim() ?? '',
    googleRedirectPath: env.GOOGLE_OAUTH_REDIRECT_PATH?.trim() || '/oauth/google/callback',
    dataDir: env.BARLO_GATEWAY_DATA_DIR?.trim() || '.barlo-gateway',
    studioMountPath: normalizeStudioMountPath(env.BARLO_GATEWAY_STUDIO_MOUNT_PATH),
    studioStaticDir: resolveStudioStaticRoot(env.BARLO_GATEWAY_STUDIO_STATIC_DIR),
    wsSpikeHttpUrl:
      env.BARLO_WS_SPIKE_HTTP_URL?.trim().replace(/\/$/, '') || 'http://127.0.0.1:8765',
  };
}

export function studioPublicUrl(config: GatewayConfig): string {
  const base = config.publicBaseUrl.replace(/\/$/, '');
  const mount = normalizeStudioMountPath(config.studioMountPath);
  if (mount === '/') {
    return base;
  }
  return `${base}${mount}/`;
}

export function googleRedirectUri(config: GatewayConfig): string {
  return `${config.publicBaseUrl}${config.googleRedirectPath}`;
}

export function gatewayOAuthConfigured(config: GatewayConfig): boolean {
  return Boolean(config.googleClientId && config.googleClientSecret);
}