export interface RenderEntry {
  type: 'text' | 'emotion' | 'clear';
  payload: string;
  timestamp: number;
}

export class DisplayMock {
  private width: number;
  private height: number;
  private currentEmotion: string = 'neutral';
  private renderLog: RenderEntry[] = [];

  constructor(width: number = 240, height: number = 240) {
    this.width = width;
    this.height = height;
  }

  public drawText(text: string): void {
    this.renderLog.push({
      type: 'text',
      payload: text,
      timestamp: Date.now()
    });
  }

  public setEmotion(emotion: string): void {
    this.currentEmotion = emotion;
    this.renderLog.push({
      type: 'emotion',
      payload: emotion,
      timestamp: Date.now()
    });
  }

  public getEmotion(): string {
    return this.currentEmotion;
  }

  public getRenderLog(): RenderEntry[] {
    return [...this.renderLog];
  }

  public getDimensions(): { width: number; height: number } {
    return { width: this.width, height: this.height };
  }

  public clear(): void {
    this.renderLog.push({
      type: 'clear',
      payload: '',
      timestamp: Date.now()
    });
  }
}
