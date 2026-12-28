# Coches

App familiar para llevar los mantenimientos, la ITV y los avisos de cada coche. Es una web instalable en Android y iPhone, y todos ven los mismos datos al momento.

- Una tarjeta por coche, con su modelo, matrícula, forma y color.
- Foto de cada coche: se reduce en el móvil y se guarda en Firebase, no en el repositorio.
- Historial por fecha: trabajos, kilómetros, precio y comentarios.
- Avisos dentro de la app: aceite cada 30.000 km (se cambia en cada coche) e ITV un mes antes. Los km de hoy se estiman por el ritmo de los últimos apuntados.
- Funciona sin cobertura y se sincroniza al volver la conexión.

**Este repositorio no debe contener matrículas ni historiales.** Los datos están en Firebase y solo los ve quien entra con el código familiar (ver `firestore.rules`).

## Desarrollo
```
npm install
npm run dev            # servidor local
npm test               # pruebas de los cálculos
npm run test:reglas    # pruebas de seguridad (necesita Java)
npm run build          # versión para publicar (carpeta dist)
```

## Puesta en marcha
1. Crear un proyecto en Firebase con Firestore y el acceso **Anónimo** de Authentication.
2. Publicar `firestore.rules` en Firestore → Reglas.
3. Copiar la configuración web en `src/config.js`.
4. `node scripts/cargar.mjs datos.json CODIGO` crea el código familiar y sube los datos iniciales.

Tipografías: Barlow y Barlow Condensed, licencia SIL Open Font License 1.1.

## Publicación
Cada push a `main` publica la app con `.github/workflows/publicar.yml`. En Settings → Pages, "Source" debe ser **GitHub Actions**; con "Deploy from a branch" se publica el código sin compilar y la app no abre.
