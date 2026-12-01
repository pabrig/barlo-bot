# Plan técnico: Software Bootstrap y Entorno Simulado xiaozhi-esp32

## 1. Enfoque y archivos / áreas afectadas

Cada ruta entre backticks es un prefijo permitido; `sdd-diff-guard` avisa si el lote toca archivos fuera de estas áreas.

- `package.json` — manifiesto raíz de dependencias y scripts de verificación (`lint`, `typecheck`, `test`).
- `package-lock.json` — archivo de bloqueo de dependencias determinísticas.
- `tsconfig.json` — configuración del compilador TypeScript para arneses y mocks.
- `eslint.config.mjs` — reglas de análisis estático y linting.
- `src/` — implementación de simuladores y mocks HAL (`AudioMock`, `DisplayMock`, `ProtocolClient`, `McpServer`).
- `firmware/` — código base del repositorio [xiaozhi-esp32](https://github.com/78/xiaozhi-esp32).
- `tests/` — suite de pruebas automatizadas unitarias y de integración simulada cubriendo C1 a C11.
- `fixtures/` — datos de prueba (tramas de audio simuladas, mensajes JSON-RPC, payloads inválidos y límites de tamaño).
- `.github/workflows/` — configuración del pipeline de CI automatizado (`sdd-verify.yml`).

## 2. Contrato de verificación (obligatorio)

Comandos **exactos** del proyecto para el flujo de software-first.

| # | Comando | Éxito esperado | Cubre criterios |
|---|---------|----------------|-----------------|
| V0 | `./scripts/sdd-check-criteria` | exit 0 | todos los C* |
| V0b | `./scripts/sdd-diff-guard --phase lote` | exit 0 (3 = gate humano pendiente) | contrato intacto, tests no debilitados |
| V1 | `npm run lint` | exit 0 | C1 |
| V2 | `npm run typecheck` | exit 0 | C1 |
| V3 | `npm test` | exit 0 | C1, C2, C3, C4, C5, C6, C7, C8, C9, C10, C11 |

Cada requisito no funcional con C* lleva un V* que **falla** al superar el umbral:
- C3: `npm test` falla si los fixtures que exceden 32KB/64KB no son rechazados.
- C4: `npm test` falla si el tiempo de ejecución excede 10 segundos.
- C5: `npm test` falla si la memoria heap excede 128MB.
- C6: `npm test` falla si el timeout no expira a los 5s o no se ejecuta la política de reintentos.
- C7: `npm test` falla si payloads con bytes corruptos o no UTF-8 son procesados sin error.
- C8: `npm test` falla si los eventos se procesan fuera del orden FIFO esperado.
- C9: `npm test` falla si un mensaje con ID duplicado es procesado más de una vez.
- C10: `npm test` falla si ante desconexión el estado no pasa a Standby.
- C11: `npm test` falla si no se emiten logs con formato estructurado y nivel correspondiente.

## 3. Mapa de comportamiento

```text
[Inicio de Sesión / Test Runner]
   │
   ▼
[Inicialización de Mocks HAL] ── (AudioMock, DisplayMock, NetworkMock)
   │
   ▼
[ProtocolClient xiaozhi] ────── Handshake WebSocket ("hello" -> "listen")
   │
   ├──> Envío/Recepción de Tramas de Audio (Opus/PCM chunks <= 32KB)
   ├──> Interacción con McpServer (JSON-RPC tools/list, tools/call)
   └──> Transiciones de Estado en DeviceStateMachine (Standby <-> Listening <-> Speaking)
   │
   ▼
[Verificación de Mocks & Aserciones] ── Log estructurado y consumo de memoria
```

## 4. Guardrails del repositorio (pilar Tan)

Inventario de barreras **mecánicas** ya disponibles en este repo (`GUARDRAILS.md`).

| ID | Nivel (1–6 pirámide) | Mecanismo | Comando / ubicación | Qué impide |
|----|----------------------|-----------|---------------------|------------|
| G1 | 3 — CI/test | CI de verificación | `.github/workflows/sdd-verify.yml` | Merge con V* en rojo |
| G2 | 2 — lint | ESLint / análisis estático | `npm run lint` | Errores de sintaxis y tipado |
| G3 | 3 — CI/test | Trazabilidad C* -> test | `./scripts/sdd-check-criteria` | Criterio C* sin test |
| G4 | 3 — CI/test | Diff guard | `./scripts/sdd-diff-guard` | Contrato editado fuera de Definir, tests borrados/salteados, umbrales bajados, gates sin aprobar |

**Nuevos guardrails previstos por esta feature:**
- Configuración estricta de TypeScript (`noImplicitAny`, `strictNullChecks`) para prevenir errores de tipo en los mocks de protocolo.
- Timeout estricto en tests para garantizar que ningún mock cuelgue el pipeline.

## 5. Riesgos y rollback

- **Riesgo:** Incompatibilidad de payloads simulados con versiones futuras de firmware xiaozhi-esp32.
  - **Mitigación:** Mocks modelados siguiendo exactamente las estructuras de `main/protocols/` y `main/mcp_server.h` del repositorio oficial.
- **Rollback:** `git checkout main` o `git revert <commit>`, volviendo al estado limpio previo sin efectos colaterales.

## 6. Orquestación de esta feature

Aplica `specs/_bridge/PLAYBOOK.md`:
1. **Definir:** Antigravity prepara specs, plan, tasks y session; commit con prefijo `definir:` sobre `specs/`.
2. **Implementar:** Cursor implementa lote por lote, ejecuta V*, deja evidencia y añade fila `pendiente`.
3. **Criticar:** Grok Build CLI audita el diff y emite fila con veredicto `PASS` o `FAIL`.
4. **Cerrar:** Cursor verifica `post-critica`, marca `[x]` en las tareas del lote y registra evidencia.
