import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, it } from 'node:test';
import WebSocket from 'ws';
import { startBarloWsSpike } from '../src/backend/ws-spike/server.js';
import { deviceHelloPayload } from '../apps/studio/lib/ws-preview-bridge.js';
import { applyServerMessage, initialWsPreviewSnapshot } from '../apps/studio/lib/ws-preview-bridge.js';
import { handleCommitRequest, handleProposeRequest } from '../src/gateway/calendar/handlers.js';
import { loadGatewayConfig } from '../src/gateway/config.js';
import { buildCalendarCommittedAlert, pushAlertToSpike } from '../src/gateway/calendar/spike-alert.js';
import { addGoogleAccount } from '../src/gateway/store/accounts-store.js';

function gatewayConfigForDir(dataDir: string) {
  return loadGatewayConfig({
    BARLO_GATEWAY_DATA_DIR: dataDir,
    BARLO_WS_SPIKE_HTTP_URL: 'http://127.0.0.1:1',
  });
}

describe('calendar E.1 gateway + spike', () => {
  it('CE1: propose persiste borrador con proposalId y speakableSummary', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'barlo-ce1-'));
    const account = addGoogleAccount(dir, 'default', {
      label: 'Personal',
      email: 'me@example.com',
      refreshToken: 'refresh-test',
    });
    const cfg = gatewayConfigForDir(dir);
    const result = handleProposeRequest(cfg, {
      userId: 'default',
      accountId: account.id,
      title: 'Dentista',
      start: '2026-12-20T15:00:00-03:00',
      end: '2026-12-20T16:00:00-03:00',
    });
    assert.equal(result.status, 201);
    assert.ok(typeof result.payload.proposalId === 'string');
    assert.ok(String(result.payload.speakableSummary).includes('Dentista'));
    assert.ok(fs.existsSync(path.join(dir, 'proposals', `${result.payload.proposalId}.json`)));
  });

  it('CE2: commit rechazado sin confirmed true', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'barlo-ce2-'));
    const cfg = gatewayConfigForDir(dir);
    const result = await handleCommitRequest(cfg, { proposalId: 'missing', confirmed: false });
    assert.equal(result.status, 400);
    assert.equal(result.payload.error, 'confirmation_required');
  });

  it('CE3: commit rechazado sin proposal vigente', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'barlo-ce3-'));
    const cfg = gatewayConfigForDir(dir);
    const result = await handleCommitRequest(cfg, {
      proposalId: '00000000-0000-0000-0000-000000000000',
      confirmed: true,
    });
    assert.equal(result.status, 404);
    assert.equal(result.payload.error, 'proposal_not_found');
  });

  it('CE4: alert payload xiaozhi y preview bridge', () => {
    const alert = buildCalendarCommittedAlert('Reunión', '2026-12-20T10:00:00-03:00', 'sess-1');
    assert.equal(alert.type, 'alert');
    assert.ok(alert.message.includes('Reunión'));
    assert.equal(alert.emotion, 'happy');
    assert.equal(alert.status, 'calendar');
    const next = applyServerMessage(initialWsPreviewSnapshot(), {
      type: 'alert',
      message: alert.message,
      emotion: alert.emotion,
      status: alert.status,
      session_id: 'sess-1',
    });
    assert.equal(next.lastEvent, 'alert');
    assert.equal(next.message, alert.message);
    assert.equal(next.emotion, 'happy');
  });

  it('CE5: spike POST /api/dev/alert entrega alert a cliente WS', async () => {
    const spike = await startBarloWsSpike({ host: '127.0.0.1', port: 0 });
    const base = `http://127.0.0.1:${spike.port}`;
    const ws = new WebSocket(`ws://127.0.0.1:${spike.port}/`);

    await new Promise<void>((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('timeout waiting for handshake')), 8000);
      ws.on('open', () => {
        ws.send(JSON.stringify(deviceHelloPayload()));
      });
      ws.on('message', (data) => {
        const parsed = JSON.parse(String(data)) as Record<string, unknown>;
        if (parsed.type === 'hello') {
          clearTimeout(timer);
          resolve();
        }
      });
      ws.on('error', reject);
    });

    const alert = buildCalendarCommittedAlert('Spike test', '2026-12-21T09:00:00-03:00');
    const received = new Promise<string>((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('timeout waiting for alert')), 8000);
      ws.on('message', (data) => {
        const parsed = JSON.parse(String(data)) as Record<string, unknown>;
        if (parsed.type === 'alert') {
          clearTimeout(timer);
          resolve(String(parsed.message));
        }
      });
    });

    const push = await pushAlertToSpike(base, alert);
    assert.equal(push.ok, true);
    assert.equal(await received, alert.message);
    ws.close();
    await spike.close();
  });
});