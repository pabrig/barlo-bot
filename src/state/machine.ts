export type DeviceState = 'Standby' | 'Listening' | 'Speaking' | 'Error';

export interface StateLogEntry {
  level: 'INFO' | 'WARN' | 'ERROR';
  message: string;
  previousState: DeviceState;
  newState: DeviceState;
  timestamp: string;
  metadata?: Record<string, unknown>;
}

export class DeviceStateMachine {
  private currentState: DeviceState = 'Standby';
  private eventQueue: string[] = [];
  private logs: StateLogEntry[] = [];
  private processing: boolean = false;

  public getState(): DeviceState {
    return this.currentState;
  }

  public getLogs(): StateLogEntry[] {
    return [...this.logs];
  }

  public log(level: 'INFO' | 'WARN' | 'ERROR', message: string, prev: DeviceState, next: DeviceState, metadata?: Record<string, unknown>): void {
    this.logs.push({
      level,
      message,
      previousState: prev,
      newState: next,
      timestamp: new Date().toISOString(),
      metadata
    });
  }

  public enqueueEvent(event: string): void {
    this.eventQueue.push(event);
  }

  public async processQueue(): Promise<DeviceState[]> {
    if (this.processing) return [];
    this.processing = true;

    const transitionedStates: DeviceState[] = [];

    while (this.eventQueue.length > 0) {
      const event = this.eventQueue.shift()!;
      const prevState = this.currentState;

      switch (event) {
        case 'WAKE_WORD_DETECTED':
          if (this.currentState === 'Standby') {
            this.currentState = 'Listening';
            this.log('INFO', 'Wake word detected, entering Listening', prevState, this.currentState);
          }
          break;
        case 'AUDIO_STREAM_STARTED':
          if (this.currentState === 'Listening') {
            this.currentState = 'Speaking';
            this.log('INFO', 'TTS audio stream started, entering Speaking', prevState, this.currentState);
          }
          break;
        case 'AUDIO_STREAM_FINISHED':
          if (this.currentState === 'Speaking') {
            this.currentState = 'Standby';
            this.log('INFO', 'Audio output finished, back to Standby', prevState, this.currentState);
          }
          break;
        case 'DISCONNECT':
        case 'ERROR_OCCURRED':
          this.currentState = 'Standby';
          this.log('WARN', `Event ${event} forced fallback to Standby`, prevState, this.currentState);
          break;
        default:
          this.log('WARN', `Unknown event: ${event}`, prevState, this.currentState);
          break;
      }

      transitionedStates.push(this.currentState);
    }

    this.processing = false;
    return transitionedStates;
  }

  public getMemoryUsageMB(): number {
    const memory = process.memoryUsage();
    return memory.heapUsed / (1024 * 1024);
  }
}
