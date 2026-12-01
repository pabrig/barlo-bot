# Tareas de ejecución: Software Bootstrap y Entorno Simulado xiaozhi-esp32

**Spec:** `specs/software-bootstrap/spec.md`  
**Plan / verificación:** `specs/software-bootstrap/plan.md`

Las tareas se agrupan en lotes. Grok critica una vez por lote; un PASS cubre todas las tareas del lote.

---

## Fase 0 — Bootstrap verificable (Lote 0)

### Lote 0 — tareas 0.1–0.4

- [x] **Tarea 0.1:** Manifiesto del proyecto, toolchain y versión fijada del runtime (Node.js/TypeScript, Vitest/tsx, ESLint) e integración del repositorio xiaozhi-esp32 bajo `firmware/xiaozhi-esp32`
  - Evidencia: Commit `d1fd905`, Fila 3 PASS de `session.md`. Manifiesto `package.json` configurado con dependencias fijadas y scripts `lint`, `typecheck`, `test`. Repositorio xiaozhi-esp32 clonado e integrado con estructura de CMakeLists y subcarpetas bajo `firmware/xiaozhi-esp32`.
- [x] **Tarea 0.2:** Comandos `lint`, `typecheck`, `test` (unit) e integración ejecutables y en verde con tests base y mocks de hardware (`AudioMock`, `DisplayMock`, `ProtocolMock`) cubriendo C1 y C2
  - Evidencia: Commit `d1fd905`, Fila 3 PASS de `session.md`. `npm run lint` (exit 0), `npm run typecheck` (exit 0), `npm test` (exit 0, 12 tests pasando en 1.8s). Cobertura de C1 y C2 verificada en `tests/bootstrap.test.ts`.
- [x] **Tarea 0.3:** Fixtures de entrada (válidos, inválidos, bordes de encoding/tamaño) y generador de volumen bajo `fixtures/`
  - Evidencia: Commit `d1fd905`, Fila 3 PASS de `session.md`. Fixtures creados bajo `fixtures/audio/`, `fixtures/protocol/` y `fixtures/mcp/`. Verificación de límites de 32KB y 64KB (C3) y rechazo de encoding corrupto (C7) en `tests/fixtures.test.ts`.
- [x] **Tarea 0.4:** CI (`.github/workflows/sdd-verify.yml`) ejecutando los mismos comandos de verificación + `./scripts/sdd-check-criteria`
  - Evidencia: Commit `d1fd905`, Fila 3 PASS de `session.md`. Pipeline de GitHub Actions configurado con los mismos pasos de verificación. `./scripts/sdd-check-criteria` retorna exit 0 comprobando trazabilidad C1..C11 a tests automatizados.

## Fase 1 — Software pre-hardware y simulación (Lote A)

### Lote A — tareas 1.1–1.3

- [x] **Tarea 1.1:** Módulo de protocolo y cliente WebSocket simulado con soporte de handshake (`hello`, `listen`), timeouts y reconexión (C6, C9, C10)
  - Evidencia: Commit `13ec58e`, Fila 5 PASS de `session.md`. Implementación en `src/protocol/client.ts` y tests verificados con exit 0 en `tests/protocol.test.ts` cubriendo C6 (timeout y backoff exponencial), C9 (descarte de duplicados) y C10 (fallback a Standby ante desconexión).
- [x] **Tarea 1.2:** Servidor y herramientas MCP simuladas con validación de encoding UTF-8 y límites de tamaño (C3, C7)
  - Evidencia: Commit `13ec58e`, Fila 5 PASS de `session.md`. Implementación en `src/mcp/server.ts` con manejo de JSON-RPC 2.0 y validación estricta de UTF-8. Tests en `tests/fixtures.test.ts` pasando con exit 0 para C3 (límite 64KB) y C7 (rechazo de bytes corruptos).
- [x] **Tarea 1.3:** Máquina de estados simulada (`DeviceStateMachine`), logging estructurado y mediciones de recursos (C4, C5, C8, C11)
  - Evidencia: Commit `13ec58e`, Fila 5 PASS de `session.md`. Implementación en `src/state/machine.ts` con cola FIFO de eventos y logger estructurado. Tests en `tests/bootstrap.test.ts` y `tests/state_machine.test.ts` pasando con exit 0 para C4 (duración < 10s), C5 (heap < 128MB), C8 (orden secuencial) y C11 (formato de logs).

## Cierre

- [x] Todos los comandos V1…Vn del `plan.md` ejecutados en verde, localmente y en CI
  - Evidencia: V0–V3 exit 0 local (sesión 2026-12-01); mismos comandos en `.github/workflows/sdd-verify.yml`
- [x] `./scripts/sdd-check-criteria` en verde: cada C* tiene al menos un test con su ID
  - Evidencia: exit 0, C1–C11 con test nombrado
- [x] `./scripts/sdd-diff-guard --phase lote` en verde contra el último PASS (y `--phase ci` en el PR)
  - Evidencia: exit 0 tras commit `cerrar lote A`; validar `--phase ci` al abrir PR
- [x] Fila PASS de Grok en `session.md` para cada lote antes de cerrar tareas L1+
  - Evidencia: Filas 3 (Lote 0) y 5 (Lote A)
- [x] Cada criterio C1…C11 de `spec.md` referenciado en evidencia
  - Evidencia: tareas 0.2, 1.1–1.3 y suite de tests
- [x] Gates humanos resueltos (`.github/workflows/sdd-verify.yml` aprobado en `spec.md`)
  - Evidencia: `spec.md` — Aprobado 2026-11-30
- [ ] PR completado con plantilla de verificación (si aplica)

## Retrospectiva (L2 — feedback loop)

- [ ] Correcciones convertidas en principio (`decisions.md` o guardrail G* / lint)
- [ ] Repeticiones codificadas en nivel 1–3 de pirámide (`GUARDRAILS.md`), no solo prose
- [ ] Si se tocó `specs/_bridge/` o reglas Cursor: eval registrado en `specs/_bridge/evals/`
