import assert from 'node:assert/strict';
import test from 'node:test';
import {
  applyServerMessage,
  buildBrowserWsUrl,
  initialWsPreviewSnapshot,
} from '../apps/studio/lib/ws-preview-bridge.js';

test('ws preview: applyServerMessage maneja alert OLED', () => {
  const next = applyServerMessage(initialWsPreviewSnapshot(), {
    type: 'alert',
    message: 'Recordatorio',
    emotion: 'neutral',
    status: 'calendar',
  });
  assert.equal(next.lastEvent, 'alert');
  assert.equal(next.message, 'Recordatorio');
});

test('ws preview: applyServerMessage sigue turno stt llm tts', () => {
  let s = initialWsPreviewSnapshot();
  s = applyServerMessage(s, {
    type: 'hello',
    transport: 'websocket',
    session_id: 'sess-a',
  });
  assert.strictEqual(s.sessionId, 'sess-a');
  s = applyServerMessage(s, { session_id: 'sess-a', type: 'stt', text: 'Hola' });
  assert.strictEqual(s.activity, 'listening');
  assert.strictEqual(s.message, 'Hola');
  s = applyServerMessage(s, { session_id: 'sess-a', type: 'llm', emotion: 'happy' });
  assert.strictEqual(s.activity, 'thinking');
  assert.strictEqual(s.emotion, 'happy');
  s = applyServerMessage(s, { session_id: 'sess-a', type: 'tts', state: 'sentence_start', text: 'OK' });
  assert.strictEqual(s.activity, 'speaking');
  assert.strictEqual(s.message, 'OK');
  s = applyServerMessage(s, { session_id: 'sess-a', type: 'tts', state: 'stop' });
  assert.strictEqual(s.activity, 'idle');
});

test('ws preview: buildBrowserWsUrl agrega token para navegador', () => {
  const url = buildBrowserWsUrl('ws://127.0.0.1:8765/', 'dev-secret');
  assert.ok(url.includes('token=dev-secret'));
});