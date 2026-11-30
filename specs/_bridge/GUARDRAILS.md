# GUARDRAILS.md — Barreras ejecutables (agnóstico)

**Usar cuando:** decidir dónde poner una corrección o diseñar cierre de feature.

Tan: *confianza sube de abajo hacia arriba — arquitectura y checks ejecutables primero; prose al final.*

---

## Pirámide (de más fuerte a más débil)

| Nivel | Qué es | Ejemplos agnósticos |
|-------|--------|---------------------|
| **1. Arquitectura / tipos** | Límites que el compilador o estructura imponen | Módulos, capas, tipos que excluyen estados inválidos |
| **2. Lint / análisis estático** | Reglas automáticas en CI o pre-commit | ESLint, ruff, clippy, custom rules |
| **3. Tests / CI** | Comportamiento esperado con exit ≠ 0 si falla | Unit, integration, contract tests |
| **4. Contrato de verificación** | Comandos en `plan.md` que el agente ejecuta | `VERIFICATION.md` |
| **5. Proceso SDD** | `spec.md`, gates, evidencia en `tasks.md` | No inventar requisitos |
| **6. Prose** | `AGENTS.md`, reglas Cursor, skills | Juicio que no cabe en 1–4 |

**Regla:** cada corrección repetida **sube** en la pirámide hasta encontrar mecanismo. No añadir nivel 6 si cabe en 1–3.

---

## Inventario en `plan.md` (obligatorio L1+)

En cada feature, sección **Guardrails del repositorio** (ver plantilla en `plan.template.md`):

| ID | Mecanismo | Comando / dónde | Qué impide |
|----|-----------|-----------------|------------|
| G1 | … | `npm run lint` | … |

Si el repo no tiene CI aún, la Fase 0 de `tasks.md` lo crea desde `templates/ci.template.yml` (`sdd-init` lo copia). Mientras tanto, documentar **vacío + deuda** y al menos contrato V* manual.

---

## Paradas obligatorias (stop the line)

El agente **no** continúa ni mergea sin humano cuando:

- Migración / borrado destructivo
- Producción / deploy
- Secretos, auth, pagos, PII
- Producto no especificado en `spec.md`
- Comando del contrato **en rojo después de implementar**. El rojo de TDD (test escrito antes que el código que lo satisface) es esperado y no para la línea
- **Dos intentos** con el mismo enfoque fallidos (`FEEDBACK-LOOP.md`). Un `FAIL-flaky` no cuenta como intento; tres seguidos en el mismo V* sí paran
- Token, clave o credencial literal en un archivo del repo o enlazado a él (`sdd-init` corta si lo detecta en `mcp.json`)
- `sdd-diff-guard` en exit 3: el diff toca una ruta con gate (migraciones, `.sql`, `.env*`, Dockerfile, infra/deploy, workflows de CI) sin línea `- Aprobado: \`ruta\`` en `spec.md`. Esa línea la escribe solo el humano

## Diff como guardrail

`./scripts/sdd-diff-guard` compara contra el último commit con PASS en `session.md` (en CI, contra la base del PR). Es mecánico y binario; no reemplaza el juicio del crítico sobre la calidad de los tests, lo acota.

| Fase | Qué impide |
|------|------------|
| `definir` | Que Definir toque algo fuera de `specs/` |
| `lote` | Árbol sin commitear; filas V*/C* cambiadas fuera de un commit `definir:`; tests borrados, `.only`/`.skip`; C* que pierde su test; umbrales de cobertura/mutación modificados; gates sin aprobar. Avisa (sin fallar) archivos fuera de la sección 1 del plan |
| `post-critica` | Que el crítico edite algo distinto de `session.md` o reescriba filas del historial |
| `ci` | Lo mismo que `lote` sobre el PR completo; los gates salen como warning para el revisor |

No se reescribe historia (rebase, amend, force-push) sobre commits citados en `session.md`: el diff guard falla si el commit del último PASS no existe.

Límite conocido: el script no sabe quién escribió un commit. La separación de roles se apoya en la convención `definir:` y en que las líneas `Aprobado:` las escriba el humano; si eso se rompe, lo detecta la revisión del PR, no el script.

---

## Comentarios de la IA

La fuente de consulta de la próxima implementación es `specs/<feature>/` (`spec.md`, `plan.md`, `decisions.md` si existe). Un comentario en el código no lo es.

Cursor no agrega comentarios que narran el cambio, el ticket o lo que el código ya dice. Un comentario cabe solo si el código no muestra un invariante, un peligro o un workaround: una línea, al lado de esa línea.

Si ese porqué tiene que sobrevivir a la sesión, se escribe en el spec o en `decisions.md`, no en el comentario.

Grok, al criticar, trata un diff de comentarios-narración como FAIL. El aviso pide sacarlos. El detalle operativo está en `VERIFICADOR.md`.

Hasta que un repo tenga un lint que lo impida, este control es el veredicto, no una regla de estilo nueva en cada archivo.

## De comentario de review a guardrail

Si el mismo comentario en PR aparece **dos veces** en el proyecto:

1. Abrir issue o línea en `decisions.md`.
2. Implementar **nivel 1–3** de la pirámide.
3. Referenciar en `plan.md` G* de la feature que lo tocó.

---

## PR como formulario de prueba

Usar `.github/PULL_REQUEST_TEMPLATE.md` (plantilla en `~/.ai-bridge/templates/`).

El merge gate: **CI verde (`.github/workflows/sdd-verify.yml`) + PASS de Grok en `session.md` + evidencia en PR**, no “confiá en mi resumen”. El CI ejecuta los mismos V* que el agente, así el crítico no es el único gate.

---

## Autonomía vs blast radius

| Entorno | Rung máximo razonable sin eval/guardrails extra |
|---------|-----------------------------------------------|
| Sandbox / feature flag / throwaway | Autopilot |
| Lib/producto compartido | Draft |
| Prod / datos reales | Investigate o Draft + humano |

Subir rung documentado en `spec.md` solo con contrato verde y eval de gobernanza al día si hubo cambios en `_bridge`.