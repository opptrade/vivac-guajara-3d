# Vivac Alto de Guajara · mapa 3D offline

Mapa 3D para el móvil de la ruta Parador de Las Cañadas → zona de vivac de Montaña de Guajara (Teide).
Relieve, curvas de nivel, perfil de elevación, itinerario y GPS. Funciona sin conexión una vez abierto.

Capas: foto aérea (PNOA), topográfico (MTN) y relieve. Abre la web y, en iPhone, Compartir → Añadir a pantalla de inicio.

Relieve: Terrain Tiles (AWS/Mapzen). Ruta: Komoot. Motor: MapLibre GL JS (BSD-3).

## Cambiar la app

El código está en `src/` (`app.js`, `app.css`, `body.html`). `node build.mjs` lo mete en `index.html`, que lleva además MapLibre y los datos del mapa y es lo que se publica desde `main`.
Pruebas en un móvil simulado: `node test/app.test.mjs todas` (necesita Playwright).
