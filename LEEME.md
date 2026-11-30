# Reporte postdesastre: formulario + sala situacional

Dos páginas, listas para GitHub Pages:

| Página | Para quién | Enlace (si va dentro de sivisa-red) |
| --- | --- | --- |
| `index.html` | Quien reporta: personal de salud, agente comunitario, brigadista, autoridad, población | `https://epiredchachapoyas.github.io/sivisa-red/postdesastre/` |
| `sala.html` | Solo DIRESA y CDC (pide clave) | `https://epiredchachapoyas.github.io/sivisa-red/postdesastre/sala.html` |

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

Suba la carpeta `postdesastre/` completa a la raíz del repositorio `sivisa-red` (o a cualquier repositorio con Pages activado). En 1 a 2 minutos queda en línea.

## 3. Probar

1. Abra el formulario en el celular, acepte la ubicación, envíe un reporte de prueba.
2. Verifique que aparece una fila en la hoja `reportes`.
3. Abra `sala.html`, ingrese la clave y vea el punto en el mapa.

## Notas

- Las fotos y audios quedan en Drive con permiso "cualquiera con el enlace puede ver", para mostrarlos en la sala. Los enlaces no son públicos ni se pueden buscar, pero no los comparta fuera del equipo.
- Los datos personales (nombre, celular) solo se ven en la hoja y en la sala con clave.
- El botón **Dictar** usa el reconocimiento de voz del navegador (Chrome en Android y PC). **Grabar audio** guarda el audio en Drive. Para transcribir los audios en lote use `transcribir_audios.py` (opción carpeta).
