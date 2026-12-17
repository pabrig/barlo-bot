export const WEATHER_CONDITIONS = ['soleado', 'nublado', 'lluvia'] as const;
export type WeatherCondition = (typeof WEATHER_CONDITIONS)[number];

export type WeatherWidgetMock = {
  city: string;
  tempC: number;
  condition: WeatherCondition;
};