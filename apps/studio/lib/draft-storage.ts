import type { BarloPresetV1 } from './preset-model';

export const DRAFT_STORAGE_KEY = 'barlo-studio-draft-v1';

export function loadDraft(): BarloPresetV1 | null {
  if (typeof localStorage === 'undefined') {
    return null;
  }
  try {
    const raw = localStorage.getItem(DRAFT_STORAGE_KEY);
    if (!raw) {
      return null;
    }
    return JSON.parse(raw) as BarloPresetV1;
  } catch {
    return null;
  }
}

export function saveDraft(preset: BarloPresetV1): void {
  if (typeof localStorage === 'undefined') {
    return;
  }
  localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(preset));
}

export function clearDraft(): void {
  if (typeof localStorage === 'undefined') {
    return;
  }
  localStorage.removeItem(DRAFT_STORAGE_KEY);
}