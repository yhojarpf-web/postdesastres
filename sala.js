/* Sala situacional: lee los reportes de la base central (Apps Script) con clave */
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
const filtered=()=>{const d=$('#fd').value,e=$('#fe').value,x=$('#fx').value,p=+$('#fp').value,t=Date.now()-p*864e5;return reps.filter(r=>(!d||r.diresa===d)&&(!e||r.evento===e)&&(!p||r.creado>=t)&&(!x||(x==='brote'?r.brote:x==='rojo'?r.semaforo==='rojo':(r.nums?.['c_'+x]>0))))};

const mapEl=$('#map');
function drawMap(){
  if(!DEPS.length)return;
  const W=mapEl.clientWidth,H=mapEl.clientHeight;if(!W||!H)return;
  const a=loaded?filtered():[],d=$('#fd').value,dsel=d?depOf(d):'';
  const feats=dsel?DEPS.filter(f=>f.n===dsel):DEPS;
  let x0=180,x1=-180,y0=90,y1=-90;feats.forEach(f=>f.p.forEach(p=>p[0].forEach(([x,y])=>{x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)})));
  const k=Math.cos((y0+y1)/2*Math.PI/180),pad=18,s=Math.min((W-2*pad)/((x1-x0)*k),(H-2*pad)/(y1-y0));
  const ox=(W-(x1-x0)*k*s)/2,oy=(H-(y1-y0)*s)/2;
  const P=(x,y)=>[ox+(x-x0)*k*s,oy+(y1-y)*s];
  const cnt={};a.forEach(r=>{const n=depOf(r.diresa);cnt[n]=(cnt[n]||0)+1});const mx=Math.max(1,...Object.values(cnt));
  let out=`<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Mapa de reportes">`;
  DEPS.forEach(f=>{const path=f.p.map(p=>'M'+p[0].map(([x,y])=>P(x,y).map(v=>v.toFixed(1)).join(',')).join('L')+'Z').join('');const c=cnt[f.n]||0;const fill=c?`color-mix(in srgb,var(--land2) ${30+70*c/mx}%,var(--land))`:'var(--land)';out+=`<path class="dep" d="${path}" fill="${fill}" opacity="${dsel&&f.n!==dsel?.35:1}"><title>${esc(f.n)}: ${c} reporte(s)</title></path>`});
  if(!dsel&&W>420)DEPS.forEach(f=>{let bx=0,by=0,n=0;f.p.forEach(p=>p[0].forEach(([x,y])=>{bx+=x;by+=y;n++}));const [lx,ly]=P(bx/n,by/n);if(f.n!=='CALLAO')out+=`<text class="lab" x="${lx.toFixed(0)}" y="${ly.toFixed(0)}" text-anchor="middle">${esc(f.n.charAt(0)+f.n.slice(1).toLowerCase())}</text>`});
  const col=r=>r.brote||r.semaforo==='rojo'?'var(--red)':r.semaforo==='amarillo'?'var(--amber)':r.semaforo==='verde'?'var(--green)':'var(--blue)';
  const pts=a.filter(r=>typeof r.lat==='number'&&typeof r.lon==='number').sort((p,q)=>(p.brote?1:0)-(q.brote?1:0));
  pts.forEach(r=>{let h=0;for(const ch of r.id)h=(h*31+ch.charCodeAt(0))|0;const j=r.gps?0:((h%1000)/1000-.5)*.04;const [cx,cy]=P(r.lon+j,r.lat+j*.7);
    const rad=Math.max(5,Math.min(15,4+Math.sqrt(r.nums?.afectados||0)/2));
    out+=`<g class="mk" data-id="${esc(r.id)}">${r.brote?`<circle class="pulse" cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${rad}"/>`:''}<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${rad}" fill="${col(r)}" stroke="#fff" stroke-width="${r.brote?3:1.5}" opacity=".92"><title>${esc(r.localidad)}, ${esc(r.distrito)}: ${esc(r.evento)}${r.brote?' (posible brote)':''}</title></circle></g>`});
  out+='</svg>';mapEl.innerHTML=out;
  $('#maptitle').textContent=dsel?`Mapa de reportes: ${d}`:'Mapa de reportes: Perú';
}
mapEl.addEventListener('click',e=>{const g=e.target.closest('.mk');if(!g)return;const el=document.getElementById('rep-'+g.dataset.id);if(el){document.querySelectorAll('.rep.hl').forEach(x=>x.classList.remove('hl'));el.open=true;el.classList.add('hl');el.scrollIntoView({behavior:'smooth',block:'center'})}});
const mapRO=new ResizeObserver(()=>drawMap());mapRO.observe(mapEl);

function render(){
  if(!loaded){$('#kpis').innerHTML='';$('#lista').innerHTML=`<div class="empty">${esc(estado)}</div>`;drawMap();return}
  const a=filtered(),d=$('#fd').value;
  const k=[['Reportes',a.length],['Distritos',new Set(a.map(r=>r.ubigeo)).size],['Afectados',sum(a,r=>r.nums?.afectados)],['Heridos',sum(a,r=>r.nums?.heridos)],['Fallecidos',sum(a,r=>r.nums?.fallecidos),1],['Posibles brotes',a.filter(r=>r.brote).length,1],['Riesgo alto',a.filter(r=>r.semaforo==='rojo').length,1]];
  $('#kpis').innerHTML=k.map(([l,v,al])=>`<div class="kpi ${al&&v?'alert':''}"><b>${fmt(v)}</b><span>${l}</span></div>`).join('');
  const c={};a.forEach(r=>Object.entries(r.nums||{}).forEach(([key,v])=>{if(key.startsWith('c_'))c[key.slice(2)]=(c[key.slice(2)]||0)+v}));
  bars($('#b-casos'),Object.entries(c).filter(x=>x[1]>0).sort((x,y)=>y[1]-x[1]).map(([kk,v])=>[LBL[kk]||kk,v]));
  const g={};a.forEach(r=>{const kk=d?(r.distrito||'Sin distrito'):r.diresa;g[kk]=(g[kk]||0)+1});
  $('#b2t').textContent=d?'Reportes por distrito':'Reportes por DIRESA';
  bars($('#b-dir'),Object.entries(g).sort((x,y)=>y[1]-x[1]).slice(0,12),false);
  $('#lista').innerHTML=a.length?a.map(r=>{
    const cs=Object.entries(r.nums||{}).filter(([kk])=>kk.startsWith('c_')).map(([kk,v])=>`${LBL[kk.slice(2)]||kk}: ${fmt(v)}`).join(' · ');
    const dl=[['Informante',(PN[r.perfil]||'')+(r.cargo?' · '+r.cargo:'')],['Contacto',(r.nombre||'')+' · '+(r.celular||'')],['Ubicación',[r.provincia,r.distrito,r.ubigeo&&('ubigeo '+r.ubigeo)].filter(Boolean).join(' · ')],['Fecha del evento',r.fecha_evento],['Lugar',(r.lugar||'')+(r.eess?' · '+r.eess:'')],['GPS',r.gps?r.coords:''],['Población',['familias','afectados','damnificados','heridos','fallecidos','desaparecidos','albergados','menores5','gestantes','mayores','discapacidad','cronicos'].filter(kk=>r.nums?.[kk]!=null).map(kk=>kk+': '+r.nums[kk]).join(' · ')],['Casos',cs],['EESS',[r.eess_estado,r.cadena_frio&&('cadena de frío perdida: '+r.cadena_frio),(r.servicios||[]).join(', ')].filter(Boolean).join(' · ')],['Agua',[r.agua,r.clorada&&('clorada: '+r.clorada),r.cloro&&('cloro '+r.cloro+' mg/L')].filter(Boolean).join(' · ')],['Saneamiento',(r.wash||[]).join(', ')],['Necesidades',(r.necesidades||[]).join(', ')],['Relato',r.relato]].filter(x=>x[1]);
    return `<details class="rep" id="rep-${esc(r.id)}"><summary><span class="dot ${r.brote?'rojo':esc(r.semaforo)}"></span><span class="t">${esc(r.localidad)}, ${esc(r.distrito)} <span style="font-weight:400;color:var(--mute)">(${esc(r.diresa)})</span></span><span class="d">${new Date(r.creado).toLocaleString('es-PE',{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'})}</span><span class="m">${esc(r.evento)} · ${esc(PN[r.perfil]||'')}${r.brote?' · <span class="tag r">Posible brote</span>':''}</span></summary>
    <div class="det">${(r.hay||[]).map(h=>`<span class="tag">${esc(h)}</span>`).join('')}<dl>${dl.map(([l,v])=>`<dt>${l}</dt><dd>${esc(v)}</dd>`).join('')}</dl>
    <div class="thumbs">${(r.fotos||[]).filter(id=>/^[\w-]{10,}$/.test(id)).map(id=>`<a href="https://drive.google.com/file/d/${id}/view" target="_blank" rel="noopener"><img src="https://drive.google.com/thumbnail?id=${id}&sz=w400" alt="Foto del reporte" loading="lazy"></a>`).join('')}</div>
    ${/^[\w-]{10,}$/.test(r.audio||'')?`<p><a href="https://drive.google.com/file/d/${r.audio}/view" target="_blank" rel="noopener">▶ Escuchar audio (Drive)</a></p>`:''}</div></details>`}).join(''):'<div class="empty">Aún no hay reportes en este filtro. Cuando alguien envíe uno, aparece aquí y en el mapa al instante.</div>';
  drawMap();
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
let clave='';try{clave=localStorage.getItem('sala_clave')||''}catch(e){}
async function cargar(){
  if(!apiOk()){estado='Falta configurar la URL de la base en config.js.';$('#login').hidden=true;render();return}
  if(!clave){$('#login').hidden=false;render();return}
  $('#upd').textContent='Actualizando…';
  try{
    const r=await fetch(window.API_URL+'?clave='+encodeURIComponent(clave));const j=await r.json();
    if(j.error==='clave'){clave='';try{localStorage.removeItem('sala_clave')}catch(e){}$('#login').hidden=false;$('#lerr').textContent='Clave incorrecta.';$('#upd').textContent='';return}
    if(!j.ok)throw new Error(j.error);
    reps=(j.reportes||[]).map(x=>({...x,id:String(x.id||'')}));loaded=true;$('#login').hidden=true;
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
