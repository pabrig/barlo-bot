# Barlo Gateway (self-hosted)

Servicio HTTP para **OAuth de calendario** (Google primero), almacenamiento de refresh tokens en disco y API mínima para Studio / el LLM del gateway.

No comparte proceso con el spike WebSocket todavía; en producción conviene un solo binario o reverse proxy (`/ws` → spike, `/oauth` → gateway).

## Arranque local

```bash
cp .env.example .env   # si aún no tenés .env
# Completá GOOGLE_OAUTH_* (ver abajo)
npm run gateway:dev
```

Abrí `http://127.0.0.1:8787/` y **Conectar Google Calendar**.

### Barlo Studio en la misma URL

```bash
npm run studio:build:gateway
npm run gateway:dev
```

Studio queda en **`http://127.0.0.1:8787/studio/`** (mismo origen que OAuth y `/api/calendar/accounts`).

Para desarrollo UI con hot reload: `npm run studio:dev` en `:3000` y gateway en `:8787` (CORS habilitado para orígenes locales en la API de cuentas).

## Google Cloud Console

1. [Google Cloud Console](https://console.cloud.google.com/) → proyecto → **APIs & Services** → **Credentials**.
2. **OAuth client ID** → tipo **Web application**.
3. **Authorized redirect URIs**: debe coincidir con `GOOGLE_OAUTH_REDIRECT_URI` o con  
   `{BARLO_GATEWAY_PUBLIC_URL}/oauth/google/callback` (por defecto `http://127.0.0.1:8787/oauth/google/callback`).
4. Habilitá **Google Calendar API** en el mismo proyecto.

Variables en `.env` (raíz del repo):

| Variable | Descripción |
|----------|-------------|
| `GOOGLE_OAUTH_CLIENT_ID` | Client ID |
| `GOOGLE_OAUTH_CLIENT_SECRET` | Client secret |
| `GOOGLE_OAUTH_REDIRECT_PATH` | Opcional; default `/oauth/google/callback` |
| `BARLO_GATEWAY_PUBLIC_URL` | URL que Google redirige (debe ser la registrada) |
| `BARLO_GATEWAY_HOST` | Bind (default `127.0.0.1`) |
| `BARLO_GATEWAY_PORT` | Puerto (default `8787`) |
| `BARLO_GATEWAY_DATA_DIR` | Carpeta de tokens (default `.barlo-gateway/`, gitignored) |

Multi-usuario en el scaffold: query `?user=<id>` en OAuth start y en `GET /api/calendar/accounts`.

## API (scaffold)

| Método | Ruta | Descripción |
|--------|------|-------------|
| GET | `/health` | Estado del servicio |
| GET | `/` | Panel HTML de desarrollo |
| GET | `/oauth/google/start?user=&label=` | Inicia OAuth |
| GET | `/oauth/google/callback` | Callback de Google |
| GET | `/api/calendar/accounts?user=` | Cuentas vinculadas **sin** tokens |
| POST | `/api/calendar/event/propose` | Borrador de evento (`proposalId`, `speakableSummary`) |
| POST | `/api/calendar/event/commit` | Crea en Google si `confirmed: true`; opcional push `alert` al spike |

Spike (dev): `POST /api/dev/alert` con `{ "message", "emotion", "status" }` → broadcast WebSocket (`type: alert`).

Próximos pasos: scheduler con lead time, tools LLM, Outlook y CalDAV.

Ver `specs/barlo-studio/calendar-mcp-borrador.md`.