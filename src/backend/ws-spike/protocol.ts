import { randomUUID } from 'node:crypto';

export const DEFAULT_SPIKE_PORT = 8765;

export interface XiaozhiAudioParams {
  format: string;
  sample_rate?: number;
  sampleRate?: number;
  channels: number;
  frame_duration?: number;
  frameDuration?: number;
}

export interface ClientHello {
  type: 'hello';
  version: number;
  transport: string;
  audio_params?: XiaozhiAudioParams;
  features?: Record<string, boolean>;
}

export type OutboundJson =
  | {
      type: 'hello';
      transport: 'websocket';
      session_id: string;
      audio_params: {
        format: 'opus';
        sample_rate: number;
        channels: number;
        frame_duration: number;
      };
    }
  | { session_id: string; type: 'stt'; text: string }
  | { session_id: string; type: 'llm'; emotion: string; text: string }
  | { session_id: string; type: 'tts'; state: 'start' | 'stop' | 'sentence_start'; text?: string }
  | {
      type: 'alert';
      status: string;
      message: string;
      emotion: string;
      session_id?: string;
    };

export function newSessionId(): string {
  return randomUUID();
}

export function isClientHello(value: unknown): value is ClientHello {
  if (typeof value !== 'object' || value === null) return false;
  const msg = value as Record<string, unknown>;
  return msg.type === 'hello' && msg.transport === 'websocket';
}

export function buildServerHello(sessionId: string): OutboundJson {
  return {
    type: 'hello',
    transport: 'websocket',
    session_id: sessionId,
    audio_params: {
      format: 'opus',
      sample_rate: 24000,
      channels: 1,
      frame_duration: 60,
    },
  };
}

export function verifyBearerToken(
  authorization: string | undefined,
  expectedToken: string | undefined
): boolean {
  if (!expectedToken) return true;
  if (!authorization) return false;
  const trimmed = authorization.trim();
  if (trimmed === expectedToken) return true;
  const bearer = `Bearer ${expectedToken}`;
  return trimmed === bearer;
}

export function scriptedTurnAfterListenStart(sessionId: string): OutboundJson[] {
  const reply = 'Spike: recibí tu listen. Sin hardware ni Opus real todavía.';
  return [
    { session_id: sessionId, type: 'stt', text: 'Hola Barlo (simulado)' },
    { session_id: sessionId, type: 'llm', emotion: 'happy', text: '😀' },
    { session_id: sessionId, type: 'tts', state: 'start' },
    { session_id: sessionId, type: 'tts', state: 'sentence_start', text: reply },
    { session_id: sessionId, type: 'tts', state: 'stop' },
  ];
}

export function handleDeviceJson(
  sessionId: string,
  raw: unknown
): { sessionId: string; outbound: OutboundJson[] } | { error: string } {
  if (typeof raw !== 'object' || raw === null) {
    return { error: 'expected JSON object' };
  }
  const msg = raw as Record<string, unknown>;
  const type = msg.type;

  if (type === 'hello') {
    if (!isClientHello(raw)) {
      return { error: 'invalid hello' };
    }
    return { sessionId, outbound: [buildServerHello(sessionId)] };
  }

  const activeSession = typeof msg.session_id === 'string' ? msg.session_id : sessionId;

  if (type === 'listen' && msg.state === 'start') {
    return { sessionId: activeSession, outbound: scriptedTurnAfterListenStart(activeSession) };
  }

  if (type === 'listen' && msg.state === 'detect') {
    const text = typeof msg.text === 'string' ? msg.text : 'wake';
    return {
      sessionId: activeSession,
      outbound: [
        { session_id: activeSession, type: 'stt', text },
        ...scriptedTurnAfterListenStart(activeSession).slice(1),
      ],
    };
  }

  return { sessionId: activeSession, outbound: [] };
}