import type { OledActivityMode } from './oled-render';

export type WsPreviewSnapshot = {
  connected: boolean;
  sessionId: string | null;
  activity: OledActivityMode;
  emotion: string;
  message: string;
  lastEvent: string;
  error: string | null;
};

export function initialWsPreviewSnapshot(): WsPreviewSnapshot {
  return {
    connected: false,
    sessionId: null,
    activity: 'idle',
    emotion: 'neutral',
    message: '',
    lastEvent: '',
    error: null,
  };
}

type ServerMsg = Record<string, unknown>;

export function applyServerMessage(prev: WsPreviewSnapshot, raw: ServerMsg): WsPreviewSnapshot {
  const type = raw.type;
  const sessionId = typeof raw.session_id === 'string' ? raw.session_id : prev.sessionId;

  if (type === 'hello') {
    return {
      ...prev,
      sessionId,
      activity: 'idle',
      lastEvent: 'hello',
      error: null,
    };
  }

  if (type === 'stt' && typeof raw.text === 'string') {
    return {
      ...prev,
      sessionId,
      activity: 'listening',
      message: raw.text,
      lastEvent: 'stt',
    };
  }

  if (type === 'llm') {
    const emotion = typeof raw.emotion === 'string' ? raw.emotion : prev.emotion;
    return {
      ...prev,
      sessionId,
      activity: 'thinking',
      emotion,
      lastEvent: 'llm',
    };
  }

  if (type === 'alert') {
    const message = typeof raw.message === 'string' ? raw.message : prev.message;
    const emotion = typeof raw.emotion === 'string' ? raw.emotion : prev.emotion;
    return {
      ...prev,
      sessionId,
      activity: 'idle',
      message,
      emotion,
      lastEvent: 'alert',
    };
  }

  if (type === 'tts') {
    const state = raw.state;
    if (state === 'start') {
      return { ...prev, sessionId, activity: 'speaking', lastEvent: 'tts:start' };
    }
    if (state === 'sentence_start' && typeof raw.text === 'string') {
      return {
        ...prev,
        sessionId,
        activity: 'speaking',
        message: raw.text,
        lastEvent: 'tts:sentence',
      };
    }
    if (state === 'stop') {
      return { ...prev, sessionId, activity: 'idle', lastEvent: 'tts:stop' };
    }
  }

  return prev;
}

export function deviceHelloPayload(): Record<string, unknown> {
  return {
    type: 'hello',
    version: 1,
    transport: 'websocket',
    audio_params: {
      format: 'opus',
      sample_rate: 16000,
      channels: 1,
      frame_duration: 60,
    },
  };
}

export function listenStartPayload(sessionId: string): Record<string, unknown> {
  return {
    session_id: sessionId,
    type: 'listen',
    state: 'start',
    mode: 'manual',
  };
}

export function buildBrowserWsUrl(baseUrl: string, token: string): string {
  const trimmed = baseUrl.trim();
  if (!token.trim()) {
    return trimmed;
  }
  try {
    const u = new URL(trimmed);
    u.searchParams.set('token', token.trim());
    return u.toString();
  } catch {
    const sep = trimmed.includes('?') ? '&' : '?';
    return `${trimmed}${sep}token=${encodeURIComponent(token.trim())}`;
  }
}

export class BarloWsPreviewSession {
  private ws: WebSocket | null = null;
  private snapshot = initialWsPreviewSnapshot();
  private onChange: (s: WsPreviewSnapshot) => void;

  constructor(onChange: (s: WsPreviewSnapshot) => void) {
    this.onChange = onChange;
  }

  getSnapshot(): WsPreviewSnapshot {
    return this.snapshot;
  }

  private emit(): void {
    this.onChange({ ...this.snapshot });
  }

  private set(patch: Partial<WsPreviewSnapshot>): void {
    this.snapshot = { ...this.snapshot, ...patch };
    this.emit();
  }

  connect(url: string, token: string): void {
    this.disconnect();
    const wsUrl = buildBrowserWsUrl(url, token);
    const ws = new WebSocket(wsUrl);
    this.ws = ws;

    ws.onopen = () => {
      this.set({ connected: true, error: null, lastEvent: 'open' });
      ws.send(JSON.stringify(deviceHelloPayload()));
    };

    ws.onmessage = (ev) => {
      if (typeof ev.data !== 'string') {
        return;
      }
      let parsed: ServerMsg;
      try {
        parsed = JSON.parse(ev.data) as ServerMsg;
      } catch {
        return;
      }
      const next = applyServerMessage(this.snapshot, parsed);
      this.snapshot = next;
      this.emit();
      if (parsed.type === 'hello' && typeof parsed.session_id === 'string') {
        ws.send(JSON.stringify(listenStartPayload(parsed.session_id)));
      }
    };

    ws.onerror = () => {
      this.set({ error: 'Error de conexión WebSocket' });
    };

    ws.onclose = () => {
      this.set({ connected: false, lastEvent: 'close' });
      this.ws = null;
    };
  }

  disconnect(): void {
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
    this.snapshot = initialWsPreviewSnapshot();
    this.emit();
  }

  sendListenStart(text?: string): void {
    const sid = this.snapshot.sessionId;
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN || !sid) {
      return;
    }
    if (text?.trim()) {
      this.set({ message: text.trim() });
    }
    this.ws.send(JSON.stringify(listenStartPayload(sid)));
  }
}