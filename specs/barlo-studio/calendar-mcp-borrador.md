# Borrador — Calendarios, OAuth y MCP (extensión barlo-studio)

- **Estado:** Borrador (pendiente `definir:` formal + gate humano MVP2b)
- **Nivel objetivo:** L2 (cuando se active como lote)
- **Relación:** extiende [spec.md](./spec.md) MVP2a; **no modifica** C1–C8 del preset v1 hasta preset v2 aprobado

## 1. Objetivo

Permitir que el usuario **agende y consulte eventos por voz** en Barlo, con **varias cuentas** (Google, Microsoft Outlook, Apple/iCloud), recordatorios por **voz (TTS) + OLED (`alert`)**, backend **auto-hospedado** por el usuario, y **confirmación explícita** antes de crear o modificar eventos.

Barlo Studio configura **preferencias y enlaces** (sin secretos). OAuth y herramientas de calendario viven en el **servicio backend** que ya atiende WebSocket xiaozhi.

## 2. Decisiones de producto (cerradas en borrador)

| # | Tema | Decisión |
|---|------|----------|
| 1 | Proveedores | **Google**, **Microsoft Outlook**, **Apple** (vía CalDAV / iCloud según API disponible) |
| 2 | Cuentas | **Varias** cuentas y/o servicios por usuario; cada una con alias visible y calendario(s) seleccionables |
| 3 | Recordatorio | **Voz + OLED** (mensaje `alert` + TTS opcional en el mismo instante) |
| 4 | Infra | Backend **hospedado por el usuario** (self-hosted); Studio apunta URL base del servicio |
| 5 | Crear evento | Siempre **flujo con confirmación** (proponer → usuario confirma por voz → commit) |

## 3. Alcance

### En alcance (MVP calendario)

- OAuth por proveedor en el **backend**; almacenamiento seguro de refresh tokens **solo servidor**.
- Herramientas de calendario invocadas por el **LLM en el gateway** (no en el ESP32).
- Scheduler en backend: dispara recordatorios vía WebSocket (`alert`, `tts`).
- Studio: UI para **URL del backend**, preferencias de recordatorio (ej. 10 min antes), vista previa OLED de `alert`, lista de integraciones **referencia** (ids/nombres, sin tokens).
- Preset **v2** (futuro): `integrations.calendars[]` con `provider`, `accountLabel`, `calendarId` **referencia**; lead times; `confirmPolicy: "always"`.

### Fuera de alcance (inicial)

- Tokens OAuth en `barlo-preset-v1.json` o en git.
- Ejecutar Google API **directamente en el firmware**.
- Push móvil nativo (solo voz + OLED del dispositivo en este borrador).
- Sincronización bidireccional completa (conflictos, invitaciones externas avanzadas) — iteración posterior.

## 4. Arquitectura

```text
[Voz usuario] → [ESP32 Barlo] ⇄ WebSocket ⇄ [Backend hospedado]
                                      ├─ LLM + STT/TTS
                                      ├─ OAuth store (multi-cuenta)
                                      ├─ Calendar tools (Google / Graph / CalDAV)
                                      └─ Scheduler → alert/tts → dispositivo

[Browser Studio] → config estática + opcional “Abrir panel OAuth” → URL del backend
```

### Roles MCP (alineado a xiaozhi)

| Rol | Quién | Calendario |
|-----|--------|------------|
| MCP **servidor** en **dispositivo** | ESP32 | Herramientas **locales** (audio, LED, …) — sin Google |
| MCP **cliente** hacia dispositivo | Backend | `tools/call` a tools del ESP |
| **Tools de calendario** | **Backend** (servidor lógico para el LLM) | Crear/listar/proponer eventos con OAuth del usuario |

El LLM del gateway usa tools de calendario **en el servidor**. El dispositivo solo recibe **resultados conversacionales** y **alertas programadas**.

### Flujo agendar (con confirmación)

1. Usuario: “Agendá reunión con Juan el martes a 15.”
2. STT → LLM → `calendar.event.propose` (servidor): devuelve borrador (título, inicio, fin, cuenta, calendario).
3. TTS: “¿Confirmo reunión con Juan el martes 17 a las 15:00 en tu calendario Trabajo Google?”
4. Usuario: “Sí” / “Confirmá” → `calendar.event.commit` con `proposal_id`.
5. TTS + OLED caption de éxito; scheduler registra recordatorio.

Cancelación o corrección antes del commit: “No, ponelo a las 16” → nuevo `propose`, sin `commit` hasta confirmación.

### Flujo recordatorio

1. Scheduler (backend) detecta `event_start - lead_time`.
2. Si el dispositivo tiene sesión WS abierta (o política de reconexión definida en implementación):
   - `{"type":"alert","status":"…","message":"…","emotion":"neutral"}`  
   - `tts` con el mismo texto (voz + OLED).
3. OLED: línea de pie + opcional emoción (ver `apps/studio/docs/oled-hardware.md`).

## 5. Proveedores y multi-cuenta

| Provider id | API / protocolo | Notas |
|-------------|-----------------|--------|
| `google` | Google Calendar API v3 | OAuth 2.0 estándar |
| `microsoft` | Microsoft Graph (Outlook calendar) | OAuth Azure app |
| `apple` | CalDAV (iCloud) | Apple no expone Calendar REST público como Google; típicamente **app-specific password** o CalDAV + documentación de limitaciones en implementación |

Modelo **usuario** (backend):

```json
{
  "userId": "…",
  "calendarAccounts": [
    {
      "id": "acc-uuid",
      "provider": "google",
      "label": "Trabajo",
      "defaultCalendarId": "primary",
      "linkedAt": "…"
    },
    {
      "id": "acc-uuid-2",
      "provider": "microsoft",
      "label": "Personal Outlook",
      "defaultCalendarId": "…"
    }
  ]
}
```

- Un usuario puede tener **N entradas** en `calendarAccounts`.
- El LLM elige cuenta/calendario por **label**, por defecto del preset, o pregunta si hay ambigüedad.

## 6. Contrato herramientas (backend ↔ LLM)

Nombres ilustrativos; versión final en `definir:` commit.

| Tool | Propósito |
|------|-----------|
| `calendar.accounts.list` | Cuentas enlazadas + calendarios legibles |
| `calendar.events.list` | Próximos eventos (filtro ventana) |
| `calendar.event.propose` | Borrador **sin** escribir en API; retorna `proposal_id` + resumen hablable |
| `calendar.event.commit` | Crea evento tras confirmación (`proposal_id`) |
| `calendar.event.cancel` | Cancela `proposal_id` pendiente o evento ya creado (con confirmación si aplica) |

Invariantes:

- `commit` **rechazado** sin `proposal_id` vigente o sin flag de confirmación en sesión.
- Toda mutación pasa por **propose → confirmación vocal → commit**.

## 7. Barlo Studio (extensión UI / preset)

MVP2a **no** implementa esto; borrador para preset v2:

| Campo Studio / preset | Contenido |
|-----------------------|-----------|
| `services.voiceBackendUrl` | URL pública del backend hospedado (HTTPS/WSS) |
| `integrations.calendars` | Lista de **preferencias**: provider, `accountLabel`, `calendarId` opcional, `enabled` |
| `reminders.defaultLeadMinutes` | Ej. `[10, 60]` |
| `reminders.channels` | `["voice", "oled"]` fijo en MVP |
| `confirmPolicy` | `"always"` |

Studio **no** almacena refresh tokens; botón “Gestionar cuentas” → abre `{voiceBackendUrl}/oauth` o ruta equivalente en el panel hospedado.

## 8. Secretos y gates humanos

| Secreto | Dónde |
|---------|--------|
| OAuth client id/secret Google, Azure, etc. | Env del **backend** hospedado |
| Refresh tokens por cuenta | BD/volumen backend cifrado |
| `BARLO_WS_TOKEN` / device token | NVS / preset conexiones (ya existente) |

Gates:

- [ ] Aprobación humana antes de merge de `services/barlo-gateway/` a producción
- [ ] Aprobación líneas `- Aprobado:` en spec si el diff toca `.env`, workflows deploy, etc. (diff-guard)

## 9. Fases sugeridas (post-MVP2a)

| Lote | Entregable |
|------|------------|
| E0 | Spec formal (`definir:`), preset v2 schema borrador |
| E1 | Backend: OAuth Google + una cuenta; `propose`/`commit`; confirmación en prompt sistema |
| E2 | Multi-cuenta + Outlook; scheduler + `alert` spike hacia Studio/dispositivo |
| E3 | Apple CalDAV (alcance acotado); Studio sección Integraciones |
| E4 | Tests contrato tools + E2E voz simulada (sin secretos en CI) |

## 10. Trazabilidad

| Artefacto | Uso |
|-----------|-----|
| [websocket.md](../../firmware/xiaozhi-esp32/docs/websocket.md) | `alert`, `tts`, `listen` |
| [mcp-protocol.md](../../firmware/xiaozhi-esp32/docs/mcp-protocol.md) | MCP dispositivo vs gateway |
| [plan.md](./plan.md) Lote D | Backend genérico MVP2b |
| [decisions.md](./decisions.md) | Filas calendario |

## 11. Abierto para `definir:`

- Política si el dispositivo está offline en el instante del recordatorio (cola, push al reconectar, múltiples lead times).
- Límites Apple/iCloud (2FA, app-specific password) en UX del panel OAuth.
- Idioma de confirmación (`es-AR` vs locale del preset).