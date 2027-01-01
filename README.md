# VOL+

Combate aéreo 3D en el navegador (WebGL2, sin motor externo). Contra la IA o en línea, de 1v1 a 4v4.

## Desplegar en Vercel
1. Sube estos archivos a la raíz de un repositorio de GitHub.
2. En Vercel: Add New > Project, elige el repositorio.
3. Framework Preset: Other. Deja vacíos Build Command y Output Directory. Pulsa Deploy.

## Archivos
- `index.html`: página, menús y estilos
- `i18n.js`: textos en español, inglés y francés
- `shaders.js`: cielo, nubes, mar, terreno, materiales y efectos
- `arch.js`: arquitectura modelada (los diez elementos), con tres niveles de detalle y colisiones
- `materials.js`: atlas de 16 materiales y sombreador por capas
- `model.js`: avión, misil, piel y terreno
- `engine.js`: dibujo y calidad gráfica (`ENV` define los climas)
- `game.js`: vuelo, IA (`LV` define la dificultad), armas y partida
- `wfc.js`: Wave Function Collapse (calles y manzanas)
- `city.js`: metrópolis, puentes y colisiones con edificios
- `intro.js`, `intro1.jpg`, `intro2.jpg`: cinemática de apertura
- `net.js`, `webroom.js`: modo en línea
- `main.js`: controles, HUD, cámara y sonido
- `build.py`: une todo en `dist/index.html`

## Modo en línea
Usa WebRTC con PeerJS 1.5.4 (se descarga de jsDelivr) y su servidor público gratuito para conectar a los jugadores. Solo se carga al abrir "En línea". Los jugadores conectados pueden ver la dirección IP de los demás, como en cualquier conexión directa.

## Probar en tu computadora
`python3 -m http.server` y abre http://localhost:8000
