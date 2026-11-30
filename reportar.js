/* Formulario de reporte postdesastre: perfil, GPS, fotos, audio, dictado y envío con cola sin conexión */
(function () {
  const $ = s => document.querySelector(s);
  const { esc, norm, PERF, DIR, depOf, dirOfDep, EVT, HAY, POB, POBA, VUL, SIND, SINT, SERV, WASH, NEC, SEM, opt, apiOk } = window.C;
  const DIST = window.DISTRITOS || [];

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
  const tomarGPS = () => {
    if (!navigator.geolocation) { gpsUI('err', 'GPS no disponible', 'Este navegador no permite ubicación. Elige el distrito.'); return; }
    gpsUI('', 'Buscando GPS…', 'Puede tardar unos segundos al aire libre.');
    navigator.geolocation.getCurrentPosition(p => {
      const { latitude: la, longitude: lo, accuracy: ac } = p.coords;
      gps = { lat: +la.toFixed(6), lon: +lo.toFixed(6), precision: Math.round(ac) };
      $('#coords').value = gps.lat + ', ' + gps.lon;
      gpsUI('ok', 'GPS tomado', `${gps.lat}, ${gps.lon} (±${gps.precision} m)`);
      if (!tocoUbic) { const c = cercano(la, lo); if (c && (la < 1 && la > -19 && lo < -68 && lo > -82)) { const dir = dirOfDep(c[1]); if (dir) { $('#diresa').value = dir; fillProv(); $('#provincia').value = c[2]; fillDist(); $('#distrito').value = c[0]; } } }
    }, e => {
      gpsUI('err', 'No se pudo tomar el GPS', e.code === 1 ? 'Diste "no" al permiso de ubicación. Actívalo en el navegador o elige el distrito.' : 'Sin señal. Intenta otra vez al aire libre o elige el distrito.');
    }, { enableHighAccuracy: true, timeout: 20000, maximumAge: 60000 });
  };
  $('#gpsB').onclick = tomarGPS;

  /* perfil */
  let perfil = '', gpsPedido = false;
  const applyPerfil = () => { document.querySelectorAll('[data-p]').forEach(el => el.hidden = !el.dataset.p.split(' ').includes(perfil)); $('#rest').hidden = !perfil; $('#bar').hidden = !perfil; };
  $('#who').addEventListener('change', e => { perfil = e.target.value; applyPerfil(); if (!gpsPedido) { gpsPedido = true; tomarGPS(); } });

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
  const collect = () => {
    const v = id => $(id)?.value.trim() || '';
    const checked = n => [...document.querySelectorAll(`input[name="${n}"]:checked`)].filter(i => !i.closest('[hidden]')).map(i => i.value);
    const n = {}; document.querySelectorAll('[data-n]').forEach(i => { if (i.closest('[hidden]') || i.value === '') return; const k = i.closest('.nums').id; const key = (k === 'sind' || k === 'sint') ? 'c_' + i.dataset.n : i.dataset.n; n[key] = (n[key] || 0) + Math.max(0, parseInt(i.value) || 0); });
    const u = v('#distrito'), dd = DIST.find(x => x[0] === u), pc = parseCoords(v('#coords'));
    return { id: uid(), creado: Date.now(), perfil, diresa: v('#diresa'), provincia: v('#provincia'), distrito: dd ? dd[3] : '', ubigeo: u, lat: pc ? pc[0] : dd ? dd[4] : null, lon: pc ? pc[1] : dd ? dd[5] : null, gps: !!pc, precision: pc && gps && pc[0] === gps.lat ? gps.precision : null, localidad: v('#localidad'), evento: v('#evento'), fecha_evento: v('#fecha_evento'), lugar: v('#lugar'), eess: perfil === 'salud' ? v('#eess') : '', hay: checked('hay'), nums: n, eess_estado: perfil === 'salud' ? v('#eess_estado') : '', cadena_frio: perfil === 'salud' ? v('#cadena_frio') : '', servicios: checked('serv'), brote: !$('#brote').closest('[hidden]') && $('#brote').checked, agua: v('#agua'), clorada: v('#clorada'), cloro: perfil === 'salud' ? v('#cloro') : '', wash: checked('wash'), necesidades: checked('nec'), semaforo: checked('sem')[0] || '', relato: v('#relato'), nombre: v('#nombre'), celular: v('#celular'), cargo: v('#cargo'), fotos: fotos.slice(), audio };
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

  const resetForm = () => { $('#frm').reset(); fotos = []; audio = null; $('#thumbs').innerHTML = ''; $('#audname').textContent = ''; $('#audprev').hidden = true; $('#diresa').value = 'Amazonas'; fillProv(); tocoUbic = false; perfil = ''; applyPerfil(); $('.gpsbox').className = 'gpsbox'; $('#gpsT').textContent = 'Ubicación GPS'; $('#gpsS').textContent = 'Se toma sola al empezar.'; gps = null; gpsPedido = false; window.scrollTo({ top: 0, behavior: 'smooth' }); };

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

  $('#nocfg').hidden = apiOk();
  pintarCola(); vaciarCola();
})();
