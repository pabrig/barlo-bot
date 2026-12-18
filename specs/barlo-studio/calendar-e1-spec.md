# Spec: Calendario E.1 — propose/commit + alert (gateway + spike)

- **Estado:** Approved
- **Nivel SDD:** L2
- **Rama / contexto:** `feat/barlo-studio` (extiende MVP2a; preset v1 sin cambios)
- **Origen:** [calendar-mcp-borrador.md](./calendar-mcp-borrador.md)

## 1. Objetivo (E.1)

Backend gateway hospedado (local o deploy): **proponer** eventos de calendario sin escribir en Google, **confirmar** explícitamente y **commitear** a Google Calendar cuando OAuth está configurado. Tras commit exitoso en dev, **empujar** un mensaje `alert` xiaozhi al spike WebSocket para preview OLED en Studio.

## 2. Alcance E.1

- `POST /api/calendar/event/propose` y `POST /api/calendar/event/commit` (JSON).
- Propuestas en disco bajo `BARLO_GATEWAY_DATA_DIR` (TTL 30 min).
- Google Calendar `events.insert` en commit con `confirmed: true` y cuenta `accountId` válida.
- Spike: `POST /api/dev/alert` broadcast a clientes WS; mensaje `type: alert` según websocket.md.
- Studio ws-preview: aplicar `alert` al snapshot OLED.

Fuera de E.1: Outlook, scheduler con lead time real, tools LLM MCP, preset v2 en export Studio (solo schema borrador).

## 3. Criterios de aceptación (E.1)

| ID | Criterio | Cómo se prueba |
|----|----------|----------------|
| CE1 | `propose` persiste borrador y devuelve `proposalId` + `speakableSummary` sin llamar API Google | Test `CE1:` |
| CE2 | `commit` rechazado sin `confirmed: true` | Test `CE2:` |
| CE3 | `commit` rechazado sin `proposalId` vigente | Test `CE3:` |
| CE4 | Payload `alert` del spike incluye `type`, `message`, `emotion`, `status` | Test `CE4:` |
| CE5 | Gateway empuja alert al spike HTTP tras commit (modo dev, spike opcional) | Test `CE5:` integración local |

## 4. Contrato verificación E.1

| # | Comando | Éxito |
|---|---------|-------|
| VE1 | `npm test -- tests/gateway_calendar_e1.test.ts` | exit 0, CE1–CE5 |
| VE2 | `npm run typecheck` | exit 0 |
| VE3 | `npm test` | exit 0 |

## 5. Gates humanos

- [ ] Merge gateway a producción (sin cambio respecto borrador)
- OAuth client secrets solo en `.env`