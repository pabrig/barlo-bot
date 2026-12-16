# Decisiones — barlo-studio

| Fecha | Decisión | Motivo |
|-------|----------|--------|
| 2025-12-16 | App **estática** (Vite) en `apps/studio/`, sin backend en MVP2a | Avanzar sin hardware ni servidor; export JSON manual |
| 2025-12-16 | Preview vía **`src/mocks/display.ts`** compartido | Una sola semántica con tests software-bootstrap |
| 2025-12-16 | Pantalla preview **128×64** alineada a `inventory.json` SH1106 | Coherencia con hardware planificado |
| 2025-12-16 | Rama **`feat/barlo-studio`** separada de firmware | PRs independientes; firmware en PR #1 |