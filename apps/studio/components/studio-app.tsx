'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createBarloPreviewDisplay } from '../lib/preview';
import {
  clonePreset,
  createDefaultPreset,
  presetDownloadFilename,
  type BarloPresetV1,
} from '../lib/preset-model';
import { validatePresetForExport } from '../lib/validate-client';
import { parseImportedPresetJson } from '../lib/import-preset';
import { clearDraft, loadDraft, saveDraft } from '../lib/draft-storage';

const inputClass =
  'w-full min-h-11 rounded-lg border border-white/10 bg-[#0d121c] px-3 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-cyan-500/50 focus:outline-none focus:ring-1 focus:ring-cyan-500/40';
const monoInput = `${inputClass} font-mono text-[0.8125rem]`;
const panelClass = 'rounded-xl border border-white/10 bg-[#111622] p-4 shadow-sm sm:p-5';

const CAPABILITIES = [
  {
    key: 'mcp' as const,
    label: 'MCP',
    description: 'Expone herramientas locales vía Model Context Protocol.',
  },
  {
    key: 'glyphPush' as const,
    label: 'Glyph push',
    description: 'Permite texto dinámico y glyphs en el OLED.',
  },
  {
    key: 'aec' as const,
    label: 'AEC',
    description: 'Cancelación de eco procesada en el servidor de voz.',
  },
];

export function StudioApp() {
  const displayRef = useRef(createBarloPreviewDisplay());
  const [preset, setPreset] = useState<BarloPresetV1>(createDefaultPreset);
  const [activeEmotion, setActiveEmotion] = useState('neutral');
  const [sampleText, setSampleText] = useState('Hola Barlo');
  const [exportStatus, setExportStatus] = useState<{
    tone: 'idle' | 'ok' | 'error';
    message: string;
  }>({ tone: 'idle', message: 'Validá y descargá el preset JSON.' });
  const [draftNote, setDraftNote] = useState<string | null>(null);
  const [previewTick, setPreviewTick] = useState(0);
  const importRef = useRef<HTMLInputElement>(null);

  const refreshPreview = useCallback(
    (emotion: string) => {
      const display = displayRef.current;
      display.setEmotion(emotion);
      setPreviewTick((n) => n + 1);
    },
    []
  );

  useEffect(() => {
    const draft = loadDraft();
    if (draft) {
      setPreset(draft);
      setDraftNote('Borrador restaurado desde este navegador.');
    }
    refreshPreview('neutral');
  }, [refreshPreview]);

  useEffect(() => {
    const id = window.setTimeout(() => {
      saveDraft(preset);
    }, 400);
    return () => window.clearTimeout(id);
  }, [preset]);

  useEffect(() => {
    refreshPreview(activeEmotion);
  }, [activeEmotion, refreshPreview]);

  const renderLog = useMemo(() => {
    return displayRef.current.getRenderLog().slice(-12).reverse();
  }, [previewTick, activeEmotion]);

  const updatePreset = (patch: (p: BarloPresetV1) => void) => {
    setPreset((prev) => {
      const next = clonePreset(prev);
      patch(next);
      return next;
    });
  };

  const handleExport = () => {
    const payload = clonePreset(preset);
    const result = validatePresetForExport(payload);
    if (!result.ok) {
      setExportStatus({ tone: 'error', message: result.message });
      return;
    }
    setExportStatus({ tone: 'ok', message: 'Preset válido. Descargando…' });
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = presetDownloadFilename(payload.profile.name);
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportFile = async (file: File) => {
    const text = await file.text();
    const parsed = parseImportedPresetJson(text);
    if (!parsed.ok) {
      setExportStatus({ tone: 'error', message: parsed.message });
      return;
    }
    setPreset(parsed.preset);
    setActiveEmotion('neutral');
    setExportStatus({ tone: 'ok', message: 'Preset importado y validado.' });
    setDraftNote(`Importado: ${file.name}`);
  };

  return (
    <div className="min-h-screen bg-[#0b0e14]">
      <header className="w-full border-b border-white/10 bg-[#111622]">
        <div className="mx-auto flex max-w-7xl flex-col gap-1 px-4 py-4 sm:px-6 sm:py-5">
          <h1 className="text-xl font-semibold tracking-tight text-white sm:text-2xl">Barlo Studio</h1>
          <p className="max-w-2xl text-sm text-zinc-400">
            Configuración para <span className="font-mono text-zinc-300">XIAO ESP32-S3 Plus</span> · OLED{' '}
            <span className="font-mono text-zinc-300">128×64</span> (
            <span className="font-mono text-zinc-300">SH1106</span>)
          </p>
        </div>
      </header>

      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-6 px-4 py-6 sm:px-6 lg:grid-cols-12">
        <div className="flex flex-col gap-5 lg:col-span-7 xl:col-span-8">
          <section className={panelClass}>
            <h2 className="mb-4 text-sm font-semibold uppercase tracking-wide text-zinc-400">Perfil</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="flex flex-col gap-1.5 text-sm text-zinc-300">
                Nombre
                <input
                  className={inputClass}
                  value={preset.profile.name}
                  onChange={(e) => updatePreset((p) => { p.profile.name = e.target.value; })}
                />
              </label>
              <label className="flex flex-col gap-1.5 text-sm text-zinc-300">
                Locale
                <input
                  className={monoInput}
                  value={preset.profile.locale}
                  onChange={(e) => updatePreset((p) => { p.profile.locale = e.target.value; })}
                />
              </label>
              <label className="flex flex-col gap-1.5 text-sm text-zinc-300 sm:col-span-2">
                Hardware profile ID
                <input
                  className={monoInput}
                  value={preset.profile.hardwareProfileId}
                  onChange={(e) => updatePreset((p) => { p.profile.hardwareProfileId = e.target.value; })}
                />
              </label>
            </div>
          </section>

          <section className={panelClass}>
            <h2 className="mb-4 text-sm font-semibold uppercase tracking-wide text-zinc-400">Conexiones</h2>
            <div className="grid gap-4">
              <label className="flex flex-col gap-1.5 text-sm text-zinc-300">
                Transporte
                <input className={monoInput} readOnly value={preset.connections.transportPreference} />
              </label>
              <label className="flex flex-col gap-1.5 text-sm text-zinc-300">
                WebSocket URL
                <input
                  className={`${monoInput} break-all`}
                  type="url"
                  value={preset.connections.websocket.url}
                  onChange={(e) =>
                    updatePreset((p) => {
                      p.connections.websocket.url = e.target.value;
                    })
                  }
                />
              </label>
              <label className="flex flex-col gap-1.5 text-sm text-zinc-300">
                Token
                <input
                  className={monoInput}
                  type="password"
                  autoComplete="off"
                  value={preset.connections.websocket.token}
                  onChange={(e) =>
                    updatePreset((p) => {
                      p.connections.websocket.token = e.target.value;
                    })
                  }
                />
              </label>
              <label className="flex flex-col gap-1.5 text-sm text-zinc-300">
                Protocol version
                <input className={monoInput} readOnly value={String(preset.connections.websocket.version)} />
              </label>
            </div>
          </section>

          <section className={panelClass}>
            <h2 className="mb-4 text-sm font-semibold uppercase tracking-wide text-zinc-400">Capacidades</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {CAPABILITIES.map((cap) => {
                const checked = preset.capabilities[cap.key];
                return (
                  <button
                    key={cap.key}
                    type="button"
                    role="switch"
                    aria-checked={checked}
                    onClick={() =>
                      updatePreset((p) => {
                        p.capabilities[cap.key] = !p.capabilities[cap.key];
                      })
                    }
                    className={`flex min-h-[4.5rem] flex-col rounded-lg border px-3 py-3 text-left transition ${
                      checked
                        ? 'border-cyan-500/40 bg-cyan-500/10'
                        : 'border-white/10 bg-[#0d121c] hover:border-white/20'
                    }`}
                  >
                    <span className="flex items-center justify-between gap-2">
                      <span className="font-medium text-zinc-100">{cap.label}</span>
                      <span
                        className={`relative h-6 w-11 shrink-0 rounded-full transition ${
                          checked ? 'bg-cyan-500' : 'bg-zinc-700'
                        }`}
                      >
                        <span
                          className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition ${
                            checked ? 'left-5' : 'left-0.5'
                          }`}
                        />
                      </span>
                    </span>
                    <span className="mt-1 text-xs leading-snug text-zinc-400">{cap.description}</span>
                  </button>
                );
              })}
            </div>
          </section>

          <section className={panelClass}>
            <h2 className="mb-4 text-sm font-semibold uppercase tracking-wide text-zinc-400">Emociones</h2>
            <div className="flex flex-col gap-3">
              {Object.entries(preset.display.emotions).map(([key, entry]) => {
                const selected = activeEmotion === key;
                return (
                  <div
                    key={key}
                    className={`grid gap-3 rounded-lg border p-3 sm:grid-cols-[minmax(5rem,6rem)_1fr_1fr_auto] sm:items-end ${
                      selected ? 'border-cyan-500/50 bg-cyan-500/5 ring-1 ring-cyan-500/30' : 'border-white/10 bg-[#0d121c]'
                    }`}
                  >
                    <span className="font-mono text-sm text-cyan-300/90">{key}</span>
                    <label className="flex flex-col gap-1 text-xs text-zinc-400">
                      etiqueta
                      <input
                        className={inputClass}
                        value={entry.label}
                        onChange={(e) =>
                          updatePreset((p) => {
                            p.display.emotions[key].label = e.target.value;
                          })
                        }
                      />
                    </label>
                    <label className="flex flex-col gap-1 text-xs text-zinc-400">
                      assetKey
                      <input
                        className={monoInput}
                        value={entry.assetKey}
                        onChange={(e) =>
                          updatePreset((p) => {
                            p.display.emotions[key].assetKey = e.target.value;
                          })
                        }
                      />
                    </label>
                    <button
                      type="button"
                      className={`min-h-11 rounded-lg px-4 text-sm font-medium transition ${
                        selected
                          ? 'bg-cyan-500 text-[#0b0e14]'
                          : 'border border-white/15 bg-[#111622] text-zinc-200 hover:border-white/25'
                      }`}
                      onClick={() => setActiveEmotion(key)}
                    >
                      Preview
                    </button>
                  </div>
                );
              })}
            </div>
          </section>
        </div>

        <aside className="flex flex-col gap-5 lg:col-span-5 lg:sticky lg:top-6 lg:self-start xl:col-span-4">
          <section className={panelClass}>
            <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-zinc-400">
              Preview <span className="font-mono normal-case text-zinc-500">128×64</span>
            </h2>
            <p className="mb-3 text-sm text-zinc-300">
              Emoción: <strong className="font-mono text-cyan-300">{activeEmotion}</strong>
            </p>
            <div
              className="mb-4 flex aspect-[2/1] w-full max-w-md items-center justify-center rounded-lg border-2 border-zinc-700 bg-black font-mono text-sm text-zinc-100 image-rendering-pixelated"
              aria-hidden
            >
              [{activeEmotion}]
            </div>
            <label className="mb-3 flex flex-col gap-1.5 text-sm text-zinc-300">
              Texto de prueba
              <input
                className={inputClass}
                value={sampleText}
                maxLength={48}
                onChange={(e) => setSampleText(e.target.value)}
              />
            </label>
            <button
              type="button"
              className="mb-4 min-h-11 w-full rounded-lg border border-white/15 bg-[#0d121c] text-sm font-medium text-zinc-100 hover:border-white/25"
              onClick={() => {
                const text = sampleText.trim();
                if (text) {
                  displayRef.current.drawText(text);
                  setPreviewTick((n) => n + 1);
                }
              }}
            >
              Mostrar texto en preview
            </button>
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-zinc-500">Render log</h3>
            <ol className="max-h-40 space-y-1 overflow-y-auto font-mono text-xs text-zinc-400">
              {renderLog.map((entry, i) => (
                <li key={`${entry.timestamp}-${i}`}>
                  <span className="text-cyan-600/80">{entry.type}</span> {entry.payload || '—'}
                </li>
              ))}
            </ol>
          </section>

          <section className={panelClass}>
            <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-zinc-400">Exportar</h2>
            <p
              className={`mb-4 text-sm ${
                exportStatus.tone === 'error'
                  ? 'text-red-400'
                  : exportStatus.tone === 'ok'
                    ? 'text-emerald-400'
                    : 'text-zinc-400'
              }`}
            >
              {exportStatus.message}
            </p>
            {draftNote && <p className="mb-3 text-xs text-zinc-500">{draftNote}</p>}
            <p className="mb-4 text-xs text-zinc-500">
              El borrador se guarda solo en este navegador (incluido el token si lo ingresás).
            </p>
            <div className="flex flex-col gap-3">
              <button
                type="button"
                onClick={handleExport}
                className="min-h-11 rounded-lg bg-cyan-500 px-4 text-sm font-semibold text-[#0b0e14] hover:bg-cyan-400"
              >
                Descargar preset
              </button>
              <button
                type="button"
                onClick={() => importRef.current?.click()}
                className="min-h-11 rounded-lg border border-white/15 bg-[#0d121c] text-sm font-medium text-zinc-100 hover:border-white/25"
              >
                Importar preset JSON
              </button>
              <input
                ref={importRef}
                type="file"
                accept="application/json,.json"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    void handleImportFile(file);
                  }
                  e.target.value = '';
                }}
              />
              <button
                type="button"
                onClick={() => {
                  clearDraft();
                  setPreset(createDefaultPreset());
                  setActiveEmotion('neutral');
                  setDraftNote('Borrador local borrado.');
                }}
                className="min-h-11 text-sm text-zinc-500 underline-offset-2 hover:text-zinc-300 hover:underline"
              >
                Restaurar valores por defecto
              </button>
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}