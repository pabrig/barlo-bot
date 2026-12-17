# Sprites OLED (128×64 PNG)

Colocá **exactamente estos cinco** archivos en esta carpeta (gitignore opcional si son arte personal):

| Archivo | preset `assetKey` |
|---------|-------------------|
| `emo_neutral.png` | `emo_neutral` |
| `emo_happy.png` | `emo_happy` |
| `emo_sad.png` | `emo_sad` |
| `emo_angry.png` | `emo_angry` |
| `emo_surprised.png` | `emo_surprised` |

Requisitos: **128×48** o **128×64** px, blanco sobre negro, sin antialiasing gris si podés.  
Si falta un PNG, Studio usa ojos procedurales para esa emoción.

Detalle: `apps/studio/docs/oled-sprites.md`