# Hardware Barlo (inventario planificado)

Información de referencia para el **port de board** futuro (`main/boards/seeed/xiao-esp32s3-plus/` o similar). No altera el build surrogate actual.

Fuente estructurada: [`inventory.json`](inventory.json).

## Stack previsto

| Rol | Pieza | Interfaz | Notas |
|-----|--------|----------|--------|
| MCU | XIAO ESP32-S3 Plus | — | Perfil `board-profiles/xiao-esp32s3-plus.json`, 16 MB flash |
| Pantalla | OLED 1.3″ blanco 128×64 | I2C **SH1106** | Emociones/UI en monocromo; assets y `emotion` vía protocolo WS |
| Salida audio | **MAX98357** 3 W | I2S | Amplificador clase D; no es micrófono |
| Parlantes | 8 Ω 3 W, 30 mm | Analógico desde MAX98357 | ×2; cableado (mono/paralelo) a definir en esquemática |

## Compatibilidad con xiaozhi-esp32

- **SH1106 128×64:** el tree upstream ya contempla `CONFIG_OLED_SH1106_128X64` (p. ej. board `wk-esp32s3-dev`).
- **MAX98357 + mic I2S:** referencia de integración en `minsi-k08-dual` (MAX98357 + INMP441).
- **Build actual (sin placa):** surrogate `bread-compact-wifi` + overlay 16 MB; OLED del surrogate es **SSD1306 128×32**, no este SH1106, hasta que exista board dedicado.

## Portal web (post-MVP)

El configurador puede tratar la pantalla como **128×64 monocromo**: mapa emoción → iconos/bitmaps, fuente `glyph_push` si aplica, preview en simulador TS antes de empaquetar assets.

## Pendiente antes del primer flash útil

1. **Entrada de audio:** confirmar módulo de micrófono (I2S/PDM) y pines en XIAO Plus.
2. **Pinout I2C** (SDA/SCL) y **I2S** (BCLK/LRCLK/DOUT/DIN) según wiki Seeed + expansión.
3. Decisión **surrogate vs port** documentada en `specs/firmware-idf-build/` (retrospectiva L2).