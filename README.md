# Mi Lotería de Navidad

App para guardar y comprobar los décimos y papeletas de la Lotería de Navidad 2026.
No hay usuarios ni base de datos: cada persona guarda sus números en su propio móvil.

## Qué hay en el repositorio

| Archivo | Para qué sirve |
|---|---|
| `index.html` | La app |
| `manifest.webmanifest`, `icon-192.png`, `icon-512.png` | Para instalarla en la pantalla de inicio |
| `resultados.json` | Últimos resultados del sorteo; lo escribe la tarea de GitHub |
| `scripts/resultados.mjs` | Descarga los resultados y los ordena |
| `scripts/fuentes.json` | **De dónde se leen los resultados (hay que rellenarlo)** |
| `.github/workflows/resultados.yml` | Tarea de GitHub: el 22 de diciembre, cada 5 minutos de 9:00 a 14:55, y a mano cuando quieras |

## Puesta en marcha

1. Crea un repositorio **público**, por ejemplo `loteria-navidad`, y sube todos los archivos manteniendo las carpetas.
2. **Settings → Pages**: rama `main`, carpeta `/ (root)`. La app quedará en `https://<usuario>.github.io/loteria-navidad/`.
3. Edita `scripts/fuentes.json` y pon en `fuentes` la dirección de Loterías y Apuestas del Estado de la que leer los resultados.
4. Pruébalo: **Actions → Resultados Lotería de Navidad → Run workflow**. En el registro verás qué ha leído de cada fuente.

## El día del sorteo

- La tarea se lanza sola cada 5 minutos (GitHub puede retrasarla unos minutos).
- Si quieres los datos ya: **Actions → Run workflow**.
- En la app, **Resultados → Traer resultados de Loterías**: lee `resultados.json` y comprueba los números en el móvil de cada uno.

Los resultados son datos públicos. La tarea no recibe ni guarda los números de nadie.
