# Tareas: Barlo Studio

**Spec:** `specs/barlo-studio/spec.md`  
**Plan:** `specs/barlo-studio/plan.md`  
**Rama:** `feat/barlo-studio`

## Fase 0 — Bootstrap (Lote 0)

### Lote 0 — tareas 0.1–0.4

- [x] **Tarea 0.1:** `schemas/barlo-preset-v1.schema.json` + `fixtures/barlo-preset-v1-minimal.json`
  - Evidencia: `npm run validate-preset` OK; tests C1,C3,C8 PASS (2025-12-18)
- [x] **Tarea 0.2:** Script `npm run validate-preset` (Ajv) y tests `barlo_studio.test.ts` (C1–C8)
  - Evidencia: `./scripts/sdd-check-criteria` C1–C8; `npm test` verde
- [x] **Tarea 0.3:** Scaffold `apps/studio/` (Next.js, scripts `studio:dev` / `studio:build`)
  - Evidencia: `npm run studio:build` → `apps/studio/dist/index.html`
- [x] **Tarea 0.4:** `apps/studio/lib/preview.ts` usa `DisplayMock(128, 64)` — test C5
  - Evidencia: `apps/studio/lib/preview.ts` → `src/mocks/display.ts`; C5 PASS

## Fase 1 — Portal MVP (Lote 1)

### Lote 1 — tareas 1.1–1.3

- [x] **Tarea 1.1:** UI Perfil + Conexiones (transport `websocket`, campos url/token/version)
  - Evidencia: `apps/studio/components/studio-app.tsx` secciones Perfil y Conexiones + live preview WS
- [x] **Tarea 1.2:** UI Emociones + panel preview (render log + emoción actual)
  - Evidencia: `preset-model.ts`, `OledDeviceFrame`, simulador de voz
- [x] **Tarea 1.3:** Export JSON validado (descarga); `npm run studio:build` — C2, C6, C7
  - Evidencia: `validate-client.ts` + Ajv; `npm run studio:build` exit 0

## Fase 2 — UX (Lote 2)

- [x] **Tarea 2.1:** Import preset desde archivo + revalidación
  - Evidencia: `lib/import-preset.ts`, test import PASS
- [x] **Tarea 2.2:** Borrador en `localStorage` (sin escribir tokens en repo)
  - Evidencia: `lib/draft-storage.ts`, debounce 400ms
- [x] **Tarea 2.3:** UI dark Next.js + Tailwind (cyberpunk, layout 12 cols, toggles, sticky preview)
  - Evidencia: `app/globals.css`, `tailwind.config.ts`, `gateway-integrations-panel.tsx`

## Cierre MVP2a

- [x] V0–V5,V7,V8 verdes (`npm run lint`, `typecheck`, `test`, `studio:build`, `validate-preset`, `sdd-check-criteria`)
- [ ] PASS Grok por lote implementado (Lotes 0–2 pendiente crítica)
- [ ] PR `feat/barlo-studio` → `main`

## Fase D — Backend (MVP2b, gate humano)

- [ ] **Tarea D.1:** `definir:` API mínima OTA/preset (fuera de alcance MVP2a)

## Fase E — Calendarios + MCP servidor

Ver [calendar-e1-spec.md](./calendar-e1-spec.md) y [calendar-mcp-borrador.md](./calendar-mcp-borrador.md).

- [x] **Tarea E.0:** `definir:` formalizar borrador → `calendar-e1-spec.md` + `schemas/barlo-preset-v2.schema.json` (borrador)
- [x] **Tarea E.1:** Backend hospedado OAuth Google, `propose`/`commit`, alert spike — CE1–CE5
  - Evidencia: `npm test -- tests/gateway_calendar_e1.test.ts` PASS; APIs en `src/gateway/server.ts`; spike `POST /api/dev/alert`
- [ ] **Tarea E.2:** Multi-cuenta; Outlook (Graph); scheduler → `alert`/`tts` WS
- [ ] **Tarea E.3:** Apple (CalDAV) alcance acotado; Studio integraciones + enlace panel OAuth
- [ ] **Tarea E.4:** Vista Recordatorios OLED acoplada a payload `alert` real