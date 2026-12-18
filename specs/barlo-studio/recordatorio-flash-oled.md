# Recordatorio — OLED, PNG y flash (post–MVP2a)

**Cuándo usar:** antes de flashear la placa y alinear **Barlo Studio** con lo que ve el dispositivo real.

## Estado hoy (software)

| Pieza | Qué hace |
|-------|----------|
| `npm run ws:spike` | Servidor xiaozhi de prueba; navegador en **http://127.0.0.1:8765/** (no `ws://` en la barra). |
| Studio → **Conectar live preview** | Cableado WS → pantalla animada (ojos procedurales + leyenda verde terminal). |
| `public/oled-sprites/*.png` | **Opcional** en Studio; si faltan, placeholders procedurales. |

## Los 5 PNG (Studio + referencia de arte)

Copiar en `apps/studio/public/oled-sprites/` (no commitear si son personales):

- `emo_neutral.png`
- `emo_happy.png`
- `emo_sad.png`
- `emo_angry.png`
- `emo_surprised.png`

**Formato:** 128×64, blanco sobre negro 1-bit, **solo ojos** (y cejas si aplica) — **sin boca**, como referencia de producto.  
Detalle: `apps/studio/docs/oled-sprites.md`.

Los `assetKey` del preset exportado deben coincidir con los nombres de archivo (sin `.png`).

## Al flashear hardware (checklist)

1. **Preset** — Exportar JSON desde Studio (URL WS producción o spike, token, emociones, capacidades).
2. **OTA / NVS** — Sustituir placeholders en `firmware/barlo/ota/websocket-ota.template.json` (`__BARLO_WS_URL__`, `__BARLO_WS_TOKEN__`) o recibir config por OTA xiaozhi.
3. **Assets firmware** — Empaquetar sprites según `assetKey` en el bundle de assets del fork (mismos ids que el preset); build IDF con perfil `xiao-esp32s3-plus`.
4. **Pantalla física** — SH1106 128×64: texto **blanco** 1-bit, ~una línea de pie (ver `apps/studio/docs/oled-hardware.md`).
5. **Validar** — Tras flash: conexión WS real, `listen`, emoción `llm`, subtítulos / TTS en barra inferior del display.

## Calendarios (futuro)

Agenda por voz, multi-cuenta (Google/Outlook/Apple), confirmación y recordatorios voz+OLED: [calendar-mcp-borrador.md](./calendar-mcp-borrador.md). OAuth y tokens **solo en backend hospedado**, no en preset exportado.

## Vistas funcionales (L0, sin placa)

Studio → pestaña **Vistas funcionales**: prototipo **Clima** (icono + °C + leyenda verde). Recordatorios y cotizaciones: placeholder hasta `definir:` preset v2 / MCP.

## Spike vs producción

- Spike: turno simulado STT → LLM → TTS; sin Opus real.
- Producción (Lote D / MVP2b): backend con STT/LLM/TTS reales; mismo protocolo WebSocket.

*Última actualización: cableado live preview + spike HTTP playground (rama `feat/barlo-studio`).*