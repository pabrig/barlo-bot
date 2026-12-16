# Spec: Firmware ESP-IDF Build — XIAO ESP32-S3 Plus + WebSocket

- **Estado:** Approved
- **Nivel SDD:** L2
- **Autonomía (rung):** Draft
- **Rama / contexto:** `feat/firmware-idf-build`

## 1. Objetivo y alcance

Habilitar **compilación reproducible** del firmware [xiaozhi-esp32](https://github.com/78/xiaozhi-esp32) bajo `firmware/xiaozhi-esp32`, orientada a:

- **Hardware objetivo:** [Seeed Studio XIAO ESP32-S3 Plus](https://wiki.seeedstudio.com/xiao_esp32s3_getting_started/) (ESP32-S3, **16 MB flash**, 8 MB PSRAM).
- **Transporte:** **WebSocket** (selección en runtime vía configuración OTA/NVS; no MQTT en este camino).
- **Sin flasheo** hasta que el hardware esté disponible (gate explícito).

### Catálogo upstream (realidad del tree vendoreado)

El `build.py --list-boards` actual **no** incluye un `board_type` dedicado a *XIAO ESP32-S3 Plus*. La variante Seeed presente es `seeed/xiao-esp32s3-respeaker-xvf3800` (reSpeaker + XIAO), distinta de una **Plus bare**.

**Estrategia L2 (documentada, no inventada):**

1. **Fase build (esta feature):** perfil Barlo `xiao-esp32s3-plus` que compila la variante **surrogate** `bread-compact-wifi` (`target: esp32s3`) con **tabla de particiones 16 MB** acorde a la Plus.
2. **Fase posterior (fuera de alcance aquí):** port de board dedicado (`main/boards/seeed/xiao-esp32s3-plus/`) con pinout Plus + periféricos reales (mic/pantalla según expansión).

### Alcance

- Perfil de placa versionado en `firmware/barlo/`.
- Plantilla de configuración OTA WebSocket (sin secretos ni URLs de producción).
- Scripts `idf-env-check` e `idf-build-barlo` integrados al contrato V*.
- Tests Node que validan perfil, variante catalogada y plantilla WS.
- Documentación de prerequisitos (ESP-IDF **≥ 6.0.1**, recomendado 6.1.x según upstream).

### Fuera de alcance

- `idf.py flash`, `monitor`, calibración I2S/SPI con placa conectada.
- Port completo del pinout XIAO Plus en `main/boards/`.
- Servidor WebSocket de producción ni tokens reales en el repo.
- Cambios masivos dentro de `firmware/xiaozhi-esp32/` salvo lo estrictamente necesario para invocar `build.py`.

## 2. Contratos (I/O)

### Perfil de placa (`firmware/barlo/board-profiles/xiao-esp32s3-plus.json`)

| Campo | Tipo | Invariante |
|-------|------|------------|
| `id` | string | `xiao-esp32s3-plus` |
| `chip` | string | `esp32s3` |
| `flashMb` | number | `16` |
| `transport` | string | `websocket` |
| `xiaozhi.boardType` | string | Variante existente en catálogo (`bread-compact-wifi`) |
| `xiaozhi.buildName` | string | Nombre de build OTA coincidente |
| `sdkconfigAppend` | string[] | Incluye flash 16 MB y partición `partitions/v2/16m.csv` |

### Plantilla OTA WebSocket (`firmware/barlo/ota/websocket-ota.template.json`)

JSON con sección `websocket` (url placeholder), sin `mqtt`, alineado a `WebsocketProtocol` y `docs/websocket.md`.

### Scripts

- `scripts/idf-env-check.sh` → exit `0` si ESP-IDF activo y versión ≥ 6.0.1; exit `2` si no hay entorno.
- `scripts/idf-build-barlo.sh [profile-id]` → `--check-only` valida sin compilar; sin flags exige IDF y ejecuta `build.py` con el perfil.

## 3. Requisitos no funcionales y modos de falla

| Dimensión | Requisito (número, límite o política) | C* o N/A |
|-----------|----------------------------------------|----------|
| Volumen / tamaño máximo de entrada | Perfil JSON ≤ 32 KB | C3 |
| Tiempo objetivo / SLA | `--check-only` &lt; 5 s; build completo depende de IDF (no gate en CI sin runner IDF) | N/A — build pesado local |
| Memoria / recursos | Build ESP-IDF: requisitos upstream; scripts Node sin &gt; 128 MB | C5 |
| Límites externos | Sin llamadas de red en tests de perfil | C2 |
| Formato y encoding | JSON UTF-8, perfil con campos obligatorios | C3 |
| Concurrencia | Un build IDF por invocación | N/A — proceso único |
| Idempotencia / reintentos | `idf-build-barlo` idempotente (limpia vía build.py) | N/A |
| Fallo parcial | Sin IDF: exit 2 y mensaje claro, no build silencioso | C4 |
| Rollback / recuperación | `git checkout` del perfil/scripts; firmware upstream intacto | N/A |
| Datos sensibles / retención | Sin tokens en plantillas; placeholders `__BARLO_WS_URL__` | C6 |
| Observabilidad | `idf-env-check` imprime versión IDF; build.py emite errores stderr | C4 |

## 4. Criterios de aceptación (verificables)

| ID | Criterio | Cómo se prueba (evidencia) |
|----|----------|----------------------------|
| C1 | Perfil `xiao-esp32s3-plus` fija chip S3, 16 MB flash y transporte WebSocket | `tests/firmware_idf_build.test.ts` |
| C2 | Variante surrogate declarada existe en catálogo `build.py --list-boards` | Mismo test |
| C3 | Perfil parseable y `sdkconfigAppend` incluye partición 16 MB | Mismo test |
| C4 | `idf-env-check` falla con exit 2 cuando no hay ESP-IDF en PATH/IDF_PATH | Mismo test |
| C5 | Suite Node existente sigue verde; tests firmware &lt; 10 s | `npm test` |
| C6 | Plantilla OTA prioriza WebSocket y no define broker MQTT obligatorio | Mismo test |
| C7 | `idf-build-barlo --check-only` exit 0 con perfil válido | Mismo test |
| C8 | Con ESP-IDF activo, `idf-build-barlo` invoca `build.py` para `bread-compact-wifi` | Manual / evidencia en tasks cuando IDF esté instalado |

## 5. Gates humanos

- [x] Sí: compilación firmware completa con ESP-IDF en máquina del desarrollador (binario en `build/`) — no exigido en CI hasta runner con IDF.
- [x] Sí: flash físico cuando llegue la XIAO Plus — explícitamente fuera de alcance hasta aprobación.

**Aprobaciones:**

- Aprobado: `firmware/barlo/board-profiles/xiao-esp32s3-plus.json` — 2026-12-01 — pablo (surrogate `bread-compact-wifi` hasta port dedicado)
- Aprobado: `scripts/idf-build-barlo.sh` — 2026-12-01 — pablo (build sin flash)