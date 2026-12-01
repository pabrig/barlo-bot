# Barlo-Bot (Software-First xiaozhi-esp32)

Entorno de desarrollo, pruebas y simulación desacoplado de hardware físico para [xiaozhi-esp32](https://github.com/78/xiaozhi-esp32).

Este proyecto implementa una arquitectura **software-first** que permite desarrollar, probar e integrar funcionalidades de firmware, protocolos WebSocket, herramientas MCP y máquinas de estados mediante mocks de hardware (HAL simulado) sin requerir una placa ESP32 conectada ni flasheo físico.

## Requisitos de Entorno
- **Node.js**: >= 20.x (probado con v24.x)
- **npm**: >= 10.x
- **Python**: 3.9+ (para scripts y validadores auxiliares de ESP-IDF)

## Estructura del Proyecto
- `src/mocks/`: Mocks de periféricos hardware (`AudioMock`, `DisplayMock`).
- `src/protocol/`: Cliente simulado del protocolo WebSocket de xiaozhi con deduplicación y reconexión.
- `src/mcp/`: Servidor de herramientas MCP bajo estándar JSON-RPC 2.0.
- `src/state/`: Máquina de estados (`DeviceStateMachine`) con procesamiento FIFO y logs estructurados.
- `firmware/xiaozhi-esp32/`: Código fuente de firmware C++ / ESP-IDF integrado de upstream.
- `fixtures/`: Tramas binarias de audio, mensajes JSON-RPC válidos, inválidos y casos de límite de tamaño.
- `tests/`: Suite completa de pruebas automatizadas con trazabilidad a criterios C1–C11.
- `specs/`: Especificaciones formales SDD (`spec.md`, `plan.md`, `tasks.md`, `session.md`).

## Comandos de Verificación (Contrato SDD)

```bash
# Instalación de dependencias
npm install

# Análisis estático y linting
npm run lint

# Verificación de tipos estáticos
npm run typecheck

# Suite de pruebas automatizadas y mocks
npm test

# Demo interactiva por terminal (HAL → WS → MCP → FSM, sin hardware)
npm run demo

# Firmware ESP-IDF (XIAO ESP32-S3 Plus + WebSocket, sin flash)
./scripts/idf-build-barlo.sh --check-only   # valida perfil y catálogo
source $IDF_PATH/export.sh && ./scripts/idf-env-check.sh && ./scripts/idf-build-barlo.sh

Ver `firmware/barlo/board-profiles/xiao-esp32s3-plus.json` y `specs/firmware-idf-build/spec.md` (surrogate `bread-compact-wifi` hasta port dedicado).

# Verificación de trazabilidad C* -> tests
./scripts/sdd-check-criteria

# Verificación de guardrails de diff
./scripts/sdd-diff-guard --phase lote
```
