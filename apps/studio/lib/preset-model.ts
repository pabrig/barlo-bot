export interface EmotionEntry {
  label: string;
  assetKey: string;
}

export interface BarloPresetV1 {
  schemaVersion: 1;
  profile: {
    name: string;
    locale: string;
    hardwareProfileId: string;
  };
  display: {
    width: 128;
    height: 64;
    controller: 'SH1106' | 'SSD1306';
    emotions: Record<string, EmotionEntry>;
  };
  connections: {
    transportPreference: 'websocket';
    websocket: {
      url: string;
      token: string;
      version: 1;
    };
  };
  capabilities: {
    mcp: boolean;
    glyphPush: boolean;
    aec: boolean;
  };
}

export const DEFAULT_EMOTION_KEYS = ['neutral', 'happy', 'sad', 'angry', 'surprised'] as const;

export function createDefaultPreset(): BarloPresetV1 {
  return {
    schemaVersion: 1,
    profile: {
      name: 'Barlo',
      locale: 'es-AR',
      hardwareProfileId: 'xiao-esp32s3-plus',
    },
    display: {
      width: 128,
      height: 64,
      controller: 'SH1106',
      emotions: {
        neutral: { label: 'Neutral', assetKey: 'emo_neutral' },
        happy: { label: 'Feliz', assetKey: 'emo_happy' },
        sad: { label: 'Triste', assetKey: 'emo_sad' },
        angry: { label: 'Enojado', assetKey: 'emo_angry' },
        surprised: { label: 'Sorprendido', assetKey: 'emo_surprised' },
      },
    },
    connections: {
      transportPreference: 'websocket',
      websocket: {
        url: 'wss://example.invalid/v1',
        token: '',
        version: 1,
      },
    },
    capabilities: {
      mcp: true,
      glyphPush: false,
      aec: false,
    },
  };
}

export function clonePreset(preset: BarloPresetV1): BarloPresetV1 {
  return JSON.parse(JSON.stringify(preset)) as BarloPresetV1;
}

export function presetDownloadFilename(profileName: string): string {
  const slug = profileName
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 32);
  return `barlo-preset-v1-${slug || 'export'}.json`;
}