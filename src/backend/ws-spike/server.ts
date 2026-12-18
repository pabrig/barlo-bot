import { createServer, type IncomingMessage } from 'node:http';
import { URL } from 'node:url';
import { WebSocketServer, type WebSocket } from 'ws';
import {
  DEFAULT_SPIKE_PORT,
  handleDeviceJson,
  isClientHello,
  newSessionId,
  verifyBearerToken,
} from './protocol.js';
import { renderWsSpikeDevPlaygroundHtml } from './dev-playground.js';
import { fetchOpenWeatherCurrent } from '../../weather/openweather.js';
import { broadcastJson } from './broadcast.js';
import type { OutboundJson } from './protocol.js';

export interface BarloWsSpikeOptions {
  host?: string;
  port?: number;
  token?: string;
  openWeatherApiKey?: string;
  onLog?: (line: string) => void;
}

function setDevCors(res: import('node:http').ServerResponse): void {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
}

export interface BarloWsSpikeHandle {
  port: number;
  close: () => Promise<void>;
}

function headerValue(req: IncomingMessage, name: string): string | undefined {
  const raw = req.headers[name.toLowerCase()];
  if (Array.isArray(raw)) return raw[0];
  return raw;
}

function tokenFromRequestUrl(req: IncomingMessage): string | undefined {
  if (!req.url) {
    return undefined;
  }
  const host = req.headers.host ?? 'localhost';
  try {
    const q = new URL(req.url, `http://${host}`).searchParams.get('token');
    return q?.trim() || undefined;
  } catch {
    return undefined;
  }
}

function authorizeHandshake(req: IncomingMessage, expectedToken: string | undefined): boolean {
  if (!expectedToken) {
    return true;
  }
  const auth = headerValue(req, 'authorization');
  if (verifyBearerToken(auth, expectedToken)) {
    return true;
  }
  const queryToken = tokenFromRequestUrl(req);
  return queryToken === expectedToken;
}

export async function startBarloWsSpike(
  options: BarloWsSpikeOptions = {}
): Promise<BarloWsSpikeHandle> {
  const host = options.host ?? '127.0.0.1';
  const port = options.port ?? DEFAULT_SPIKE_PORT;
  const token = options.token?.trim() || undefined;
  const openWeatherApiKey = options.openWeatherApiKey?.trim() || undefined;
  const log = options.onLog ?? (() => {});

  const playgroundHtml = renderWsSpikeDevPlaygroundHtml();

  const httpServer = createServer((req, res) => {
    setDevCors(res);
    const hostHdr = req.headers.host ?? 'localhost';
    const pathOnly = req.url?.split('?')[0] ?? '/';

    if (req.method === 'OPTIONS') {
      res.statusCode = 204;
      res.end();
      return;
    }

    if (req.method === 'GET' && pathOnly === '/api/weather') {
      void (async () => {
        try {
          if (!openWeatherApiKey) {
            res.statusCode = 503;
            res.setHeader('Content-Type', 'application/json; charset=utf-8');
            res.end(JSON.stringify({ error: 'OPENWEATHER_API_KEY not configured on server' }));
            return;
          }
          let city = '';
          try {
            const u = new URL(req.url ?? '/', `http://${hostHdr}`);
            city = u.searchParams.get('city')?.trim() ?? '';
          } catch {
            city = '';
          }
          if (!city) {
            res.statusCode = 400;
            res.setHeader('Content-Type', 'application/json; charset=utf-8');
            res.end(JSON.stringify({ error: 'query city required' }));
            return;
          }
          const mock = await fetchOpenWeatherCurrent(city, openWeatherApiKey);
          res.statusCode = 200;
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.setHeader('Cache-Control', 'no-store');
          res.end(JSON.stringify(mock));
          log(`weather city=${city} → ${mock.tempC}° ${mock.condition}`);
        } catch (err) {
          res.statusCode = 502;
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.end(
            JSON.stringify({
              error: err instanceof Error ? err.message : 'weather fetch failed',
            })
          );
        }
      })();
      return;
    }

    if (req.method === 'POST' && pathOnly === '/api/dev/alert') {
      void (async () => {
        try {
          const chunks: Buffer[] = [];
          for await (const chunk of req) {
            chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
          }
          const parsed = JSON.parse(
            chunks.length ? Buffer.concat(chunks).toString('utf8') : '{}'
          ) as Record<string, unknown>;
          const message = parsed.message;
          if (typeof message !== 'string' || !message.trim()) {
            res.statusCode = 400;
            res.setHeader('Content-Type', 'application/json; charset=utf-8');
            res.end(JSON.stringify({ error: 'message required' }));
            return;
          }
          const payload: OutboundJson = {
            type: 'alert',
            status: typeof parsed.status === 'string' ? parsed.status : 'info',
            message: message.trim(),
            emotion: typeof parsed.emotion === 'string' ? parsed.emotion : 'neutral',
            ...(typeof parsed.session_id === 'string' ? { session_id: parsed.session_id } : {}),
          };
          const sent = broadcastJson(connectedClients, payload);
          log(`broadcast alert → ${sent} client(s): ${payload.message}`);
          res.statusCode = 200;
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.end(JSON.stringify({ ok: true, clients: sent }));
        } catch {
          res.statusCode = 400;
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.end(JSON.stringify({ error: 'invalid_json' }));
        }
      })();
      return;
    }

    if (req.method === 'GET' && (pathOnly === '/' || pathOnly === '/dev')) {
      res.statusCode = 200;
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.setHeader('Cache-Control', 'no-store');
      res.end(playgroundHtml);
      return;
    }
    res.statusCode = 426;
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.end('Barlo WS spike — WebSocket en esta URL; abrí http://127.0.0.1:' + port + '/ en el navegador.\n');
  });

  const wss = new WebSocketServer({ noServer: true });
  const connectedClients = new Set<WebSocket>();

  httpServer.on('upgrade', (req, socket, head) => {
    if (!authorizeHandshake(req, token)) {
      log('reject: unauthorized handshake');
      socket.write('HTTP/1.1 401 Unauthorized\r\n\r\n');
      socket.destroy();
      return;
    }

    wss.handleUpgrade(req, socket, head, (ws) => {
      wss.emit('connection', ws, req);
    });
  });

  wss.on('connection', (ws: WebSocket, req: IncomingMessage) => {
    connectedClients.add(ws);
    let sessionId = newSessionId();
    let handshook = false;
    const deviceId = headerValue(req, 'device-id') ?? 'unknown';
    const clientId = headerValue(req, 'client-id') ?? 'unknown';
    log(`connect device=${deviceId} client=${clientId} session=${sessionId}`);

    ws.on('message', (data, isBinary) => {
      if (isBinary) {
        log(`session=${sessionId} binary ${Buffer.isBuffer(data) ? data.length : 0} bytes (ignored in spike)`);
        return;
      }

      const text = Buffer.isBuffer(data) ? data.toString('utf8') : String(data);
      let parsed: unknown;
      try {
        parsed = JSON.parse(text);
      } catch {
        log(`session=${sessionId} invalid JSON`);
        ws.send(JSON.stringify({ type: 'error', message: 'invalid JSON' }));
        return;
      }

      const result = handleDeviceJson(sessionId, parsed);
      if ('error' in result) {
        log(`session=${sessionId} ${result.error}`);
        ws.send(JSON.stringify({ type: 'error', message: result.error }));
        return;
      }

      sessionId = result.sessionId;
      if (!handshook && isClientHello(parsed)) {
        handshook = true;
      }

      for (const outbound of result.outbound) {
        ws.send(JSON.stringify(outbound));
        log(`session=${sessionId} → ${outbound.type}${'state' in outbound ? `:${outbound.state}` : ''}`);
      }
    });

    ws.on('close', () => {
      connectedClients.delete(ws);
      log(`disconnect session=${sessionId}`);
    });
  });

  await new Promise<void>((resolve, reject) => {
    httpServer.once('error', reject);
    httpServer.listen(port, host, () => resolve());
  });

  const address = httpServer.address();
  const boundPort = typeof address === 'object' && address ? address.port : port;

  return {
    port: boundPort,
    close: () =>
      new Promise((resolve, reject) => {
        wss.close((err) => {
          if (err) reject(err);
          else httpServer.close((closeErr) => (closeErr ? reject(closeErr) : resolve()));
        });
      }),
  };
}