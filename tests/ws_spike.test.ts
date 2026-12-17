import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import WebSocket from 'ws';
import {
  buildServerHello,
  handleDeviceJson,
  scriptedTurnAfterListenStart,
  verifyBearerToken,
} from '../src/backend/ws-spike/protocol.js';
import { startBarloWsSpike } from '../src/backend/ws-spike/server.js';

test('ws spike: buildServerHello matches xiaozhi transport', () => {
  const hello = buildServerHello('sess-1');
  assert.equal(hello.type, 'hello');
  assert.equal(hello.transport, 'websocket');
  assert.equal(hello.session_id, 'sess-1');
  assert.equal(hello.audio_params.sample_rate, 24000);
});

test('ws spike: listen start emits stt, llm, tts sequence', () => {
  const msgs = scriptedTurnAfterListenStart('abc');
  assert.deepEqual(
    msgs.map((m) => (m.type === 'tts' ? `tts:${m.state}` : m.type)),
    ['stt', 'llm', 'tts:start', 'tts:sentence_start', 'tts:stop']
  );
});

test('ws spike: verifyBearerToken optional and bearer form', () => {
  assert.equal(verifyBearerToken(undefined, undefined), true);
  assert.equal(verifyBearerToken('Bearer secret', 'secret'), true);
  assert.equal(verifyBearerToken('secret', 'secret'), true);
  assert.equal(verifyBearerToken(undefined, 'secret'), false);
});

test('ws spike: handshake and scripted turn over WebSocket', async () => {
  const server = await startBarloWsSpike({ host: '127.0.0.1', port: 0 });
  const hello = JSON.parse(
    fs.readFileSync(path.join(process.cwd(), 'fixtures/protocol/hello_valid.json'), 'utf8')
  );

  const received: unknown[] = [];
  await new Promise<void>((resolve, reject) => {
    const ws = new WebSocket(`ws://127.0.0.1:${server.port}/`, {
      headers: { 'Device-Id': 'test', 'Client-Id': 'test-client' },
    });

    ws.on('open', () => ws.send(JSON.stringify(hello)));

    ws.on('message', (raw) => {
      received.push(JSON.parse(String(raw)));
      const last = received[received.length - 1] as { type?: string; session_id?: string };
      if (last.type === 'hello' && last.session_id) {
        ws.send(
          JSON.stringify({
            session_id: last.session_id,
            type: 'listen',
            state: 'start',
            mode: 'manual',
          })
        );
      }
      if (last.type === 'tts' && (last as { state?: string }).state === 'stop') {
        ws.close();
        resolve();
      }
    });

    ws.on('error', reject);
  });

  await server.close();

  assert.equal((received[0] as { type: string }).type, 'hello');
  const types = received.map((m) => {
    const row = m as { type: string; state?: string };
    return row.type === 'tts' ? `tts:${row.state}` : row.type;
  });
  assert.deepEqual(types, ['hello', 'stt', 'llm', 'tts:start', 'tts:sentence_start', 'tts:stop']);
});

test('ws spike: handleDeviceJson rejects invalid hello transport', () => {
  const result = handleDeviceJson('s1', { type: 'hello', transport: 'mqtt', version: 1 });
  assert.ok('error' in result);
});

test('ws spike: token por query en URL autoriza navegador', async () => {
  const server = await startBarloWsSpike({
    host: '127.0.0.1',
    port: 0,
    token: 'browser-dev',
  });
  const hello = JSON.parse(
    fs.readFileSync(path.join(process.cwd(), 'fixtures/protocol/hello_valid.json'), 'utf8')
  );

  await new Promise<void>((resolve, reject) => {
    const ws = new WebSocket(`ws://127.0.0.1:${server.port}/?token=browser-dev`);
    ws.on('open', () => ws.send(JSON.stringify(hello)));
    ws.on('message', () => {
      ws.close();
      resolve();
    });
    ws.on('error', reject);
  });

  await server.close();
});