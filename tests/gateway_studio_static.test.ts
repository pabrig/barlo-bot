import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, it } from 'node:test';
import { loadGatewayConfig, studioPublicUrl } from '../src/gateway/config.js';
import {
  normalizeStudioMountPath,
  readStudioStaticFile,
  studioRelativePath,
} from '../src/gateway/studio-static.js';

describe('gateway Studio static mount', () => {
  it('studioRelativePath maps /studio and /studio/assets', () => {
    assert.equal(studioRelativePath('/studio', '/studio'), '');
    assert.equal(studioRelativePath('/studio/', '/studio'), '');
    assert.equal(studioRelativePath('/studio/_next/foo.js', '/studio'), '_next/foo.js');
    assert.equal(studioRelativePath('/health', '/studio'), null);
  });

  it('normalizeStudioMountPath trims slashes', () => {
    assert.equal(normalizeStudioMountPath('/studio/'), '/studio');
    assert.equal(normalizeStudioMountPath('studio'), '/studio');
  });

  it('readStudioStaticFile blocks traversal', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'barlo-studio-static-'));
    fs.writeFileSync(path.join(dir, 'index.html'), '<html>ok</html>');
    const ok = await readStudioStaticFile(dir, 'index.html');
    assert.ok(ok?.body.includes('ok'));
    const blocked = await readStudioStaticFile(dir, '../outside');
    assert.equal(blocked, null);
  });

  it('studioPublicUrl joins public base and mount', () => {
    const cfg = loadGatewayConfig({
      BARLO_GATEWAY_PUBLIC_URL: 'http://127.0.0.1:8787',
      BARLO_GATEWAY_STUDIO_MOUNT_PATH: '/studio',
    });
    assert.equal(studioPublicUrl(cfg), 'http://127.0.0.1:8787/studio/');
  });
});