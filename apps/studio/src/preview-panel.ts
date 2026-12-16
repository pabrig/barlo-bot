import type { DisplayMock, RenderEntry } from '../../../src/mocks/display.js';

export function mountPreviewPanel(
  container: HTMLElement,
  display: DisplayMock
): (emotion: string) => void {
  container.innerHTML = `
    <section class="panel preview-panel" aria-labelledby="preview-heading">
      <h2 id="preview-heading">Preview (${display.getDimensions().width}×${display.getDimensions().height})</h2>
      <p class="preview-emotion">Emoción: <strong data-role="emotion">neutral</strong></p>
      <div class="oled-frame" data-role="oled" aria-hidden="true"></div>
      <label class="stack">
        <span>Texto de prueba</span>
        <input type="text" data-role="sample-text" maxlength="48" placeholder="Hola, Barlo" />
      </label>
      <button type="button" data-role="draw-text">Mostrar texto en preview</button>
      <h3>Render log</h3>
      <ol class="render-log" data-role="log"></ol>
    </section>
  `;

  const emotionEl = container.querySelector<HTMLElement>('[data-role="emotion"]')!;
  const oledEl = container.querySelector<HTMLElement>('[data-role="oled"]')!;
  const logEl = container.querySelector<HTMLOListElement>('[data-role="log"]')!;
  const sampleInput = container.querySelector<HTMLInputElement>('[data-role="sample-text"]')!;
  const drawBtn = container.querySelector<HTMLButtonElement>('[data-role="draw-text"]')!;

  const refresh = (emotion: string) => {
    emotionEl.textContent = emotion;
    oledEl.textContent = `[${emotion}]`;
    const entries = display.getRenderLog().slice(-12).reverse();
    logEl.innerHTML = entries
      .map((e: RenderEntry) => `<li><code>${e.type}</code> ${escapeHtml(e.payload)}</li>`)
      .join('');
  };

  drawBtn.addEventListener('click', () => {
    const text = sampleInput.value.trim();
    if (text) {
      display.drawText(text);
      refresh(display.getEmotion());
    }
  });

  return (emotion: string) => {
    display.setEmotion(emotion);
    refresh(emotion);
  };
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}