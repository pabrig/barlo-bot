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
import { lastTextFromRenderLog, type OledActivityMode } from '../lib/oled-render';
import { buildVoiceTurnPhases, runVoiceTurnSimulation } from '../lib/voice-turn-simulator';
import {
  BarloWsPreviewSession,
  type WsPreviewSnapshot,
  initialWsPreviewSnapshot,
} from '../lib/ws-preview-bridge';
import { OledDeviceFrame } from './oled-device-frame';
import { OledPreviewCanvas } from './oled-preview-canvas';
import { GatewayIntegrationsPanel } from './gateway-integrations-panel';
import { WidgetViewsPanel } from './widget-views-panel';

type StudioTab = 'config' | 'vistas';

const STUDIO_ASSET_BASE = process.env.NEXT_PUBLIC_STUDIO_BASE_PATH ?? '';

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
  const [previewActivity, setPreviewActivity] = useState<OledActivityMode>('idle');
  const [simEmotionOverride, setSimEmotionOverride] = useState<string | null>(null);
  const [simMessageOverride, setSimMessageOverride] = useState<string | null>(null);
  const [simRunning, setSimRunning] = useState(false);
  const simAbortRef = useRef<AbortController | null>(null);
  const wsSessionRef = useRef<BarloWsPreviewSession | null>(null);
  const [wsPreview, setWsPreview] = useState<WsPreviewSnapshot>(initialWsPreviewSnapshot);
  const [studioTab, setStudioTab] = useState<StudioTab>('config');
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

  const wsDrivesPreview = wsPreview.connected;

  const oledMessage = useMemo(() => {
    if (wsDrivesPreview) {
      return wsPreview.message;
    }
    if (simMessageOverride !== null) {
      return simMessageOverride;
    }
    return lastTextFromRenderLog(renderLogForward);
  }, [renderLogForward, simMessageOverride, wsDrivesPreview, wsPreview.message]);

  const oledEmotion = wsDrivesPreview
    ? wsPreview.emotion
    : simEmotionOverride ?? activeEmotion;

  const previewActivityLive = wsDrivesPreview ? wsPreview.activity : previewActivity;

  const activeAssetKey =
    preset.display.emotions[oledEmotion]?.assetKey ??
    preset.display.emotions[activeEmotion]?.assetKey ??
    'emo_neutral';

  useEffect(() => {
    const session = new BarloWsPreviewSession(setWsPreview);
    wsSessionRef.current = session;
    return () => session.disconnect();
  }, []);

  useEffect(() => {
    return () => simAbortRef.current?.abort();
  }, []);

  const resetSimulationUi = useCallback(() => {
    setPreviewActivity('idle');
    setSimEmotionOverride(null);
    setSimMessageOverride(null);
    setSimRunning(false);
  }, []);

  const applyActivity = useCallback((mode: OledActivityMode) => {
    simAbortRef.current?.abort();
    simAbortRef.current = null;
    setSimRunning(false);
    setSimEmotionOverride(null);
    setSimMessageOverride(null);
    setPreviewActivity(mode);
    if (mode === 'thinking') {
      setSimMessageOverride('');
    }
  }, []);

  const runVoiceTurn = useCallback(async () => {
    simAbortRef.current?.abort();
    const controller = new AbortController();
    simAbortRef.current = controller;
    setSimRunning(true);
    const phases = buildVoiceTurnPhases(sampleText);
    try {
      await runVoiceTurnSimulation(
        phases,
        (phase) => {
          setPreviewActivity(phase.activity);
          setSimEmotionOverride(phase.emotion);
          setSimMessageOverride(phase.message);
          displayRef.current.setEmotion(phase.emotion);
          if (phase.message.trim()) {
            displayRef.current.drawText(phase.message);
          }
          setPreviewTick((n) => n + 1);
        },
        controller.signal
      );
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return;
      }
      throw err;
    } finally {
      if (simAbortRef.current === controller) {
        simAbortRef.current = null;
        setSimRunning(false);
      }
    }
  }, [sampleText]);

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
    <div className="studio-shell">
      <div className="studio-hud-bar" aria-hidden>
        <span>VISOR // BARLO INTERFACE</span>
        <span className="studio-hud-ok">SYS BARLO · LOCAL CONFIG</span>
        <span>MODE: TERMINAL</span>
      </div>
      <header className="studio-header">
        <div className="studio-header-frame">
          <div className="flex flex-col items-center gap-8 lg:flex-row lg:items-start lg:justify-between">
            <div className="w-full flex-1 text-center lg:text-left">
              <p className="studio-logo-tag">OCP-STYLE CONFIG / PRESET EXPORT</p>
              <p className="studio-prompt-line">
                &gt; INIT BARLO_STUDIO<span className="studio-cursor" aria-hidden />
              </p>
              <h1 className="studio-logo-main mt-2">
                BARLO<span className="studio-logo-sub">.STUDIO</span>
              </h1>
              <p className="studio-tagline">Neural preset · websocket · OLED map</p>
              <p className="studio-lead mx-auto lg:mx-0">
                Terminal de configuración: perfil, conexiones, capacidades y emociones. Salida:
                JSON validado para flash o sync.
              </p>
            </div>
            <div className="studio-hero-scan shrink-0">
              <p className="mb-2 font-mono text-[10px] uppercase tracking-widest text-visor-dim">
                OPTIC · PREVIEW
              </p>
              <Image
                src={`${STUDIO_ASSET_BASE}/barlo-hero.svg`}
                alt=""
                width={280}
                height={245}
                priority
                className="studio-hero-img h-auto w-52 sm:w-60"
              />
              <p className="mt-2 font-mono text-[10px] text-visor-dim">SUBJECT: BARLO_UNIT · OK</p>
            </div>
          </div>
        </div>
      </header>

      <nav className="studio-nav" aria-label="Secciones Studio">
        <div className="mx-auto flex max-w-7xl gap-2 px-4 py-3 sm:px-6">
          <button
            type="button"
            onClick={() => setStudioTab('config')}
            className={`studio-tab ${studioTab === 'config' ? 'studio-tab--active' : ''}`}
          >
            Configuración
          </button>
          <button
            type="button"
            onClick={() => setStudioTab('vistas')}
            className={`studio-tab ${studioTab === 'vistas' ? 'studio-tab--active' : ''}`}
          >
            Vistas funcionales
          </button>
        </div>
      </nav>

      {studioTab === 'vistas' ? (
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:py-10">
          <WidgetViewsPanel />
        </div>
      ) : (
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
              <label className="studio-label flex flex-col gap-1.5">
                Locale
                <input
                  className="studio-input-mono"
                  value={preset.profile.locale}
                  onChange={(e) => updatePreset((p) => { p.profile.locale = e.target.value; })}
                />
              </label>
            </div>
            <details className="studio-details mt-4">
              <summary className="cursor-pointer select-none py-1.5 text-visor-phosphor">Avanzado</summary>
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
              <label className="studio-label flex flex-col gap-1.5">
                Transporte
                <input className="studio-input-mono" readOnly value={preset.connections.transportPreference} />
              </label>
              <label className="studio-label flex flex-col gap-1.5">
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
              <label className="studio-label flex flex-col gap-1.5">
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
              <label className="studio-label flex flex-col gap-1.5">
                Protocol version
                <input className="studio-input-mono" readOnly value={String(preset.connections.websocket.version)} />
              </label>
            </div>
            <div className="studio-inset mt-4 flex flex-col gap-2">
              <p className="text-xs leading-relaxed studio-muted">
                Cableado al spike: <span className="studio-hint">npm run ws:spike</span> y URL{' '}
                <span className="studio-hint">ws://127.0.0.1:8765/</span>. El token viaja en query
                (navegador).
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  className="studio-btn-primary !min-h-11"
                  disabled={wsPreview.connected}
                  onClick={() => {
                    simAbortRef.current?.abort();
                    resetSimulationUi();
                    wsSessionRef.current?.connect(
                      preset.connections.websocket.url,
                      preset.connections.websocket.token
                    );
                  }}
                >
                  Conectar live preview
                </button>
                <button
                  type="button"
                  className="studio-btn-secondary !min-h-11"
                  disabled={!wsPreview.connected}
                  onClick={() => wsSessionRef.current?.disconnect()}
                >
                  Desconectar
                </button>
                <button
                  type="button"
                  className="studio-btn-secondary !min-h-11"
                  disabled={!wsPreview.connected}
                  onClick={() => wsSessionRef.current?.sendListenStart(sampleText)}
                >
                  Enviar listen
                </button>
              </div>
              <p className="font-mono text-xs studio-muted">
                {wsPreview.connected ? (
                  <span className="studio-live">[LINK]</span>
                ) : (
                  '○ offline'
                )}
                {wsPreview.sessionId ? ` · session ${wsPreview.sessionId.slice(0, 8)}…` : ''}
                {wsPreview.lastEvent ? ` · ${wsPreview.lastEvent}` : ''}
                {wsPreview.error ? ` · ${wsPreview.error}` : ''}
              </p>
            </div>
          </section>

          <GatewayIntegrationsPanel />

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
                    className={`studio-selectable flex min-h-[5rem] flex-col px-4 py-3.5 text-left ${
                      checked ? 'studio-selectable--active' : ''
                    }`}
                  >
                    <span className="flex items-center justify-between gap-2">
                      <span className="font-medium uppercase tracking-wide text-visor-phosphor">{cap.label}</span>
                      <span
                        className={`studio-toggle-track ${checked ? 'studio-toggle-track--on' : ''}`}
                        aria-hidden
                      >
                        <span className="studio-toggle-label">{checked ? 'ON' : 'OFF'}</span>
                      </span>
                    </span>
                    <span className="mt-1.5 text-xs leading-snug studio-muted">{cap.description}</span>
                  </button>
                );
              })}
            </div>
          </section>

          <section className="studio-panel">
            <SectionHeader
              title="Emociones"
              lead="Mapeá cada estado a un sprite del firmware (ojos en OLED). La vista del dispositivo está a la derecha."
            />
            <p className="-mt-2 mb-4 text-sm leading-relaxed studio-muted">
              <span className="studio-hint">assetKey</span> es el id en el paquete de assets (xiaozhi u
              otro). El Studio solo guarda la referencia; el preview local dibuja ojos y cejas genéricos, sin boca.
            </p>
            <div className="flex flex-col gap-2">
              {Object.entries(preset.display.emotions).map(([key, entry]) => {
                const selected = activeEmotion === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => {
                      simAbortRef.current?.abort();
                      setSimEmotionOverride(null);
                      setSimMessageOverride(null);
                      setPreviewActivity('idle');
                      setActiveEmotion(key);
                    }}
                    className={`studio-selectable grid w-full gap-3 p-3.5 text-left sm:grid-cols-[5.5rem_1fr_1fr] sm:items-end ${
                      selected ? 'studio-selectable--active' : ''
                    }`}
                  >
                    <span className="font-mono text-sm studio-key">{key}</span>
                    <label
                      className="flex flex-col gap-1 text-xs studio-muted"
                      onClick={(e) => e.stopPropagation()}
                    >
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
                    <label
                      className="flex flex-col gap-1 text-xs studio-muted"
                      onClick={(e) => e.stopPropagation()}
                    >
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
                  </button>
                );
              })}
            </div>
          </section>
        </div>

        <aside className="flex flex-col gap-6 lg:col-span-5 lg:sticky lg:top-8 lg:self-start xl:col-span-4">
          <section className="studio-panel studio-panel--accent">
            <SectionHeader
              title="Dispositivo"
              lead="Preview 128×64 fiel al SH1106: contenido arriba, una línea de pie en blanco (~8px). Ver oled-hardware.md."
            />
            <OledDeviceFrame
              caption={`${preset.display.emotions[oledEmotion]?.label ?? oledEmotion}${wsDrivesPreview ? ' · live' : ''}`}
              subtitle={previewActivityLive}
            >
              <OledPreviewCanvas
                emotion={oledEmotion}
                message={oledMessage}
                activity={previewActivityLive}
                assetKey={activeAssetKey}
              />
            </OledDeviceFrame>
            <p className="mt-4 mb-3 text-xs leading-relaxed studio-muted">
              PNG opcionales en{' '}
              <span className="studio-hint">public/oled-sprites/</span> — ver{' '}
              <span className="studio-hint">apps/studio/docs/oled-sprites.md</span>.
            </p>
            <label className="studio-label mb-3 flex flex-col gap-1.5">
              Texto de prueba
              <input
                className="studio-input"
                value={sampleText}
                maxLength={48}
                onChange={(e) => setSampleText(e.target.value)}
              />
            </label>
            <div className="mb-3 grid grid-cols-2 gap-2">
              <button
                type="button"
                className="studio-btn-secondary !min-h-11"
                disabled={simRunning}
                onClick={() => applyActivity('listening')}
              >
                Escuchando
              </button>
              <button
                type="button"
                className="studio-btn-secondary !min-h-11"
                disabled={simRunning}
                onClick={() => applyActivity('thinking')}
              >
                Pensando…
              </button>
            </div>
            <button
              type="button"
              className={`studio-btn-primary mb-2 w-full ${simRunning ? 'opacity-80' : ''}`}
              disabled={simRunning}
              onClick={() => void runVoiceTurn()}
            >
              {simRunning ? 'Simulando turno…' : 'Simular turno de voz'}
            </button>
            <button
              type="button"
              className="studio-btn-secondary mb-3 w-full"
              disabled={!simRunning && previewActivity === 'idle' && simEmotionOverride === null}
              onClick={() => {
                simAbortRef.current?.abort();
                resetSimulationUi();
                refreshPreview(activeEmotion);
              }}
            >
              Detener / volver a idle
            </button>
            <button
              type="button"
              className="studio-btn-secondary mb-5 w-full"
              onClick={() => {
                const text = sampleText.trim();
                if (text) {
                  applyActivity('speaking');
                  setSimEmotionOverride(activeEmotion);
                  setSimMessageOverride(text);
                  displayRef.current.drawText(text);
                  displayRef.current.setEmotion(activeEmotion);
                  setPreviewTick((n) => n + 1);
                }
              }}
            >
              Mostrar texto en preview
            </button>
            <h3 className="mb-2 font-mono text-xs uppercase tracking-widest studio-muted">Render log</h3>
            <ol className="max-h-40 space-y-1.5 overflow-y-auto font-mono text-xs studio-muted">
              {renderLog.map((entry, i) => (
                <li key={`${entry.timestamp}-${i}`}>
                  <span className="studio-log-type">{entry.type}</span> {entry.payload || '—'}
                </li>
              ))}
            </ol>
          </section>

          <section className="studio-panel">
            <SectionHeader title="Exportar" lead="Validá contra el schema y descargá el JSON del preset." />
            <p
              className={`studio-status mb-4 ${
                exportStatus.tone === 'error'
                  ? 'studio-status--error'
                  : exportStatus.tone === 'ok'
                    ? 'studio-status--ok'
                    : 'studio-status--idle'
              }`}
            >
              {exportStatus.message}
            </p>
            {draftNote && <p className="mb-3 text-xs studio-muted">{draftNote}</p>}
            <p className="mb-4 text-xs leading-relaxed studio-muted">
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
                className="studio-link min-h-11"
              >
                Restaurar valores por defecto
              </button>
            </div>
          </section>
        </aside>
      </div>
      )}
    </div>
  );
}