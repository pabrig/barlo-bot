# Plan técnico: Barlo Studio (estático + preview TS)

## 1. Enfoque y archivos / áreas afectadas

```text
apps/studio/           # Next.js static export + Tailwind (dark)
  app/                 # App Router (layout, page)
  components/          # StudioApp UI
  lib/                 # preset, validate, preview, import, draft
  next.config.mjs
schemas/
  barlo-preset-v1.schema.json
fixtures/
  barlo-preset-v1-minimal.json
tests/
  barlo_studio.test.ts
package.json           # studio:dev, studio:build, validate-preset
specs/barlo-studio/*
```

**Reutilización TS:** un solo `DisplayMock` en `src/mocks/display.ts` vía `lib/preview.ts`; tests Node importan `lib/` sin duplicar lógica.

**Backend (MVP2b, no en este plan operativo):** carpeta futura `services/barlo-config/` o integración OTA xiaozhi — solo mencionado en `tasks.md` Lote D.

## 2. Contrato de verificación

| # | Comando | Éxito esperado | Criterios |
|---|---------|----------------|-----------|
| V0 | `./scripts/sdd-check-criteria` | exit 0 | todos C* |
| V0b | `./scripts/sdd-diff-guard --phase lote` | exit 0 | contrato |
| V1 | `npm run lint` | exit 0 | C5 |
| V2 | `npm run typecheck` | exit 0 | C5 |
| V3 | `npm test` | exit 0, &lt; 10 s | C1,C3–C5,C7,C8 |
| V4 | `npm run studio:build && npm run test:studio-build` | exit 0 | C2,C6 |
| V5 | `npm run validate-preset` | exit 0 | C1,C3 |
| V7 | `npm run validate-preset -- fixtures/barlo-preset-v1-minimal.json` | exit 0 | C1 |
| V8 | `node -e "import('./apps/studio/src/preview.ts')"` o test C5 que importe preview | resuelve DisplayMock | C5 |

V4 no corre en CI hasta Lote 0 complete `apps/studio/package.json` (gate documentado en tasks).

## 3. Mapa de comportamiento

```text
[Usuario browser]
  → edita formularios (perfil, conexiones, emociones)
  → preview actualiza DisplayMock (128×64)
  → Export: Ajv validate → descarga barlo-preset-v1.json
[futuro MVP2b]
  → POST preset → backend → dispositivo OTA/NVS
```

## 4. Guardrails

| ID | Nivel | Mecanismo | Ubicación |
|----|-------|-----------|-----------|
| G1 | 3 | CI sdd-verify | `.github/workflows/sdd-verify.yml` |
| G3 | 3 | sdd-check-criteria | `./scripts/sdd-check-criteria` |
| G4 | 3 | diff guard | `./scripts/sdd-diff-guard` |
| G5 | 2 | C4 test sin secretos en fixtures | `tests/barlo_studio.test.ts` |

## 5. Plan de implementación por lotes

### Lote 0 — Bootstrap verificable

1. Añadir `schemas/`, fixture minimal, script `validate-preset` (Ajv).
2. Crear `apps/studio` (Vite, `type: module`, alias a `src/`).
3. Tests C1,C3,C4,C8 en rojo → implementación mínima en verde.
4. `studio:build` placeholder o página “hello” hasta Lote 1 (C2 parcial).

### Lote 1 — UI MVP + preview DisplayMock

1. Formularios: perfil, conexiones (campos OTA WS), mapa emociones (claves por defecto xiaozhi: neutral, happy, sad, …).
2. Panel preview: emoción activa + tail del `renderLog`.
3. Botón export con validación schema.
4. Tests C5,C7; V4 en verde.

### Lote 2 — Pulido UX estático

1. localStorage borrador (opcional, sin secretos obligatorios).
2. Import JSON (file input) con re-validación.
3. Documentación en `apps/studio/README.md`.

### Lote E.1 — Calendario propose/commit + alert

Ver [calendar-e1-spec.md](./calendar-e1-spec.md).

| # | Comando | Éxito | Criterios |
|---|---------|-------|-----------|
| VE1 | `npm test -- tests/gateway_calendar_e1.test.ts` | exit 0 | CE1–CE5 |
| VE2 | `npm run typecheck` | exit 0 | — |
| VE3 | `npm test` | exit 0 | regresión |

### Lote D (posterior, MVP2b) — Backend

1. `definir:` feature `barlo-studio-api` o extender spec con gate humano.
2. Subset POST compatible con docs OTA xiaozhi; fuera de esta rama hasta aprobación.

## 6. Riesgos

- **Bundling `src/mocks` en browser:** Vite debe incluir solo TS puro (sin Node APIs); `DisplayMock` ya es compatible.
- **Doble fuente de verdad emociones:** usar lista default en schema `enum` o fixture único.
- **Merge main vs firmware:** rama `feat/barlo-studio` nace desde estado post-firmware local; tras merge PR #1, rebase opcional.

## 7. Orquestación

Lote 0 → crítica Grok → Lote 1 → crítica Grok. Backend no inicia sin `definir:` explícito.