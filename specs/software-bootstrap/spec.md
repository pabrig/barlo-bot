# Spec: Software Bootstrap y Entorno Simulado xiaozhi-esp32

- **Estado:** Approved
- **Nivel SDD:** L1
- **Autonomía (rung):** Autopilot
- **Rama / contexto:** `feat/software-bootstrap`

## 1. Objetivo y alcance

Establecer la etapa inicial de descarga, integración y configuración de software para el repositorio [xiaozhi-esp32](https://github.com/78/xiaozhi-esp32) en el proyecto `barlo-bot`, adoptando un enfoque **software-first**. 

El objetivo es proveer la infraestructura completa de desarrollo, toolchain, arneses de simulación y mocks de hardware (audio, display, conectividad de red/WebSocket, servidor de herramientas MCP y máquina de estados), permitiendo la verificación y testing automatizado continuo sin depender de dispositivos físicos ni flasheo de microcontroladores en esta fase.

### Alcance
- Descarga y estructura del código fuente de `xiaozhi-esp32` en el repositorio (`firmware/xiaozhi-esp32`).
- Manifiesto del proyecto y entorno de ejecución fijado (Node.js/TypeScript y Python 3).
- Harness de simulación / mocks de hardware:
  - `AudioMock`: Simulación de buffers de entrada/salida (PCM/Opus) y validación de flujo de audio.
  - `DisplayMock`: Framebuffer en memoria y captura de eventos de renderizado de texto y emociones.
  - `NetworkMock` / `ProtocolMock`: Handshake de protocolo WebSocket de xiaozhi, envío/recepción de tramas JSON y binarias.
  - `McpServerMock`: Exposición y ejecución de herramientas MCP mediante JSON-RPC 2.0.
- Comandos estandarizados de verificación: `lint`, `typecheck`, `test`.
- Fixtures de entrada y pruebas de casos borde (tramas válidas, inválidas, límites de tamaño, encoding).
- Pipeline de Integración Continua (`.github/workflows/sdd-verify.yml`) con verificación de criterios (`./scripts/sdd-check-criteria`) y diff guard.

### Fuera de alcance
- Conexión de placas de desarrollo físicas (ESP32-S3, ESP32-C3, etc.) vía USB/UART.
- Flasheo físico de firmware o particiones flash en microcontrolador.
- Calibración de hardware analógico (micrófonos I2S físicos, pantallas SPI reales).

## 2. Contratos (I/O)

### Protocolo WebSocket xiaozhi (JSON + Binario)
- **Mensaje `hello` (Cliente -> Servidor / Servidor -> Cliente):**
  ```json
  {
    "type": "hello",
    "version": 1,
    "transport": "websocket",
    "audio_params": {
      "format": "opus",
      "sample_rate": 16000,
      "channels": 1,
      "frame_duration": 60
    }
  }
  ```
- **Mensaje `listen` (Servidor -> Cliente):**
  ```json
  {
    "type": "listen",
    "state": "start",
    "mode": "auto"
  }
  ```
- **Mensaje `iot_states` (Cliente -> Servidor):**
  ```json
  {
    "type": "iot_states",
    "states": [
      {
        "name": "Speaker",
        "state": { "volume": 70 }
      }
    ]
  }
  ```
- **Tramas binarias:** Paquetes de audio Opus o PCM con encabezado de secuencia y carga útil de hasta 32KB.

### Contrato MCP (Model Context Protocol - JSON-RPC 2.0)
- **Solicitud `tools/list`:** Devuelve lista de herramientas con `name`, `description` e `inputSchema`.
- **Solicitud `tools/call`:** Invoca una herramienta con `name` y `arguments`, retornando `content` con texto o datos.

### Interfaz HAL de Mocks
- `AudioMockInterface`: Métodos `writeChunk(buffer: Buffer): void`, `readChunk(): Buffer | null`, `setVolume(level: number): void`.
- `DisplayMockInterface`: Métodos `drawText(text: string): void`, `setEmotion(emotion: string): void`, `getRenderLog(): string[]`.
- `StateMachineMockInterface`: Métodos `transition(event: string): DeviceState`, `getState(): DeviceState`.

## 3. Requisitos no funcionales y modos de falla

Cada fila lleva un criterio C* de la sección 4 o `N/A — <motivo>`. Una fila vacía bloquea el paso Definir -> Implementar.

| Dimensión | Requisito (número, límite o política) | C* o N/A |
|-----------|----------------------------------------|----------|
| Volumen / tamaño máximo de entrada | Buffer máximo de audio 32KB por chunk; payload JSON máximo 64KB | C3 |
| Tiempo objetivo / SLA | Suite de tests unitarios y simulación completa en < 10 segundos | C4 |
| Memoria / recursos | Uso de memoria RAM de simuladores y mocks < 128MB en ejecución de test | C5 |
| Límites externos (rate limit, cuotas, timeouts) | Timeout de conexión WebSocket simulado a 5s con retroceso exponencial | C6 |
| Formato y encoding de entrada | Validación estricta de UTF-8 en mensajes JSON; rechazo de tramas corruptas | C7 |
| Concurrencia (ejecuciones simultáneas, orden) | Procesamiento secuencial garantizado en cola de eventos de estado | C8 |
| Idempotencia / reintentos / duplicados | Identificador único por mensaje de protocolo y descarte de tramas duplicadas | C9 |
| Fallo parcial (abortar, continuar, reportar) | Fallback graceful ante caída de conexión; retorno automático a estado Standby | C10 |
| Rollback / recuperación | Entorno de software/simulación efímero sin mutación persistente en disco | N/A — Tests aislados en memoria/sandbox efímero sin estado persistente |
| Datos sensibles / retención | Cero credenciales reales o secretos en repo; uso de mocks y variables de entorno | N/A — No se almacenan claves privadas ni tokens de producción en el repositorio |
| Observabilidad (logs, métricas, alertas) | Registro estructurado de eventos y transiciones de estado (ERROR, WARN, INFO) | C11 |

## 4. Criterios de aceptación (verificables)

Cada criterio debe poder probarse sin juicio subjetivo del humano. Cada C* tiene al menos un test cuyo nombre contiene su ID (ej. `it('C3: …')`); `sdd-check-criteria` lo comprueba.

| ID | Criterio | Cómo se prueba (evidencia) |
|----|----------|----------------------------|
| C1 | [ ] Toolchain y estructura del proyecto configurada con manifiesto reproducible y repositorio xiaozhi integrado | `npm run lint && npm run typecheck` retornan exit 0 |
| C2 | [ ] Comandos de verificación (lint, typecheck, test) ejecutables y en verde sin requerir hardware físico | `npm test` ejecuta suite de pruebas unitarias con exit 0 |
| C3 | [ ] Validación de límites de tamaño de entrada (audio 32KB y JSON 64KB) | Test automatizado `C3: rechaza entradas que superan límites de tamaño` |
| C4 | [ ] Tiempo de ejecución de suite de pruebas unitarias y simuladores inferior a 10s | Test automatizado `C4: suite completa ejecuta en menos de 10s` |
| C5 | [ ] Uso de memoria de mocks y simuladores acotado bajo 128MB | Test automatizado `C5: memoria heap se mantiene bajo 128MB` |
| C6 | [ ] Manejo de timeouts y política de reintentos en mock de red | Test automatizado `C6: timeout de conexion y reintento exponencial` |
| C7 | [ ] Validación estricta de encoding UTF-8 y rechazo de tramas corruptas | Test automatizado `C7: rechaza payload con encoding invalido o corrompido` |
| C8 | [ ] Procesamiento ordenado y secuencial en cola de eventos de máquina de estados | Test automatizado `C8: procesamiento secuencial garantizado de eventos` |
| C9 | [ ] Detección y descarte de mensajes de protocolo duplicados | Test automatizado `C9: descarte idempotente de tramas duplicadas` |
| C10 | [ ] Modo de recuperación graceful ante desconexión de red a estado Standby | Test automatizado `C10: transicion graceful a Standby ante desconexion` |
| C11 | [ ] Logging estructurado de transiciones de estado del dispositivo | Test automatizado `C11: emision de logs estructurados con nivel y marca temporal` |

## 5. Gates humanos

- [ ] Ninguno
- [x] Sí: CI workflows (`.github/workflows/sdd-verify.yml`)

**Aprobaciones** (las escribe solo el humano; `sdd-diff-guard` devuelve exit 3 si el diff toca una ruta con gate que no figura acá):

- Aprobado: `.github/workflows/sdd-verify.yml` — 2026-11-30 — pablo
