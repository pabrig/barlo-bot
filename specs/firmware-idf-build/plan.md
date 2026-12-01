# Plan técnico: Firmware ESP-IDF Build — XIAO Plus + WebSocket

## 1. Enfoque y archivos / áreas afectadas

- `firmware/barlo/board-profiles/` — perfil de hardware Barlo (Plus + surrogate xiaozhi).
- `firmware/barlo/ota/` — plantilla OTA WebSocket sin secretos.
- `scripts/idf-env-check.sh` — validación de ESP-IDF ≥ 6.0.1.
- `scripts/idf-build-barlo.sh` — wrapper sobre `firmware/xiaozhi-esp32/scripts/build.py`.
- `tests/firmware_idf_build.test.ts` — trazabilidad C1–C7.
- `README.md` — sección Firmware / ESP-IDF.
- `specs/firmware-idf-build/*` — SDD de la feature.
- `firmware/xiaozhi-esp32/` — solo lectura/ejecución vía `build.py` (sin fork del core salvo gate humano).

## 2. Contrato de verificación (obligatorio)

| # | Comando | Éxito esperado | Cubre criterios |
|---|---------|----------------|-----------------|
| V0 | `./scripts/sdd-check-criteria` | exit 0 | todos los C* |
| V0b | `./scripts/sdd-diff-guard --phase lote` | exit 0 (3 = gate humano) | contrato |
| V1 | `npm run lint` | exit 0 | C5 |
| V2 | `npm run typecheck` | exit 0 | C5 |
| V3 | `npm test` | exit 0, duración total &lt; 10 s | C1–C7, C5 |
| V4 | `./scripts/idf-env-check.sh` | exit 0 si IDF listo; exit 2 sin IDF | C4 |
| V5 | `./scripts/idf-build-barlo.sh --check-only` | exit 0 | C7 |
| V6 | `cd firmware/xiaozhi-esp32 && python3 scripts/build.py --list-boards` | exit 0, contiene `bread-compact-wifi` | C2 |
| V8 | `./scripts/idf-build-barlo.sh` (solo con IDF activo) | exit 0, artefacto en `firmware/xiaozhi-esp32/build/` | C8 (gate humano / evidencia local) |

V8 no bloquea CI ni cierre de Lote 0; se documenta en tasks con N/A hasta instalar IDF.

## 3. Mapa de comportamiento

```text
[Desarrollador]
   → idf-env-check (¿IDF 6.0.1+?)
   → idf-build-barlo --check-only (perfil + catálogo)
   → idf-build-barlo (build.py bread-compact-wifi, 16m, esp32s3)
   → [futuro] flash con placa Plus
   → [runtime] OTA/NVS con websocket.url (plantilla Barlo)
```

## 4. Guardrails del repositorio

| ID | Nivel | Mecanismo | Ubicación | Qué impide |
|----|-------|-----------|-----------|------------|
| G1 | 3 | CI Node | `.github/workflows/sdd-verify.yml` | Regresión TS |
| G3 | 3 | sdd-check-criteria | `./scripts/sdd-check-criteria` | C* sin test |
| G4 | 3 | diff guard | `./scripts/sdd-diff-guard` | Edición de contrato fuera de Definir |

## 5. Riesgos y rollback

- **Surrogate distinto del Plus pinout:** primer flash puede requerir port; mitigación: documentado en spec y perfil.
- **IDF pesado / no en CI:** V8 manual; revertir scripts Barlo sin tocar tree xiaozhi.
- **MQTT por defecto sin OTA:** dispositivo elegiría MQTT si no hay config; mitigación: plantilla WS explícita en docs.

## 6. Orquestación

`PLAYBOOK.md` estándar. Lote 0 = scripts + perfil + tests. Lote A (opcional L2) = evidencia V8 con IDF instalado.