'use client';

import Image from 'next/image';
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
import { lastTextFromRenderLog, OLED_FACE_EMOTIONS } from '../lib/oled-render';
import { OledPreviewCanvas } from './oled-preview-canvas';

const CAPABILITIES = [
  {
    key: 'mcp' as const,
    label: 'MCP',
    description: 'Expone herramientas locales vía Model Context Protocol.',
  },
  {
    key: 'glyphPush' as const,
    label: 'Glyph push',
    description: 'Texto dinámico y glyphs en pantalla.',
  },
  {
    key: 'aec' as const,
    label: 'AEC',
    description: 'Cancelación de eco procesada en el servidor de voz.',
  },
];

function SectionHeader({ title, lead }: { title: string; lead?: string }) {
  return (
    <div className="mb-5">
      <h2 className="studio-section-title">{title}</h2>
      {lead ? <p className="studio-section-lead">{lead}</p> : null}
    </div>
  );
}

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

  const refreshPreview = useCallback((emotion: string) => {
    displayRef.current.setEmotion(emotion);
    setPreviewTick((n) => n + 1);
  }, []);

  useEffect(() => {
    const draft = loadDraft();
    if (draft) {
      setPreset(draft);
      setDraftNote('Borrador restaurado desde este navegador.');
    }
    refreshPreview('neutral');
  }, [refreshPreview]);

  useEffect(() => {
    const id = window.setTimeout(() => saveDraft(preset), 400);
    return () => window.clearTimeout(id);
  }, [preset]);

  useEffect(() => {
    refreshPreview(activeEmotion);
  }, [activeEmotion, refreshPreview]);

  const renderLogForward = useMemo(() => {
    return displayRef.current.getRenderLog();
  }, [previewTick, activeEmotion]);

  const renderLog = useMemo(() => {
    return [...renderLogForward].slice(-12).reverse();
  }, [renderLogForward]);

  const oledMessage = useMemo(() => lastTextFromRenderLog(renderLogForward), [renderLogForward]);

  const updatePreset = (patch: (p: BarloPresetV1) => void) => {
    setPreset((prev) => {
      const next = clonePreset(prev);
      patch(next);
      return next;
    });
  };

  const readFormIntoPreset = (): BarloPresetV1 => clonePreset(preset);

  const handleExport = () => {
    const payload = readFormIntoPreset();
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
    const parsed = parseImportedPresetJson(await file.text());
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
    <div className="min-h-screen">
      <header className="relative border-b border-white/[0.06]">
        <div
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-indigo-500/[0.14] via-indigo-500/[0.04] to-transparent"
          aria-hidden
        />
        <div className="relative mx-auto flex max-w-7xl flex-col items-center gap-10 px-4 py-12 sm:px-6 sm:py-14 lg:flex-row lg:items-center lg:justify-between lg:gap-12">
          <div className="w-full flex-1 text-center lg:text-left">
            <h1 className="font-brand text-4xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-6xl lg:leading-[1.05]">
              Barlo Studio
            </h1>
            <p className="mt-3 font-brand text-lg font-semibold text-indigo-300 sm:text-xl">
              Configurá tu bot en un solo lugar
            </p>
            <p className="mx-auto mt-4 max-w-lg font-sans text-base leading-relaxed text-zinc-400 lg:mx-0">
              Personalidad, conexiones, capacidades y expresiones. Exportá un preset JSON listo para
              flashear o sincronizar después.
            </p>
          </div>
          <div className="relative shrink-0">
            <div
              className="pointer-events-none absolute -inset-6 rounded-full bg-indigo-500/20 blur-2xl"
              aria-hidden
            />
            <Image
              src="/barlo-hero.svg"
              alt=""
              width={280}
              height={245}
              priority
              className="relative h-auto w-56 sm:w-64 lg:w-72 drop-shadow-[0_12px_40px_rgba(99,102,241,0.35)]"
            />
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-6 px-4 py-8 sm:px-6 lg:grid-cols-12 lg:gap-8 lg:py-10">
        <div className="flex flex-col gap-6 lg:col-span-7 xl:col-span-8">
          <section className="studio-panel">
            <SectionHeader title="Perfil" lead="Nombre visible y idioma regional." />
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="studio-label flex flex-col gap-1.5">
                Nombre
                <input
                  className="studio-input"
                  value={preset.profile.name}
                  onChange={(e) => updatePreset((p) => { p.profile.name = e.target.value; })}
                />
              </label>
              <label className="flex flex-col gap-1.5 text-sm text-zinc-300">
                Locale
                <input
                  className="studio-input-mono"
                  value={preset.profile.locale}
                  onChange={(e) => updatePreset((p) => { p.profile.locale = e.target.value; })}
                />
              </label>
            </div>
            <details className="mt-4 rounded-xl border border-white/[0.06] bg-black/20 px-3 py-2 text-sm text-zinc-400">
              <summary className="cursor-pointer select-none py-1.5 text-zinc-300">Avanzado</summary>
              <label className="mt-2 flex flex-col gap-1.5">
                Referencia de placa en preset
                <input
                  className="studio-input-mono"
                  value={preset.profile.hardwareProfileId}
                  onChange={(e) => updatePreset((p) => { p.profile.hardwareProfileId = e.target.value; })}
                />
              </label>
            </details>
          </section>

          <section className="studio-panel">
            <SectionHeader title="Conexiones" lead="Servidor de voz por WebSocket." />
            <div className="grid gap-4">
              <label className="flex flex-col gap-1.5 text-sm text-zinc-300">
                Transporte
                <input className="studio-input-mono" readOnly value={preset.connections.transportPreference} />
              </label>
              <label className="flex flex-col gap-1.5 text-sm text-zinc-300">
                WebSocket URL
                <input
                  className={`${'studio-input-mono'} break-all`}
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
                  className="studio-input-mono"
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
                <input className="studio-input-mono" readOnly value={String(preset.connections.websocket.version)} />
              </label>
            </div>
          </section>

          <section className="studio-panel">
            <SectionHeader title="Capacidades" lead="Funciones que declara el dispositivo al servidor." />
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
                    className={`flex min-h-[5rem] flex-col rounded-2xl border px-4 py-3.5 text-left transition ${
                      checked
                        ? 'border-indigo-400/40 bg-indigo-500/10 shadow-[inset_0_0_0_1px_rgba(129,140,248,0.15)]'
                        : 'border-white/[0.08] bg-black/20 hover:border-white/15'
                    }`}
                  >
                    <span className="flex items-center justify-between gap-2">
                      <span className="font-medium text-zinc-100">{cap.label}</span>
                      <span
                        className={`relative h-6 w-11 shrink-0 rounded-full transition ${
                          checked ? 'bg-indigo-500 shadow-md shadow-indigo-500/40' : 'bg-zinc-700'
                        }`}
                      >
                        <span
                          className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow-sm transition ${
                            checked ? 'left-5' : 'left-0.5'
                          }`}
                        />
                      </span>
                    </span>
                    <span className="mt-1.5 text-xs leading-snug text-zinc-500">{cap.description}</span>
                  </button>
                );
              })}
            </div>
          </section>

          <section className="studio-panel">
            <SectionHeader title="Emociones" lead="Etiquetas y assetKey por estado; Preview en el panel OLED." />
            <p className="-mt-2 mb-4 font-sans text-[0.85rem] leading-relaxed text-zinc-500">
              Cada <span className="font-mono text-zinc-400">assetKey</span> apunta al id de un sprite en el
              paquete de assets del firmware (p. ej. xiaozhi-assets). Podés usar otras claves si empaquetás
              tus propias imágenes con ese nombre; el Studio guarda la referencia en el JSON — no sube archivos
              aún. El preview OLED usa caras genéricas para probar estados.
            </p>
            <div className="flex flex-col gap-3">
              {Object.entries(preset.display.emotions).map(([key, entry]) => {
                const selected = activeEmotion === key;
                return (
                  <div
                    key={key}
                    className={`grid gap-3 rounded-2xl border p-3.5 sm:grid-cols-[minmax(5rem,6rem)_1fr_1fr_auto] sm:items-end ${
                      selected
                        ? 'border-indigo-400/45 bg-indigo-500/[0.08] shadow-[0_0_24px_rgba(99,102,241,0.12)]'
                        : 'border-white/[0.08] bg-black/20'
                    }`}
                  >
                    <span className="font-mono text-sm text-indigo-300">{key}</span>
                    <label className="flex flex-col gap-1 text-xs text-zinc-500">
                      etiqueta
                      <input
                        className="studio-input"
                        value={entry.label}
                        onChange={(e) =>
                          updatePreset((p) => {
                            p.display.emotions[key].label = e.target.value;
                          })
                        }
                      />
                    </label>
                    <label className="flex flex-col gap-1 text-xs text-zinc-500">
                      assetKey
                      <input
                        className="studio-input-mono"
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
                      className={`min-h-11 rounded-full px-4 text-sm font-medium transition ${
                        selected
                          ? 'studio-btn-primary !min-h-11 !py-0'
                          : 'studio-btn-secondary !min-h-11 !py-0'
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

        <aside className="flex flex-col gap-6 lg:col-span-5 lg:sticky lg:top-8 lg:self-start xl:col-span-4">
          <section className="studio-panel ring-1 ring-indigo-500/10">
            <SectionHeader
              title="Pantalla OLED"
              lead="Vista aproximada 128×64: ojos según emoción y barra con el último mensaje."
            />
            <p className="mb-3 text-sm text-zinc-400">
              Emoción:{' '}
              <span className="font-mono text-indigo-300">{preset.display.emotions[activeEmotion]?.label ?? activeEmotion}</span>
              <span className="text-zinc-600"> · </span>
              <span className="font-mono text-zinc-500">{activeEmotion}</span>
            </p>
            <OledPreviewCanvas emotion={activeEmotion} message={oledMessage} />
            <div className="mt-3 flex flex-wrap gap-1.5">
              {OLED_FACE_EMOTIONS.map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setActiveEmotion(key)}
                  className={`rounded-full px-2.5 py-1 text-xs font-mono transition ${
                    activeEmotion === key
                      ? 'bg-indigo-500 text-white'
                      : 'border border-white/10 bg-black/30 text-zinc-400 hover:border-indigo-400/30'
                  }`}
                >
                  {key}
                </button>
              ))}
            </div>
            <label className="mb-3 flex flex-col gap-1.5 text-sm text-zinc-300">
              Texto de prueba
              <input
                className="studio-input"
                value={sampleText}
                maxLength={48}
                onChange={(e) => setSampleText(e.target.value)}
              />
            </label>
            <button
              type="button"
              className="studio-btn-secondary mb-5 w-full"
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
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-zinc-500">Render log</h3>
            <ol className="max-h-40 space-y-1.5 overflow-y-auto font-mono text-xs text-zinc-500">
              {renderLog.map((entry, i) => (
                <li key={`${entry.timestamp}-${i}`}>
                  <span className="text-indigo-400/90">{entry.type}</span> {entry.payload || '—'}
                </li>
              ))}
            </ol>
          </section>

          <section className="studio-panel">
            <SectionHeader title="Exportar" lead="Validá contra el schema y descargá el JSON del preset." />
            <p
              className={`mb-4 rounded-xl border px-3 py-2.5 text-sm ${
                exportStatus.tone === 'error'
                  ? 'border-red-500/30 bg-red-500/10 text-red-300'
                  : exportStatus.tone === 'ok'
                    ? 'border-indigo-400/30 bg-indigo-500/10 text-indigo-200'
                    : 'border-white/[0.06] bg-black/20 text-zinc-400'
              }`}
            >
              {exportStatus.message}
            </p>
            {draftNote && <p className="mb-3 text-xs text-zinc-500">{draftNote}</p>}
            <p className="mb-4 text-xs leading-relaxed text-zinc-500">
              El borrador se guarda solo en este navegador (incluido el token si lo ingresás).
            </p>
            <div className="flex flex-col gap-3">
              <button type="button" onClick={handleExport} className="studio-btn-primary w-full">
                Descargar preset
              </button>
              <button type="button" onClick={() => importRef.current?.click()} className="studio-btn-secondary w-full">
                Importar preset JSON
              </button>
              <input
                ref={importRef}
                type="file"
                accept="application/json,.json"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) void handleImportFile(file);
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
                className="min-h-11 text-sm text-zinc-500 underline-offset-2 hover:text-indigo-300 hover:underline"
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