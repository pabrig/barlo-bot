# Barlo WebSocket spike (sin hardware)

Servidor mínimo compatible con el [protocolo WebSocket de xiaozhi](../../firmware/xiaozhi-esp32/docs/websocket.md) para probar handshake y un turno de voz **simulado** (JSON STT/LLM/TTS, sin STT/LLM/Opus reales).

## Arranque

Terminal 1:

```bash
npm run ws:spike
```

En el navegador abrí **`http://127.0.0.1:8765/`** (HTTP, no `ws://`). Ahí podés conectar el WebSocket con un botón. La barra de direcciones **no** acepta URLs `ws://`.

Variables (archivo **`.env`** en la raíz del repo, ver **`.env.example`**):

```bash
cp .env.example .env
# Editá BARLO_WS_TOKEN en .env (gitignored; no commitear)
npm run ws:spike
```

Equivalente con `export` en la shell: `BARLO_WS_PORT`, `BARLO_WS_HOST`, `BARLO_WS_TOKEN`, `BARLO_WS_URL`.

Terminal 2 (cliente de prueba, emula dispositivo):

```bash
npm run ws:spike:client
# o BARLO_WS_URL=ws://127.0.0.1:8765/ npm run ws:spike:client
```

## Clima (OpenWeather)

Añadí en `.env` tu `OPENWEATHER_API_KEY` ([Current Weather 2.5](https://openweathermap.org/current)). El spike hace de proxy:

```http
GET http://127.0.0.1:8765/api/weather?city=Buenos%20Aires
```

Studio → **Vistas funcionales → Clima → Actualizar desde OpenWeather** llama a ese endpoint (la key **no** va al browser).

## Qué valida hoy

| Paso | Dispositivo | Spike |
|------|-------------|--------|
| Handshake | `hello` + headers (`Device-Id`, `Client-Id`, `Authorization`) | `hello` + `session_id` + `audio_params` 24 kHz |
| Escuchar | `listen` `state: start` | `stt` → `llm` → `tts` (start / sentence / stop) |
| Audio binario | Opus | Ignorado (log de tamaño) |

## Studio / preset

En **Barlo Studio** → Conexiones: URL `ws://127.0.0.1:8765/` y el mismo token que en `.env`. Usá **Conectar live preview**; el token se envía como `?token=` (los navegadores no mandan header `Authorization` en WebSocket).

## Próximo (fuera del spike)

- STT/LLM/TTS reales (p. ej. proveedor cloud o pipeline local)
- Envío de frames Opus en `tts`
- MCP `tools/call` hacia herramientas Barlo
- Feature SDD `barlo-studio-api` / OTA (Lote D en `specs/barlo-studio/plan.md`)

Código: `src/backend/ws-spike/`, tests en `tests/ws_spike.test.ts`.