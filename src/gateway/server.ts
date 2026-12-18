import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { URL } from 'node:url';
import {
  normalizeStudioMountPath,
  readStudioStaticFile,
  studioRelativePath,
  studioStaticDirReady,
} from './studio-static.js';
import {
  gatewayOAuthConfigured,
  googleRedirectUri,
  studioPublicUrl,
  type GatewayConfig,
} from './config.js';
import { applyStudioCors, studioDevOrigins } from './cors.js';
import {
  createGoogleOAuthClient,
  exchangeGoogleCode,
  fetchGoogleEmail,
  googleAuthUrl,
} from './oauth/google.js';
import { consumeOAuthState, issueOAuthState } from './oauth/state.js';
import {
  addGoogleAccount,
  listAccountsPublic,
  readUserStore,
} from './store/accounts-store.js';
import { handleCommitRequest, handleProposeRequest } from './calendar/handlers.js';
import { readJsonBody } from './http-body.js';

export interface BarloGatewayHandle {
  port: number;
  host: string;
  close: () => Promise<void>;
}

function sendJson(res: ServerResponse, status: number, body: unknown): void {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(body));
}

function sendText(res: ServerResponse, status: number, body: string, contentType = 'text/plain; charset=utf-8'): void {
  res.statusCode = status;
  res.setHeader('Content-Type', contentType);
  res.end(body);
}

function requestUrl(req: IncomingMessage): URL {
  const host = req.headers.host ?? 'localhost';
  return new URL(req.url ?? '/', `http://${host}`);
}

function defaultUserId(url: URL): string {
  const user = url.searchParams.get('user')?.trim();
  return user || 'default';
}

function renderHomeHtml(config: GatewayConfig, oauthReady: boolean): string {
  const redirect = googleRedirectUri(config);
  return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="utf-8" />
  <title>Barlo Gateway</title>
  <style>
    body { font-family: system-ui, sans-serif; max-width: 42rem; margin: 2rem auto; padding: 0 1rem; line-height: 1.5; }
    code { background: #f2f2f2; padding: 0.1rem 0.35rem; border-radius: 4px; }
    a.button { display: inline-block; margin: 0.5rem 0; padding: 0.5rem 1rem; background: #1a73e8; color: #fff; text-decoration: none; border-radius: 6px; }
    .muted { color: #555; font-size: 0.9rem; }
  </style>
</head>
<body>
  <h1>Barlo Gateway</h1>
  <p>Backend auto-hospedado: OAuth de calendario y (futuro) tools para el LLM.</p>
  <p><a href="/health">/health</a> · <a href="/api/calendar/accounts?user=default">/api/calendar/accounts</a> · <a href="${normalizeStudioMountPath(config.studioMountPath)}/">Barlo Studio</a></p>
  ${
    oauthReady
      ? `<p><a class="button" href="/oauth/google/start?user=default&label=Personal">Conectar Google Calendar</a></p>
  <p class="muted">Redirect URI en Google Cloud: <code>${redirect}</code></p>`
      : `<p><strong>Google OAuth no configurado.</strong> Definí <code>GOOGLE_OAUTH_CLIENT_ID</code> y <code>GOOGLE_OAUTH_CLIENT_SECRET</code> en <code>.env</code>.</p>`
  }
</body>
</html>`;
}

export async function startBarloGateway(config: GatewayConfig): Promise<BarloGatewayHandle> {
  const oauthReady = gatewayOAuthConfigured(config);
  const studioMount = normalizeStudioMountPath(config.studioMountPath);
  const studioReady = await studioStaticDirReady(config.studioStaticDir);
  const corsOrigins = studioDevOrigins();

  const server = createServer(async (req, res) => {
    const url = requestUrl(req);
    const pathOnly = url.pathname;

    if (req.method === 'OPTIONS' && pathOnly.startsWith('/api/')) {
      applyStudioCors(req, res, corsOrigins);
      res.statusCode = 204;
      res.end();
      return;
    }

    const calendarApi =
      pathOnly === '/api/calendar/event/propose' || pathOnly === '/api/calendar/event/commit';
    if (calendarApi) {
      applyStudioCors(req, res, corsOrigins);
    }

    const studioRel = studioRelativePath(pathOnly, studioMount);
    if (studioRel !== null && (req.method === 'GET' || req.method === 'HEAD')) {
      if (!studioReady) {
        sendText(
          res,
          503,
          `Barlo Studio no está compilado. Ejecutá: npm run studio:build:gateway\nCarpeta: ${config.studioStaticDir}`,
          'text/plain; charset=utf-8'
        );
        return;
      }
      const file = await readStudioStaticFile(config.studioStaticDir, studioRel);
      if (!file) {
        sendJson(res, 404, { error: 'studio_asset_not_found' });
        return;
      }
      res.statusCode = 200;
      res.setHeader('Content-Type', file.contentType);
      if (req.method === 'HEAD') {
        res.end();
        return;
      }
      res.end(file.body);
      return;
    }

    if (req.method === 'GET' && pathOnly === studioMount) {
      res.statusCode = 302;
      res.setHeader('Location', `${studioMount}/`);
      res.end();
      return;
    }

    if (req.method === 'GET' && pathOnly === '/health') {
      sendJson(res, 200, {
        ok: true,
        service: 'barlo-gateway',
        oauthGoogle: oauthReady,
        publicBaseUrl: config.publicBaseUrl,
        studio: {
          mountPath: studioMount,
          publicUrl: studioPublicUrl(config),
          staticReady: studioReady,
        },
      });
      return;
    }

    if (req.method === 'GET' && pathOnly === '/') {
      sendText(res, 200, renderHomeHtml(config, oauthReady), 'text/html; charset=utf-8');
      return;
    }

    if (req.method === 'GET' && pathOnly === '/api/calendar/accounts') {
      applyStudioCors(req, res, corsOrigins);
      const userId = defaultUserId(url);
      const store = readUserStore(config.dataDir, userId);
      sendJson(res, 200, { userId, accounts: listAccountsPublic(store) });
      return;
    }

    if (req.method === 'POST' && pathOnly === '/api/calendar/event/propose') {
      try {
        const body = await readJsonBody(req);
        const result = handleProposeRequest(config, body);
        sendJson(res, result.status, result.payload);
      } catch {
        sendJson(res, 400, { error: 'invalid_body' });
      }
      return;
    }

    if (req.method === 'POST' && pathOnly === '/api/calendar/event/commit') {
      try {
        const body = await readJsonBody(req);
        const result = await handleCommitRequest(config, body);
        sendJson(res, result.status, result.payload);
      } catch {
        sendJson(res, 400, { error: 'invalid_body' });
      }
      return;
    }

    if (req.method === 'GET' && pathOnly === '/oauth/google/start') {
      if (!oauthReady) {
        sendJson(res, 503, { error: 'google_oauth_not_configured' });
        return;
      }
      const userId = defaultUserId(url);
      const label = url.searchParams.get('label')?.trim() || 'Google';
      const state = issueOAuthState(userId, label);
      const client = createGoogleOAuthClient(config);
      const location = googleAuthUrl(client, state);
      res.statusCode = 302;
      res.setHeader('Location', location);
      res.end();
      return;
    }

    if (req.method === 'GET' && pathOnly === config.googleRedirectPath) {
      if (!oauthReady) {
        sendText(res, 503, 'Google OAuth no configurado');
        return;
      }
      const error = url.searchParams.get('error');
      if (error) {
        sendText(res, 400, `OAuth error: ${error}`);
        return;
      }
      const code = url.searchParams.get('code');
      const state = url.searchParams.get('state');
      if (!code || !state) {
        sendText(res, 400, 'Falta code o state');
        return;
      }
      const pending = consumeOAuthState(state);
      if (!pending) {
        sendText(res, 400, 'State inválido o expirado');
        return;
      }
      try {
        const client = createGoogleOAuthClient(config);
        const tokens = await exchangeGoogleCode(client, code);
        client.setCredentials({ refresh_token: tokens.refreshToken, access_token: tokens.accessToken });
        const email = await fetchGoogleEmail(client);
        const account = addGoogleAccount(config.dataDir, pending.userId, {
          label: pending.label,
          email,
          refreshToken: tokens.refreshToken,
        });
        sendText(
          res,
          200,
          `Cuenta vinculada: ${account.label} (${account.email}). id=${account.id}. Podés cerrar esta pestaña.`,
          'text/html; charset=utf-8'
        );
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        sendText(res, 500, `Error al vincular: ${message}`);
      }
      return;
    }

    sendJson(res, 404, { error: 'not_found' });
  });

  await new Promise<void>((resolve, reject) => {
    server.once('error', reject);
    server.listen(config.port, config.host, () => resolve());
  });

  const addr = server.address();
  const boundPort = typeof addr === 'object' && addr ? addr.port : config.port;

  return {
    host: config.host,
    port: boundPort,
    close: () =>
      new Promise((resolve, reject) => {
        server.close((err) => (err ? reject(err) : resolve()));
      }),
  };
}