import assert from 'node:assert/strict';
import test from 'node:test';
import { formatWeatherLegend, WEATHER_CONDITIONS } from '../apps/studio/lib/oled-widgets.js';

test('OLED widgets: formatWeatherLegend para clima mock', () => {
  assert.deepStrictEqual([...WEATHER_CONDITIONS], ['soleado', 'nublado', 'lluvia']);
  assert.strictEqual(
    formatWeatherLegend({ city: 'Córdoba', tempC: 18, condition: 'nublado' }),
    'Córdoba · nublado'
  );
});