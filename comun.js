/* Listas y utilidades compartidas por reportar (index.html) y la sala situacional (sala.html) */
window.C = (function () {
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().trim();
  const PERF = [['salud', 'Personal de salud', 'Médico, enfermera, obstetra, técnico, epidemiología'], ['acs', 'Agente comunitario de salud', 'Promotor o agente de la comunidad'], ['brig', 'Brigadista / respuesta', 'EMT, bomberos, defensa civil, PNP'], ['aut', 'Autoridad local', 'Alcalde, teniente gobernador, apu, presidente comunal'], ['pob', 'Población / vecino', 'Cualquier persona que quiera avisar']];
  const DIR = ['Amazonas', 'Áncash', 'Apurímac', 'Arequipa', 'Ayacucho', 'Cajamarca', 'Callao', 'Cusco', 'Huancavelica', 'Huánuco', 'Ica', 'Junín', 'La Libertad', 'Lambayeque', 'Lima Metropolitana (DIRIS)', 'Lima Región', 'Loreto', 'Madre de Dios', 'Moquegua', 'Pasco', 'Piura', 'Puno', 'San Martín', 'Tacna', 'Tumbes', 'Ucayali'];
  const depOf = d => String(d || '').startsWith('Lima') ? 'LIMA' : norm(d);
  const dirOfDep = dep => { const n = norm(dep); if (n === 'LIMA') return 'Lima Región'; return DIR.find(d => norm(d) === n) || ''; };
  const EVT = ['Inundación / desborde', 'Huaico / deslizamiento', 'Lluvias intensas', 'Sismo', 'Heladas / friaje', 'Sequía', 'Incendio forestal', 'Incendio urbano / explosión', 'Derrame / contaminación', 'Vientos fuertes', 'Epidemia / brote', 'Conflicto social / desplazamiento', 'Otro'];
  const HAY = ['Heridos', 'Fallecidos', 'Desaparecidos', 'Personas enfermas', 'Viviendas caídas o inundadas', 'Familias sin techo', 'Albergue instalado', 'Sin agua', 'Agua sucia', 'Sin luz', 'Camino cortado', 'Establecimiento de salud dañado', 'Faltan medicinas', 'Aguas estancadas', 'Basura acumulada', 'Animales muertos', 'Zancudos', 'Personas con angustia o miedo'];
  const POB = [['familias', 'Familias afectadas'], ['afectados', 'Personas afectadas'], ['damnificados', 'Damnificados (perdieron casa)'], ['heridos', 'Heridos'], ['fallecidos', 'Fallecidos'], ['desaparecidos', 'Desaparecidos'], ['albergados', 'Personas en albergues']];
  const POBA = [['familias', 'Familias afectadas'], ['afectados', 'Personas afectadas (aprox.)'], ['heridos', 'Heridos'], ['fallecidos', 'Fallecidos']];
  const VUL = [['menores5', 'Niños menores de 5'], ['gestantes', 'Gestantes'], ['mayores', 'Adultos mayores'], ['discapacidad', 'Con discapacidad'], ['cronicos', 'Con enfermedad crónica']];
  const SIND = [['ira', 'IRA'], ['neumonia', 'Neumonía'], ['eda_acuosa', 'EDA acuosa'], ['eda_disenterica', 'EDA disentérica'], ['febril', 'Síndrome febril'], ['dengue', 'Sospecha dengue'], ['malaria', 'Sospecha malaria'], ['leptospirosis', 'Sospecha leptospirosis'], ['dermatologica', 'Dermatológica'], ['conjuntivitis', 'Conjuntivitis'], ['lesiones', 'Lesiones / traumatismos'], ['mordedura', 'Mordeduras'], ['intoxicacion', 'Intoxicación'], ['salud_mental', 'Salud mental'], ['violencia', 'Violencia'], ['cronica_desc', 'Crónica descompensada'], ['defuncion', 'Defunciones']];
  const SINT = [['ira', 'Tos o resfrío'], ['neumonia', 'Le cuesta respirar / respira rápido'], ['febril', 'Fiebre'], ['eda_acuosa', 'Diarrea'], ['eda_disenterica', 'Diarrea con sangre'], ['intoxicacion', 'Vómitos o malestar después de comer o tomar agua'], ['lesiones', 'Heridas o golpes'], ['dermatologica', 'Problemas de piel'], ['conjuntivitis', 'Ojos rojos'], ['mordedura', 'Mordedura (víbora, perro)'], ['salud_mental', 'Angustia, miedo, llanto'], ['cronica_desc', 'Sin sus medicinas de siempre (diabetes, presión, etc.)'], ['defuncion', 'Murió alguien por enfermedad']];
  const SERV = ['Infraestructura', 'Agua', 'Energía', 'Comunicaciones', 'Medicamentos', 'Vacunas', 'Equipos', 'Ambulancia', 'Vía de acceso'];
  const WASH = ['Aguas estancadas', 'Basura acumulada', 'Animales muertos', 'Zancudos', 'Moscas', 'Roedores', 'Letrinas insuficientes', 'Defecación al aire libre'];
  const NEC = ['Agua segura', 'Alimentos', 'Medicamentos', 'Atención médica', 'Evacuar pacientes', 'Vacunación', 'Apoyo psicológico', 'Kits de higiene', 'Cloro', 'Mosquiteros / repelente', 'Fumigación', 'Abrigo', 'Carpas', 'Letrinas'];
  const SEM = [['verde', 'Bajo'], ['amarillo', 'Moderado'], ['rojo', 'Alto: intervención inmediata']];
  const opt = (a, first) => (first != null ? `<option value="">${esc(first)}</option>` : '') + a.map(x => `<option>${esc(x)}</option>`).join('');
  /* nivel de riesgo calculado con lo que se reportó (propuesta, ajustable) */
  const riesgo = r => {
    const N = r.nums || {}, H = r.hay || [], W = r.wash || [], g = k => +N[k] || 0, alto = [], mod = [];
    const has = x => H.includes(x) || W.includes(x);
    if (g('fallecidos') || has('Fallecidos')) alto.push('fallecidos');
    if (g('desaparecidos') || has('Desaparecidos')) alto.push('desaparecidos');
    if (r.brote) alto.push('posible brote');
    if (g('c_eda_disenterica')) alto.push('diarrea con sangre');
    if (g('c_neumonia')) alto.push('neumonía / dificultad respiratoria');
    if (g('c_defuncion')) alto.push('muerte por enfermedad');
    if (/Inoperativo|Destruido/.test(r.eess_estado || '')) alto.push('EESS inoperativo');
    if (g('heridos') >= 5) alto.push('5 o más heridos');
    if (!alto.length) {
      if (g('heridos') || has('Heridos')) mod.push('heridos');
      if (g('damnificados') || g('albergados') || has('Albergue instalado') || has('Familias sin techo') || has('Viviendas caídas o inundadas')) mod.push('damnificados / albergues');
      if (has('Sin agua') || has('Agua sucia') || r.clorada === 'No' || /Río|lluvia|Pozo/.test(r.agua || '')) mod.push('agua no segura');
      const inf = ['ira', 'eda_acuosa', 'febril', 'dengue', 'malaria', 'leptospirosis', 'intoxicacion'].filter(k => g('c_' + k));
      if (inf.length || has('Personas enfermas')) mod.push('casos de IRA / EDA / fiebre');
      if (/parcial/.test(r.eess_estado || '') || has('Establecimiento de salud dañado')) mod.push('EESS con daño');
      if (['Zancudos', 'Aguas estancadas', 'Basura acumulada', 'Animales muertos', 'Roedores'].some(has)) mod.push('criaderos / basura / animales muertos');
    }
    return alto.length ? { nivel: 'rojo', motivos: alto } : mod.length ? { nivel: 'amarillo', motivos: mod } : { nivel: 'verde', motivos: [] };
  };
  const NIV = { rojo: 'Alto', amarillo: 'Moderado', verde: 'Bajo' };
  /* distancias, establecimientos cercanos y Google Maps */
  const km = (a, b, c, d) => { const R = 6371, t = Math.PI / 180, x = Math.sin((c - a) * t / 2) ** 2 + Math.cos(a * t) * Math.cos(c * t) * Math.sin((d - b) * t / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(x)); };
  const eessCerca = (la, lo, n = 3) => (window.EESS || []).filter(e => Math.abs(e[4] - la) < 0.6 && Math.abs(e[5] - lo) < 0.6).map(e => ({ nombre: e[0], cat: e[1], inst: e[2], distrito: e[3], lat: e[4], lon: e[5], km: km(la, lo, e[4], e[5]) })).sort((a, b) => a.km - b.km).slice(0, n);
  const fkm = k => k < 1 ? Math.round(k * 1000) + ' m' : k.toFixed(1).replace('.', ',') + ' km';
  const ruta = (la, lo) => 'https://www.google.com/maps/dir/?api=1&destination=' + (+la).toFixed(6) + ',' + (+lo).toFixed(6);
  /* OpenStreetMap (Overpass): policía, bomberos, municipalidad, colegios, defensa civil */
  const OSMT = { police: ['Policía / comisaría', '🚓'], fire_station: ['Bomberos', '🚒'], townhall: ['Municipalidad', '🏛'], school: ['Colegio (posible albergue)', '🏫'], hospital: ['Hospital', '🏥'], clinic: ['Centro de salud', '🏥'], doctors: ['Consultorio', '🏥'], emergency: ['Defensa Civil / emergencia', '⛑'] };
  const osmTipo = t => t.amenity && OSMT[t.amenity] ? t.amenity : (t.emergency || /defensa civil|coen|indeci/i.test(t.name || '')) ? 'emergency' : t.healthcare ? 'clinic' : '';
  const overpass = async q => {
    for (const u of ['https://overpass-api.de/api/interpreter', 'https://overpass.kumi.systems/api/interpreter']) {
      try { const r = await fetch(u + '?data=' + encodeURIComponent(q)); if (r.ok) return (await r.json()).elements || []; } catch (e) {}
    }
    throw new Error('sin conexión a OpenStreetMap');
  };
  const osmQuery = area => `[out:json][timeout:25];(nwr[amenity~"^(police|fire_station|townhall|school)$"]${area};nwr[emergency~"^(ambulance_station|disaster_response)$"]${area};nwr[office=government][name~"Defensa Civil|INDECI|COE",i]${area};);out center 400;`;
  const osmPuntos = els => els.map(e => { const t = e.tags || {}, la = e.lat ?? e.center?.lat, lo = e.lon ?? e.center?.lon, k = osmTipo(t) || (t.office ? 'emergency' : ''); return k && la != null ? { tipo: k, nombre: t.name || OSMT[k][0], lat: la, lon: lo, tel: t.phone || t['contact:phone'] || '' } : null; }).filter(Boolean);
  const apiOk = () => /^https:\/\/script\.google(usercontent)?\.com\//.test(window.API_URL || '');
  return { riesgo, NIV, km, eessCerca, fkm, ruta, OSMT, overpass, osmQuery, osmPuntos, esc, norm, PERF, DIR, depOf, dirOfDep, EVT, HAY, POB, POBA, VUL, SIND, SINT, SERV, WASH, NEC, SEM, opt, apiOk, LBL: Object.fromEntries(SIND), PN: Object.fromEntries(PERF.map(([v, t]) => [v, t])) };
})();
