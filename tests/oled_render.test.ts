import { test } from 'node:test';
import assert from 'node:assert';
import {
  lastTextFromRenderLog,
  normalizeOledEmotion,
  OLED_FACE_EMOTIONS,
} from '../apps/studio/lib/oled-render.js';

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