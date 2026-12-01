export interface AudioParams {
  format: 'opus' | 'pcm';
  sampleRate: number;
  channels: number;
  frameDuration: number;
}

export const MAX_AUDIO_CHUNK_SIZE = 32 * 1024; // 32KB

export class AudioMock {
  private bufferQueue: Buffer[] = [];
  private volume: number = 70;
  private sampleRate: number;
  private channels: number;

  constructor(sampleRate: number = 16000, channels: number = 1) {
    this.sampleRate = sampleRate;
    this.channels = channels;
  }

  public writeChunk(chunk: Buffer): void {
    if (chunk.length > MAX_AUDIO_CHUNK_SIZE) {
      throw new Error(`Audio chunk size (${chunk.length} bytes) exceeds maximum allowed limit of ${MAX_AUDIO_CHUNK_SIZE} bytes`);
    }
    this.bufferQueue.push(Buffer.from(chunk));
  }

  public readChunk(): Buffer | null {
    return this.bufferQueue.shift() || null;
  }

  public getQueueLength(): number {
    return this.bufferQueue.length;
  }

  public getTotalBytes(): number {
    return this.bufferQueue.reduce((acc, curr) => acc + curr.length, 0);
  }

  public setVolume(volume: number): void {
    this.volume = Math.max(0, Math.min(100, volume));
  }

  public getVolume(): number {
    return this.volume;
  }

  public getParams(): AudioParams {
    return {
      format: 'opus',
      sampleRate: this.sampleRate,
      channels: this.channels,
      frameDuration: 60
    };
  }

  public clear(): void {
    this.bufferQueue = [];
  }
}
