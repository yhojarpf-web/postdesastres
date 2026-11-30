# Reporte postdesastre: formulario + sala situacional

Dos páginas, listas para un repositorio propio en GitHub Pages (por ejemplo `monitoreo-postdesastre`):

| Página | Para quién | Enlace |
| --- | --- | --- |
| `index.html` | Quien reporta: personal de salud, agente comunitario, brigadista, autoridad, población | `https://USUARIO.github.io/monitoreo-postdesastre/` |
| `sala.html` | Solo DIRESA y CDC (pide clave) | `https://USUARIO.github.io/monitoreo-postdesastre/sala.html` |

El formulario **no** tiene enlace a la sala. Ningún campo es obligatorio. El GPS se toma solo al elegir el perfil y sugiere el distrito. Sin internet, el reporte se guarda en el celular y se envía solo cuando vuelve la señal.

## 1. Crear la base central (Google Sheets, gratis, 10 minutos)

1. En Google Drive cree una **Hoja de cálculo** nueva, por ejemplo "Base reporte postdesastre". Use la cuenta institucional.
2. Menú **Extensiones → Apps Script**. Borre lo que haya y pegue todo `apps_script/Codigo.gs`. Guarde.
3. Arriba elija la función **configurar** y pulse **Ejecutar**. Acepte los permisos (Google avisará que la app no está verificada: *Configuración avanzada → Ir a…*). Esto crea la hoja `reportes` y la carpeta de Drive para fotos y audios.
4. **Configuración del proyecto (engranaje) → Propiedades del script**: cambie `CLAVE_SALA` por una clave que solo tendrán la DIRESA y el CDC.
5. **Implementar → Nueva implementación → Tipo: Aplicación web**. Ejecutar como: **Yo**. Quién tiene acceso: **Cualquier usuario**. Implementar y copie la URL que termina en `/exec`.
6. Abra `config.js` y pegue esa URL entre las comillas.

Si después cambia `Codigo.gs`: **Implementar → Gestionar implementaciones → Editar → Versión nueva**, así la URL no cambia.

## 2. Publicar en GitHub Pages

1. En GitHub cree un repositorio nuevo **público** llamado `monitoreo-postdesastre` (GitHub Pages gratis solo funciona en repositorios públicos; los datos no van en el repositorio sino en su Google Sheets).
2. **Add file → Upload files**: arrastre todos los archivos de esta carpeta (index.html, sala.html, los .js, estilo.css, LEEME.md y la carpeta apps_script) y pulse **Commit changes**.
3. **Settings → Pages → Branch: main / (root) → Save**. En 1 a 2 minutos queda en línea.

## 3. Probar

1. Abra el formulario en el celular, acepte la ubicación, envíe un reporte de prueba.
2. Verifique que aparece una fila en la hoja `reportes`.
3. Abra `sala.html`, ingrese la clave y vea el punto en el mapa.

## Notas

- Las fotos y audios quedan en Drive con permiso "cualquiera con el enlace puede ver", para mostrarlos en la sala. Los enlaces no son públicos ni se pueden buscar, pero no los comparta fuera del equipo.
- Los datos personales (nombre, celular) solo se ven en la hoja y en la sala con clave.
- El botón **Dictar** usa el reconocimiento de voz del navegador (Chrome en Android y PC). **Grabar audio** guarda el audio en Drive. Para transcribir los audios en lote use `transcribir_audios.py` (opción carpeta).

## Novedades (versión en preparación)
- **Nivel de riesgo calculado** (comun.js, función `riesgo`): Alto si hay fallecidos, desaparecidos, posible brote, diarrea con sangre, neumonía, muerte por enfermedad, EESS inoperativo o 5+ heridos; Moderado si hay heridos, damnificados/albergues, agua no segura, casos de IRA/EDA/fiebre, EESS dañado o criaderos/basura; si no, Bajo. El informante puede dar su opinión aparte.
- **Establecimientos de salud** (eess.js): 7.789 EESS públicos y hospitales privados II-III con coordenadas, del registro IPRESS del MINSA (Plataforma Nacional de Datos Abiertos, corte 2017). Puede faltar alguno reciente.
- **Policía, bomberos, municipalidad, colegios y Defensa Civil**: se consultan en vivo en OpenStreetMap (Overpass). En zonas rurales puede faltar información.
- **Exportar**: KML (Google Earth / Google My Maps) y GeoJSON (QGIS / ArcGIS). Si hay puntos seleccionados se exporta la selección; si no, los reportes del filtro.
- **SMS / WhatsApp**: el número que recibe está en config.js (`SMS_NUM`).
- **Registrar mensaje recibido** (sala): pega el SMS/WhatsApp, se lee solo y se guarda con via="sms" y su código. Cuando llega el reporte completo con el mismo código (primeros 6 caracteres del id), la sala oculta el de SMS.
