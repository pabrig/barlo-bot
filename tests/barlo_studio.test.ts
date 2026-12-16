import { test } from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import { performance } from 'node:perf_hooks';
import { execSync } from 'node:child_process';
import {
  validateBarloPreset,
  validateBarloPresetFile,
  BARLO_PRESET_MAX_BYTES,
} from '../scripts/barlo-preset-validate-lib.js';
import {
  createBarloPreviewDisplay,
  PREVIEW_HEIGHT,
  PREVIEW_WIDTH,
} from '../apps/studio/lib/preview.js';
import {
  createDefaultPreset,
  presetDownloadFilename,
} from '../apps/studio/lib/preset-model.js';
import { parseImportedPresetJson } from '../apps/studio/lib/import-preset.js';

const fixturePath = path.join('fixtures', 'barlo-preset-v1-minimal.json');
const schemaPath = path.join('schemas', 'barlo-preset-v1.schema.json');
const otaTemplatePath = path.join('firmware', 'barlo', 'ota', 'websocket-ota.template.json');

test('C1: schema v1 y fixture minimal existen y el fixture valida', () => {
  assert.ok(fs.existsSync(schemaPath));
  assert.ok(fs.existsSync(fixturePath));
  const result = validateBarloPresetFile(fixturePath);
  assert.strictEqual(result.ok, true);
});

test('C2: apps/studio Next.js exporta build estatico', () => {
  assert.ok(fs.existsSync('apps/studio/next.config.mjs'));
  assert.ok(fs.existsSync('apps/studio/app/page.tsx'));
  const pkg = JSON.parse(fs.readFileSync('apps/studio/package.json', 'utf8')) as { scripts?: { build?: string } };
  assert.ok(pkg.scripts?.build);
  assert.doesNotThrow(() => {
    execSync('npm run studio:build', { stdio: 'pipe', encoding: 'utf8', timeout: 120_000 });
  });
  assert.ok(fs.existsSync('apps/studio/dist/index.html'));
});

test('C3: preset invalido rechazado y limite 64KiB aplicado', () => {
  assert.strictEqual(validateBarloPreset({ schemaVersion: 2 }).ok, false);
  const tmp = path.join('fixtures', '.tmp-oversize.json');
  const payload = 'x'.repeat(BARLO_PRESET_MAX_BYTES + 1);
  fs.writeFileSync(tmp, payload);
  try {
    const fileResult = validateBarloPresetFile(tmp);
    assert.strictEqual(fileResult.ok, false);
    if (!fileResult.ok) {
      assert.strictEqual(fileResult.reason, 'size');
    }
  } finally {
    fs.unlinkSync(tmp);
  }
});

test('C4: fixtures de preset no contienen secretos ni hosts de produccion', () => {
  const raw = fs.readFileSync(fixturePath, 'utf8');
  assert.doesNotMatch(raw, /sk-[A-Za-z0-9]{20,}/);
  assert.doesNotMatch(raw, /gh[opsu]_[A-Za-z0-9]{20,}/);
  assert.match(raw, /example\.invalid/);
  assert.ok(!raw.includes('__BARLO_WS_TOKEN__'));
});

test('C5: preview studio usa DisplayMock 128x64 desde src/mocks/display', () => {
  const previewSrc = fs.readFileSync('apps/studio/lib/preview.ts', 'utf8');
  assert.match(previewSrc, /src\/mocks\/display/);
  const display = createBarloPreviewDisplay();
  assert.strictEqual(PREVIEW_WIDTH, 128);
  assert.strictEqual(PREVIEW_HEIGHT, 64);
  display.setEmotion('happy');
  assert.strictEqual(display.getEmotion(), 'happy');
  assert.ok(display.getRenderLog().some((e) => e.type === 'emotion' && e.payload === 'happy'));
  assert.ok(fs.existsSync('apps/studio/lib/oled-render.ts'));
  const dims = display.getDimensions();
  assert.strictEqual(dims.width, 128);
  assert.strictEqual(dims.height, 64);
});

test('C6: umbral de build studio documentado en 60 segundos', () => {
  const spec = fs.readFileSync('specs/barlo-studio/spec.md', 'utf8');
  assert.match(spec, /60/);
});

test('C7: validacion de preset y preview en menos de 10 segundos', () => {
  const start = performance.now();
  assert.strictEqual(validateBarloPresetFile(fixturePath).ok, true);
  const display = createBarloPreviewDisplay();
  for (let i = 0; i < 50; i++) {
    display.drawText(`t${i}`);
    display.setEmotion(i % 2 === 0 ? 'neutral' : 'happy');
  }
  assert.ok(performance.now() - start < 10_000);
});

test('import preset JSON valida con schema antes de aplicar', () => {
  const raw = fs.readFileSync(fixturePath, 'utf8');
  const ok = parseImportedPresetJson(raw);
  assert.strictEqual(ok.ok, true);
  assert.strictEqual(parseImportedPresetJson('{').ok, false);
});

test('preset modelo por defecto del studio valida con schema v1', () => {
  const def = createDefaultPreset();
  const result = validateBarloPreset(def);
  assert.strictEqual(result.ok, true);
  assert.strictEqual(presetDownloadFilename('Mi Barlo'), 'barlo-preset-v1-mi-barlo.json');
});

test('C8: connections.websocket alinea claves con plantilla OTA Barlo', () => {
  const preset = JSON.parse(fs.readFileSync(fixturePath, 'utf8')) as {
    connections: { websocket: Record<string, unknown> };
  };
  const ota = JSON.parse(fs.readFileSync(otaTemplatePath, 'utf8')) as {
    websocket: Record<string, unknown>;
  };
  const required = Object.keys(ota.websocket).sort();
  const actual = Object.keys(preset.connections.websocket).sort();
  assert.deepStrictEqual(actual, required);
});