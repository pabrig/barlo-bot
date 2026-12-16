import AjvModule from 'ajv';
import addFormatsModule from 'ajv-formats';
import schema from '../../../schemas/barlo-preset-v1.schema.json' with { type: 'json' };
import type { BarloPresetV1 } from './preset-model.js';

const Ajv = AjvModule as unknown as new (opts?: object) => {
  compile: (s: object) => (data: unknown) => boolean;
};
const addFormats = addFormatsModule as unknown as (ajv: InstanceType<typeof Ajv>) => void;

const ajv = new Ajv({ allErrors: true, strict: false });
addFormats(ajv);
const validateCompiled = ajv.compile(schema as object);

const MAX_BYTES = 64 * 1024;

export function validatePresetForExport(preset: BarloPresetV1): { ok: true } | { ok: false; message: string } {
  const json = JSON.stringify(preset);
  if (new TextEncoder().encode(json).length > MAX_BYTES) {
    return { ok: false, message: 'El preset supera 64 KiB.' };
  }
  if (!validateCompiled(preset)) {
    return { ok: false, message: 'El preset no cumple el schema v1.' };
  }
  return { ok: true };
}