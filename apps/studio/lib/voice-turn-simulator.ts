import type { OledActivityMode } from './oled-render';

export type VoiceTurnPhase = {
  activity: OledActivityMode;
  emotion: string;
  message: string;
  durationMs: number;
};

const DEFAULT_REPLY = '¡Hola! Estoy en modo demo del Studio.';

export function buildVoiceTurnPhases(userLine: string, reply = DEFAULT_REPLY): VoiceTurnPhase[] {
  const line = userLine.trim() || '…';
  return [
    { activity: 'listening', emotion: 'surprised', message: line, durationMs: 2200 },
    { activity: 'thinking', emotion: 'neutral', message: '', durationMs: 2400 },
    { activity: 'speaking', emotion: 'happy', message: reply, durationMs: 3200 },
    { activity: 'idle', emotion: 'happy', message: reply, durationMs: 800 },
  ];
}

export function runVoiceTurnSimulation(
  phases: VoiceTurnPhase[],
  onPhase: (phase: VoiceTurnPhase, index: number) => void,
  signal?: AbortSignal
): Promise<void> {
  return new Promise((resolve, reject) => {
    let index = 0;
    let timeoutId = 0;

    const abort = () => {
      window.clearTimeout(timeoutId);
      signal?.removeEventListener('abort', abort);
      reject(new DOMException('Aborted', 'AbortError'));
    };

    if (signal?.aborted) {
      reject(new DOMException('Aborted', 'AbortError'));
      return;
    }
    signal?.addEventListener('abort', abort);

    const step = () => {
      if (signal?.aborted) {
        abort();
        return;
      }
      const phase = phases[index];
      if (!phase) {
        signal?.removeEventListener('abort', abort);
        resolve();
        return;
      }
      onPhase(phase, index);
      index += 1;
      timeoutId = window.setTimeout(step, phase.durationMs);
    };

    step();
  });
}