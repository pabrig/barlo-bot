import type { BarloPresetV1 } from './preset-model';
import { validatePresetForExport } from './validate-client';

export function parseImportedPresetJson(
  text: string
): { ok: true; preset: BarloPresetV1 } | { ok: false; message: string } {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return { ok: false, message: 'El archivo no es JSON válido.' };
  }
  const result = validatePresetForExport(data as BarloPresetV1);
  if (!result.ok) {
    return result;
  }
  return { ok: true, preset: data as BarloPresetV1 };
}