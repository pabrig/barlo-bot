import { test } from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import { performance } from 'node:perf_hooks';
import { execSync } from 'node:child_process';

test('C6: studio:build completa en menos de 60 segundos', () => {
  const spec = fs.readFileSync('specs/barlo-studio/spec.md', 'utf8');
  assert.match(spec, /60/);
  const start = performance.now();
  execSync('npm run studio:build', { stdio: 'pipe', encoding: 'utf8', timeout: 120_000 });
  const elapsed = performance.now() - start;
  assert.ok(fs.existsSync('apps/studio/dist/index.html'));
  assert.ok(elapsed < 60_000, `studio:build tomó ${Math.round(elapsed)}ms, debe ser < 60000ms`);
});

test('C2: apps/studio Next.js exporta dist tras studio:build', () => {
  assert.ok(fs.existsSync('apps/studio/dist/index.html'));
  const html = fs.readFileSync('apps/studio/dist/index.html', 'utf8');
  assert.match(html, /Barlo/i);
});