import { test } from 'node:test';
import assert from 'node:assert';
import { spawnSync } from 'node:child_process';

test('demo por terminal sale con codigo 0 y recorre las capas simuladas', () => {
  const result = spawnSync('npm', ['run', 'demo', '--silent'], {
    cwd: process.cwd(),
    encoding: 'utf8',
    env: { ...process.env, FORCE_COLOR: '0' },
  });
  assert.strictEqual(result.status, 0, result.stderr || result.stdout);
  assert.match(result.stdout, /Barlo-Bot/);
  assert.match(result.stdout, /HAL simulado/);
  assert.match(result.stdout, /MCP/);
  assert.match(result.stdout, /estado final: Standby/);
});