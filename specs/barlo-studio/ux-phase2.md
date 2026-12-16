# Barlo Studio — Propuesta UX/UI Fase 2

## Decisiones de jerarquía

1. **Header de taller:** título + una línea de contexto hardware (`XIAO ESP32-S3 Plus`, `128×64`, `SH1106`) en monoespaciada; ancho completo, borde inferior único.
2. **Flujo principal:** Perfil → Conexiones → Capacidades → Emociones; el usuario configura de lo general a lo expresivo.
3. **Columna de validación:** Preview + Exportar fijos en desktop (`sticky`) para feedback continuo sin perder el formulario.

## Espaciado y color (dark)

| Token | Uso |
|-------|-----|
| `#0b0e14` | Fondo base |
| `#111622` | Paneles y header |
| `#0d121c` | Campos y filas de emoción inactivas |
| `border-white/10` | Bordes sutiles |
| `indigo-500` | Acción primaria (estilo Troko-Desk, acento índigo en lugar de verde) |
| Sans system | Etiquetas y descripciones |
| `font-mono` | IDs, URLs, `assetKey`, dimensiones, log |

## Responsividad

- **`lg:grid-cols-12`:** contenido `7–8` / sidebar `4–5`.
- **`< lg`:** columna única; preview antes de exportar para ver resultado tras editar emociones.
- **Touch:** controles `min-h-11`, toggles de capacidad como tarjetas completas.

## Fase 2 funcional (Lote 2)

- **Importar JSON** con re-validación Ajv (mismo schema que export).
- **Borrador `localStorage`** (`barlo-studio-draft-v1`), debounce 400 ms; aviso de que el token solo vive en el navegador.
- **Restaurar valores por defecto** borra borrador local.

## Stack

Next.js 15 App Router, export estático, React 19, Tailwind 3. Lógica compartida con tests en `apps/studio/lib/` (`DisplayMock` desde `src/mocks/display.ts`).