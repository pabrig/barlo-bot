import { createBarloPreviewDisplay } from './preview.js';

const display = createBarloPreviewDisplay();
display.setEmotion('neutral');

const mount = document.querySelector<HTMLElement>('#app');
if (mount) {
  const { width, height } = display.getDimensions();
  mount.textContent = `Barlo Studio — preview ${width}×${height} (${display.getEmotion()})`;
}