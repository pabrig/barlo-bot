import { AudioParams } from '../mocks/audio.js';

export interface ProtocolMessage {
  type: string;
  id?: string;
  [key: string]: unknown;
}

export interface HelloMessage extends ProtocolMessage {
  type: 'hello';
  version: number;
  transport: 'websocket';
  audio_params: AudioParams;
}

export const MAX_JSON_PAYLOAD_SIZE = 64 * 1024; // 64KB

export class ProtocolClient {
  private seenMessageIds: Set<string> = new Set();
  private state: 'Standby' | 'Connecting' | 'Connected' | 'Listening' = 'Standby';
  private connectionUrl: string | null = null;

  public createHelloMessage(audioParams?: Partial<AudioParams>): HelloMessage {
    return {
      type: 'hello',
      version: 1,
      transport: 'websocket',
      audio_params: {
        format: 'opus',
        sampleRate: 16000,
        channels: 1,
        frameDuration: 60,
        ...audioParams
      }
    };
  }

  public parseMessage(raw: string | Buffer): ProtocolMessage {
    const rawBuffer = typeof raw === 'string' ? Buffer.from(raw, 'utf-8') : raw;

    if (rawBuffer.length > MAX_JSON_PAYLOAD_SIZE) {
      throw new Error(`Payload size (${rawBuffer.length} bytes) exceeds maximum limit of ${MAX_JSON_PAYLOAD_SIZE} bytes`);
    }

    // Validación estricta de UTF-8: si contiene secuencias inválidas, toString('utf8') genera caracteres de reemplazo o falla
    const decoder = new TextDecoder('utf-8', { fatal: true });
    let text: string;
    try {
      text = decoder.decode(rawBuffer);
    } catch {
      throw new Error('Invalid UTF-8 encoding detected in message payload');
    }

    try {
      const parsed = JSON.parse(text);
      if (typeof parsed !== 'object' || parsed === null) {
        throw new Error('Message is not a valid JSON object');
      }
      return parsed as ProtocolMessage;
    } catch (err: unknown) {
      if (err instanceof Error && err.message.includes('JSON')) {
        throw new Error(`Corrupted JSON structure: ${err.message}`, { cause: err });
      }
      throw err;
    }
  }

  public isDuplicate(messageId: string): boolean {
    if (!messageId) return false;
    if (this.seenMessageIds.has(messageId)) {
      return true;
    }
    this.seenMessageIds.add(messageId);
    return false;
  }

  public async connect(
    url: string,
    options: { timeoutMs?: number; maxRetries?: number; simulateFailures?: number } = {}
  ): Promise<boolean> {
    const timeoutMs = options.timeoutMs ?? 5000;
    const maxRetries = options.maxRetries ?? 3;
    let attempts = 0;
    const failuresRemaining = options.simulateFailures ?? 0;

    this.connectionUrl = url;
    this.state = 'Connecting';

    while (attempts <= maxRetries) {
      attempts++;
      if (attempts <= failuresRemaining) {
        // Backoff exponencial simulado
        const delay = Math.min(100 * Math.pow(2, attempts - 1), timeoutMs);
        await new Promise((r) => setTimeout(r, Math.min(delay, 10)));
        continue;
      }

      this.state = 'Connected';
      return true;
    }

    this.state = 'Standby';
    throw new Error(`Connection timed out after ${maxRetries} retries against ${url}`);
  }

  public onDisconnect(): void {
    // Fallback graceful a estado Standby
    this.state = 'Standby';
  }

  public getState(): 'Standby' | 'Connecting' | 'Connected' | 'Listening' {
    return this.state;
  }

  public getConnectionUrl(): string | null {
    return this.connectionUrl;
  }

  public clearDeduplicationHistory(): void {
    this.seenMessageIds.clear();
  }
}
