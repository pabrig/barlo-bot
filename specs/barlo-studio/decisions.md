# Decisiones — barlo-studio

| Fecha | Decisión | Motivo |
|-------|----------|--------|
| 2025-12-16 | App **estática** (Next export) en `apps/studio/`, sin backend en MVP2a | Avanzar sin hardware ni servidor; export JSON manual |
| 2025-12-18 | E.0: `calendar-e1-spec.md` + preset v2 schema borrador; gateway en `/studio/` | Mismo origen OAuth + Studio; CE* para propose/commit |
| 2025-12-16 | Preview vía **`src/mocks/display.ts`** compartido | Una sola semántica con tests software-bootstrap |
| 2025-12-16 | Pantalla preview **128×64** alineada a `inventory.json` SH1106 | Coherencia con hardware planificado |
| 2025-12-16 | Rama **`feat/barlo-studio`** separada de firmware | PRs independientes; firmware en PR #1 |
| 2025-12-16 | **Next.js 15** (`output: 'export'`) + Tailwind en lugar de Vite para Fase 2 UX | Brief UI dark + estático sin backend; `lib/` compartido con tests |
| 2025-12-16 | **Spike WS** `services/barlo-ws-spike` + `npm run ws:spike` (L0, sin SDD Lote D) | Probar protocolo xiaozhi sin placa; producción sigue en MVP2b |
| 2025-12-16 | Studio **live preview** vía `ws-preview-bridge` + token en query | Cableado spike → OLED animado; PNG opcionales en `public/oled-sprites/` |
| 2025-12-17 | **OpenWeather** Current Weather API para vista clima (vía proxy spike, key en `.env`) | Studio estático no expone `appid`; dispositivo futuro usará MCP/backend |
| 2025-12-17 | **Calendarios:** Google + Outlook + Apple; **multi-cuenta**; recordatorio **voz+OLED**; backend **self-hosted**; **confirmación** antes de commit | Borrador [calendar-mcp-borrador.md](./calendar-mcp-borrador.md); tools en servidor, OAuth fuera del preset |