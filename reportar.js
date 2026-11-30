/* Formulario de reporte postdesastre: perfil, GPS, fotos, audio, dictado y envío con cola sin conexión */
(function () {
  const $ = s => document.querySelector(s);
  const { esc, norm, PERF, DIR, depOf, dirOfDep, EVT, HAY, POB, POBA, VUL, SIND, SINT, SERV, WASH, NEC, SEM, opt, apiOk } = window.C;
  const DIST = window.DISTRITOS || [];
  /* establecimientos de salud: se cargan después, para no demorar la apertura del formulario */
  let cercaPend = null;
  const sEess = document.createElement('script'); sEess.src = 'eess.js'; sEess.async = true;
  sEess.onload = () => { if (cercaPend) verCerca(...cercaPend); }; document.head.appendChild(sEess);
  let eessCercano = null;
  const verCerca = (la, lo) => {
    if (!window.EESS) { cercaPend = [la, lo]; return; }
    const c = C.eessCerca(la, lo, 2), box = $('#eesscerca');
    eessCercano = c[0] ? { nombre: c[0].nombre, cat: c[0].cat, inst: c[0].inst, km: +c[0].km.toFixed(2), lat: c[0].lat, lon: c[0].lon } : null;
    if (!c.length) { box.hidden = true; return; }
    box.innerHTML = '<b>🏥 Establecimientos de salud más cercanos</b>' + c.map(e => `<div>${esc(e.nombre)} <span>(${esc([e.cat, e.inst].filter(Boolean).join(', '))})</span> · ${C.fkm(e.km)} · <a href="${C.ruta(e.lat, e.lon)}" target="_blank" rel="noopener">Cómo llegar</a></div>`).join('');
    box.hidden = false;
    if (perfil === 'salud' && !$('#eess').value.trim() && c[0].km < 15) $('#eess').value = c[0].nombre + (c[0].cat ? ' (' + c[0].cat + ')' : '');
  };

  const nums = (id, a) => $(id).innerHTML = a.map(([k, l]) => `<label class="f"><span>${esc(l)}</span><input type="number" min="0" inputmode="numeric" data-n="${k}"></label>`).join('');
  const chips = (id, a, name, type = 'checkbox') => $(id).innerHTML = a.map(x => { const [v, l] = Array.isArray(x) ? x : [x, x]; return `<label><input type="${type}" name="${name}" value="${esc(v)}"> ${esc(l)}</label>`; }).join('');
  $('#who').innerHTML = PERF.map(([v, t, d]) => `<label><input type="radio" name="perfil" value="${v}"><strong>${t}</strong><span>${d}</span></label>`).join('');
  $('#diresa').innerHTML = opt(DIR, 'Seleccione'); $('#diresa').value = 'Amazonas';
  $('#evento').innerHTML = opt(EVT, 'Seleccione');
  nums('#pob', POB); nums('#pob_acs', POBA); nums('#vul', VUL); nums('#sind', SIND); nums('#sint', SINT);
  chips('#hay', HAY, 'hay'); chips('#serv', SERV, 'serv'); chips('#wash', WASH, 'wash'); chips('#nec', NEC, 'nec'); chips('#sem', SEM, 'sem', 'radio');

  /* ubicación en cascada */
  const fillProv = () => { const d = depOf($('#diresa').value); const ps = [...new Set(DIST.filter(x => norm(x[1]) === d).map(x => x[2]))].sort(); $('#provincia').innerHTML = opt(ps, ps.length ? 'Seleccione' : 'Elija primero la DIRESA'); fillDist(); };
  const fillDist = () => { const d = depOf($('#diresa').value), p = $('#provincia').value; const ds = DIST.filter(x => norm(x[1]) === d && x[2] === p).sort((a, b) => a[3].localeCompare(b[3])); $('#distrito').innerHTML = '<option value="">Seleccione</option>' + ds.map(x => `<option value="${x[0]}">${esc(x[3])}</option>`).join(''); };
  $('#diresa').addEventListener('change', fillProv); $('#provincia').addEventListener('change', fillDist);
  fillProv();
  let tocoUbic = false;
  ['#diresa', '#provincia', '#distrito'].forEach(s => $(s).addEventListener('change', () => tocoUbic = true));

  /* GPS automático */
  let gps = null;
  const gpsUI = (cls, t, s) => { $('.gpsbox').className = 'gpsbox ' + cls; $('#gpsT').textContent = t; $('#gpsS').textContent = s; };
  const cercano = (la, lo) => { let best = null, bd = 1e9; const k = Math.cos(la * Math.PI / 180); for (const x of DIST) { const d = (x[4] - la) ** 2 + ((x[5] - lo) * k) ** 2; if (d < bd) { bd = d; best = x; } } return best; };
  let metodo = '';
  const sugerir = (la, lo) => { const c = cercano(la, lo); if (c && (la < 1 && la > -19 && lo < -68 && lo > -82)) { const dir = dirOfDep(c[1]); if (dir) { $('#diresa').value = dir; fillProv(); $('#provincia').value = c[2]; fillDist(); $('#distrito').value = c[0]; } } };
  /* mapa para marcar otro lugar */
  let PM = null, pin = null;
  const ponerPin = (la, lo) => {
    la = +la.toFixed(6); lo = +lo.toFixed(6);
    if (!pin) { pin = L.marker([la, lo], { draggable: true }).addTo(PM); pin.on('dragend', () => { const p = pin.getLatLng(); ponerPin(p.lat, p.lng); }); } else pin.setLatLng([la, lo]);
    $('#coords').value = la + ', ' + lo; metodo = 'mapa'; sugerir(la, lo); verCerca(la, lo);
  };
  const initPick = () => {
    if (PM || !window.L) return;
    PM = L.map('pickmap');
    const calles = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© OpenStreetMap' }).addTo(PM);
    const sat = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', { maxZoom: 19, attribution: 'Imágenes © Esri' });
    L.control.layers({ 'Calles': calles, 'Satélite': sat }, null, { position: 'topright' }).addTo(PM);
    const d = DIST.find(x => x[0] === $('#distrito').value);
    if (d) PM.setView([d[4], d[5]], 12); else PM.fitBounds([[-18.4, -81.4], [-0.03, -68.6]]);
    PM.on('click', e => ponerPin(e.latlng.lat, e.latlng.lng));
  };
  $('#distrito').addEventListener('change', () => { if (PM && !pin) { const d = DIST.find(x => x[0] === $('#distrito').value); if (d) PM.setView([d[4], d[5]], 13); } });
  $('#enlugar').addEventListener('change', e => {
    const aqui = e.target.value === 'si';
    $('#gpsbox').hidden = !aqui; $('#pickbox').hidden = aqui;
    $('#coords').value = ''; gps = null; metodo = '';
    if (pin) { PM.removeLayer(pin); pin = null; }
    if (aqui) tomarGPS(); else { initPick(); setTimeout(() => PM && PM.invalidateSize(), 50); }
  });
  const tomarGPS = () => {
    if (!navigator.geolocation) { gpsUI('err', 'GPS no disponible', 'Este navegador no permite ubicación. Elige el distrito.'); return; }
    gpsUI('', 'Buscando GPS…', 'Puede tardar unos segundos al aire libre.');
    navigator.geolocation.getCurrentPosition(p => {
      const { latitude: la, longitude: lo, accuracy: ac } = p.coords;
      gps = { lat: +la.toFixed(6), lon: +lo.toFixed(6), precision: Math.round(ac) };
      $('#coords').value = gps.lat + ', ' + gps.lon;
      gpsUI('ok', 'GPS tomado', `${gps.lat}, ${gps.lon} (±${gps.precision} m)`);
      metodo = 'gps';
      if (!tocoUbic) sugerir(la, lo);
      verCerca(la, lo);
    }, e => {
      gpsUI('err', 'No se pudo tomar el GPS', e.code === 1 ? 'Diste "no" al permiso de ubicación. Actívalo en el navegador o elige el distrito.' : 'Sin señal. Intenta otra vez al aire libre o elige el distrito.');
    }, { enableHighAccuracy: true, timeout: 20000, maximumAge: 60000 });
  };
  $('#gpsB').onclick = tomarGPS;

  /* perfil */
  let perfil = '';
  const applyPerfil = () => { document.querySelectorAll('[data-p]').forEach(el => el.hidden = !el.dataset.p.split(' ').includes(perfil)); $('#rest').hidden = !perfil; $('#bar').hidden = !perfil; tecnica(); };
  const tecnica = () => { const t = perfil && perfil !== 'salud' && $('#tecnica').checked; if (perfil !== 'salud') $('#blk_sind').hidden = !t; $('#sint').hidden = !!t; };
  $('#tecnica').addEventListener('change', tecnica);
  $('#who').addEventListener('change', e => { perfil = e.target.value; applyPerfil(); });

  /* fotos reducidas a 1280 px */
  let fotos = [], audio = null;
  const shrink = f => new Promise(res => { const img = new Image(); img.onload = () => { const s = Math.min(1, 1280 / Math.max(img.width, img.height)); const c = document.createElement('canvas'); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); res(c.toDataURL('image/jpeg', .8)); URL.revokeObjectURL(img.src); }; img.onerror = () => res(null); img.src = URL.createObjectURL(f); });
  const pintarFotos = () => { $('#thumbs').innerHTML = ''; fotos.forEach(src => { const i = document.createElement('img'); i.src = src; i.alt = 'Foto adjunta'; $('#thumbs').append(i); }); };
  $('#fotos').addEventListener('change', async e => { for (const f of e.target.files) { const d = await shrink(f); if (d) fotos.push(d); } e.target.value = ''; pintarFotos(); });
  const leer = b => new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(b); });
  const ponerAudio = async (blob, nombre) => { if (blob.size > 15e6) { $('#audname').textContent = 'El audio pesa más de 15 MB. Grábalo más corto.'; return; } audio = { data: await leer(blob), nombre }; $('#audname').textContent = 'Audio: ' + nombre; const a = $('#audprev'); a.src = URL.createObjectURL(blob); a.hidden = false; };
  $('#audio').addEventListener('change', e => { const f = e.target.files[0]; if (f) ponerAudio(f, f.name); e.target.value = ''; });

  /* grabar audio en la página */
  if (navigator.mediaDevices?.getUserMedia && window.MediaRecorder) {
    const b = $('#rec'); b.hidden = false; let mr = null, partes = [], t0 = 0, tick = null;
    b.onclick = async () => {
      if (mr && mr.state === 'recording') { mr.stop(); return; }
      try {
        const st = await navigator.mediaDevices.getUserMedia({ audio: true });
        partes = []; mr = new MediaRecorder(st);
        mr.ondataavailable = e => e.data.size && partes.push(e.data);
        mr.onstop = () => { st.getTracks().forEach(t => t.stop()); clearInterval(tick); b.textContent = '● Grabar audio'; b.classList.remove('rec'); const bl = new Blob(partes, { type: mr.mimeType || 'audio/webm' }); ponerAudio(bl, 'grabacion.' + (/mp4|aac/.test(bl.type) ? 'm4a' : 'webm')); };
        mr.start(); t0 = Date.now(); b.classList.add('rec');
        tick = setInterval(() => { const s = Math.round((Date.now() - t0) / 1000); b.textContent = `■ Detener ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; if (s >= 300) mr.stop(); }, 500);
      } catch (e) { $('#audname').textContent = 'No se pudo usar el micrófono. Revisa el permiso o adjunta un audio.'; }
    };
  }

  /* dictado: voz a texto con el reconocimiento del navegador */
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (SR) {
    const b = $('#mic'); b.hidden = false; let rc = null, on = false;
    b.onclick = () => {
      if (on) { rc.stop(); return; }
      rc = new SR(); rc.lang = 'es-PE'; rc.continuous = true; rc.interimResults = true;
      rc.onresult = e => { let parcial = ''; for (let i = e.resultIndex; i < e.results.length; i++) { const r = e.results[i]; if (r.isFinal) { const t = $('#relato'); t.value = (t.value ? t.value.replace(/\s*$/, ' ') : '') + r[0].transcript.trim(); } else parcial += r[0].transcript; } $('#partial').textContent = parcial; };
      rc.onend = () => { on = false; b.textContent = '🎙 Dictar'; b.classList.remove('rec'); $('#partial').textContent = ''; };
      rc.onerror = e => { if (e.error === 'not-allowed') b.hidden = true; };
      rc.start(); on = true; b.textContent = '■ Detener dictado'; b.classList.add('rec');
    };
  }

  /* recoger y enviar */
  const msg = (t, err) => { $('#msg').textContent = t; $('#msg').className = 'msg' + (err ? ' err' : ''); };
  const parseCoords = s => { const m = String(s || '').match(/(-?\d+(?:\.\d+)?)\s*[,; ]\s*(-?\d+(?:\.\d+)?)/); if (!m) return null; const la = +m[1], lo = +m[2]; return (la < 1 && la > -19 && lo < -68 && lo > -82) ? [la, lo] : null; };
  const uid = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));
  const collect0 = () => {
    const v = id => $(id)?.value.trim() || '';
    const checked = n => [...document.querySelectorAll(`input[name="${n}"]:checked`)].filter(i => !i.closest('[hidden]')).map(i => i.value);
    const n = {}; document.querySelectorAll('[data-n]').forEach(i => { if (i.closest('[hidden]') || i.value === '') return; const k = i.closest('.nums').id; const key = (k === 'sind' || k === 'sint') ? 'c_' + i.dataset.n : i.dataset.n; n[key] = (n[key] || 0) + Math.max(0, parseInt(i.value) || 0); });
    const u = v('#distrito'), dd = DIST.find(x => x[0] === u), pc = parseCoords(v('#coords'));
    return { id: uid(), creado: Date.now(), perfil, diresa: v('#diresa'), provincia: v('#provincia'), distrito: dd ? dd[3] : '', ubigeo: u, lat: pc ? pc[0] : dd ? dd[4] : null, lon: pc ? pc[1] : dd ? dd[5] : null, gps: !!pc, en_lugar: (document.querySelector('input[name="enlugar"]:checked') || {}).value || '', ubic_metodo: pc ? (metodo === 'gps' && gps && pc[0] === gps.lat ? 'gps' : metodo === 'mapa' ? 'mapa' : 'manual') : (dd ? 'distrito' : ''), precision: pc && metodo === 'gps' && gps && pc[0] === gps.lat ? gps.precision : null, localidad: v('#localidad'), evento: v('#evento'), fecha_evento: v('#fecha_evento'), lugar: v('#lugar'), eess: perfil === 'salud' ? v('#eess') : '', hay: checked('hay'), nums: n, eess_estado: perfil === 'salud' ? v('#eess_estado') : '', cadena_frio: perfil === 'salud' ? v('#cadena_frio') : '', servicios: checked('serv'), brote: !$('#brote').closest('[hidden]') && $('#brote').checked, agua: v('#agua'), clorada: v('#clorada'), cloro: perfil === 'salud' ? v('#cloro') : '', wash: checked('wash'), necesidades: checked('nec'), semaforo: checked('sem')[0] || '', relato: v('#relato'), nombre: v('#nombre'), celular: v('#celular'), cargo: v('#cargo'), fotos: fotos.slice(), audio };
  };

  /* cola sin conexión: lo que no se pudo enviar se guarda y se reintenta */
  const COLA = 'postdesastre_cola';
  const leerCola = () => { try { return JSON.parse(localStorage.getItem(COLA) || '[]'); } catch (e) { return []; } };
  const guardarCola = q => { try { localStorage.setItem(COLA, JSON.stringify(q)); return true; } catch (e) { try { localStorage.setItem(COLA, JSON.stringify(q.map(r => ({ ...r, fotos: [], audio: null, sinArchivos: true })))); return 'sin_archivos'; } catch (e2) { return false; } } };
  const pintarCola = () => { const q = leerCola(); $('#cola').hidden = !q.length; $('#cola').textContent = q.length ? `${q.length} reporte(s) guardado(s) en este equipo, pendientes de envío. Se enviarán solos cuando haya internet.` : ''; };
  const enviarUno = async r => {
    const res = await fetch(window.API_URL, { method: 'POST', body: JSON.stringify(r) }); // text/plain: sin preflight CORS
    const j = await res.json().catch(() => ({}));
    if (!res.ok || j.ok === false) throw new Error(j.error || ('HTTP ' + res.status));
  };
  let vaciando = false;
  const vaciarCola = async () => {
    if (vaciando || !apiOk() || !navigator.onLine) return; vaciando = true;
    let q = leerCola();
    while (q.length) { try { await enviarUno(q[0]); q.shift(); guardarCola(q); } catch (e) { break; } }
    vaciando = false; pintarCola();
  };
  window.addEventListener('online', vaciarCola);

  const collect = () => { const r = collect0(), k = C.riesgo(r); r.riesgo = k.nivel; r.riesgo_motivos = k.motivos; r.eess_cercano = eessCercano; return r; };
  const pintaRiesgo = () => { if (!perfil) return; const k = C.riesgo(collect0()); $('#riesgocalc').className = 'riesgocalc ' + k.nivel; $('#riesgocalc').innerHTML = `<b>Riesgo calculado: ${C.NIV[k.nivel]}</b>${k.motivos.length ? ' · por ' + esc(k.motivos.join(', ')) : ' · no se reporta nada grave por ahora'}`; };
  $('#frm').addEventListener('input', pintaRiesgo); $('#frm').addEventListener('change', pintaRiesgo);

  const resetForm = () => { $('#frm').reset(); fotos = []; audio = null; $('#thumbs').innerHTML = ''; $('#audname').textContent = ''; $('#audprev').hidden = true; $('#diresa').value = 'Amazonas'; fillProv(); tocoUbic = false; perfil = ''; applyPerfil(); $('.gpsbox').className = 'gpsbox'; $('#gpsT').textContent = 'Ubicación GPS'; $('#gpsS').textContent = 'Acepta el permiso de ubicación.'; gps = null; metodo = ''; eessCercano = null; $('#eesscerca').hidden = true; $('#gpsbox').hidden = true; $('#pickbox').hidden = true; if (pin) { PM.removeLayer(pin); pin = null; } window.scrollTo({ top: 0, behavior: 'smooth' }); };

  $('#send').onclick = async () => {
    const r = collect();
    $('#send').disabled = true; msg('Enviando…');
    let estado = '';
    if (apiOk() && navigator.onLine) {
      try { await enviarUno(r); estado = 'enviado'; } catch (e) { estado = 'cola'; }
    } else estado = 'cola';
    if (estado === 'cola') {
      const q = leerCola(); q.push(r); const g = guardarCola(q);
      if (!g) { msg('No se pudo enviar ni guardar. Revisa la conexión e intenta otra vez.', true); $('#send').disabled = false; return; }
      resetForm(); $('#bar').hidden = false;
      msg(apiOk() ? (g === 'sin_archivos' ? 'Sin internet: guardado en el equipo, pero sin fotos ni audio por falta de espacio.' : 'Sin internet: guardado en el equipo. Se enviará solo al volver la señal.') : 'Guardado en este equipo (modo prueba).');
    } else { resetForm(); $('#bar').hidden = false; msg('Reporte enviado. Gracias.'); }
    pintarCola(); $('#send').disabled = false;
    setTimeout(() => { if (!perfil) $('#bar').hidden = true; }, 5000);
  };

  /* resumen corto por SMS / WhatsApp (sin internet, señal satelital) */
  const NUM = String(window.SMS_NUM || '').replace(/[^\d+]/g, '');
  const resumen = r => {
    const N = r.nums || {}, L = [];
    L.push('REPORTE POSTDESASTRE #' + r.id.slice(0, 6).toUpperCase());
    L.push([r.diresa, r.provincia, r.distrito].filter(Boolean).join('/') + (r.localidad ? ' - ' + r.localidad : ''));
    if (r.evento) L.push('Evento: ' + r.evento + (r.fecha_evento ? ' (' + r.fecha_evento + ')' : ''));
    L.push('Riesgo ' + C.NIV[r.riesgo].toUpperCase() + (r.riesgo_motivos.length ? ': ' + r.riesgo_motivos.join(', ') : '') + (r.semaforo && r.semaforo !== r.riesgo ? ' (informante: ' + r.semaforo + ')' : ''));
    const pob = [['familias', 'Fam'], ['afectados', 'Afect'], ['damnificados', 'Damnif'], ['heridos', 'Her'], ['fallecidos', 'Fall'], ['desaparecidos', 'Desap'], ['albergados', 'Alberg']].filter(([k]) => N[k] != null).map(([k, t]) => t + ' ' + N[k]);
    if (pob.length) L.push(pob.join(', '));
    const cs = Object.keys(N).filter(k => k.startsWith('c_') && N[k]).map(k => (C.LBL[k.slice(2)] || k.slice(2)) + ' ' + N[k]);
    if (cs.length) L.push('Casos: ' + cs.join(', '));
    if (r.hay && r.hay.length) L.push('Hay: ' + r.hay.join(', '));
    if (r.agua) L.push('Agua: ' + r.agua);
    if (r.necesidades && r.necesidades.length) L.push('Necesita: ' + r.necesidades.join(', '));
    if (r.eess_cercano) L.push('EESS cercano: ' + r.eess_cercano.nombre + ' (' + C.fkm(r.eess_cercano.km) + ')');
    if (r.gps && r.lat != null) L.push('Punto: ' + (+r.lat).toFixed(5) + ',' + (+r.lon).toFixed(5) + ' (' + (r.ubic_metodo === 'mapa' ? 'mapa' : 'GPS') + ')');
    if (r.relato) L.push('Relato: ' + (r.relato.length > 220 ? r.relato.slice(0, 220) + '...' : r.relato));
    L.push('De: ' + [C.PN[r.perfil], r.nombre, r.cargo, r.celular].filter(Boolean).join(', '));
    return L.join('\n');
  };
  const porMensaje = via => {
    const r = collect(), t = resumen(r);
    // el reporte completo (con fotos y audio) queda guardado y se envía solo cuando vuelva internet
    const q = leerCola(); q.push(r); guardarCola(q); pintarCola();
    const url = via === 'sms'
      ? 'sms:' + NUM + (/iPhone|iPad|iPod/.test(navigator.userAgent) ? '&' : '?') + 'body=' + encodeURIComponent(t)
      : 'https://wa.me/' + NUM.replace('+', '') + '?text=' + encodeURIComponent(t);
    resetForm(); $('#bar').hidden = false;
    msg('Se abrió ' + (via === 'sms' ? 'el SMS' : 'WhatsApp') + ' con el resumen: solo toca enviar. El reporte completo se enviará cuando haya internet.');
    location.href = url;
  };
  if (NUM) { $('#sms').hidden = false; $('#wsp').hidden = false; $('#sms').onclick = () => porMensaje('sms'); $('#wsp').onclick = () => porMensaje('wsp'); }
  window.__resumen = resumen;

  $('#nocfg').hidden = apiOk();
  pintarCola(); vaciarCola();
})();
