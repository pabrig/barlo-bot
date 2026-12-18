import assert from 'node:assert/strict';
import test from 'node:test';
import {
  mapOpenWeatherMainToCondition,
  openWeatherResponseToMock,
} from '../src/weather/openweather.js';

test('OpenWeather: mapea condición a icono OLED', () => {
  assert.strictEqual(mapOpenWeatherMainToCondition('Clear'), 'soleado');
  assert.strictEqual(mapOpenWeatherMainToCondition('Clouds'), 'nublado');
  assert.strictEqual(mapOpenWeatherMainToCondition('Rain'), 'lluvia');
});

test('OpenWeather: respuesta current weather a mock OLED', () => {
  const mock = openWeatherResponseToMock(
    {
      name: 'Buenos Aires',
      main: { temp: 23.4 },
      weather: [{ main: 'Clear', description: 'cielo claro' }],
    },
    'Buenos Aires'
  );
  assert.strictEqual(mock.city, 'Buenos Aires');
  assert.strictEqual(mock.tempC, 23);
  assert.strictEqual(mock.condition, 'soleado');
});