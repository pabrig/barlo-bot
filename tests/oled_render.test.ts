import { test } from 'node:test';
import assert from 'node:assert';
import {
  emotionForActivity,
  formatOledStatusLine,
  lastTextFromRenderLog,
  normalizeOledEmotion,
  OLED_FACE_EMOTIONS,
  OLED_STATUS_TEXT_Y,
  OLED_TERMINAL_GREEN,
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

test('OLED: leyenda verde terminal y truncado', () => {
  assert.strictEqual(OLED_STATUS_TEXT_Y, 50);
  assert.match(OLED_TERMINAL_GREEN, /^#[0-9a-f]{6}$/i);
  assert.strictEqual(formatOledStatusLine('texto corto'), 'texto corto');
  assert.strictEqual(formatOledStatusLine('abcdefghijklmnopqrstuvwxyz'), 'abcdefghijklmnopqrs…');
});

test('OLED: fases de turno de voz cubren escuchar pensar y hablar', () => {
  const phases = buildVoiceTurnPhases('Hola');
  assert.deepStrictEqual(
    phases.map((p) => p.activity),
    ['listening', 'thinking', 'speaking', 'idle']
  );
});