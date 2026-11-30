/* Sala situacional: lee los reportes de la base central (Apps Script) con clave */
const ubicTxt=r=>{const m=r.ubic_metodo||(r.gps?(r.precision?'gps':'manual'):'distrito');const t={gps:'GPS en el lugar'+(r.precision?' ±'+r.precision+' m':''),mapa:'Marcado en mapa (reporta a distancia)',manual:'Coordenadas escritas',distrito:'Centro del distrito (aprox.)'}[m]||'';return t+(r.en_lugar==='no'&&m!=='mapa'?' · no estaba en el lugar':'');};
(function () {
const $=s=>document.querySelector(s);
const {esc,DIR,depOf,EVT,SIND,opt,apiOk,LBL,PN}=window.C;
const DEPS=window.DEPTOS||[];
let reps=[],loaded=false,estado='Ingrese la clave para ver los reportes.';
$('#fd').innerHTML='<option value="">Nacional (CDC): todas las DIRESA</option>'+opt(DIR);
$('#fe').innerHTML='<option value="">Todos los eventos</option>'+opt(EVT);
$('#fx').innerHTML='<option value="">Todos</option><option value="brote">Posible brote</option><option value="rojo">Riesgo alto</option>'+SIND.map(([k,l])=>`<option value="${k}">${esc(l)}</option>`).join('');
try{const v=localStorage.getItem('sala_vista');if(v!=null)$('#fd').value=v}catch(e){}
$('#fd').addEventListener('change',()=>{try{localStorage.setItem('sala_vista',$('#fd').value)}catch(e){}});
const sum=(a,f)=>a.reduce((s,x)=>s+(f(x)||0),0);
const fmt=n=>Number(n||0).toLocaleString('es-PE');
const bars=(el,rows,red)=>{const mx=Math.max(1,...rows.map(r=>r[1]));el.innerHTML=rows.length?'<div class="hb">'+rows.map(([l,v])=>`<span>${esc(l)}</span><i class="${red?'r':''}" style="width:${Math.max(2,v/mx*100)}%"></i><em>${fmt(v)}</em>`).join('')+'</div>':'<div class="empty">Sin datos en este filtro.</div>'};
const filtered=()=>{const d=$('#fd').value,e=$('#fe').value,x=$('#fx').value,p=+$('#fp').value,t=Date.now()-p*864e5;return reps.filter(r=>(!d||r.diresa===d)&&(!e||r.evento===e)&&(!p||r.creado>=t)&&(!x||(x==='brote'?r.brote:x==='rojo'?niv(r)==='rojo':(r.nums?.['c_'+x]>0))))};

const mapEl=$('#map');
const showRep=id=>{const el=document.getElementById('rep-'+id);if(el){document.querySelectorAll('.rep.hl').forEach(x=>x.classList.remove('hl'));el.open=true;el.classList.add('hl');el.scrollIntoView({behavior:'smooth',block:'center'})}};
let M=null,capDep=null,capPts=null,capEess=null,capOsm=null,ultimaVista='';
const niv=r=>r.brote?'rojo':(r.riesgo||C.riesgo(r).nivel);
const motivos=r=>r.riesgo_motivos||C.riesgo(r).motivos;
const colorDe=r=>({rojo:'#d32f2f',amarillo:'#d98a00',verde:'#2e9e5b'})[niv(r)]||'#1d6fd8';
function initMap(){
  if(M||!window.L)return;
  M=L.map(mapEl,{zoomControl:true,scrollWheelZoom:true,preferCanvas:false});
  const calles=L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© OpenStreetMap'});
  const sat=L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',{maxZoom:19,attribution:'Imágenes © Esri'});
  const relieve=L.tileLayer('https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png',{maxZoom:17,attribution:'© OpenTopoMap'});
  calles.addTo(M);
  capEess=L.layerGroup();capOsm=L.layerGroup();
  L.control.layers({'Calles':calles,'Satélite':sat,'Relieve':relieve},{'🏥 Establecimientos de salud (MINSA)':capEess,'🚓 Policía, bomberos, municipio, colegios (OpenStreetMap)':capOsm},{position:'topright'}).addTo(M);
  M.on('overlayadd',e=>{if(e.layer===capEess)pintaEess();if(e.layer===capOsm)pintaOsm()});
  M.on('moveend',()=>{if(M.hasLayer(capEess))pintaEess();if(M.hasLayer(capOsm))pintaOsm()});
  L.control.scale({imperial:false}).addTo(M);
  capDep=L.layerGroup().addTo(M);capPts=L.layerGroup().addTo(M);
  M.fitBounds([[-18.4,-81.4],[-0.03,-68.6]]);
  new ResizeObserver(()=>M.invalidateSize()).observe(mapEl);
}
function drawMap(){
  initMap();if(!M)return;
  const a=loaded?filtered():[],d=$('#fd').value,dsel=d?depOf(d):'';
  const cnt={};a.forEach(r=>{const n=depOf(r.diresa);cnt[n]=(cnt[n]||0)+1});const mx=Math.max(1,...Object.values(cnt));
  capDep.clearLayers();let bounds=null;
  DEPS.forEach(f=>{const lat=f.p.map(p=>p[0].map(([x,y])=>[y,x]));const c=cnt[f.n]||0;const sel=dsel&&f.n===dsel;
    const pg=L.polygon(lat,{color:sel?'#0b2f55':'#14a39a',weight:sel?2.5:1,fillColor:'#14a39a',fillOpacity:c?0.06+0.22*c/mx:0,interactive:false}).addTo(capDep);
    if(sel)bounds=pg.getBounds();});
  capPts.clearLayers();
  const pts=a.filter(r=>typeof r.lat==='number'&&typeof r.lon==='number').sort((p,q)=>(p.brote?1:0)-(q.brote?1:0));
  pts.forEach(r=>{const rad=Math.max(6,Math.min(16,5+Math.sqrt(r.nums?.afectados||0)/2)),col=colorDe(r);
    if(r.gps&&r.precision)L.circle([r.lat,r.lon],{radius:r.precision,color:col,weight:1,fillOpacity:.08,interactive:false}).addTo(capPts);
    if(r.brote)L.marker([r.lat,r.lon],{icon:L.divIcon({className:'',html:'<span class="lpulse"></span>',iconSize:[0,0]}),interactive:false}).addTo(capPts);
    const m=L.circleMarker([r.lat,r.lon],{radius:rad,color:'#fff',weight:r.brote?3:1.5,fillColor:col,fillOpacity:.92}).addTo(capPts);
    const casos=Object.entries(r.nums||{}).filter(([k])=>k.startsWith('c_')).map(([k,v])=>`${esc(LBL[k.slice(2)]||k)}: ${v}`).join(' · ');
    m.bindPopup(`<b>${esc(r.localidad||'Sin localidad')}</b><br>${esc(r.distrito)}, ${esc(r.provincia)} (${esc(r.diresa)})<br>${esc(r.evento)}${r.brote?'<br><b style="color:#d32f2f">Posible brote</b>':''}${r.nums?.afectados?'<br>Afectados: '+r.nums.afectados:''}${casos?'<br>'+casos:''}<br><small>${esc(ubicTxt(r))} · ${new Date(r.creado).toLocaleString('es-PE',{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'})}</small><br><a href="#" data-rep="${esc(r.id)}">Ver reporte completo</a> · <a href="${C.ruta(r.lat,r.lon)}" target="_blank" rel="noopener">Cómo llegar</a><br>${selBtn('r:'+r.id)}`);
  });
  $('#maptitle').textContent=dsel?`Mapa de reportes: ${d}`:'Mapa de reportes: Perú';
  if(ultimaVista!==d){ultimaVista=d;if(bounds)M.fitBounds(bounds,{padding:[10,10]});else M.fitBounds([[-18.4,-81.4],[-0.03,-68.6]]);}
}
mapEl.addEventListener('click',e=>{const a=e.target.closest('a[data-rep]');if(!a)return;e.preventDefault();showRep(a.dataset.rep)});
$('#verpts').onclick=()=>{if(!M)return;const ll=[];capPts.eachLayer(l=>{if(l.getLatLng)ll.push(l.getLatLng())});if(ll.length)M.fitBounds(L.latLngBounds(ll),{padding:[30,30],maxZoom:15})};

/* ---------- instituciones cercanas ---------- */
const EESS=window.EESS||[];
const eessRen=window.L&&L.canvas?L.canvas({padding:.3}):undefined;
function pintaEess(){
  capEess.clearLayers();const b=M.getBounds().pad(.1),z=M.getZoom();
  if(z<8){aviso('Acerca el mapa (nivel provincia) para ver los establecimientos de salud.');return}
  aviso('');
  EESS.forEach((e,i)=>{if(!b.contains([e[4],e[5]]))return;
    const big=/^I{2,3}|I-4/.test(e[1]);
    L.circleMarker([e[4],e[5]],{renderer:eessRen,radius:big?6:4,color:'#fff',weight:1,fillColor:'#7b3fa0',fillOpacity:.9})
     .bindPopup(`<b>🏥 ${esc(e[0])}</b><br>${esc([e[1],e[2]].filter(Boolean).join(' · '))}<br>${esc(e[3])}<br><a href="${C.ruta(e[4],e[5])}" target="_blank" rel="noopener">Cómo llegar</a><br>${selBtn('e:'+i)}`).addTo(capEess)});
}
let osmPts=[],osmBox=null,osmTimer=null;
function pintaOsm(){
  clearTimeout(osmTimer);
  if(M.getZoom()<12){capOsm.clearLayers();aviso('Acerca más el mapa (nivel distrito) para ver policía, bomberos, municipio y colegios.');return}
  osmTimer=setTimeout(async()=>{
    const b=M.getBounds();if(osmBox&&osmBox.contains(b))return dibujaOsm();
    const g=b.pad(.3);aviso('Buscando instituciones en OpenStreetMap…');
    try{const els=await C.overpass(C.osmQuery(`(${g.getSouth()},${g.getWest()},${g.getNorth()},${g.getEast()})`));
      const nuevos=C.osmPuntos(els);const ya=new Set(osmPts.map(p=>p.lat+','+p.lon));nuevos.forEach(p=>{if(!ya.has(p.lat+','+p.lon))osmPts.push(p)});
      osmBox=g;aviso(nuevos.length?'':'OpenStreetMap no tiene instituciones registradas en esta zona.');dibujaOsm();
    }catch(x){aviso('No se pudo consultar OpenStreetMap. Revisa la conexión.')}
  },400);
}
function dibujaOsm(){capOsm.clearLayers();const b=M.getBounds().pad(.2);
  osmPts.forEach((p,i)=>{if(!b.contains([p.lat,p.lon]))return;const t=C.OSMT[p.tipo];
    L.marker([p.lat,p.lon],{icon:L.divIcon({className:'osmico',html:t[1],iconSize:[26,26]})})
     .bindPopup(`<b>${t[1]} ${esc(p.nombre)}</b><br>${esc(t[0])}${p.tel?'<br>☎ '+esc(p.tel):''}<br><a href="${C.ruta(p.lat,p.lon)}" target="_blank" rel="noopener">Cómo llegar</a><br>${selBtn('o:'+i)}`).addTo(capOsm)});
  if(!aviso.txt)aviso('');}
const aviso=t=>{aviso.txt=t;const el=$('#mapaviso');if(el){el.textContent=t;el.hidden=!t}};
function cercaHTML(r){
  if(typeof r.lat!=='number')return'';
  const c=C.eessCerca(r.lat,r.lon,3);
  return `<div class="cerca"><b>Más cercanos al reporte</b>${c.map(e=>`<div>🏥 ${esc(e.nombre)} ${e.cat?`<span>(${esc(e.cat)})</span>`:''} · ${C.fkm(e.km)} · <a href="${C.ruta(e.lat,e.lon)}" target="_blank" rel="noopener">Cómo llegar</a> · ${selBtn('e:'+EESS.findIndex(x=>x[4]===e.lat&&x[5]===e.lon&&x[0]===e.nombre))}</div>`).join('')||'<div>No hay establecimientos registrados a menos de 60 km.</div>'}
  <div class="osmcerca" data-osmcerca="${esc(r.id)}"><button class="btn sm" type="button" data-buscaosm="${esc(r.id)}">Buscar policía, bomberos, municipio y colegios cerca</button></div></div>`;
}
async function buscaOsm(id,box){
  const r=reps.find(x=>x.id===id);if(!r)return;box.innerHTML='<span>Buscando en OpenStreetMap…</span>';
  try{const els=await C.overpass(C.osmQuery(`(around:15000,${r.lat},${r.lon})`));
    const pts=C.osmPuntos(els).map(p=>({...p,km:C.km(r.lat,r.lon,p.lat,p.lon)})).sort((a,b)=>a.km-b.km);
    const por={};pts.forEach(p=>{(por[p.tipo]=por[p.tipo]||[]).length<2&&por[p.tipo].push(p)});
    const filas=Object.values(por).flat().sort((a,b)=>a.km-b.km).map(p=>{let i=osmPts.findIndex(q=>q.lat===p.lat&&q.lon===p.lon);if(i<0){osmPts.push(p);i=osmPts.length-1}
      return `<div>${C.OSMT[p.tipo][1]} ${esc(p.nombre)} <span>(${esc(C.OSMT[p.tipo][0])})</span> · ${C.fkm(p.km)}${p.tel?' · ☎ '+esc(p.tel):''} · <a href="${C.ruta(p.lat,p.lon)}" target="_blank" rel="noopener">Cómo llegar</a> · ${selBtn('o:'+i)}</div>`});
    box.innerHTML=filas.join('')||'<span>OpenStreetMap no tiene instituciones registradas a menos de 15 km.</span>';
  }catch(x){box.innerHTML='<span>No se pudo consultar OpenStreetMap. Revisa la conexión e intenta otra vez.</span>'}
}

/* ---------- selección y exportación (KML para Google Earth / My Maps, GeoJSON para QGIS) ---------- */
const sel=new Set();
const selBtn=k=>`<button class="selbtn${sel.has(k)?' on':''}" type="button" data-sel="${esc(k)}">${sel.has(k)?'✓ En la selección':'＋ Agregar a la selección'}</button>`;
const punto=k=>{const [t,id]=[k[0],k.slice(2)];
  if(t==='r'){const r=reps.find(x=>x.id===id);if(!r||typeof r.lat!=='number')return null;
    return{tipo:'reporte',estilo:niv(r),nombre:(r.localidad||r.distrito||'Reporte')+' - '+(r.evento||''),lat:r.lat,lon:r.lon,
      props:{diresa:r.diresa,provincia:r.provincia,distrito:r.distrito,evento:r.evento,riesgo:C.NIV[niv(r)],motivos:motivos(r).join(', '),posible_brote:r.brote?'sí':'no',afectados:r.nums?.afectados??'',fallecidos:r.nums?.fallecidos??'',fecha:new Date(r.creado).toLocaleString('es-PE'),informante:PN[r.perfil]||'',relato:r.relato||''}}}
  if(t==='e'){const e=EESS[+id];return e&&{tipo:'eess',estilo:'eess',nombre:e[0],lat:e[4],lon:e[5],props:{categoria:e[1],institucion:e[2],distrito:e[3]}}}
  if(t==='o'){const p=osmPts[+id];return p&&{tipo:p.tipo,estilo:p.tipo,nombre:p.nombre,lat:p.lat,lon:p.lon,props:{tipo:C.OSMT[p.tipo][0],telefono:p.tel}}}
  return null};
const paraExportar=()=>{const a=sel.size?[...sel].map(punto):filtered().map(r=>punto('r:'+r.id));return a.filter(Boolean)};
const pintaSel=()=>{$('#selinfo').textContent=sel.size?`${sel.size} punto(s) seleccionado(s)`:'Sin selección: se exportan los reportes del filtro';$('#sellimpiar').hidden=!sel.size;
  document.querySelectorAll('[data-sel]').forEach(b=>{const on=sel.has(b.dataset.sel);b.classList.toggle('on',on);b.textContent=on?'✓ En la selección':'＋ Agregar a la selección'})};
const bajar=(txt,nombre,tipo)=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([txt],{type:tipo}));a.download=nombre;document.body.append(a);a.click();a.remove()};
const xe=v=>String(v??'').replace(/[<>&]/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;'}[c]));
const ICO={rojo:'paddle/red-circle',amarillo:'paddle/ylw-circle',verde:'paddle/grn-circle',azul:'paddle/blu-circle',eess:'shapes/hospitals',police:'shapes/police',fire_station:'shapes/firedept',townhall:'shapes/govtbldgs',school:'shapes/schools',emergency:'shapes/caution',hospital:'shapes/hospitals',clinic:'shapes/hospitals',doctors:'shapes/hospitals'};
const hoy=()=>new Date().toISOString().slice(0,10);
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-sel]');if(b){e.preventDefault();const k=b.dataset.sel;sel.has(k)?sel.delete(k):sel.add(k);pintaSel();return}
  const o=e.target.closest('[data-buscaosm]');if(o){buscaOsm(o.dataset.buscaosm,o.parentElement);return}
});
$('#sellimpiar').onclick=()=>{sel.clear();pintaSel()};
$('#kml').onclick=()=>{const a=paraExportar();if(!a.length)return alertaMapa('No hay puntos para exportar.');
  const st=Object.entries(ICO).map(([k,v])=>`<Style id="${k}"><IconStyle><scale>1.1</scale><Icon><href>https://maps.google.com/mapfiles/kml/${v}.png</href></Icon></IconStyle></Style>`).join('');
  const pm=a.map(p=>`<Placemark><name>${xe(p.nombre)}</name><styleUrl>#${ICO[p.estilo]?p.estilo:'azul'}</styleUrl><description><![CDATA[${Object.entries(p.props).filter(x=>x[1]!==''&&x[1]!=null).map(([k,v])=>`<b>${k}</b>: ${String(v).replace(/]]>/g,'')}`).join('<br>')}<br><a href="${C.ruta(p.lat,p.lon)}">Cómo llegar</a>]]></description><ExtendedData>${Object.entries(p.props).map(([k,v])=>`<Data name="${k}"><value>${xe(v)}</value></Data>`).join('')}</ExtendedData><Point><coordinates>${p.lon},${p.lat},0</coordinates></Point></Placemark>`).join('');
  bajar(`<?xml version="1.0" encoding="UTF-8"?><kml xmlns="http://www.opengis.net/kml/2.2"><Document><name>Reporte postdesastre ${hoy()}</name>${st}${pm}</Document></kml>`,`postdesastre_${hoy()}.kml`,'application/vnd.google-earth.kml+xml')};
$('#geojson').onclick=()=>{const a=paraExportar();if(!a.length)return alertaMapa('No hay puntos para exportar.');
  bajar(JSON.stringify({type:'FeatureCollection',features:a.map(p=>({type:'Feature',geometry:{type:'Point',coordinates:[p.lon,p.lat]},properties:{nombre:p.nombre,tipo:p.tipo,...p.props}}))}),`postdesastre_${hoy()}.geojson`,'application/geo+json')};
const alertaMapa=t=>{aviso(t);setTimeout(()=>aviso(''),3000)};

function render(){
  if(!loaded){$('#kpis').innerHTML='';$('#lista').innerHTML=`<div class="empty">${esc(estado)}</div>`;drawMap();return}
  const a=filtered(),d=$('#fd').value;
  const k=[['Reportes',a.length],['Distritos',new Set(a.map(r=>r.ubigeo)).size],['Afectados',sum(a,r=>r.nums?.afectados)],['Heridos',sum(a,r=>r.nums?.heridos)],['Fallecidos',sum(a,r=>r.nums?.fallecidos),1],['Posibles brotes',a.filter(r=>r.brote).length,1],['Riesgo alto',a.filter(r=>niv(r)==='rojo').length,1]];
  $('#kpis').innerHTML=k.map(([l,v,al])=>`<div class="kpi ${al&&v?'alert':''}"><b>${fmt(v)}</b><span>${l}</span></div>`).join('');
  const c={};a.forEach(r=>Object.entries(r.nums||{}).forEach(([key,v])=>{if(key.startsWith('c_'))c[key.slice(2)]=(c[key.slice(2)]||0)+v}));
  bars($('#b-casos'),Object.entries(c).filter(x=>x[1]>0).sort((x,y)=>y[1]-x[1]).map(([kk,v])=>[LBL[kk]||kk,v]));
  const g={};a.forEach(r=>{const kk=d?(r.distrito||'Sin distrito'):r.diresa;g[kk]=(g[kk]||0)+1});
  $('#b2t').textContent=d?'Reportes por distrito':'Reportes por DIRESA';
  bars($('#b-dir'),Object.entries(g).sort((x,y)=>y[1]-x[1]).slice(0,12),false);
  $('#lista').innerHTML=a.length?a.map(r=>{
    const cs=Object.entries(r.nums||{}).filter(([kk])=>kk.startsWith('c_')).map(([kk,v])=>`${LBL[kk.slice(2)]||kk}: ${fmt(v)}`).join(' · ');
    const dl=[['Riesgo calculado',C.NIV[niv(r)]+(motivos(r).length?' · '+motivos(r).join(', '):'')+(r.semaforo&&r.semaforo!==niv(r)?' · el informante marcó: '+r.semaforo:'')],['Informante',(PN[r.perfil]||'')+(r.cargo?' · '+r.cargo:'')],['Contacto',(r.nombre||'')+' · '+(r.celular||'')],['Ubicación',[r.provincia,r.distrito,r.ubigeo&&('ubigeo '+r.ubigeo)].filter(Boolean).join(' · ')],['Fecha del evento',r.fecha_evento],['Lugar',(r.lugar||'')+(r.eess?' · '+r.eess:'')],['Punto',r.gps?ubicTxt(r)+' · '+(+r.lat).toFixed(5)+', '+(+r.lon).toFixed(5):ubicTxt(r)],['Población',['familias','afectados','damnificados','heridos','fallecidos','desaparecidos','albergados','menores5','gestantes','mayores','discapacidad','cronicos'].filter(kk=>r.nums?.[kk]!=null).map(kk=>kk+': '+r.nums[kk]).join(' · ')],[r.perfil==='salud'?'Casos':'Casos (referidos, sin verificar)',cs],['EESS',[r.eess_estado,r.cadena_frio&&('cadena de frío perdida: '+r.cadena_frio),(r.servicios||[]).join(', ')].filter(Boolean).join(' · ')],['Agua',[r.agua,r.clorada&&('clorada: '+r.clorada),r.cloro&&('cloro '+r.cloro+' mg/L')].filter(Boolean).join(' · ')],['Saneamiento',(r.wash||[]).join(', ')],['Necesidades',(r.necesidades||[]).join(', ')],['Relato',r.relato]].filter(x=>x[1]);
    return `<details class="rep" id="rep-${esc(r.id)}"><summary><span class="dot ${niv(r)}"></span>${r.via==='sms'?'<span class="tag sms">📩 vía SMS</span>':''}<span class="t">${esc(r.localidad)}, ${esc(r.distrito)} <span style="font-weight:400;color:var(--mute)">(${esc(r.diresa)})</span></span><span class="d">${new Date(r.creado).toLocaleString('es-PE',{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'})}</span><span class="m">${esc(r.evento)} · ${esc(PN[r.perfil]||'')}${r.brote?' · <span class="tag r">Posible brote</span>':''}</span></summary>
    <div class="det">${(r.hay||[]).map(h=>`<span class="tag">${esc(h)}</span>`).join('')}<dl>${dl.map(([l,v])=>`<dt>${l}</dt><dd>${esc(v)}</dd>`).join('')}</dl>${cercaHTML(r)}
    <div class="thumbs">${(r.fotos||[]).filter(id=>/^[\w-]{10,}$/.test(id)).map(id=>`<a href="https://drive.google.com/file/d/${id}/view" target="_blank" rel="noopener"><img src="https://drive.google.com/thumbnail?id=${id}&sz=w400" alt="Foto del reporte" loading="lazy"></a>`).join('')}</div>
    ${/^[\w-]{10,}$/.test(r.audio||'')?`<p><a href="https://drive.google.com/file/d/${r.audio}/view" target="_blank" rel="noopener">▶ Escuchar audio (Drive)</a></p>`:''}</div></details>`}).join(''):'<div class="empty">Aún no hay reportes en este filtro. Cuando alguien envíe uno, aparece aquí y en el mapa al instante.</div>';
  drawMap();pintaSel();
}
['#fd','#fe','#fx','#fp'].forEach(s=>$(s).addEventListener('change',render));

$('#csv').onclick=()=>{
  const a=filtered();const keys=['creado','diresa','provincia','distrito','ubigeo','localidad','lat','lon','evento','fecha_evento','perfil','lugar','eess','semaforo','brote','nombre','celular','cargo','agua','clorada','cloro','eess_estado','cadena_frio'];
  const nk=[...new Set(a.flatMap(r=>Object.keys(r.nums||{})))];
  const q=v=>'"'+String(v??'').replace(/"/g,'""')+'"';
  const lines=[[...keys,...nk,'hay','servicios','saneamiento','necesidades','relato','fotos','audio'].map(q).join(',')];
  a.forEach(r=>lines.push([...keys.map(k=>k==='creado'?new Date(r.creado).toISOString():r[k]),...nk.map(k=>r.nums?.[k]??''),(r.hay||[]).join('; '),(r.servicios||[]).join('; '),(r.wash||[]).join('; '),(r.necesidades||[]).join('; '),r.relato,(r.fotos||[]).length,r.audio?'sí':''].map(q).join(',')));
  const data='\ufeff'+lines.join('\n');
  const a2=document.createElement('a');a2.href=URL.createObjectURL(new Blob([data],{type:'text/csv'}));a2.download='reportes_postdesastre.csv';document.body.append(a2);a2.click();a2.remove();
};

/* ---------- registrar un SMS / WhatsApp recibido ---------- */
const DISTS=window.DISTRITOS||[],norm=C.norm;
const INV=Object.fromEntries(SIND.map(([k,l])=>[norm(l),k]));
const NPOB={FAM:'familias',AFECT:'afectados',DAMNIF:'damnificados',HER:'heridos',FALL:'fallecidos',DESAP:'desaparecidos',ALBERG:'albergados'};
const PINV=Object.fromEntries(C.PERF.map(([v,t])=>[norm(t),v]));
const lista=s=>s.split(/\s*,\s*/).map(x=>x.trim()).filter(Boolean);
function leerSms(t){
  const L=String(t||'').replace(/\r/g,'').split('\n').map(x=>x.replace(/^[\s*_~]+|[\s*_~]+$/g,'')).filter(Boolean);
  const r={via:'sms',nums:{},hay:[],necesidades:[],relato:'',creado:Date.now()};let otros=[];
  L.forEach((l,i)=>{let m;
    if((m=l.match(/#\s*([A-Z0-9]{6})/i))&&/REPORTE/i.test(l)){r.codigo=m[1].toUpperCase();return}
    if((m=l.match(/^Evento:\s*(.+?)(?:\s*\(([^)]*)\))?$/i))){r.evento=m[1];if(m[2])r.fecha_evento=m[2];return}
    if(/^Riesgo\b/i.test(l)){const m2=l.match(/informante:\s*(\w+)/i);if(m2)r.semaforo=m2[1].toLowerCase();return}
    if((m=l.match(/^Casos:\s*(.+)$/i))){lista(m[1]).forEach(x=>{const q=x.match(/^(.+?)\s+(\d+)$/);if(q){const k=INV[norm(q[1])]||norm(q[1]).toLowerCase().replace(/\W+/g,'_');r.nums['c_'+k]=(r.nums['c_'+k]||0)+(+q[2])}});return}
    if((m=l.match(/^Hay:\s*(.+)$/i))){r.hay=lista(m[1]);return}
    if((m=l.match(/^Agua:\s*(.+)$/i))){r.agua=m[1];return}
    if((m=l.match(/^Necesita:\s*(.+)$/i))){r.necesidades=lista(m[1]);return}
    if(/^EESS cercano:/i.test(l))return;
    if((m=l.match(/^Punto:\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)(?:\s*\((\w+)\))?/i))){r.lat=+m[1];r.lon=+m[2];r.gps=true;r.ubic_metodo=/mapa/i.test(m[3]||'')?'mapa':'gps';return}
    if((m=l.match(/^Relato:\s*(.*)$/i))){r.relato=m[1];return}
    if((m=l.match(/^De:\s*(.*)$/i))){const p=lista(m[1]);if(p.length&&PINV[norm(p[0])]){r.perfil=PINV[norm(p[0])];p.shift()}
      const cel=p.findIndex(x=>/^\+?[\d\s-]{7,}$/.test(x));if(cel>=0){r.celular=p[cel].replace(/\s/g,'');p.splice(cel,1)}
      r.nombre=p.shift()||'';r.cargo=p.join(', ');return}
    const pob=lista(l).map(x=>x.match(/^([A-Za-zÁÉÍÓÚáéíóú]+)\.?\s+(\d+)$/)).filter(Boolean);
    if(pob.length&&pob.every(q=>NPOB[norm(q[1])])){pob.forEach(q=>r.nums[NPOB[norm(q[1])]]=+q[2]);return}
    if(i<=2&&l.includes('/')&&!r.diresa){const [ub,loc]=l.split(/\s+-\s+/);const [d,pv,ds]=ub.split('/').map(x=>x.trim());r.diresa=d||'';r.provincia=pv||'';r.distrito=ds||'';if(loc)r.localidad=loc.trim();return}
    otros.push(l);
  });
  if(otros.length)r.relato=[r.relato,...otros].filter(Boolean).join(' ');
  // ubigeo y punto aproximado desde el distrito
  if(r.distrito){const dd=DISTS.find(x=>norm(x[3])===norm(r.distrito)&&(!r.provincia||norm(x[2])===norm(r.provincia)));
    if(dd){r.ubigeo=dd[0];r.distrito=dd[3];r.provincia=dd[2];r.diresa=C.DIR.find(d=>norm(d)===norm(r.diresa))||C.dirOfDep(dd[1])||r.diresa;if(r.lat==null){r.lat=dd[4];r.lon=dd[5];r.gps=false;r.ubic_metodo='distrito'}}}
  const k=C.riesgo(r);r.riesgo=k.nivel;r.riesgo_motivos=k.motivos;
  return r;
}
let smsRec=null;
const prevSms=()=>{const t=$('#smstxt').value.trim();smsRec=t?leerSms(t):null;const ok=smsRec&&(smsRec.distrito||smsRec.diresa||smsRec.relato);
  $('#smsguardar').disabled=!ok;$('#smsprev').hidden=!smsRec;if(!smsRec)return;const r=smsRec;
  const filas=[['Código',r.codigo||'(sin código: mensaje libre)'],['Lugar',[r.diresa,r.provincia,r.distrito,r.localidad].filter(Boolean).join(' / ')||'⚠ no se reconoció el lugar'],['Punto',r.lat!=null?(r.ubic_metodo==='distrito'?'centro del distrito':r.lat+', '+r.lon):'sin punto'],['Evento',r.evento],['Riesgo calculado',C.NIV[r.riesgo]+(r.riesgo_motivos.length?' · '+r.riesgo_motivos.join(', '):'')],['Números',Object.entries(r.nums).map(([k,v])=>(k.startsWith('c_')?(LBL[k.slice(2)]||k.slice(2)):k)+' '+v).join(', ')],['Hay',r.hay.join(', ')],['Necesita',r.necesidades.join(', ')],['Relato',r.relato],['Informante',[PN[r.perfil],r.nombre,r.cargo,r.celular].filter(Boolean).join(', ')]].filter(x=>x[1]);
  $('#smsprev').innerHTML='<b>Así se va a guardar:</b><dl>'+filas.map(([a,b])=>`<dt>${esc(a)}</dt><dd>${esc(b)}</dd>`).join('')+'</dl>'};
$('#smsreg').onclick=()=>{$('#smstxt').value='';$('#smscel').value='';$('#smsmsg').textContent='';prevSms();$('#dlgsms').showModal()};
$('#smstxt').addEventListener('input',prevSms);
$('#smsguardar').onclick=async()=>{if(!smsRec)return;const r={...smsRec};
  if(!r.celular&&$('#smscel').value.trim())r.celular=$('#smscel').value.trim();
  r.id='sms-'+(r.codigo||'libre')+'-'+Date.now().toString(36);r.relato=(r.relato?r.relato+' ':'')+'[Registrado desde SMS/WhatsApp]';
  if(!apiOk()){$('#smsmsg').textContent='Falta configurar la base (config.js).';return}
  $('#smsguardar').disabled=true;$('#smsmsg').textContent='Guardando…';
  try{const res=await fetch(window.API_URL,{method:'POST',body:JSON.stringify(r)});const j=await res.json().catch(()=>({}));if(!res.ok||j.ok===false)throw new Error(j.error||res.status);
    $('#smsmsg').textContent='Guardado.';setTimeout(()=>{$('#dlgsms').close();cargar()},600);
  }catch(e){$('#smsmsg').textContent='No se pudo guardar: '+e.message+'. Revisa la conexión.';$('#smsguardar').disabled=false}};
let clave='';try{clave=localStorage.getItem('sala_clave')||''}catch(e){}
async function cargar(){
  if(!apiOk()){estado='Falta configurar la URL de la base en config.js.';$('#login').hidden=true;render();return}
  $('#upd').textContent='Actualizando…';
  try{
    const r=await fetch(window.API_URL+'?clave='+encodeURIComponent(clave));const j=await r.json();
    if(j.error==='clave'){const habia=!!clave;clave='';try{localStorage.removeItem('sala_clave')}catch(e){}$('#login').hidden=false;$('#lerr').textContent=habia?'Clave incorrecta.':'';$('#upd').textContent='';return}
    if(!j.ok)throw new Error(j.error);
    reps=(j.reportes||[]).map(x=>({...x,id:String(x.id||'')}));
    {const cod=new Set(reps.filter(x=>x.via!=='sms').map(x=>x.id.slice(0,6).toUpperCase()));reps=reps.filter(x=>x.via!=='sms'||!x.codigo||!cod.has(x.codigo))}
    loaded=true;$('#login').hidden=true;
    $('#upd').textContent='Actualizado '+new Date().toLocaleTimeString('es-PE',{hour:'2-digit',minute:'2-digit'})+' · se actualiza cada 2 min';
    render();
  }catch(e){$('#upd').textContent='No se pudo actualizar (sin conexión). Se reintentará.';if(!loaded){estado='No se pudo conectar con la base.';render()}}
}
$('#login').addEventListener('submit',e=>{e.preventDefault();clave=$('#lclave').value.trim();try{localStorage.setItem('sala_clave',clave)}catch(x){}$('#lerr').textContent='';cargar()});
$('#refresh').onclick=cargar;
$('#salir').onclick=()=>{clave='';reps=[];loaded=false;try{localStorage.removeItem('sala_clave')}catch(e){}estado='Ingrese la clave para ver los reportes.';cargar()};
setInterval(()=>{if(clave&&document.visibilityState==='visible')cargar()},120000);
cargar();
})();
