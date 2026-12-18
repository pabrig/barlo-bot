# Spec: Barlo Studio — portal estático de configuración

- **Estado:** Approved
- **Nivel SDD:** L2
- **Autonomía (rung):** Draft
- **Rama / contexto:** `feat/barlo-studio` (separada de `feat/firmware-idf-build`; PR firmware → `main` en paralelo)

## 1. Objetivo y alcance

**Barlo Studio** es una aplicación **estática** (sin servidor propio en MVP2a) para editar un **preset versionado** del robot: conexiones (WebSocket/OTA), mapa de emociones para pantalla **128×64 monocromo** (SH1106 planificado), flags de capacidades alineados al `hello` xiaozhi, y **preview en vivo** reutilizando el mismo `DisplayMock` que el harness TypeScript del repo.

El usuario descarga `barlo-preset-v1.json` y (futuro) lo aplica vía OTA/NVS o backend; en esta fase no hay flasheo ni API de producción.

### Alcance (MVP2a)

- JSON Schema `barlo-preset` v1 en repo + fixtures de ejemplo.
- Carpeta `apps/studio/`: Vite + HTML/TS, build estático (`dist/`).
- Preview: importa `src/mocks/display.ts` (alias compartido), dimensiones **128×64**, muestra emoción actual y log de render.
- Pantallas MVP: **Perfil**, **Conexiones** (placeholders URL/token, sin persistir secretos), **Emociones**, **Exportar** (validar + descargar JSON).
- Tests Node que validan schema, fixtures y que el bundle del studio resuelve `DisplayMock`.
- Scripts raíz: `npm run studio:dev`, `npm run studio:build`.

### Fuera de alcance (MVP2a)

- Backend HTTP (OTA emulado, cuentas, multi-dispositivo).
- Calendarios OAuth, MCP de servidor y recordatorios programados (E.1: [calendar-e1-spec.md](./calendar-e1-spec.md); visión: [calendar-mcp-borrador.md](./calendar-mcp-borrador.md)).

### Fuera de alcance (MVP2b — feature o lote posterior; ver borrador calendario)

- Servicio backend hospedado (OAuth Google/Outlook/Apple, multi-cuenta, scheduler `alert`).
- Empaquetado de assets SPIFFS / xiaozhi-assets-generator.
- Editor pixel a pixel de sprites; solo mapa emoción → id/clave de asset.
- Wi‑Fi provisioning (BluFi) en vivo.

### Dependencias de contexto

- Perfil hardware: `firmware/barlo/hardware/inventory.json` (128×64, WebSocket).
- Plantilla OTA: `firmware/barlo/ota/websocket-ota.template.json`.
- Simulador: `src/mocks/display.ts`, protocolo en `specs/software-bootstrap/spec.md`.

## 2. Contratos (I/O)

### Preset `barlo-preset` v1 (archivo exportado)

```json
{
  "schemaVersion": 1,
  "profile": {
    "name": "Barlo",
    "locale": "es-AR",
    "hardwareProfileId": "xiao-esp32s3-plus"
  },
  "display": {
    "width": 128,
    "height": 64,
    "controller": "SH1106",
    "emotions": {
      "neutral": { "label": "Neutral", "assetKey": "emo_neutral" },
      "happy": { "label": "Feliz", "assetKey": "emo_happy" }
    }
  },
  "connections": {
    "transportPreference": "websocket",
    "websocket": {
      "url": "wss://example.invalid/v1",
      "token": "",
      "version": 1
    }
  },
  "capabilities": {
    "mcp": true,
    "glyphPush": false,
    "aec": false
  }
}
```

| Campo | Tipo | Invariante |
|-------|------|------------|
| `schemaVersion` | number | `1` |
| `display.width` × `display.height` | number | `128` × `64` para perfil Plus planificado |
| `connections.transportPreference` | string | `websocket` en este camino |
| `connections.websocket.url` | string | URI `ws:` o `wss:`; no valores reales en fixtures del repo |
| `connections.websocket.token` | string | puede estar vacío en export local; no commitear tokens |

Validación: `schemas/barlo-preset-v1.schema.json` + Ajv en tests.

### Preview (runtime en browser)

- Instancia `DisplayMock(128, 64)` desde `src/mocks/display.ts`.
- Al cambiar emoción en el formulario → `setEmotion(name)`; al simular texto → `drawText`.
- UI muestra `getEmotion()` y últimas entradas de `getRenderLog()` (misma semántica que tests C* del bootstrap).

## 3. Requisitos no funcionales y modos de falla

| Dimensión | Requisito | C* o N/A |
|-----------|-----------|----------|
| Volumen preset JSON | ≤ 64 KiB | C3 |
| Tiempo build studio | `studio:build` &lt; 60 s en CI/Linux modesto | C6 |
| Memoria | Sin cambio al contrato global &lt; 128 MB heap en tests raíz | C5 |
| Secretos | Prohibido en git; export solo en cliente | C4 |
| Encoding | UTF-8 JSON | C3 |
| Idempotencia export | Mismo formulario → mismo JSON ordenado de claves estables | N/A — MVP manual |
| Fallo validación | Bloquear descarga si schema inválido | C3 |
| Rollback | N/A — archivos locales | N/A |
| Datos sensibles | Token solo en memoria del browser / archivo descargado | C4 |
| Observabilidad | N/A en estático | N/A |

## 4. Criterios de aceptación

| ID | Criterio | Cómo se prueba |
|----|----------|----------------|
| C1 | Schema v1 y fixture `fixtures/barlo-preset-v1-minimal.json` existen y el fixture valida | Test `C1:` + V7 |
| C2 | `apps/studio` compila con Next.js sin errores | `npm run studio:build` V4 |
| C3 | Preset inválido rechazado; válido aceptado | Test `C3:` Ajv |
| C4 | Repo no contiene URLs/tokens de producción en presets ejemplo | Test `C4:` grep/allowlist |
| C5 | Preview importa `DisplayMock` desde `src/mocks/display.ts` (no copia divergente) | Test `C5:` resolución de módulo + V8 |
| C6 | Build studio acotado en tiempo documentado | V4 duración en evidencia |
| C7 | `npm test` total &lt; 10 s con tests studio incluidos | V3 |
| C8 | Campos `connections.websocket` alineados a plantilla OTA Barlo | Test `C8:` keys |

## 5. Gates humanos

- [x] Ninguno para MVP2a estático
- [ ] Backend / prod (MVP2b): gate explícito antes de desplegar API

**Aprobaciones:**

- Aprobado: `.env.example`