/**
 * Base central del Reporte postdesastre (Google Sheets + Drive).
 * - doPost: recibe cada reporte, guarda fotos y audio en una carpeta de Drive y agrega una fila a la hoja "reportes".
 * - doGet:  entrega los reportes a la sala situacional, solo con la clave correcta.
 *
 * INSTALACIÓN (una sola vez, ver LEEME):
 * 1. Cree una Hoja de cálculo de Google nueva > Extensiones > Apps Script. Pegue este código.
 * 2. Ejecute la función "configurar" (botón Ejecutar) y acepte los permisos.
 * 3. Cambie la clave de la sala en Configuración del proyecto > Propiedades del script > CLAVE_SALA.
 * 4. Implementar > Nueva implementación > Aplicación web. Ejecutar como: Yo. Acceso: Cualquier usuario.
 * 5. Copie la URL que termina en /exec y péguela en config.js.
 */

var HOJA = 'reportes';
var COLS = ['fecha_registro', 'id', 'perfil', 'diresa', 'provincia', 'distrito', 'ubigeo', 'localidad', 'lat', 'lon', 'gps', 'precision_m',
  'evento', 'fecha_evento', 'lugar', 'eess', 'semaforo', 'posible_brote',
  'familias', 'afectados', 'damnificados', 'heridos', 'fallecidos', 'desaparecidos', 'albergados',
  'menores5', 'gestantes', 'mayores', 'discapacidad', 'cronicos', 'total_casos', 'casos_detalle',
  'eess_estado', 'cadena_frio', 'servicios', 'agua', 'clorada', 'cloro', 'saneamiento', 'que_hay', 'necesidades',
  'relato', 'nombre', 'celular', 'cargo', 'fotos', 'audio', 'json'];

function configurar() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName(HOJA) || ss.insertSheet(HOJA);
  if (sh.getLastRow() === 0) { sh.appendRow(COLS); sh.setFrozenRows(1); sh.getRange(1, 1, 1, COLS.length).setFontWeight('bold'); }
  var p = PropertiesService.getScriptProperties();
  if (!p.getProperty('CLAVE_SALA')) p.setProperty('CLAVE_SALA', 'cambiar-esta-clave');
  if (!p.getProperty('CARPETA_ID')) p.setProperty('CARPETA_ID', DriveApp.createFolder('Reporte postdesastre - archivos').getId());
  Logger.log('Listo. Clave actual de la sala: ' + p.getProperty('CLAVE_SALA'));
}

function salida(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

function guardarArchivo(dataUrl, nombre, carpeta) {
  var m = String(dataUrl || '').match(/^data:([^;]+);base64,(.+)$/);
  if (!m) return '';
  var f = carpeta.createFile(Utilities.newBlob(Utilities.base64Decode(m[2]), m[1], nombre));
  f.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW); // para verlas en la sala
  return f.getId();
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    var r = JSON.parse(e.postData.contents);
    lock.waitLock(20000);
    var ss = SpreadsheetApp.getActiveSpreadsheet(), sh = ss.getSheetByName(HOJA);
    if (!sh) { configurar(); sh = ss.getSheetByName(HOJA); }
    // evitar duplicados si el celular reintenta el mismo envío
    var n = sh.getLastRow();
    if (n > 1 && r.id) {
      var ids = sh.getRange(2, 2, n - 1, 1).getValues();
      for (var i = ids.length - 1; i >= 0 && i >= ids.length - 500; i--) if (ids[i][0] === r.id) return salida({ ok: true, duplicado: true });
    }
    var carpeta = DriveApp.getFolderById(PropertiesService.getScriptProperties().getProperty('CARPETA_ID'));
    var base = (r.diresa || 'SD') + '_' + (r.distrito || 'SD') + '_' + new Date(r.creado || Date.now()).toISOString().slice(0, 16).replace(/[:T]/g, '-');
    var fotos = (r.fotos || []).map(function (d, i) { return guardarArchivo(d, base + '_foto' + (i + 1) + '.jpg', carpeta); }).filter(String);
    var audio = r.audio && r.audio.data ? guardarArchivo(r.audio.data, base + '_' + (r.audio.nombre || 'audio'), carpeta) : '';
    var nums = r.nums || {}, casos = 0, det = [];
    Object.keys(nums).forEach(function (k) { if (k.indexOf('c_') === 0) { casos += nums[k]; det.push(k.slice(2) + ': ' + nums[k]); } });
    var j = JSON.parse(JSON.stringify(r)); j.fotos = fotos; j.audio = audio; j.recibido = Date.now();
    var L = function (a) { return (a || []).join('; '); };
    sh.appendRow([new Date(), r.id, r.perfil, r.diresa, r.provincia, r.distrito, r.ubigeo ? "'" + r.ubigeo : '', r.localidad, r.lat, r.lon, r.gps ? 'sí' : 'no', r.precision,
      r.evento, r.fecha_evento, r.lugar, r.eess, r.semaforo, r.brote ? 'sí' : 'no',
      nums.familias, nums.afectados, nums.damnificados, nums.heridos, nums.fallecidos, nums.desaparecidos, nums.albergados,
      nums.menores5, nums.gestantes, nums.mayores, nums.discapacidad, nums.cronicos, casos, det.join('; '),
      r.eess_estado, r.cadena_frio, L(r.servicios), r.agua, r.clorada, r.cloro, L(r.wash), L(r.hay), L(r.necesidades),
      r.relato, r.nombre, r.celular ? "'" + r.celular : '', r.cargo,
      fotos.map(function (id) { return 'https://drive.google.com/file/d/' + id + '/view'; }).join(' '),
      audio ? 'https://drive.google.com/file/d/' + audio + '/view' : '', JSON.stringify(j)]);
    return salida({ ok: true });
  } catch (err) {
    return salida({ ok: false, error: String(err) });
  } finally { try { lock.releaseLock(); } catch (x) {} }
}

function doGet(e) {
  var clave = (e.parameter && e.parameter.clave) || '';
  var requerida = PropertiesService.getScriptProperties().getProperty('CLAVE_SALA') || '';
  // Sin clave: deje CLAVE_SALA vacía o borre la propiedad y la sala abre sin pedir clave.
  if (requerida && clave !== requerida) return salida({ ok: false, error: 'clave' });
  var sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(HOJA);
  if (!sh || sh.getLastRow() < 2) return salida({ ok: true, reportes: [] });
  var n = sh.getLastRow() - 1, desde = Math.max(2, sh.getLastRow() - 2999);
  var vals = sh.getRange(desde, COLS.length, sh.getLastRow() - desde + 1, 1).getValues();
  var out = [];
  vals.forEach(function (v) { try { out.push(JSON.parse(v[0])); } catch (x) {} });
  return salida({ ok: true, reportes: out.reverse(), total: n });
}
