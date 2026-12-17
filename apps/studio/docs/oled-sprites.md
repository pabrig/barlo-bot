# Sprites OLED (ojos) para Barlo

Referencia visual: óvalos verticales blancos sobre negro (estilo dispositivo) y variantes tipo lámina de emociones.

## ¿Tenés que crearlos ya?

**No** para seguir usando Studio: el preview dibuja placeholders en canvas.  
**Sí** cuando flashees firmware con tus propias caras en lugar de los assets xiaozhi.

## Formato recomendado (firmware SH1106 128×64)

| Requisito | Valor |
|-----------|--------|
| Tamaño lógico | **128 × 64 px** por emoción (un frame) |
| Color | **Monocromo**: blanco `#FFFFFF` sobre fondo **negro** `#000000` (sin grises; el OLED es 1-bit) |
| Ojos | Zona útil ~**y 8–44**, centrados horizontalmente (como tu foto de óvalos) |
| Leyenda | En firmware el texto suele ser **blanco** también; el verde “terminal” del Studio es solo preview UX |
| Archivo | **PNG** indexado o 1-bit por sprite, o **hoja** PNG con celdas 128×64 |
| Nombre | Debe coincidir con `assetKey` del preset (p. ej. `emo_happy.png` según cómo empaquetes el bundle) |

## Si usás una lámina (como tu grid de emociones)

1. Exportá cada celda como **128×64** individual **o** una sprite sheet con grilla fija y un manifiesto (futuro).
2. Mantené el mismo “peso” visual: trazos gruesos, bordes redondeados, **sin boca** si ese es el diseño Barlo.
3. Estados MVP del preset: `neutral`, `happy`, `sad`, `angry`, `surprised` — podés mapear más moods al mismo `assetKey` hasta ampliar el schema.

## Herramientas

- Figma / Affinity: artboard 128×64, export PNG.
- Aseprite: útil para pixel art y export por frame.
- Para validar en desktop: import temporal en Studio (futuro) o convertir a formato del paquete `xiaozhi-assets` que uses en IDF.

## Lo que no hace falta para este spike

- SVG animado en Studio (el canvas es procedural).
- Video o GIF en el preset JSON.
- Commitear PNG con secretos o URLs de producción.