import { test } from 'node:test';
import assert from 'node:assert';
import { DeviceStateMachine } from '../src/index.js';

test('C8: procesamiento secuencial garantizado de eventos en maquina de estados', async () => {
  const sm = new DeviceStateMachine();
  assert.strictEqual(sm.getState(), 'Standby');

  sm.enqueueEvent('WAKE_WORD_DETECTED');
  sm.enqueueEvent('AUDIO_STREAM_STARTED');
  sm.enqueueEvent('AUDIO_STREAM_FINISHED');

  const transitions = await sm.processQueue();
  assert.deepStrictEqual(transitions, ['Listening', 'Speaking', 'Standby']);
  assert.strictEqual(sm.getState(), 'Standby');
});

test('C11: emision de logs estructurados con nivel y marca temporal', async () => {
  const sm = new DeviceStateMachine();

  sm.enqueueEvent('WAKE_WORD_DETECTED');
  sm.enqueueEvent('DISCONNECT');
  await sm.processQueue();

  const logs = sm.getLogs();
  assert.ok(logs.length >= 2, 'Deben existir al menos 2 logs registrados');

  for (const entry of logs) {
    assert.ok(['INFO', 'WARN', 'ERROR'].includes(entry.level), `Nivel de log invalido: ${entry.level}`);
    assert.ok(typeof entry.message === 'string' && entry.message.length > 0, 'Mensaje no debe estar vacio');
    assert.ok(typeof entry.previousState === 'string', 'previousState requerido');
    assert.ok(typeof entry.newState === 'string', 'newState requerido');
    assert.ok(!isNaN(Date.parse(entry.timestamp)), 'Timestamp ISO invalido');
  }
});
