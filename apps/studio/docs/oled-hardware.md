# Pantalla OLED Barlo (preview vs hardware)

Fuente de verdad del plan: `firmware/barlo/hardware/inventory.json`.

## Hardware planificado

| Capacidad | Valor |
|-----------|--------|
| Controlador | **SH1106** (compatible SSD1306 con offset de columna) |
| Resolución | **128 × 64** píxeles |
| Color | **1-bit**: píxel encendido = blanco, apagado = negro |
| Bus | I2C (1,3″ típico) |
| Escala grises / color | **No** en el panel físico |

## Qué implica para la UI

1. **Una línea de pie** (~8 px de alto de fuente) ≈ **14–18 caracteres** útiles en 128 px con fuente fija mono (como en firmware).
2. **Zona superior (~y 0–45)**: sprites de ojos, iconos de clima, números grandes (temperatura). Sin anti-aliasing suave fiable: conviene **sprites 1-bit** o trazos gruesos.
3. **Subtítulos del servidor** (xiaozhi `tts` / `stt`): el firmware suele pintarlos en blanco en la franja inferior; el **verde “terminal” del Studio era solo decoración** — el preview ahora prioriza **blanco sobre negro** como en placa.
4. **`glyphPush` en preset**: si está activo en capacidades, el dispositivo puede recibir texto dinámico; el ancho útil sigue siendo 128 px.
5. **Studio** escala ×3 en el monitor; en el JSON del preset las coordenadas lógicas siguen siendo **128×64**.

## Referencias en el repo

- Emociones → `assetKey` + sprites en flash.
- Protocolo texto: `firmware/xiaozhi-esp32/docs/websocket.md` (`stt`, `tts`, `alert`).
- Port SH1106 upstream: ver `xiaozhiUpstreamHints.displaySh1106` en el inventario.