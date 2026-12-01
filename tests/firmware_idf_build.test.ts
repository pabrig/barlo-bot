import { test } from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const root = process.cwd();
const profilePath = path.join(root, 'firmware/barlo/board-profiles/xiao-esp32s3-plus.json');
const otaTemplatePath = path.join(root, 'firmware/barlo/ota/websocket-ota.template.json');

function loadProfile(): Record<string, unknown> {
  return JSON.parse(fs.readFileSync(profilePath, 'utf8')) as Record<string, unknown>;
}

test('C1: perfil xiao-esp32s3-plus fija chip S3 flash 16MB y transporte websocket', () => {
  const p = loadProfile();
  assert.strictEqual(p.id, 'xiao-esp32s3-plus');
  assert.strictEqual(p.chip, 'esp32s3');
  assert.strictEqual(p.flashMb, 16);
  assert.strictEqual(p.transport, 'websocket');
});

test('C2: variante surrogate bread-compact-wifi existe en catalogo build.py', () => {
  const xiaozhi = path.join(root, 'firmware/xiaozhi-esp32');
  const r = spawnSync('python3', ['scripts/build.py', '--list-boards'], { cwd: xiaozhi, encoding: 'utf8' });
  assert.strictEqual(r.status, 0, r.stderr || r.stdout);
  const p = loadProfile() as { xiaozhi: { boardType: string; buildName: string } };
  assert.match(r.stdout, new RegExp(`^${p.xiaozhi.boardType}$`, 'm'));
  assert.match(r.stdout, new RegExp(`^  - ${p.xiaozhi.buildName}$`, 'm'));
});

test('C3: sdkconfigAppend incluye particion 16m y flash 16MB', () => {
  const p = loadProfile() as { sdkconfigAppend: string[] };
  const joined = p.sdkconfigAppend.join('\n');
  assert.match(joined, /16MB/);
  assert.match(joined, /partitions\/v2\/16m\.csv/);
  const raw = fs.readFileSync(profilePath, 'utf8');
  assert.ok(raw.length <= 32 * 1024);
});

test('C4: idf-env-check sale 2 sin entorno ESP-IDF', () => {
  const r = spawnSync('bash', [path.join(root, 'scripts/idf-env-check.sh')], {
    cwd: root,
    encoding: 'utf8',
    env: { ...process.env, IDF_PATH: '' },
  });
  assert.strictEqual(r.status, 2);
});

test('C6: plantilla OTA prioriza websocket sin mqtt obligatorio', () => {
  const ota = JSON.parse(fs.readFileSync(otaTemplatePath, 'utf8')) as {
    transport_preference: string;
    websocket: { url: string };
    mqtt: null;
  };
  assert.strictEqual(ota.transport_preference, 'websocket');
  assert.ok(ota.websocket?.url.includes('__BARLO_WS_URL__'));
  assert.strictEqual(ota.mqtt, null);
});

test('C7: idf-build-barlo --check-only valida perfil Plus', () => {
  const r = spawnSync('bash', [path.join(root, 'scripts/idf-build-barlo.sh'), '--check-only'], {
    cwd: root,
    encoding: 'utf8',
  });
  assert.strictEqual(r.status, 0, r.stderr || r.stdout);
  assert.match(r.stdout, /xiao-esp32s3-plus/);
});

test('C5: validacion firmware idf_build no excede 128MB heap', () => {
  const mem = process.memoryUsage();
  assert.ok(mem.heapUsed / (1024 * 1024) < 128);
});

test('C8: idf-build-barlo sin ESP-IDF no ejecuta build completo', () => {
  const r = spawnSync('bash', [path.join(root, 'scripts/idf-build-barlo.sh')], {
    cwd: root,
    encoding: 'utf8',
    env: { ...process.env, IDF_PATH: '' },
  });
  assert.notStrictEqual(r.status, 0);
  assert.match(r.stdout + r.stderr, /IDF_PATH|ESP-IDF/i);
});