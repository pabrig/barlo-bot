import { test } from 'node:test';
import assert from 'node:assert';
import {
  emotionForActivity,
  formatOledStatusLine,
  lastTextFromRenderLog,
  normalizeOledEmotion,
  OLED_FACE_EMOTIONS,
  formatLegendLine,
  OLED_STATUS_TEXT_Y,
  statusMessageForActivity,
} from '../apps/studio/lib/oled-render.js';
import { buildVoiceTurnPhases } from '../apps/studio/lib/voice-turn-simulator.js';

test('OLED: rostros por emoción neutral happy sad angry surprised', () => {
  assert.deepStrictEqual([...OLED_FACE_EMOTIONS], [
    'neutral',
    'happy',
    'sad',
    'angry',
    'surprised',
  ]);
  assert.strictEqual(normalizeOledEmotion('happy'), 'happy');
  assert.strictEqual(normalizeOledEmotion('unknown'), 'neutral');
});

test('ultimo mensaje del render log se usa para barra OLED', () => {
  const log = [
    { type: 'emotion' as const, payload: 'neutral', timestamp: 1 },
    { type: 'text' as const, payload: 'Hola', timestamp: 2 },
    { type: 'text' as const, payload: 'Barlo listo', timestamp: 3 },
  ];
  assert.strictEqual(lastTextFromRenderLog(log), 'Barlo listo');
});

test('OLED: actividad cambia emoción efectiva y mensaje de estado', () => {
  assert.strictEqual(emotionForActivity('listening', 'neutral'), 'surprised');
  assert.strictEqual(emotionForActivity('thinking', 'happy'), 'neutral');
  assert.strictEqual(emotionForActivity('speaking', 'angry'), 'angry');
  assert.strictEqual(statusMessageForActivity('thinking', ''), 'Pensando…');
  assert.strictEqual(statusMessageForActivity('listening', ''), 'Escuchando…');
  assert.strictEqual(statusMessageForActivity('thinking', 'custom'), 'custom');
});

test('OLED: caption monocromo y truncado para 128px', () => {
  assert.strictEqual(OLED_STATUS_TEXT_Y, 54);
  assert.strictEqual(formatLegendLine('ab'), 'ab');
  assert.strictEqual(formatOledStatusLine('texto corto'), 'texto corto');
  assert.strictEqual(formatOledStatusLine('abcdefghijklmnopqrstuvwxyz'), 'abcdefghijklmnop…');
});

test('OLED: fases de turno de voz cubren escuchar pensar y hablar', () => {
  const phases = buildVoiceTurnPhases('Hola');
  assert.deepStrictEqual(
    phases.map((p) => p.activity),
    ['listening', 'thinking', 'speaking', 'idle']
  );
});