# Tareas: Barlo Studio

**Spec:** `specs/barlo-studio/spec.md`  
**Plan:** `specs/barlo-studio/plan.md`  
**Rama:** `feat/barlo-studio`

## Fase 0 — Bootstrap (Lote 0)

### Lote 0 — tareas 0.1–0.4

- [ ] **Tarea 0.1:** `schemas/barlo-preset-v1.schema.json` + `fixtures/barlo-preset-v1-minimal.json`
  - Evidencia: `validate-preset` OK; tests C1,C3,C8
- [ ] **Tarea 0.2:** Script `npm run validate-preset` (Ajv) y tests `barlo_studio.test.ts` (C1–C8)
  - Evidencia: `./scripts/sdd-check-criteria` C1–C8; `npm test` verde
- [ ] **Tarea 0.3:** Scaffold `apps/studio/` (Vite, scripts `studio:dev` / `studio:build`)
  - Evidencia: `npm run studio:build` → `apps/studio/dist/index.html`
- [ ] **Tarea 0.4:** `apps/studio/src/preview.ts` usa `DisplayMock(128, 64)` — test C5
  - Evidencia: import `../../../src/mocks/display.js`; C5 PASS

## Fase 1 — Portal MVP (Lote 1)

### Lote 1 — tareas 1.1–1.3

- [ ] **Tarea 1.1:** UI Perfil + Conexiones (transport `websocket`, campos url/token/version)
  - Evidencia: `apps/studio/src/main.ts` secciones Perfil y Conexiones
- [ ] **Tarea 1.2:** UI Emociones + panel preview (render log + emoción actual)
  - Evidencia: `preset-model.ts`, `preview-panel.ts`; botón Preview por emoción
- [ ] **Tarea 1.3:** Export JSON validado (descarga); `npm run studio:build` — C2, C6, C7
  - Evidencia: `validate-client.ts` + Ajv; `npm run studio:build` exit 0 (~1.2s)

## Fase 2 — UX (Lote 2, opcional antes de backend)

- [ ] **Tarea 2.1:** Import preset desde archivo + revalidación
  - Evidencia: `lib/import-preset.ts`, botón en panel Exportar; test import
- [ ] **Tarea 2.2:** Borrador en `localStorage` (sin escribir tokens en repo)
  - Evidencia: `lib/draft-storage.ts`, debounce 400ms; `ux-phase2.md` + README checklist
- [ ] **Tarea 2.3:** UI dark Next.js + Tailwind (layout 12 cols, toggles, sticky preview)
  - Evidencia: `components/studio-app.tsx`, `specs/barlo-studio/ux-phase2.md`

## Fase D — Backend (MVP2b, gate humano)

- [ ] **Tarea D.1:** `definir:` API mínima OTA/preset (fuera de alcance MVP2a)

## Fase E — Calendarios + MCP servidor (borrador, post D)

Ver [calendar-mcp-borrador.md](./calendar-mcp-borrador.md).

- [ ] **Tarea E.0:** `definir:` formalizar borrador → spec aprobada + preset v2 schema
- [ ] **Tarea E.1:** Backend hospedado OAuth Google, tools `propose`/`commit`, confirmación vocal
- [ ] **Tarea E.2:** Multi-cuenta; Outlook (Graph); scheduler → `alert`/`tts` WS
- [ ] **Tarea E.3:** Apple (CalDAV) alcance acotado; Studio integraciones + enlace panel OAuth
- [ ] **Tarea E.4:** Vista Recordatorios OLED acoplada a payload `alert` real

## Cierre MVP2a

- [ ] V0–V5,V7,V8 verdes
- [ ] PASS Grok por lote implementado
- [ ] PR `feat/barlo-studio` → `main` tras merge firmware o rebase acordado