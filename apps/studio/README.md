# Barlo Studio

App estática **Next.js** (`output: 'export'`) + **Tailwind CSS** (modo oscuro por defecto).

## Comandos (desde la raíz del monorepo)

```bash
npm run studio:dev    # http://localhost:3000
npm run studio:build  # apps/studio/dist/
```

## Checklist visual — desktop (`≥ lg`)

- [ ] Header ocupa todo el ancho sin cortes ni bloques flotantes desalineados.
- [ ] Contraste legible: texto principal `zinc-100`, ayudas `zinc-400`, bordes `white/10`.
- [ ] Columna principal y sidebar `sticky` no se solapan al hacer scroll.
- [ ] URLs largas en WebSocket hacen wrap (`break-all`) sin romper el layout.
- [ ] Visor OLED mantiene proporción **2:1** (`128×64`).
- [ ] Emoción con **Preview** activo muestra anillo `cyan` visible.
- [ ] Toggles de capacidades reflejan estado on/off con contraste claro.
- [ ] Mensaje de exportación (ok/error) visible sobre fondo del panel.

## Checklist visual — mobile / tablet (`< lg`)

- [ ] Orden: header → formularios → preview → exportar.
- [ ] Botones y toggles con altura táctil ≥ 44px (`min-h-11`).
- [ ] Sin scroll horizontal en filas de emociones.
- [ ] Importar / descargar accesibles sin perder el contexto del preset.

## UX Fase 2

Ver `specs/barlo-studio/ux-phase2.md`.