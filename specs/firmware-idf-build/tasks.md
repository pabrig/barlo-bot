# Tareas: Firmware ESP-IDF Build — XIAO Plus + WebSocket

**Spec:** `specs/firmware-idf-build/spec.md`  
**Plan:** `specs/firmware-idf-build/plan.md`

## Fase 0 — Bootstrap Barlo + contrato (Lote 0)

### Lote 0 — tareas 0.1–0.3

- [ ] **Tarea 0.1:** Perfil `xiao-esp32s3-plus.json` y plantilla OTA WebSocket
  - Evidencia: pending commit lote 0 — `firmware/barlo/board-profiles/`, `firmware/barlo/ota/`; tests C1, C3, C6 pass.
- [ ] **Tarea 0.2:** Scripts `idf-env-check.sh` e `idf-build-barlo.sh` (`--check-only`)
  - Evidencia: pending — V4 exit 2 sin IDF local; V5 `--check-only` exit 0; tests C4, C7, C8.
- [ ] **Tarea 0.3:** Tests `firmware_idf_build.test.ts`, README firmware, V0–V3 en verde
  - Evidencia: pending — 21 tests npm test; V0–V3, V6; overlay `firmware/barlo/overlays/bread-compact-wifi-xiao-plus.config.json`.

## Fase 1 — Build real con IDF (Lote A, gate humano)

### Lote A — tarea 1.1

- [ ] **Tarea 1.1:** Compilación completa V8 con ESP-IDF ≥ 6.0.1 en máquina local
  - Evidencia: log `idf-build-barlo` exit 0 + tamaño artefacto; C8
  - Bloqueo aceptable: sin IDF instalado → dejar evidencia “pendiente hardware/toolchain”

## Cierre

- [ ] V0–V7 verdes en CI
- [ ] PASS Grok por lote
- [ ] C1–C7 con tests; C8 documentado (completado o N/A con motivo)
- [ ] Gates humanos en `spec.md` respetados

## Retrospectiva (L2)

- [ ] Decisión surrogate vs port dedicado en `decisions.md`