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

export interface BarloWsSpikeOptions {
  host?: string;
  port?: number;
  token?: string;
  onLog?: (line: string) => void;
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
  const log = options.onLog ?? (() => {});

  const playgroundHtml = renderWsSpikeDevPlaygroundHtml();

  const httpServer = createServer((req, res) => {
    const pathOnly = req.url?.split('?')[0] ?? '/';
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