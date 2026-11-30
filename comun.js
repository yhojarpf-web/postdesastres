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
  const SINT = [['ira', 'Tos o resfrío'], ['febril', 'Fiebre'], ['eda_acuosa', 'Diarrea'], ['lesiones', 'Heridas o golpes'], ['dermatologica', 'Problemas de piel'], ['conjuntivitis', 'Ojos rojos'], ['mordedura', 'Mordedura (víbora, perro)'], ['salud_mental', 'Angustia, miedo, llanto']];
  const SERV = ['Infraestructura', 'Agua', 'Energía', 'Comunicaciones', 'Medicamentos', 'Vacunas', 'Equipos', 'Ambulancia', 'Vía de acceso'];
  const WASH = ['Aguas estancadas', 'Basura acumulada', 'Animales muertos', 'Zancudos', 'Moscas', 'Roedores', 'Letrinas insuficientes', 'Defecación al aire libre'];
  const NEC = ['Agua segura', 'Alimentos', 'Medicamentos', 'Atención médica', 'Evacuar pacientes', 'Vacunación', 'Apoyo psicológico', 'Kits de higiene', 'Cloro', 'Mosquiteros / repelente', 'Fumigación', 'Abrigo', 'Carpas', 'Letrinas'];
  const SEM = [['verde', 'Bajo'], ['amarillo', 'Moderado'], ['rojo', 'Alto: intervención inmediata']];
  const opt = (a, first) => (first != null ? `<option value="">${esc(first)}</option>` : '') + a.map(x => `<option>${esc(x)}</option>`).join('');
  const apiOk = () => /^https:\/\/script\.google(usercontent)?\.com\//.test(window.API_URL || '');
  return { esc, norm, PERF, DIR, depOf, dirOfDep, EVT, HAY, POB, POBA, VUL, SIND, SINT, SERV, WASH, NEC, SEM, opt, apiOk, LBL: Object.fromEntries(SIND), PN: Object.fromEntries(PERF.map(([v, t]) => [v, t])) };
})();
