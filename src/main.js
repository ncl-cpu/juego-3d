import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import * as THREE from '../vendor/three.module.js';
import {Car,DT,SPEC} from './physics.js';
import * as T from './track.js';
import {makeCar} from './car.js';
import {addCarros,makeNeon} from './carros.js';
import {addAlfa,addSkyline,addRx7} from './supra.js';
import {makeTaller} from './taller.js';
import {CARROS,MEJORAS} from './tienda.js';
import {makeMisiones} from './misiones.js';
import {makeBot} from './bots.js';
import {makeBotCar} from './botcar.js';
import {makeWorld,THEMES} from './world.js';
import {online} from './online.js';
import {makeWater} from './gfx/water.js';
import {makePost} from './gfx/post.js';
import {dressCar} from './gfx/carlook.js';
import {makeEffects} from './effects.js';
import {makeAudio} from './audio.js';
import {makeMusica} from './musica.js';
import {makeNotes,upcoming,sign} from './pace.js';
const $=id=>document.getElementById(id);
const store={get(k){try{return localStorage.getItem(k);}catch{return null;}},set(k,v){try{localStorage.setItem(k,v);}catch{}}};
const fmt=t=>t==null?'--:--.---':`${Math.floor(t/60)}:${(t%60).toFixed(3).padStart(6,'0')}`;
const touch=matchMedia('(pointer:coarse)').matches||'ontouchstart' in window;
const Q={ // escala de resolución, sombras, distancia, partículas, fracción de árboles, edificios
  // post: postproceso; ao/steps: muestras de oclusión y de niebla; ref: tamaño del reflejo
  baja:{px:.6,res:1.25,sh:0,far:350,fx:0,trees:.25,b:false,post:false,ao:0,steps:0,ref:0},
  // media (la de los celulares) va sin postproceso ni reflejo: es lo que más pesa
  media:{px:.8,res:1.6,sh:1024,far:450,fx:40,trees:.5,b:true,post:'lite',ao:0,steps:3,ref:0},
  alta:{px:1,res:1.8,sh:2048,far:800,fx:90,trees:1,b:true,post:true,ao:10,steps:8,ref:.5},
  ultra:{px:1.6,res:2.2,sh:2048,far:800,fx:120,trees:1,b:true,post:true,ao:11,steps:8,ref:.55}};
const NAMES=Object.keys(Q);
let quality=store.get('r34.calidad');
if(!Q[quality]) quality=touch?'media':((navigator.hardwareConcurrency||4)>=8?'alta':'media');

let renderer;
try{renderer=new THREE.WebGLRenderer({canvas:$('c'),antialias:true,powerPreference:'high-performance'});}
catch(e){$('error').hidden=false;throw e;}
const scene=new THREE.Scene(), camera=new THREE.PerspectiveCamera(62,1,.2,900);
let trackId=store.get('r34.pista');if(!T.TRACKS.some(t=>t.id===trackId))trackId='ciudad';T.load(trackId);
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.info.autoReset=false;
const water=makeWater(renderer), post=makePost(renderer);
const world=makeWorld(scene,water), car=new Car(), model=makeCar(), fx=makeEffects(scene), audio=makeAudio(), musica=makeMusica();
scene.add(model.root);
// garaje: todos los carros comparten física y solo cambia lo que se ve
const deR34=[],ruedas=[];model.body.traverse(o=>o.isMesh&&!model.aleron.includes(o)&&deR34.push(o));model.wheels.forEach(w=>w.piv.traverse(o=>o.isMesh&&ruedas.push(o)));
const alfa=addAlfa(model), sky=addSkyline(model), rx7=addRx7(model), propios=addCarros(model);
// diseño drift del RX-7
(()=>{const mat=rx7.porNombre["02_-_Default"],c=document.createElement("canvas");c.width=1024;c.height=768;const x=c.getContext("2d");
x.fillStyle="#f4f6fa";x.fillRect(0,0,1024,768);
const poli=(col,y,p)=>{x.fillStyle=col;x.beginPath();p.forEach(([a,b],i)=>x[i?"lineTo":"moveTo"](a,y+b));x.closePath();x.fill()};
for(const[fila,dir]of[[0,1],[1,-1]]){const y=fila*256,X=a=>dir>0?a:1024-a,P=(col,p)=>poli(col,y,p.map(([a,b])=>[X(a),b]));
P("#d1101c",[[1024,0],[1024,256],[560,256],[800,0]]);P("#101114",[[730,0],[785,0],[545,256],[490,256]]);P("#d1101c",[[665,0],[695,0],[455,256],[425,256]]);
P("#101114",[[0,205],[640,205],[600,256],[0,256]]);P("#ffd21e",[[0,194],[650,194],[641,205],[0,205]]);
x.save();x.translate(dir>0?390:634,y+192);x.transform(1,0,-.25,1,0,0);x.textAlign="center";x.font="italic 900 70px Impact,Arial Black,sans-serif";x.lineWidth=12;x.strokeStyle="#101114";x.strokeText("DRIFT",0,0);x.fillStyle="#d1101c";x.fillText("DRIFT",0,0);x.restore();
x.fillStyle="#f4f6fa";x.font="italic 900 30px Arial Black,sans-serif";x.textAlign="center";x.fillText("CUBADRIFT",dir>0?400:624,y+240)}
for(const[a,b,col]of[[58,34,"#d1101c"],[98,10,"#101114"],[148,10,"#101114"],[164,34,"#d1101c"]]){x.fillStyle=col;x.fillRect(0,512+a,1024,b)}
const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;
for(const me of rx7.meshes){if(me.material!==mat&&me.material!==rx7.porNombre.Material_9||me.parent!==model.body)continue;const g=me.geometry.toNonIndexed(),p=g.attributes.position,uv=g.attributes.uv,n=g.attributes.normal;
for(let i=0;i<p.count;i+=3){let nx=0,ny=0;for(let k=0;k<3;k++){nx+=n.getX(i+k);ny+=n.getY(i+k)}const cx=p.getX(i)+p.getX(i+1)+p.getX(i+2);
const fila=ny>2.4?2:cx>0?0:1;for(let k=0;k<3;k++){const z=(p.getZ(i+k)+2.4)/4.55,u=fila===1?z:1-z,v=fila===2?(p.getX(i+k)+.95)/1.9:1-(p.getY(i+k)+.32)/1.1;
uv.setXY(i+k,u,1-(fila+Math.max(.005,Math.min(.995,v)))/3)}}me.geometry=g;me.material=mat}
mat.color.set(0xffffff);mat.map=t;mat.needsUpdate=true})();
// ---- modo historia: rivales con IA (coches simples, sin el detalle del del jugador) ----
const bots=[0xffd21e,0x2fbf6b,0x8b5cf6,0x2a72e8].map(c=>{const bot=makeBot(),model=makeBotCar(c);model.root.visible=false;scene.add(model.root);return {bot,model};});
// cada carrera: pista, nº de rivales, su velocidad relativa, vueltas y premio en dólares al ganar (1º)
const HISTORIA=[
  {pista:'ciudad',bots:2,skill:.86,vueltas:2},
  {pista:'montana',bots:2,skill:.95,vueltas:2},
  {pista:'flores',bots:3,skill:1.04,vueltas:2},
  {pista:'puerto',bots:3,skill:1.13,vueltas:3},
  {pista:'montana',bots:4,skill:1.24,vueltas:3},
];
let historiaRace=null,botSkill=[],botState=[],playerTotalS=0;
const look3=dressCar(model,scene), neon=makeNeon(scene);
const tinta=new THREE.MeshBasicMaterial({color:0x05060c,side:THREE.BackSide});
tinta.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed+=normalize(normal)*.03;');};
{const piezas=[];model.root.traverse(o=>{if(o.isMesh&&!o.material.transparent&&o.geometry.attributes.normal)piezas.push(o);});
  for(const o of piezas)o.add(new THREE.Mesh(o.geometry,tinta));}
const fabrica={};for(const [id,c] of Object.entries(propios))fabrica[id]=c.paint.color.getHex();
let humoColor=0xdddddd;
// enseña un carro con sus mejoras (sirve también para probar antes de comprar)
function vestir(id,eq){
  const propio=propios[id],de=k=>MEJORAS[k].items.find(i=>i.id===eq[k])||MEJORAS[k].items[0];
  for(const m of deR34)m.visible=false;for(const m of sky.meshes)m.visible=id==='r34';for(const m of rx7.meshes)m.visible=id==='rx7';for(const m of alfa.meshes)m.visible=id==='alfa';
  for(const [k,c] of Object.entries(propios)){for(const m of c.meshes||[])m.visible=id===k;for(const m of c.aros||[])m.visible=id===k;
    for(const [al,list] of Object.entries(c.alerones))for(const m of list)m.visible=id===k&&de('aleron').id===al;}
  for(const m of model.aleron)m.visible=false;if(id==='r34')for(const list of Object.values(propios.r34.alerones))for(const m of list)m.visible=false;
  for(const m of ruedas)m.visible=false;
  if(id==='r34'){sky.porNombre.Main_Color_1?.color.setHex(de('pintura').color??0xf4f6fa);
  }
  // llantas: solo el aro, en los tres carros
  for(const[M,es]of[[sky,o=>o===sky.porNombre.Disk],[rx7,o=>o===rx7.porNombre.Material_9],[alfa,o=>!o.map&&o.color.getHex()<0x303030]]){if(!M.aros){M.aros=[];const copias=new Map();for(const me of M.meshes){const o=me.material;if(!model.wheels.some(w=>w.spin===me.parent)||!es(o))continue;if(!copias.has(o)){const n=o.clone();n.userData.fabrica=o.color.getHex();copias.set(o,n);M.aros.push(n)}me.material=copias.get(o)}}}for(const M of [sky,rx7,alfa])for(const n of M.aros){const base=M.meshes.find(me=>me.material!==n&&me.material.customProgramCacheKey);if(!n.userData.listo&&base){n.onBeforeCompile=base.material.onBeforeCompile;n.customProgramCacheKey=base.material.customProgramCacheKey;n.userData.listo=1}n.color.setHex(de('llantas').id==='fabrica'?n.userData.fabrica:de('llantas').color);}
  if(propio){propio.paint.color.setHex(de('pintura').color??fabrica[id]);model.rim.color.setHex(de('llantas').color);}
  neon.set(de('neon').color);humoColor=de('humo').color;
}
// ---- garaje y tienda ----
let coche='r34',mejora='neon',prueba=null;
const carro=id=>CARROS.find(c=>c.id===id), mio=()=>true;
const precio=n=>'$'+n.toLocaleString('en-US');
// el carro guardado solo vale si esta cuenta lo tiene
function aplicarCoche(){const c=carro(store.get('r34.coche'));coche=c&&mio(c)?c.id:'r34';prueba=null;vestir(coche,misiones.equipo(coche));}
function boton(cont,titulo,nota,sel,f){const b=document.createElement('button');b.className='carro '+(sel?'sel':'sec');b.innerHTML=`<b>${titulo}</b><small>${nota}</small>`;
  b.addEventListener('click',()=>{b.blur();f();});cont.append(b);return b;}
function pagar(k,n,listo){
  if(!misiones.comprar(k,n)){$('compra-aviso').textContent=$('garaje-aviso').textContent=`Te faltan ${precio(n-misiones.dinero)}. Haz misiones`;return;}
  audio.beep(1320);listo();
}
function pintaGaraje(){
  $('garaje-dinero').textContent='';$('garaje-aviso').textContent='';
  const ver=prueba?.coche||coche,cont=$('carros');cont.innerHTML='';
  for(const c of CARROS){const tengo=mio(c);
    boton(cont,c.nombre,c.id===coche?'Seleccionado':tengo?'Elegir':'🔒 '+precio(c.precio),c.id===ver,()=>{
      if(tengo){coche=c.id;store.set('r34.coche',c.id);prueba=null;}else prueba={coche:c.id};
      vestir(c.id,misiones.equipo(c.id));pintaGaraje();}).dataset.coche=c.id;}
  for(let i=0;i<3;i++){const d=document.createElement('div');d.className='carro bloqueado';d.innerHTML='<b>???</b><small>🔒 Pronto</small>';cont.append(d);}
  const b=$('comprar-carro');b.hidden=!prueba?.coche;
  if(prueba?.coche)b.textContent=`Comprar ${carro(ver).nombre} · ${precio(carro(ver).precio)}`;
}
function pintaTienda(){
  const c=carro(coche),cat=MEJORAS[mejora],eq=misiones.equipo(coche);
  $('tienda-dinero').textContent='';$('tienda-carro').textContent='Para tu '+c.nombre;$('compra-aviso').textContent='';
  const cats=$('cats');cats.innerHTML='';
  for(const [k,m] of Object.entries(MEJORAS)){const b=document.createElement('button');b.id='cat-'+k;b.textContent=m.nombre;b.className=k===mejora?'sel':'sec';
    b.addEventListener('click',()=>{b.blur();mejora=k;prueba=null;vestir(coche,misiones.equipo(coche));pintaTienda();});cats.append(b);}
  const cont=$('items');cont.innerHTML='';
  if((cat.propio&&!c.propio&&mejora!=='llantas')||(mejora==='aleron'&&c.id==='r34')){$('compra-aviso').textContent='No disponible para este carro';$('comprar').hidden=true;return;}
  const puesto=eq[mejora]||cat.items[0].id,ver=prueba?.item||puesto;
  for(const it of cat.items){const k=mejora+':'+it.id,tengo=true;
    boton(cont,it.nombre,it.id===puesto?'Puesto':tengo?'Usar':precio(it.precio),it.id===ver,()=>{
      if(tengo){misiones.equipar(coche,mejora,it.id);prueba=null;}else prueba={item:it.id};
      vestir(coche,{...misiones.equipo(coche),[mejora]:it.id});pintaTienda();}).dataset.item=it.id;}
  const b=$('comprar'),it=prueba?.item&&cat.items.find(i=>i.id===prueba.item);b.hidden=!it;
  if(it)b.textContent=`Comprar ${it.nombre} · ${precio(it.precio)}`;
}
function comprarItem(){const it=MEJORAS[mejora].items.find(i=>i.id===prueba?.item);if(!it)return;
  pagar(mejora+':'+it.id,it.precio,()=>{misiones.equipar(coche,mejora,it.id);prueba=null;pintaTienda();});}
function comprarCarro(){const c=carro(prueba?.coche);if(!c)return;
  pagar('carro:'+c.id,c.precio,()=>{coche=c.id;store.set('r34.coche',c.id);prueba=null;pintaGaraje();});}
// al salir se quita lo que solo se estaba probando
function salirTienda(){prueba=null;vestir(coche,misiones.equipo(coche));show('menu');refreshMenu();}
let dyn=1;
function resize(){
  const q=Q[quality];
  renderer.setPixelRatio(Math.min(devicePixelRatio,q.res)*dyn);
  renderer.setSize(innerWidth,innerHeight,false);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();
}
function setQuality(name){
  quality=name;store.set('r34.calidad',name);const q=Q[name];
  renderer.shadowMap.enabled=q.sh>0;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  water.setQuality(q.ref);post.setQuality(q);
  const s=world.sun;s.castShadow=q.sh>0;
  if(q.sh){s.shadow.map?.dispose();s.shadow.map=null;s.shadow.mapSize.set(q.sh,q.sh);const c=s.shadow.camera;c.left=c.bottom=-30;c.right=c.top=30;c.far=160;s.shadow.bias=-.0004;s.shadow.normalBias=.04;s.shadow.radius=q.sh>=2048?3.5:2;c.updateProjectionMatrix();}
  camera.far=q.far;applyWorld();dyn=1;resize();
  $('calidad').textContent='Calidad: '+name;$('calidad2').textContent='Calidad: '+name;
}
// ajusta la pista cargada a la calidad elegida
function applyWorld(){
  const q=Q[quality],w=world.current,th=w.theme;
  post.setTheme(th,w.sunDir);renderer.toneMappingExposure=th.exposure;look3.uniforms.uRim.value.set(th.sun);look3.uniforms.uDirtCol.value.set(th.dust);
  scene.fog.near=q.far*th.fog[0];scene.fog.far=q.far*th.fog[1];
  w.trees.forEach(t=>t.count=Math.floor(t.instanceMatrix.count*q.trees));if(w.buildings)w.buildings.visible=q.b;
  w.mist.forEach((m,i)=>m.visible=q.fx>0&&(q.fx>80||i%2===0));
  fx.setLimit(q.fx&&q.fx+40);fx.setWeather(th.rain?'rain':th.snow?'snow':null,q.fx*(th.rain?12:8));
  scene.traverse(o=>{if(o.material)o.material.needsUpdate=true;});
}
function loadTrack(id){
  trackId=id;store.set('r34.pista',id);T.load(id);
  const env=world.build(id,renderer).env.texture;
  model.root.traverse(o=>{if(o.isMesh){o.material.envMap=env;o.material.envMapIntensity=.8;o.material.needsUpdate=true;}});
  miniSetup();fx.clear();look3.uniforms.uDirt.value=0;notes=makeNotes();
}
addEventListener('resize',resize);

// ---- estado ----
let state='menu', mode='libre', camMode=0, time=0, lapStart=0, lap=1, nextCp=0, lapTimes=[], lastS=0, valid=true, countdown=0;
let score=0, combo=0, comboT=0, stuck=0, msgT=0, wasAir=0, progress=0;
const sufijo=()=>trackId==='ciudad'?'':':'+trackId;
const best=()=>{const v=parseFloat(store.get('r34.mejorVuelta'+sufijo()));return v>0?v:null;};
// modos con reloj: 'vuelta' (una sola), 'crono' (tres) e 'historia' (carrera contra bots)
const timed=()=>mode!=='libre', laps=()=>mode==='vuelta'?1:mode==='historia'?historiaRace.vueltas:3;
const misiones=makeMisiones(()=>online.user);
// el progreso también se guarda en la cuenta; al llegar uno más nuevo de otro dispositivo se refresca lo que se ve
misiones.conectar({api:online.progreso,puede:()=>state==='menu'||state==='done',alCambiar(){refreshMenu();
  for(const [id,f] of [['tienda',pintaTienda],['garaje',pintaGaraje],['historia',pintaHistoria]])if(!$(id).hidden)f();}});
// la cuenta es obligatoria para correr; 'pendiente' guarda el modo pedido para arrancarlo al iniciar sesión
let pendiente=null;
// tabla local: los 5 mejores de cada modo en cada pista (copia sin conexión)
const tiempos=(suf=sufijo())=>{let v;try{v=JSON.parse(store.get('r34.tiempos'+suf));}catch{}
  const lim=a=>(Array.isArray(a)?a:[]).filter(e=>e&&e.t>0).slice(0,5);return {una:lim(v?.una),tres:lim(v?.tres)};};
function guardar(k,t){const all=tiempos(),e={t,d:Date.now()};all[k]=[...all[k],e].sort((a,b)=>a.t-b.t).slice(0,5);store.set('r34.tiempos'+sufijo(),JSON.stringify(all));return all[k].indexOf(e)+1;}
let recUna=null;
// ---- top online ----
let topVista='tiempos';
// top de derrape: total de la carrera; cada tramo desde 0,8 s da de 5 a 40 pts según duración y ángulo
const ptsTramo=t=>t<.8?0:Math.min(40,Math.round(5+(t-.8)*10));
const derrapes=id=>{let v;try{v=JSON.parse(store.get('r34.derrape2:'+id));}catch{}return Array.isArray(v)?v:[];};
function anotarDerrape(p){
  if(p<=0)return;const l=derrapes(trackId),mejor=!l.length||p>l[0].p;
  store.set('r34.derrape2:'+trackId,JSON.stringify([...l,{p,d:Date.now()}].sort((a,b)=>b.p-a.p).slice(0,5)));
  if(mejor&&online.user)online.derrape(trackId,p).catch(()=>{});
}
let topPista=trackId,topModo='una',topPide=0;
const esc=t=>String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
function filas(list){$('top-lista').innerHTML=list.map((e,i)=>`<li${e.yo?' class="yo"':''}><b>${i+1}</b><span>${esc(e.nombre)}</span>${e.p!=null?e.p+' pts':fmt(e.t)}</li>`).join('')||'<li class="vacio">Sin marcas aún. ¡Sé el primero!</li>';}
async function verTiempos(){
  show('tiempos');const n=++topPide;
  document.querySelectorAll('#top-pistas button').forEach(b=>b.classList.toggle('sel',b.dataset.id===topPista));
  for(const k of ['una','tres']){$('top-'+k).classList.toggle('sel',k===topModo);}
  const drift=topVista==='derrape';$('top-modos').hidden=drift;
  $('sec-tiempos').classList.toggle('sel',!drift);$('sec-derrape').classList.toggle('sel',drift);
  $('top-estado').textContent='Cargando top online…';$('top-lista').innerHTML='';
  if(drift){
    try{const r=await online.topDerrape(topPista);if(n!==topPide)return;if(!Array.isArray(r))throw 0;
      filas(r.filter(e=>(e.nombre||'').toLowerCase()!=='ceo').map(e=>({nombre:e.nombre,p:e.puntos,yo:e.nombre===online.user})));$('top-estado').textContent='Jugadores de todo el mundo';
    }catch{if(n!==topPide)return;filas(derrapes(topPista).map(e=>({nombre:new Date(e.d).toLocaleDateString('es',{day:'2-digit',month:'2-digit'}),p:e.p})));
      $('top-estado').textContent='Top online no disponible. Tus marcas en este dispositivo:';}
    return;
  }
  try{const r=await online.top(topPista,topModo);if(n!==topPide)return;
    filas(r.filter(e=>(e.nombre||'').toLowerCase()!=='ceo').map(e=>({nombre:e.nombre,t:e.ms/1000,yo:e.nombre===online.user})));
    $('top-estado').textContent=online.user?'Jugadores de todo el mundo':'Entra en tu cuenta para aparecer aquí';
  }catch(e){if(n!==topPide)return;
    filas(tiempos(topPista==='ciudad'?'':':'+topPista)[topModo].map(e=>({nombre:new Date(e.d).toLocaleDateString('es',{day:'2-digit',month:'2-digit'}),t:e.t})));
    $('top-estado').textContent=e.message+'. Tus tiempos en este dispositivo:';}
}
// ---- cuenta ----
function verCuenta(){show('cuenta');const u=online.user;$('form-cuenta').hidden=!!u;$('cerrar-sesion').hidden=!u;$('cuenta-ayuda').hidden=!!u;
  $('cuenta-estado').textContent=u?'Has entrado como '+u:'Crea una cuenta para competir en el top online';}
let entrando=false;
async function acceder(fn){
  if(entrando)return;const n=$('nombre').value.trim(),c=$('clave').value;
  if(!n||!c){$('cuenta-estado').textContent='Escribe nombre y contraseña';return;}
  entrando=true;$('cuenta-estado').textContent='Conectando…';
  try{await online[fn](n,c);$('clave').value='';document.activeElement?.blur();await misiones.sincronizar();refreshMenu();
    if(pendiente){const m=pendiente;pendiente=null;start(m);}else verCuenta();}
  catch(e){$('cuenta-estado').textContent=e.message;}
  entrando=false;
}
// ---- selector de pista ----
function dibujaPista(canvas,id){const pts=T.TRACKS.find(t=>t.id===id).points,g=canvas.getContext('2d'),xs=pts.map(p=>p[0]),zs=pts.map(p=>p[1]);
  const x0=Math.min(...xs),x1=Math.max(...xs),z0=Math.min(...zs),z1=Math.max(...zs),k=56/Math.max(x1-x0,z1-z0),n=pts.length;
  const P=i=>{const p=pts[(i+n)%n];return [32+((x0+x1)/2-p[0])*k,32+((z0+z1)/2-p[1])*k];};
  g.strokeStyle=trackId===id?'#22060d':'#fff';g.lineWidth=4;g.lineJoin='round';g.clearRect(0,0,64,64);g.beginPath();
  for(let i=0;i<=n;i++){const a=P(i),b=P(i+1),m=[(a[0]+b[0])/2,(a[1]+b[1])/2];i?g.quadraticCurveTo(a[0],a[1],m[0],m[1]):g.moveTo(...m);}g.stroke();}
function pintaPistas(){for(const b of $('pistas').children){b.classList.toggle('sel',b.dataset.id===trackId);b.classList.toggle('sec',b.dataset.id!==trackId);dibujaPista(b.firstChild,b.dataset.id);}
  $('pista-desc').textContent=T.track.desc;}
function elegirPista(id){if(id===trackId||state!=='menu')return;topPista=id;loadTrack(id);applyWorld();placeCar(T.LENGTH-12);pintaPistas();refreshMenu();}
// ---- modo historia ----
function pintaHistoria(){
  const cont=$('historia-lista'),nivel=misiones.historia;cont.innerHTML='';
  HISTORIA.forEach((r,i)=>{
    const bloqueado=i>nivel,ganada=i<nivel,pista=T.TRACKS.find(t=>t.id===r.pista);
    const b=document.createElement('button');b.className='historia-item '+(bloqueado?'bloqueado':ganada?'sel':'sec');
    b.innerHTML=`<b>Carrera ${i+1}${ganada?' ✓':''}</b><small>${pista.nombre} · ${r.bots} rivales · ${r.vueltas} vueltas${bloqueado?' · 🔒':''}</small>`;
    if(bloqueado)b.disabled=true;else b.addEventListener('click',()=>{b.blur();startHistoria(i);});
    cont.append(b);
  });
}
function startHistoria(n){
  const cfg=HISTORIA[n];if(!cfg||n>misiones.historia)return;
  historiaRace={...cfg,n};
  if(trackId!==cfg.pista){topPista=cfg.pista;loadTrack(cfg.pista);applyWorld();pintaPistas();}
  start('historia');
}
for(const t of T.TRACKS){
  const b=document.createElement('button');b.dataset.id=t.id;b.id='pista-'+t.id;const c=document.createElement('canvas');c.width=c.height=64;b.append(c,t.nombre);
  b.addEventListener('click',()=>{b.blur();elegirPista(t.id);});$('pistas').append(b);
  const h=document.createElement('button');h.dataset.id=t.id;h.textContent=t.nombre;h.addEventListener('click',()=>{h.blur();topPista=t.id;verTiempos();});$('top-pistas').append(h);
}
function message(t,sec=2){$('msg').textContent=t;msgT=sec;}
// ---- salida y notas de copiloto ----
let notes=[],salidaT=0,notaKey='';
function salida(n){
  const el=$('numero');$('salida').hidden=false;salidaT=n?1.1:1;
  el.textContent=n||'¡YA!';el.className=n?'':'ya';el.style.animation='none';void el.offsetWidth;el.style.animation='';
  document.querySelectorAll('.luces i').forEach((l,i)=>l.className=!n?'v':i<=3-n?'r':'');
}
function hudNotas(){
  const list=upcoming(notes,T.project(car.p.x,car.p.z,car.hint).s).filter((e,i)=>e.d<(i?170:120));
  const key=list.map(e=>e.n.s).join();
  if(key!==notaKey){notaKey=key;$('nota').innerHTML=list.map(e=>`<div class="senal">${sign(e.n)}<b></b></div>`).join('');}
  list.forEach((e,i)=>{const el=$('nota').children[i];el.classList.toggle('cerca',!i&&e.d>0&&e.d<35);
    el.lastChild.textContent=e.d?Math.max(10,Math.round(e.d/10)*10)+' m':'¡YA!';});
}
const show=id=>{for(const s of ['portada','menu','tienda','correr','garaje','historia','config','pausa','resultados','creditos','tiempos','cuenta'])$(s).hidden=s!==id;document.body.classList.toggle('escribiendo',id==='cuenta');};
function refreshMenu(){
  aplicarCoche();
  $('record').textContent=best()?'Mejor vuelta: '+fmt(best()):'Aún no hay mejor vuelta';
  $('piloto').textContent=online.user?'Piloto: '+online.user:'';
  $('ver-cuenta').textContent=online.user?'Cuenta de '+online.user:'Entrar o crear cuenta';
}
const prev={p:new THREE.Vector3(),q:new THREE.Quaternion()};
const savePrev=()=>{prev.p.copy(car.p);prev.q.copy(car.q);};
function placeCar(s){car.reset(s);savePrev();lastS=T.project(car.p.x,car.p.z).s;camSnap=true;}
let camSnap=true;
function start(m){
  if(!online.user){pendiente=m;verCuenta();return;}
  mode=m;state='play';show(null);$('hud').hidden=false;$('tactil').hidden=!touch;
  audio.init();musica.stop();fx.clear();placeCar(T.LENGTH-10);
  time=0;lapStart=0;lap=1;nextCp=0;lapTimes=[];valid=true;score=0;combo=0;progress=0;playerTotalS=0;
  countdown=timed()?3:0;$('salida').hidden=true;salidaT=0;notaKey='';$('nota').innerHTML='';
  if(timed()){$('msg').textContent='';msgT=0;salida(3);audio.beep(660);}else message('Modo libre: ¡a conducir!',2.5);
  $('crono').hidden=!timed();$('posicion').hidden=m!=='historia';clearKeys();
  if(m==='historia'){
    botSkill=[];botState=[];
    bots.forEach(({bot,model:bm},i)=>{
      if(i<historiaRace.bots){
        bot.car.reset(T.LENGTH-10-8*(i+1));bm.root.visible=true;
        botSkill[i]=historiaRace.skill*(.93+Math.random()*.14);
        botState[i]={totalS:0,lastS:T.project(bot.car.p.x,bot.car.p.z,bot.car.hint).s};
      } else bm.root.visible=false;
    });
  } else bots.forEach(({model:bm})=>bm.root.visible=false);
}
function toMenu(){misiones.guardar();model.body.rotation.set(0,0,0);state='menu';show('menu');$('hud').hidden=true;$('tactil').hidden=true;refreshMenu();audio.suspend();musica.play();clearKeys();fx.clear();placeCar(T.LENGTH-12);bots.forEach(({model:bm})=>bm.root.visible=false);}
function pause(){if(state!=='play')return;state='pause';show('pausa');$('tactil').hidden=true;audio.suspend();clearKeys();}
function resume(){if(state!=='pause')return;state='play';show(null);$('tactil').hidden=!touch;audio.resume();}
// reinicio: al centro de la pista en el punto actual (en contrarreloj no salta checkpoints)
function resetCar(){if(state!=='play'||countdown>0)return;placeCar(T.project(car.p.x,car.p.z,car.hint).s);combo=0;comboT=0;stuck=0;message('Coche reiniciado',1);}
function finish(){
  state='done';misiones.guardar();$('tactil').hidden=true;$('hud').hidden=true;audio.suspend();
  score+=ptsTramo(combo);combo=0;anotarDerrape(score);
  const total=lapTimes.reduce((a,l)=>a+l.t,0), ok=lapTimes.filter(l=>l.ok).map(l=>l.t);
  $('msg').textContent='';msgT=0;
  if(mode==='historia'){
    const todos=[{yo:true,s:playerTotalS},...botState.slice(0,historiaRace.bots).map(b=>({yo:false,s:b.totalS}))].sort((a,b)=>b.s-a.s);
    const puesto=todos.findIndex(e=>e.yo)+1,gano=puesto===1;
    if(gano)misiones.completarHistoria(historiaRace.n,0);misiones.guardar();
    $('tabla').innerHTML=`<p>Posición: <b>${puesto}/${todos.length}</b></p><p>Tiempo: <b>${fmt(total)}</b></p>`+
      `<p>Puntos de drift: <b>${score}</b></p>`+
      (gano?`<p><b>¡Victoria!</b></p>`:`<p><b>Para ganar hay que llegar 1º</b></p>`);
    show('resultados');return;
  }
  const limpia=lapTimes.every(l=>l.ok);
  const puesto=!limpia?0:guardar(mode==='vuelta'?'una':'tres',total);
  const aviso=!limpia?'No se guarda: hubo una vuelta no válida':puesto===1?'¡Nuevo récord!':puesto?`Puesto ${puesto} en tu tabla`:'No entra en tu top 5';
  $('tabla').innerHTML=(mode==='vuelta'
    ?`<p>Tiempo: <b>${fmt(total)}</b></p><p>Récord de 1 vuelta: <b>${fmt(tiempos().una[0]?.t)}</b></p>`
    :lapTimes.map((l,i)=>`<p>Vuelta ${i+1}: <b>${fmt(l.t)}</b>${l.ok?'':' (no válida)'}</p>`).join('')+
      `<p>Total: <b>${fmt(total)}</b></p><p>Mejor de la carrera: <b>${ok.length?fmt(Math.min(...ok)):'--'}</b></p>`)+
    `<p><b>${aviso}</b></p><p>Puntos de drift: <b>${score}</b></p><p class="aviso" id="res-online"></p>`;
  show('resultados');
  if(limpia)subir(mode==='vuelta'?'una':'tres',total);
}
async function subir(modo,total){
  const el=$('res-online');
  if(!online.user){el.textContent='Crea una cuenta (Configuraciones → Cuenta) para entrar en el top mundial';return;}
  el.textContent='Subiendo al top online…';
  try{const r=await online.submit(trackId,modo,total);el.textContent=`Puesto ${r.puesto} del mundo en ${T.track.nombre}`;}
  catch(e){el.textContent=e.message+` [${trackId}/${modo}/${Math.round(total*1000)}ms]. Este tiempo no se subió`;}
}

// ---- entrada ----
const keys={}, pad={}, tc={};
function clearKeys(){for(const k in keys)delete keys[k];for(const k in tc)delete tc[k];dedos.clear();document.querySelectorAll('.tb').forEach(b=>b.classList.remove('on'));}
addEventListener('keydown',e=>{
  if(e.target.tagName==='INPUT'){if(e.code==='Escape'){e.target.blur();show('config');}return;}
  if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code))e.preventDefault();
  keys[e.code]=true;if(e.repeat)return;
  if(e.code==='KeyR')resetCar();
  if(e.code==='KeyC')nextCam();
  if(state==='menu'){if(e.code==='Escape')document.querySelector('.panel:not([hidden]) .volver')?.click();return;}
  if(e.code==='Escape'||e.code==='KeyP')state==='pause'?resume():pause();
});
addEventListener('keyup',e=>{keys[e.code]=false;});
addEventListener('blur',clearKeys);
document.addEventListener('visibilitychange',()=>{if(document.hidden){pause();misiones.guardar();misiones.sincronizar();}else if(state==='menu')misiones.sincronizar();});
addEventListener('pagehide',()=>{misiones.guardar();misiones.sincronizar();});
function nextCam(){camMode=(camMode+1)%3;camSnap=true;message(['Cámara trasera','Cámara de capó','Cámara cinematográfica'][camMode],1);}
// cada dedo recuerda qué botón pisa y puede deslizarse a otro del mismo lado
const dedos=new Map(), lado=k=>k==='izq'||k==='der'?0:1, botones=[...document.querySelectorAll('.tb')];
function pulsar(){for(const b of botones){const v=[...dedos.values()].includes(b.dataset.k);tc[b.dataset.k]=v;b.classList.toggle('on',v);}}
for(const b of botones){
  b.addEventListener('pointerdown',e=>{e.preventDefault();b.setPointerCapture?.(e.pointerId);dedos.set(e.pointerId,b.dataset.k);pulsar();});
  b.addEventListener('pointermove',e=>{
    const antes=dedos.get(e.pointerId);if(!antes)return;
    const k=document.elementFromPoint(e.clientX,e.clientY)?.closest('.tb')?.dataset.k;
    if(k&&k!==antes&&lado(k)===lado(antes)){dedos.set(e.pointerId,k);pulsar();}});
  for(const ev of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(ev,e=>{if(dedos.delete(e.pointerId))pulsar();});
  b.addEventListener('contextmenu',e=>e.preventDefault());
}
function gamepad(){
  pad.t=pad.b=pad.s=0;pad.h=false;
  const g=[...(navigator.getGamepads?.()||[])].find(g=>g&&g.connected);if(!g)return;
  const bt=i=>g.buttons[i]?.value||0, ax=g.axes[0]||0;
  pad.t=bt(7);pad.b=bt(6);pad.s=Math.abs(ax)>.12?-ax:0;if(bt(14))pad.s=1;if(bt(15))pad.s=-1;
  pad.h=bt(0)>.5||bt(1)>.5;
  const edge=(i,f)=>{const v=bt(i)>.5;if(v&&!pad['p'+i])f();pad['p'+i]=v;};
  if(state!=='play'){const bs=[...document.querySelectorAll('.panel:not([hidden]) button:not([hidden]),.panel:not([hidden]) a')];
    const mv=d=>{const n=(bs.indexOf(document.activeElement)+d+bs.length)%bs.length;bs[n]?.focus();};
    edge(12,()=>mv(-1));edge(13,()=>bs.includes(document.activeElement)?mv(1):bs[0]?.focus());
    edge(0,()=>(bs.includes(document.activeElement)?document.activeElement:bs[0])?.click());
    edge(9,()=>{if(state==='pause')resume();});return;}
  edge(3,resetCar);edge(2,nextCam);edge(9,pause);for(const i of [0,12,13])pad['p'+i]=bt(i)>.5;
}
function input(){
  const k=(...c)=>c.some(x=>keys[x]);
  return {
    throttle:Math.max(k('KeyW','ArrowUp')?1:0,tc.gas?1:0,pad.t||0),
    brake:Math.max(k('KeyS','ArrowDown')?1:0,tc.freno?1:0,pad.b||0),
    steer:(k('KeyA','ArrowLeft')||tc.izq?1:0)-(k('KeyD','ArrowRight')||tc.der?1:0)||pad.s||0,
    handbrake:!!(keys.Space||tc.mano||pad.h)
  };
}

// ---- lógica ----
function rules(inp){
  const q=T.project(car.p.x,car.p.z,car.hint), s=q.s, L=T.LENGTH;
  let d=s-lastS;if(d>L/2)d-=L;if(d<-L/2)d+=L;
  const crossed=at=>{let a=(at-lastS+L)%L;return d>0&&a<=d&&a>0;};
  progress+=d;if(mode==='historia')playerTotalS+=d;
  
  
  if(timed()){
    if(nextCp<4&&crossed(T.CHECKPOINTS[nextCp])){nextCp++;audio.beep(660);message(`Checkpoint ${nextCp}/4`,1);}
    else if(crossed(0)){
      if(nextCp===4){
        const t=time-lapStart;lapTimes.push({t,ok:valid});
        const rec=valid&&(!best()||t<best());if(rec)store.set('r34.mejorVuelta'+sufijo(),String(t));
        message(rec?'¡Nuevo récord! '+fmt(t):'Vuelta: '+fmt(t),2.5);audio.beep(rec?1320:880);
        lapStart=time;nextCp=0;valid=true;progress=0;
        if(lapTimes.length>=laps()){lastS=s;return finish();}
        lap=lapTimes.length+1;
      } else if(progress>60) {message('Vuelta no contada: faltan checkpoints',2);nextCp=0;if(mode==='crono')lapStart=time;progress=0;}
      else {progress=0;} // salida inicial
    }
  }
  lastS=s;
  // puntos por derrape y salto
  const sp=car.v.length(), side=Math.abs(car.v.dot(car.axis(1,0,0)));
  const ang=sp>8?Math.asin(Math.min(1,side/sp)):0;
  if(car.grounded>=3&&ang>.22&&car.speed>0){combo+=DT*Math.max(.7,Math.min(1.6,ang/.45));comboT=.6;}
  if(car.airTime>.25)wasAir=car.airTime;
  else if(wasAir&&car.grounded>=3){message(`¡Salto! ${wasAir.toFixed(1)} s`,1.5);wasAir=0;}
  if(car.impact>5){combo=0;comboT=0;}
  if(combo>0){comboT-=DT;if(comboT<=0){score+=ptsTramo(combo);combo=0;}}
  // atascado o volcado
  const bad=car.upY<.35||((inp.throttle>.5||inp.brake>.5)&&sp<.8);
  stuck=bad?stuck+DT:0;
  if(stuck>2){message(touch?'¿Atascado? Toca ↺':'¿Atascado? Pulsa R',.5);}
  if(car.upY<.35&&stuck>5){resetCar();}
}
const NONE={throttle:0,brake:0,steer:0,handbrake:false};
let smokeT=0,mojado=false,marcha=1,llama=0;
let shake=0;
const tmp2=new THREE.Vector3();
function simulate(){
  savePrev();
  const inp=countdown>0?{...NONE,handbrake:true}:input();
  if(countdown>0){const n=Math.ceil(countdown);countdown-=DT;
    if(countdown<=0){salida(0);audio.beep(1320);}else if(Math.ceil(countdown)!==n){salida(Math.ceil(countdown));audio.beep(660);}
  }
  car.step(inp,DT);
  if(countdown<=0){time+=DT;rules(inp);}
  if(mode==='historia'&&countdown<=0){
    for(let i=0;i<historiaRace.bots;i++){
      const {bot}=bots[i];bot.step(DT,botSkill[i]);
      const s=T.project(bot.car.p.x,bot.car.p.z,bot.car.hint).s;
      let dd=s-botState[i].lastS;if(dd>T.LENGTH/2)dd-=T.LENGTH;if(dd<-T.LENGTH/2)dd+=T.LENGTH;
      botState[i].totalS+=dd;botState[i].lastS=s;
    }
  }
  if(car.impact>2.5){audio.hit(car.impact);shake=Math.max(shake,Math.min(.4,car.impact*.035));for(let i=0;i<Math.min(10,car.impact|0);i++)fx.puff(tmp2.set((Math.random()-.5)*1.6,.1,(Math.random()-.5)*3).applyQuaternion(car.q).add(car.p),0xffc060,'chispa');}
  smokeT+=DT;const puff=smokeT>.035;if(puff)smokeT=0;
  const th=world.current.theme,sp=car.v.length(),suelto=th.snow||trackId==='bosque';
  if(car.wheels.some(w=>w.water)&&!mojado&&sp>8)audio.splash();mojado=car.wheels.some(w=>w.water);
  [2,3].forEach((wi,i)=>{const w=car.wheels[wi],drift=w.contact&&w.slip>3.2&&sp>4;
    fx.mark(i,drift&&!w.water?w.hit:null);
    if(puff&&w.contact){const off=Math.abs(T.project(w.hit.x,w.hit.z,car.hint).lat)>T.HALF+1;
      if(w.water&&sp>5){fx.puff(w.hit,0xd8f0ff,'agua');fx.puff(w.hit,0xd8f0ff,'agua');}
      else if((off||suelto)&&sp>8)fx.puff(w.hit,th.dust);else if(drift)fx.puff(w.hit,humoColor);
      else if(th.rain&&sp>14)fx.puff(w.hit,0xdfe8f5,'rocio');}});
  // llamas del escape al cambiar de marcha
  if(car.gear>marcha&&car.gear>1&&inp.throttle>.5)llama=.12;marcha=car.gear;
  if(llama>0){llama-=DT;if(puff)fx.puff(tmp2.set(-.55,-.45,-2.45).applyQuaternion(car.q).add(car.p),0xff8a1c,'fuego');}
}
// ---- dibujo ----
const look=new THREE.Vector3(), tmp=new THREE.Vector3(), heading=new THREE.Vector3(0,0,1);
function draw(a,dt){
  model.root.position.lerpVectors(prev.p,car.p,a);model.root.quaternion.slerpQuaternions(prev.q,car.q,a);
  car.wheels.forEach((w,i)=>{const m=model.wheels[i];m.piv.position.y=(w.contact?w.comp:0)-SPEC.rest;
    m.piv.rotation.y=w.front?car.steer:0;m.spin.rotation.x=w.spin;});
  const inp=input();const luz=inp.brake>0||inp.handbrake?5:1;model.tail.emissiveIntensity=luz;for(const m of [...alfa.tails,...sky.tails,...rx7.tails])m.emissiveIntensity=luz;
  if(mode==='historia'){
    for(let i=0;i<historiaRace.bots;i++){
      const {bot,model:bm}=bots[i];
      bm.root.position.copy(bot.car.p);bm.root.quaternion.copy(bot.car.q);
      bot.car.wheels.forEach((w,wi)=>{const m=bm.wheels[wi];m.piv.position.y=(w.contact?w.comp:0)-SPEC.rest;
        m.piv.rotation.y=w.front?bot.car.steer:0;m.spin.rotation.x=w.spin;});
    }
  }
  const p=model.root.position;
  tmp.set(0,0,1).applyQuaternion(model.root.quaternion);tmp.y=0;
  if(tmp.lengthSq()>.05){tmp.normalize();if(camSnap)heading.copy(tmp);else heading.lerp(tmp,1-Math.exp(-dt*5)).normalize();}
  const sp=car.v.length();
  if(state==='menu'){
    const c=globalThis.__cam||{a:0,h:1.6},t=c.a;camera.position.set(p.x+Math.sin(t)*(c.d||7),p.y+c.h,p.z+Math.cos(t)*(c.d||7));look.set(p.x,p.y,p.z);camera.fov=c.fov||50;
    if(innerWidth>innerHeight){const r=tmp.set(look.z-camera.position.z,0,camera.position.x-look.x).normalize();look.addScaledVector(r,$('portada').hidden?2.8:0);}
  } else if(camMode===0){
    const want=tmp.copy(p).addScaledVector(heading,-6.4-sp*.012);want.y=p.y+2.1;
    if(camSnap)camera.position.copy(want);else{camera.position.x=want.x;camera.position.z=want.z;camera.position.y+=(want.y-camera.position.y)*(1-Math.exp(-dt*6));}
    look.copy(p).addScaledVector(heading,3.5);look.y+=.5;camera.fov=62+Math.min(14,sp*.22);
  } else if(camMode===1){
    camera.position.set(0,.85,.7).applyQuaternion(model.root.quaternion).add(p);
    look.set(0,.55,9).applyQuaternion(model.root.quaternion).add(p);camera.fov=72;
  } else {
    const s=Math.floor(T.project(p.x,p.z,car.hint).s/70)*70+55,c=T.pointAt(s);
    camera.position.set(c.x+c.nx*12,3.5,c.z+c.nz*12);look.copy(p);camera.fov=45;
  }
  camSnap=false;camera.updateProjectionMatrix();camera.lookAt(look);
  if(shake>.002){camera.position.x+=(Math.random()-.5)*shake;camera.position.y+=(Math.random()-.5)*shake*.7;shake*=Math.pow(.02,dt);}else shake=0;
  world.sun.position.copy(world.current.sunDir).multiplyScalar(60).add(p);world.sun.target.position.copy(p);
  const now=performance.now()/1000;
  world.update(now,camera);neon.update(model.root,now);fx.updateWeather(dt,camera.position,car.v);look3.update(model.root);
  // tierra que se pega al coche fuera del asfalto, en barro, nieve o charcos
  if(state==='play'){const sucio=car.grounded&&car.v.length()>6&&(world.current.theme.snow||trackId==='bosque'||Math.abs(T.project(p.x,p.z,car.hint).lat)>T.HALF+1);
    const d=look3.uniforms.uDirt;d.value=Math.max(0,Math.min(1,d.value+dt*(car.wheels.some(w=>w.water)?-.5:sucio?.07:0)));}
  renderer.info.reset();
  water.reflect(scene,camera,[...world.current.flat,fx.skid,look3.shadow,...neon.meshes]);
  post.render(scene,camera,now);
}
const mm=$('mapa').getContext('2d');
let k=1,mapa=()=>[0,0];
function miniSetup(){const xs=T.pts.map(p=>p.x),zs=T.pts.map(p=>p.z),mx=Math.min(...xs),Mx=Math.max(...xs),mz=Math.min(...zs),Mz=Math.max(...zs);
  k=110/Math.max(Mx-mx,Mz-mz);mapa=(x,z)=>[60+((Mx+mx)/2-x)*k,60+((Mz+mz)/2-z)*k];}
function hud(){
  $('vel').textContent=Math.round(Math.abs(car.speed)*3.6);
  $('marcha').textContent=car.gear<0?'R':car.gear;
  $('rpm').style.width=Math.min(100,car.rpm/80)+'%';
  $('puntos').textContent=score+ptsTramo(combo)<1?'':score+' pts'+(ptsTramo(combo)?`  +${ptsTramo(combo)}`:'');
  if(timed()){$('vuelta').textContent=`Vuelta ${lap}/${laps()}${valid?'':' ✗'}`;$('tiempo').textContent=fmt(time-lapStart);
    $('mejor').textContent=mode==='historia'?'':'Récord '+fmt(mode==='vuelta'?recUna:best());}
  if(mode==='historia'){
    const todos=[{yo:true,s:playerTotalS},...botState.slice(0,historiaRace.bots).map(b=>({yo:false,s:b.totalS}))].sort((a,b)=>b.s-a.s);
    $('posicion').textContent=`Posición ${todos.findIndex(e=>e.yo)+1}/${todos.length}`;
  }
  mm.clearRect(0,0,120,120);mm.strokeStyle='#fff';mm.lineWidth=3;mm.beginPath();T.pts.forEach((p,i)=>mm[i?'lineTo':'moveTo'](...mapa(p.x,p.z)));mm.closePath();mm.stroke();
  const dot=(x,z,c,r)=>{mm.fillStyle=c;mm.beginPath();mm.arc(...mapa(x,z),r,0,7);mm.fill();};
  if(timed()){const c=T.pointAt(nextCp<4?T.CHECKPOINTS[nextCp]:0);dot(c.x,c.z,'#ffd21e',4);}
  if(mode==='historia')for(let i=0;i<historiaRace.bots;i++)dot(bots[i].bot.car.p.x,bots[i].bot.car.p.z,'#7adfff',3);
  dot(car.p.x,car.p.z,'#ff3b30',4);
}
// la carrocería se inclina en las curvas y cabecea al frenar
const vAnt=new THREE.Vector3(),ac=new THREE.Vector3();
let lastT=performance.now(),acc=0,frames=0,fpsT=0,fps=0;
function inclinar(dt){
  if(dt<=0)return;ac.copy(car.v).sub(vAnt).divideScalar(dt);vAnt.copy(car.v);
  const ok=car.grounded>=3&&ac.lengthSq()<900,lat=ok?ac.dot(car.axis(1,0,0)):0,fr=ok?ac.dot(car.axis(0,0,1)):0,k=1-Math.exp(-dt*7),b=model.body;
  b.rotation.z+=(THREE.MathUtils.clamp(lat*.0045,-.065,.065)-b.rotation.z)*k;
  b.rotation.x+=(THREE.MathUtils.clamp(-fr*.0035,-.04,.04)-b.rotation.x)*k;
}
let acelerones=900;
function sonar(dt){
  const inp=input(),enSalida=countdown>0;
  // en la salida se puede acelerar en vacío
  acelerones+=((inp.throttle?6800:1100)-acelerones)*Math.min(1,dt*(inp.throttle?5:3));
  const w=car.wheels[2],off=Math.abs(T.project(car.p.x,car.p.z,car.hint).lat)>T.HALF+1;
  audio.update({rpm:enSalida?acelerones:car.rpm,load:inp.throttle,slide:enSalida||!w.contact?0:w.slip,speed:car.v.length(),
    braking:!enSalida&&inp.brake>0,gear:car.gear,loose:off||world.current.theme.snow||trackId==='bosque'?1:0,ground:car.grounded>0});
}
let lentos=0,pintado=0;
function loop(now){
  requestAnimationFrame(loop);
  // en pantallas de 90-120 Hz basta con 60: menos calor y menos batería
  if(now-pintado<14)return;pintado=now;
  const dt=Math.min(.1,Math.max(0,(now-lastT)/1000));lastT=now;
  gamepad();
  if(state==='play'){acc+=dt;while(acc>=DT&&state==='play'){simulate();acc-=DT;}
    fx.update(dt);if(msgT>0){msgT-=dt;if(msgT<=0)$('msg').textContent='';}
    if(salidaT>0){salidaT-=dt;if(salidaT<=0)$('salida').hidden=true;}
    inclinar(dt);}
  else {acc=0;if(state==='menu'){savePrev();fx.update(dt);}}
  if(state==='play')sonar(dt);
  draw(state==='play'?acc/DT:1,state==='pause'?0:dt);
  if(state!=='menu'){hud();hudNotas();}
  frames++;fpsT+=dt;
  if(fpsT>=1){fps=frames/fpsT;frames=0;fpsT=0;
    // resolución dinámica
    const goal=touch?30:55;
    if(state==='play'){
      // celular lento: tras 3 s seguidos a tirones, baja un nivel de calidad
      lentos=fps<24?lentos+1:0;
      if(lentos>=3&&quality!=='baja'&&!store.get('r34.calidadManual')){lentos=0;setQuality(NAMES[NAMES.indexOf(quality)-1]);draw(state==='play'?acc/DT:1,0);message('Calidad ajustada para ir más fluido',2);}
      if(fps<goal-5&&dyn>.8){dyn-=.1;resize();draw(state==='play'?acc/DT:1,0);}else if(fps>goal+4&&dyn<1){dyn+=.05;resize();draw(state==='play'?acc/DT:1,0);}}
    if(!$('stats').hidden)$('stats').textContent=`${fps.toFixed(0)} FPS · ${renderer.info.render.calls} draw calls · ${renderer.info.render.triangles} triángulos · ${renderer.info.memory.geometries} geometrías`;
  }
}
const click=(id,f)=>$(id).addEventListener('click',e=>{e.currentTarget.blur();f();});
click('ir-correr',()=>show('correr'));click('volver-correr',()=>show('menu'));
click('ir-garaje',()=>{show('garaje');pintaGaraje();});click('volver-garaje',salirTienda);click('comprar-carro',comprarCarro);
click('ir-tienda',()=>{show('tienda');pintaTienda();});click('volver-tienda',salirTienda);click('comprar',comprarItem);
click('ir-historia',()=>{show('historia');pintaHistoria();});click('volver-historia',()=>show('menu'));
click('ir-config',()=>show('config'));click('volver-config',()=>show('menu'));
click('ver-creditos',()=>show('creditos'));click('cerrar-creditos',()=>show('config'));
click('libre',()=>start('libre'));click('una-vuelta',()=>start('vuelta'));click('ver-tiempos',()=>{topPista=trackId;verTiempos();});click('cerrar-tiempos',()=>show('menu'));
click('empezar',()=>{audio.init();musica.init();musica.play();show('menu');});
click('sec-tiempos',()=>{topVista='tiempos';verTiempos();});click('sec-derrape',()=>{topVista='derrape';verTiempos();});
click('top-una',()=>{topModo='una';verTiempos();});click('top-tres',()=>{topModo='tres';verTiempos();});
click('ver-cuenta',verCuenta);click('cerrar-cuenta',()=>{show(pendiente?'correr':'config');pendiente=null;refreshMenu();});
$('form-cuenta').addEventListener('submit',e=>{e.preventDefault();acceder('login');});click('registrar',()=>acceder('register'));
click('cerrar-sesion',async()=>{await online.logout();verCuenta();refreshMenu();});
// ---- sin zoom al tocar varias veces (iOS ignora user-scalable=no) ----
for(const ev of ['gesturestart','gesturechange','gestureend','dblclick'])document.addEventListener(ev,e=>e.preventDefault(),{passive:false});
let tocado=0,arrastre=false;
document.addEventListener('touchstart',e=>{if(e.touches.length===1)arrastre=false;if(e.target.closest?.('.tb,#c'))e.preventDefault();},{passive:false});
document.addEventListener('touchmove',e=>{arrastre=true;if(e.touches.length>1)e.preventDefault();},{passive:false});
document.addEventListener('touchend',e=>{const now=performance.now(),rapido=now-tocado<400;tocado=now;
  if(!rapido||arrastre||!e.cancelable||e.target.closest?.('input,a,.tb'))return;
  e.preventDefault();e.target.closest?.('button')?.click();},{passive:false});
click('contrarreloj',()=>start('crono'));
const cycle=()=>setQuality(NAMES[(NAMES.indexOf(quality)+1)%4]);
// si el jugador elige la calidad, ya no se cambia sola
const elegir=()=>{store.set('r34.calidadManual','1');cycle();};
click('calidad',elegir);click('calidad2',elegir);
click('musica',()=>{$('musica').textContent='Música: '+(musica.toggle()?'sí':'no');});
click('sonido',()=>{$('sonido').textContent='Sonido: '+(audio.toggle()?'sí':'no');});
click('seguir',resume);click('salir',toMenu);click('salir2',toMenu);
click('repetir',()=>start(mode));click('reiniciar',()=>start(mode));
click('bpausa',pause);click('bcam',nextCam);click('breset',resetCar);
click('bstats',()=>{$('stats').hidden=!$('stats').hidden;});
click('pantalla',()=>{const p=document.fullscreenElement?document.exitFullscreen?.():document.documentElement.requestFullscreen?.();p?.catch?.(()=>{});});
if(!document.fullscreenEnabled)$('pantalla').hidden=true;
loadTrack(trackId);setQuality(quality);pintaPistas();refreshMenu();placeCar(T.LENGTH-12);requestAnimationFrame(loop);
// acceso para pruebas automáticas
if(online.user)setTimeout(()=>misiones.sincronizar(),1500);
window.__juego={musica,avanzar(sec,antes){for(let i=0;i<sec/DT&&state==='play';i++){antes?.();simulate();}},car,T,renderer,keys,elegirPista,start,pause,resume,toMenu,resetCar,misiones,nextCam,setQuality,input,HISTORIA,startHistoria,
  get state(){return state;},get info(){return {state,mode,time,lap,nextCp,lapTimes,score,quality,camMode,fps,countdown,valid,
    historia:mode==='historia'?{n:historiaRace.n,bots:historiaRace.bots,playerTotalS,botState:botState.slice(0,historiaRace.bots)}:null};}};
makeTaller({Tex:THREE.CanvasTexture,srgb:THREE.SRGBColorSpace,Basica:THREE.MeshBasicMaterial,G:THREE.Group,M:THREE.Mesh,RBox:(w,h,d,r)=>new RoundedBoxGeometry(w,h,d,3,r),Geo:THREE.BufferGeometry,Attr:THREE.BufferAttribute,Mat:THREE.MeshStandardMaterial,enMenu:()=>state==='menu',model,carros:{r34:sky,rx7,alfa},store,car});
