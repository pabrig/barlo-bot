import type { WebSocket } from 'ws';
import type { OutboundJson } from './protocol.js';

export function broadcastJson(clients: Iterable<WebSocket>, message: OutboundJson): number {
  const raw = JSON.stringify(message);
  let sent = 0;
  for (const ws of clients) {
    if (ws.readyState === ws.OPEN) {
      ws.send(raw);
      sent += 1;
    }
  }
  return sent;
}