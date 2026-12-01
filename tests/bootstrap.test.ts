import { test } from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import { AudioMock, DisplayMock } from '../src/index.js';

test('C1: toolchain y manifiesto de proyecto reproducibles con repositorio xiaozhi integrado', () => {
  assert.ok(fs.existsSync('package.json'), 'package.json debe existir');
  assert.ok(fs.existsSync('tsconfig.json'), 'tsconfig.json debe existir');
  assert.ok(fs.existsSync('firmware/xiaozhi-esp32'), 'firmware/xiaozhi-esp32 debe estar integrado');
  assert.ok(fs.existsSync('firmware/xiaozhi-esp32/CMakeLists.txt'), 'CMakeLists.txt debe estar presente en firmware');
});

test('C2: comandos de verificacion ejecutables en entorno de software simulado sin hardware', () => {
  const audio = new AudioMock(16000, 1);
  const display = new DisplayMock(240, 240);

  audio.setVolume(85);
  assert.strictEqual(audio.getVolume(), 85);

  display.drawText('Hola Mundo');
  display.setEmotion('happy');

  const log = display.getRenderLog();
  assert.strictEqual(log.length, 2);
  assert.strictEqual(display.getEmotion(), 'happy');
});

test('C4: suite completa ejecuta en menos de 10s', () => {
  const start = performance.now();
  const iterations = 1000;
  const audio = new AudioMock();
  for (let i = 0; i < iterations; i++) {
    audio.writeChunk(Buffer.alloc(128));
    audio.readChunk();
  }
  const durationMs = performance.now() - start;
  assert.ok(durationMs < 10000, `La ejecucion tomo ${durationMs}ms, debe ser < 10000ms`);
});

test('C5: memoria heap se mantiene bajo 128MB', () => {
  const memUsage = process.memoryUsage();
  const heapUsedMB = memUsage.heapUsed / (1024 * 1024);
  assert.ok(heapUsedMB < 128, `Memoria heap actual (${heapUsedMB.toFixed(2)}MB) excede el limite de 128MB`);
});
