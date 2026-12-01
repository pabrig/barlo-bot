# Tareas de ejecución: Software Bootstrap y Entorno Simulado xiaozhi-esp32

**Spec:** `specs/software-bootstrap/spec.md`  
**Plan / verificación:** `specs/software-bootstrap/plan.md`

Las tareas se agrupan en lotes. Grok critica una vez por lote; un PASS cubre todas las tareas del lote.

---

## Fase 0 — Bootstrap verificable (Lote 0)

### Lote 0 — tareas 0.1–0.4

- [ ] **Tarea 0.1:** Manifiesto del proyecto, toolchain y versión fijada del runtime (Node.js/TypeScript, Vitest, ESLint) e integración del repositorio xiaozhi-esp32 bajo `firmware/xiaozhi-esp32`
  - Evidencia: _(comandos V1, V2 y V3 con exit 0 + commit del lote + fila PASS en session.md)_
- [ ] **Tarea 0.2:** Comandos `lint`, `typecheck`, `test` (unit) e integración ejecutables y en verde con tests base y mocks de hardware (`AudioMock`, `DisplayMock`, `ProtocolMock`) cubriendo C1 y C2
  - Evidencia: _(comandos V1..V3 con exit 0 + cobertura de C1, C2)_
- [ ] **Tarea 0.3:** Fixtures de entrada (válidos, inválidos, bordes de encoding/tamaño) y generador de volumen bajo `fixtures/`
  - Evidencia: _(fixtures creados y tests pasando)_
- [ ] **Tarea 0.4:** CI (`.github/workflows/sdd-verify.yml`) ejecutando los mismos comandos de verificación + `./scripts/sdd-check-criteria`
  - Evidencia: _(CI verificado con contrato V0..V3 en verde)_

## Fase 1 — Software pre-hardware y simulación (Lote A)

### Lote A — tareas 1.1–1.3

- [ ] **Tarea 1.1:** Módulo de protocolo y cliente WebSocket simulado con soporte de handshake (`hello`, `listen`), timeouts y reconexión (C6, C9, C10)
  - Evidencia: _(tests pasando con IDs C6, C9, C10 + commit + fila PASS en session.md)_
- [ ] **Tarea 1.2:** Servidor y herramientas MCP simuladas con validación de encoding UTF-8 y límites de tamaño (C3, C7)
  - Evidencia: _(tests pasando con IDs C3, C7 + commit + fila PASS en session.md)_
- [ ] **Tarea 1.3:** Máquina de estados simulada (`DeviceStateMachine`), logging estructurado y mediciones de recursos (C4, C5, C8, C11)
  - Evidencia: _(tests pasando con IDs C4, C5, C8, C11 + commit + fila PASS en session.md)_

## Cierre

- [ ] Todos los comandos V1…Vn del `plan.md` ejecutados en verde, localmente y en CI
- [ ] `./scripts/sdd-check-criteria` en verde: cada C* tiene al menos un test con su ID
- [ ] `./scripts/sdd-diff-guard --phase lote` en verde contra el último PASS (y `--phase ci` en el PR)
- [ ] Fila PASS de Grok en `session.md` para cada lote antes de cerrar tareas L1+
- [ ] Cada criterio C1…C11 de `spec.md` referenciado en evidencia
- [ ] Gates humanos resueltos (`.github/workflows/sdd-verify.yml` aprobado en `spec.md`)
- [ ] PR completado con plantilla de verificación (si aplica)

## Retrospectiva (L2 — feedback loop)

- [ ] Correcciones convertidas en principio (`decisions.md` o guardrail G* / lint)
- [ ] Repeticiones codificadas en nivel 1–3 de pirámide (`GUARDRAILS.md`), no solo prose
- [ ] Si se tocó `specs/_bridge/` o reglas Cursor: eval registrado en `specs/_bridge/evals/`
