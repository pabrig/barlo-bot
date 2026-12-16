import AjvModule from 'ajv';
import type { ErrorObject, ValidateFunction } from 'ajv';
import addFormatsModule from 'ajv-formats';

const Ajv = AjvModule as unknown as new (opts?: object) => {
  compile: (schema: object) => ValidateFunction;
};
const addFormats = addFormatsModule as unknown as (ajv: InstanceType<typeof Ajv>) => void;
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const schemaPath = path.join(root, 'schemas', 'barlo-preset-v1.schema.json');

let compiled: ValidateFunction | null = null;

function getValidator() {
  if (!compiled) {
    const schema = JSON.parse(fs.readFileSync(schemaPath, 'utf8')) as object;
    const ajv = new Ajv({ allErrors: true, strict: false });
    addFormats(ajv);
    compiled = ajv.compile(schema);
  }
  return compiled;
}

export function validateBarloPreset(
  data: unknown
): { ok: true } | { ok: false; errors: ErrorObject[] | null | undefined } {
  const validate = getValidator();
  if (validate(data)) {
    return { ok: true };
  }
  return { ok: false, errors: validate.errors };
}

export function validateBarloPresetFile(filePath: string): { ok: true } | { ok: false; reason: string } {
  const maxBytes = 64 * 1024;
  const raw = fs.readFileSync(filePath);
  if (raw.length > maxBytes) {
    return { ok: false, reason: 'size' };
  }
  let data: unknown;
  try {
    data = JSON.parse(raw.toString('utf8'));
  } catch {
    return { ok: false, reason: 'json' };
  }
  const result = validateBarloPreset(data);
  if (!result.ok) {
    return { ok: false, reason: 'schema' };
  }
  return { ok: true };
}

export const BARLO_PRESET_MAX_BYTES = 64 * 1024;