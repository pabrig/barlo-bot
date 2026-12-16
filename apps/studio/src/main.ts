import './styles.css';
import { createBarloPreviewDisplay } from './preview.js';
import {
  clonePreset,
  createDefaultPreset,
  presetDownloadFilename,
  type BarloPresetV1,
} from './preset-model.js';
import { mountPreviewPanel } from './preview-panel.js';
import { validatePresetForExport } from './validate-client.js';

const preset = createDefaultPreset();
let activeEmotion = 'neutral';

const display = createBarloPreviewDisplay();
display.setEmotion(activeEmotion);

const app = document.querySelector<HTMLElement>('#app');
if (!app) {
  throw new Error('#app no encontrado');
}

app.innerHTML = `
  <header><h1>Barlo Studio</h1></header>
  <div class="layout">
    <div class="forms">
      <section class="panel" id="sec-profile">
        <h2>Perfil</h2>
        <label class="stack"><span>Nombre</span><input id="f-name" type="text" /></label>
        <label class="stack"><span>Locale</span><input id="f-locale" type="text" /></label>
        <label class="stack"><span>Hardware profile ID</span><input id="f-hw" type="text" /></label>
      </section>
      <section class="panel" id="sec-connections">
        <h2>Conexiones</h2>
        <label class="stack"><span>Transporte</span><input id="f-transport" type="text" readonly /></label>
        <label class="stack"><span>WebSocket URL</span><input id="f-ws-url" type="url" /></label>
        <label class="stack"><span>Token</span><input id="f-ws-token" type="password" autocomplete="off" /></label>
        <label class="stack"><span>Protocol version</span><input id="f-ws-ver" type="text" readonly /></label>
      </section>
      <section class="panel" id="sec-capabilities">
        <h2>Capacidades</h2>
        <label class="check-row"><input id="f-mcp" type="checkbox" /> MCP</label>
        <label class="check-row"><input id="f-glyph" type="checkbox" /> Glyph push</label>
        <label class="check-row"><input id="f-aec" type="checkbox" /> AEC</label>
      </section>
      <section class="panel" id="sec-emotions">
        <h2>Emociones</h2>
        <div id="emotion-grid" class="emotion-grid"></div>
      </section>
      <section class="panel" id="sec-export">
        <h2>Exportar</h2>
        <p class="status" id="export-status">Validá y descargá el preset JSON.</p>
        <button type="button" class="primary" id="btn-export">Descargar preset</button>
      </section>
    </div>
    <div id="preview-mount"></div>
  </div>
`;

const previewMount = document.querySelector<HTMLElement>('#preview-mount')!;
const setPreviewEmotion = mountPreviewPanel(previewMount, display);
setPreviewEmotion(activeEmotion);

const el = {
  name: document.querySelector<HTMLInputElement>('#f-name')!,
  locale: document.querySelector<HTMLInputElement>('#f-locale')!,
  hw: document.querySelector<HTMLInputElement>('#f-hw')!,
  transport: document.querySelector<HTMLInputElement>('#f-transport')!,
  wsUrl: document.querySelector<HTMLInputElement>('#f-ws-url')!,
  wsToken: document.querySelector<HTMLInputElement>('#f-ws-token')!,
  wsVer: document.querySelector<HTMLInputElement>('#f-ws-ver')!,
  mcp: document.querySelector<HTMLInputElement>('#f-mcp')!,
  glyph: document.querySelector<HTMLInputElement>('#f-glyph')!,
  aec: document.querySelector<HTMLInputElement>('#f-aec')!,
  emotionGrid: document.querySelector<HTMLElement>('#emotion-grid')!,
  exportStatus: document.querySelector<HTMLElement>('#export-status')!,
  exportBtn: document.querySelector<HTMLButtonElement>('#btn-export')!,
};

function bindPresetToForm(): void {
  el.name.value = preset.profile.name;
  el.locale.value = preset.profile.locale;
  el.hw.value = preset.profile.hardwareProfileId;
  el.transport.value = preset.connections.transportPreference;
  el.wsUrl.value = preset.connections.websocket.url;
  el.wsToken.value = preset.connections.websocket.token;
  el.wsVer.value = String(preset.connections.websocket.version);
  el.mcp.checked = preset.capabilities.mcp;
  el.glyph.checked = preset.capabilities.glyphPush;
  el.aec.checked = preset.capabilities.aec;
  renderEmotionRows();
}

function readFormIntoPreset(): BarloPresetV1 {
  syncSimpleFields();
  return clonePreset(preset);
}

function renderEmotionRows(): void {
  el.emotionGrid.innerHTML = '';
  for (const [key, entry] of Object.entries(preset.display.emotions)) {
    const row = document.createElement('div');
    row.className = 'emotion-row';
    row.innerHTML = `
      <label class="stack"><span>${key} — etiqueta</span><input data-key="${key}" data-field="label" type="text" /></label>
      <label class="stack"><span>assetKey</span><input data-key="${key}" data-field="assetKey" type="text" /></label>
      <button type="button" data-preview="${key}">Preview</button>
    `;
    const labelInput = row.querySelector<HTMLInputElement>(`[data-key="${key}"][data-field="label"]`)!;
    const assetInput = row.querySelector<HTMLInputElement>(`[data-key="${key}"][data-field="assetKey"]`)!;
    labelInput.value = entry.label;
    assetInput.value = entry.assetKey;
    labelInput.addEventListener('input', () => {
      preset.display.emotions[key].label = labelInput.value;
    });
    assetInput.addEventListener('input', () => {
      preset.display.emotions[key].assetKey = assetInput.value;
    });
    row.querySelector<HTMLButtonElement>(`[data-preview="${key}"]`)!.addEventListener('click', () => {
      activeEmotion = key;
      setPreviewEmotion(key);
    });
    el.emotionGrid.appendChild(row);
  }
}

function syncSimpleFields(): void {
  preset.profile.name = el.name.value.trim() || preset.profile.name;
  preset.profile.locale = el.locale.value.trim() || preset.profile.locale;
  preset.profile.hardwareProfileId = el.hw.value.trim() || preset.profile.hardwareProfileId;
  preset.connections.websocket.url = el.wsUrl.value.trim();
  preset.connections.websocket.token = el.wsToken.value;
  preset.capabilities.mcp = el.mcp.checked;
  preset.capabilities.glyphPush = el.glyph.checked;
  preset.capabilities.aec = el.aec.checked;
}

for (const input of [el.name, el.locale, el.hw, el.wsUrl, el.wsToken]) {
  input.addEventListener('input', syncSimpleFields);
}
for (const box of [el.mcp, el.glyph, el.aec]) {
  box.addEventListener('change', syncSimpleFields);
}

el.exportBtn.addEventListener('click', () => {
  const payload = readFormIntoPreset();
  const result = validatePresetForExport(payload);
  if (!result.ok) {
    el.exportStatus.textContent = result.message;
    el.exportStatus.className = 'status error';
    return;
  }
  el.exportStatus.textContent = 'Preset válido. Descargando…';
  el.exportStatus.className = 'status ok';
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = presetDownloadFilename(payload.profile.name);
  a.click();
  URL.revokeObjectURL(url);
});

bindPresetToForm();