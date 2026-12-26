import * as THREE from '../vendor/three.module.js';
import {Car,DT,SPEC} from './physics.js';
import * as T from './track.js';
import {makeCar} from './car.js';
import {makeWorld} from './world.js';
import {makeEffects} from './effects.js';
import {makeAudio} from './audio.js';
const $=id=>document.getElementById(id);
const store={get(k){try{return localStorage.getItem(k);}catch{return null;}},set(k,v){try{localStorage.setItem(k,v);}catch{}}};
const fmt=t=>t==null?'--:--.---':`${Math.floor(t/60)}:${(t%60).toFixed(3).padStart(6,'0')}`;
const touch=matchMedia('(pointer:coarse)').matches||'ontouchstart' in window;
const Q={ // escala de resolución, sombras, distancia, partículas, fracción de árboles, edificios
  baja:{px:.6,sh:0,far:350,fx:0,trees:.25,b:false},
  media:{px:.85,sh:0,far:550,fx:50,trees:.6,b:true},
  alta:{px:1,sh:1024,far:800,fx:90,trees:1,b:true},
  ultra:{px:1.6,sh:2048,far:1200,fx:120,trees:1,b:true}};
const NAMES=Object.keys(Q);
let quality=store.get('r34.calidad');
if(!Q[quality]) quality=touch?'media':((navigator.hardwareConcurrency||4)>=8?'alta':'media');

let renderer;
try{renderer=new THREE.WebGLRenderer({canvas:$('c'),antialias:true,powerPreference:'high-performance'});}
catch(e){$('error').hidden=false;throw e;}
const scene=new THREE.Scene(), camera=new THREE.PerspectiveCamera(62,1,.2,900);
const world=makeWorld(scene), car=new Car(), model=makeCar(), fx=makeEffects(scene), audio=makeAudio();
scene.add(model.root);
{ const env=new THREE.Scene(), g=new THREE.SphereGeometry(10,24,16), col=[], a=g.attributes.position;
  for(let i=0;i<a.count;i++){const y=a.getY(i)/10, c=y>0?new THREE.Color(0xffffff).lerp(new THREE.Color(0x3d7fd6),Math.min(1,y*2)):new THREE.Color(0x4a4a48);col.push(c.r,c.g,c.b);}
  g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));env.add(new THREE.Mesh(g,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.BackSide})));
  const pm=new THREE.PMREMGenerator(renderer), tex=pm.fromScene(env).texture;pm.dispose();
  model.root.traverse(o=>{if(o.isMesh){o.material.envMap=tex;o.material.envMapIntensity=.7;}});}
let dyn=1;
function resize(){
  const q=Q[quality];
  renderer.setPixelRatio(Math.max(.4,Math.min(devicePixelRatio,2)*q.px*dyn*(q.px>1?1:1/Math.max(1,devicePixelRatio/1.5))));
  renderer.setSize(innerWidth,innerHeight,false);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();
}
function setQuality(name){
  quality=name;store.set('r34.calidad',name);const q=Q[name];
  renderer.shadowMap.enabled=q.sh>0;renderer.shadowMap.type=THREE.PCFShadowMap;
  const s=world.sun;s.castShadow=q.sh>0;
  if(q.sh){s.shadow.map?.dispose();s.shadow.map=null;s.shadow.mapSize.set(q.sh,q.sh);const c=s.shadow.camera;c.left=c.bottom=-25;c.right=c.top=25;c.far=150;c.updateProjectionMatrix();}
  scene.traverse(o=>{if(o.material)o.material.needsUpdate=true;});
  camera.far=q.far;scene.fog.near=q.far*.25;scene.fog.far=q.far*.95;
  world.trees.forEach(t=>t.count=Math.floor(world.treeCount*q.trees));world.buildings.visible=q.b;
  fx.setLimit(q.fx);dyn=1;resize();
  $('calidad').textContent='Calidad: '+name;$('calidad2').textContent='Calidad: '+name;
}
addEventListener('resize',resize);

// ---- estado ----
let state='menu', mode='libre', camMode=0, time=0, lapStart=0, lap=1, nextCp=0, lapTimes=[], lastS=0, valid=true, countdown=0;
let score=0, combo=0, comboT=0, stuck=0, msgT=0, wasAir=0, progress=0;
const best=()=>{const v=parseFloat(store.get('r34.mejorVuelta'));return v>0?v:null;};
// modos con reloj: 'vuelta' (una sola) y 'crono' (tres)
const timed=()=>mode!=='libre', laps=()=>mode==='vuelta'?1:3;
// tabla de tiempos: los 5 mejores de cada modo
const tiempos=()=>{let v;try{v=JSON.parse(store.get('r34.tiempos'));}catch{}
  const lim=a=>(Array.isArray(a)?a:[]).filter(e=>e&&e.t>0).slice(0,5);return {una:lim(v?.una),tres:lim(v?.tres)};};
function guardar(k,t){const all=tiempos(),e={t,d:Date.now()};all[k]=[...all[k],e].sort((a,b)=>a.t-b.t).slice(0,5);store.set('r34.tiempos',JSON.stringify(all));return all[k].indexOf(e)+1;}
let recUna=null;
function verTiempos(){const all=tiempos();
  for(const k of ['una','tres'])$('t-'+k).innerHTML=all[k].map(e=>`<li>${fmt(e.t)} <small>${new Date(e.d).toLocaleDateString('es',{day:'2-digit',month:'2-digit'})}</small></li>`).join('')||'<li class="vacio">Sin tiempos aún</li>';
  $('t-vuelta').textContent=best()?'Mejor vuelta en cualquier modo: '+fmt(best()):'';
  show('tiempos');}
function message(t,sec=2){$('msg').textContent=t;msgT=sec;}
const show=id=>{for(const s of ['menu','pausa','resultados','creditos','tiempos'])$(s).hidden=s!==id;};
function refreshMenu(){$('record').textContent=best()?'Mejor vuelta: '+fmt(best()):'Aún no hay mejor vuelta';}
const prev={p:new THREE.Vector3(),q:new THREE.Quaternion()};
const savePrev=()=>{prev.p.copy(car.p);prev.q.copy(car.q);};
function placeCar(s){car.reset(s);savePrev();lastS=T.project(car.p.x,car.p.z).s;camSnap=true;}
let camSnap=true;
function start(m){
  mode=m;state='play';show(null);$('hud').hidden=false;$('tactil').hidden=!touch;
  audio.init();fx.clear();placeCar(T.LENGTH-10);
  time=0;lapStart=0;lap=1;nextCp=0;lapTimes=[];valid=true;score=0;combo=0;progress=0;
  countdown=timed()?3:0;message(timed()?'3':'Modo libre: ¡a conducir!',timed()?1:2.5);recUna=tiempos().una[0]?.t??null;
  $('crono').hidden=!timed();clearKeys();
}
function toMenu(){state='menu';show('menu');$('hud').hidden=true;$('tactil').hidden=true;refreshMenu();audio.suspend();clearKeys();fx.clear();placeCar(T.LENGTH-12);}
function pause(){if(state!=='play')return;state='pause';show('pausa');$('tactil').hidden=true;audio.suspend();clearKeys();}
function resume(){if(state!=='pause')return;state='play';show(null);$('tactil').hidden=!touch;audio.resume();}
// reinicio: al centro de la pista en el punto actual (en contrarreloj no salta checkpoints)
function resetCar(){if(state!=='play'||countdown>0)return;placeCar(T.project(car.p.x,car.p.z,car.hint).s);combo=0;comboT=0;stuck=0;message('Coche reiniciado',1);}
function finish(){
  state='done';$('tactil').hidden=true;$('hud').hidden=true;audio.suspend();
  const total=lapTimes.reduce((a,l)=>a+l.t,0), ok=lapTimes.filter(l=>l.ok).map(l=>l.t);
  $('msg').textContent='';msgT=0;
  const limpia=lapTimes.every(l=>l.ok);
  const puesto=!limpia?0:guardar(mode==='vuelta'?'una':'tres',total);
  const aviso=!limpia?'No se guarda: hubo una vuelta no válida':puesto===1?'¡Nuevo récord!':puesto?`Puesto ${puesto} en tu tabla`:'No entra en tu top 5';
  $('tabla').innerHTML=(mode==='vuelta'
    ?`<p>Tiempo: <b>${fmt(total)}</b></p><p>Récord de 1 vuelta: <b>${fmt(tiempos().una[0]?.t)}</b></p>`
    :lapTimes.map((l,i)=>`<p>Vuelta ${i+1}: <b>${fmt(l.t)}</b>${l.ok?'':' (no válida)'}</p>`).join('')+
      `<p>Total: <b>${fmt(total)}</b></p><p>Mejor de la carrera: <b>${ok.length?fmt(Math.min(...ok)):'--'}</b></p>`)+
    `<p><b>${aviso}</b></p><p>Puntos: <b>${Math.round(score)}</b></p>`;
  show('resultados');
}

// ---- entrada ----
const keys={}, pad={}, tc={};
function clearKeys(){for(const k in keys)delete keys[k];for(const k in tc)delete tc[k];document.querySelectorAll('.tb').forEach(b=>b.classList.remove('on'));}
addEventListener('keydown',e=>{
  if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code))e.preventDefault();
  keys[e.code]=true;if(e.repeat)return;
  if(e.code==='KeyR')resetCar();
  if(e.code==='KeyC')nextCam();
  if(e.code==='Escape'&&(!$('creditos').hidden||!$('tiempos').hidden)){show('menu');return;}
  if(e.code==='Escape'||e.code==='KeyP')state==='pause'?resume():pause();
});
addEventListener('keyup',e=>{keys[e.code]=false;});
addEventListener('blur',clearKeys);
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();});
function nextCam(){camMode=(camMode+1)%3;camSnap=true;message(['Cámara trasera','Cámara de capó','Cámara cinematográfica'][camMode],1);}
document.querySelectorAll('.tb').forEach(b=>{
  const k=b.dataset.k, on=v=>e=>{e.preventDefault();tc[k]=v;b.classList.toggle('on',v);};
  b.addEventListener('pointerdown',e=>{b.setPointerCapture?.(e.pointerId);on(true)(e);});
  for(const ev of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(ev,on(false));
  b.addEventListener('contextmenu',e=>e.preventDefault());
});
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
  progress+=d;
  if(timed()){
    if(nextCp<4&&crossed(T.CHECKPOINTS[nextCp])){nextCp++;audio.beep(660);message(`Checkpoint ${nextCp}/4`,1);}
    else if(crossed(0)){
      if(nextCp===4){
        const t=time-lapStart;lapTimes.push({t,ok:valid});
        const rec=valid&&(!best()||t<best());if(rec)store.set('r34.mejorVuelta',String(t));
        message(rec?'¡Nuevo récord! '+fmt(t):'Vuelta: '+fmt(t),2.5);audio.beep(rec?1320:880);
        lapStart=time;nextCp=0;valid=true;progress=0;
        if(lapTimes.length>=laps()){lastS=s;return finish();}
        lap=lapTimes.length+1;
      } else if(progress>60) {message('Vuelta no contada: faltan checkpoints',2);nextCp=0;if(mode==='crono')lapStart=time;progress=0;}
      else {progress=0;} // salida inicial
    }
    // atajos: salirse demasiado invalida la vuelta
    if(valid&&Math.abs(q.lat)>T.HALF+3.5){valid=false;message('Vuelta no válida (fuera de pista)',1.5);}
  }
  lastS=s;
  // puntos por derrape y salto
  const sp=car.v.length(), side=Math.abs(car.v.dot(car.axis(1,0,0)));
  const ang=sp>8?Math.asin(Math.min(1,side/sp)):0;
  if(car.grounded>=3&&ang>.22&&car.speed>0){combo+=DT*sp*ang*12;comboT=1;}
  if(car.airTime>.25){combo+=DT*200;comboT=.6;wasAir=car.airTime;}
  else if(wasAir&&car.grounded>=3){message(`¡Salto! ${wasAir.toFixed(1)} s`,1.5);wasAir=0;}
  if(car.impact>5){combo=0;comboT=0;}
  if(combo>0){comboT-=DT;if(comboT<=0){score+=combo;combo=0;}}
  // atascado o volcado
  const bad=car.upY<.35||((inp.throttle>.5||inp.brake>.5)&&sp<.8);
  stuck=bad?stuck+DT:0;
  if(stuck>2){message(touch?'¿Atascado? Toca ↺':'¿Atascado? Pulsa R',.5);}
  if(car.upY<.35&&stuck>5){resetCar();}
}
const NONE={throttle:0,brake:0,steer:0,handbrake:false};
let smokeT=0;
function simulate(){
  savePrev();
  const inp=countdown>0?{...NONE,handbrake:true}:input();
  if(countdown>0){const n=Math.ceil(countdown);countdown-=DT;
    if(countdown<=0){message('¡YA!',1);audio.beep(1320);}else if(Math.ceil(countdown)!==n){message(String(Math.ceil(countdown)),1);audio.beep(660);}
  }
  car.step(inp,DT);
  if(countdown<=0){time+=DT;rules(inp);}
  if(car.impact>2.5)audio.hit(car.impact);
  smokeT+=DT;const puff=smokeT>.035;if(puff)smokeT=0;
  [2,3].forEach((wi,i)=>{const w=car.wheels[wi],drift=w.contact&&w.slip>3.2&&car.v.length()>4;
    fx.mark(i,drift?w.hit:null);
    if(puff&&w.contact){const off=Math.abs(T.project(w.hit.x,w.hit.z,car.hint).lat)>T.HALF+1;
      if(off&&car.v.length()>8)fx.puff(w.hit,0xc7ad7a);else if(drift)fx.puff(w.hit,0xdddddd);}});
}
// ---- dibujo ----
const look=new THREE.Vector3(), tmp=new THREE.Vector3(), heading=new THREE.Vector3(0,0,1);
function draw(a,dt){
  model.root.position.lerpVectors(prev.p,car.p,a);model.root.quaternion.slerpQuaternions(prev.q,car.q,a);
  car.wheels.forEach((w,i)=>{const m=model.wheels[i];m.piv.position.y=(w.contact?w.comp:0)-SPEC.rest;
    m.piv.rotation.y=w.front?car.steer:0;m.spin.rotation.x=w.spin;});
  const inp=input();model.tail.emissiveIntensity=inp.brake>0||inp.handbrake?5:1;
  const p=model.root.position;
  tmp.set(0,0,1).applyQuaternion(model.root.quaternion);tmp.y=0;
  if(tmp.lengthSq()>.05){tmp.normalize();if(camSnap)heading.copy(tmp);else heading.lerp(tmp,1-Math.exp(-dt*5)).normalize();}
  const sp=car.v.length();
  if(state==='menu'){
    const t=performance.now()/1000*.25;camera.position.set(p.x+Math.sin(t)*7,p.y+1.6,p.z+Math.cos(t)*7);look.set(p.x,p.y,p.z);camera.fov=50;
    if(innerWidth>innerHeight){const r=tmp.set(look.z-camera.position.z,0,camera.position.x-look.x).normalize();look.addScaledVector(r,2.6);}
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
  world.sun.position.set(p.x+30,p.y+50,p.z+20);world.sun.target.position.copy(p);
  renderer.render(scene,camera);
}
const mm=$('mapa').getContext('2d');
const xs=T.pts.map(p=>p.x),zs=T.pts.map(p=>p.z),mx=Math.min(...xs),Mx=Math.max(...xs),mz=Math.min(...zs),Mz=Math.max(...zs);
const k=110/Math.max(Mx-mx,Mz-mz), map=(x,z)=>[60+((Mx+mx)/2-x)*k,60+((Mz+mz)/2-z)*k];
function hud(){
  $('vel').textContent=Math.round(Math.abs(car.speed)*3.6);
  $('marcha').textContent=car.gear<0?'R':car.gear;
  $('rpm').style.width=Math.min(100,car.rpm/80)+'%';
  $('puntos').textContent=score+combo<1?'':Math.round(score)+' pts'+(combo>10?`  +${Math.round(combo)}`:'');
  if(timed()){$('vuelta').textContent=`Vuelta ${lap}/${laps()}${valid?'':' ✗'}`;$('tiempo').textContent=fmt(time-lapStart);$('mejor').textContent='Récord '+fmt(mode==='vuelta'?recUna:best());}
  mm.clearRect(0,0,120,120);mm.strokeStyle='#fff';mm.lineWidth=3;mm.beginPath();T.pts.forEach((p,i)=>mm[i?'lineTo':'moveTo'](...map(p.x,p.z)));mm.closePath();mm.stroke();
  const dot=(x,z,c,r)=>{mm.fillStyle=c;mm.beginPath();mm.arc(...map(x,z),r,0,7);mm.fill();};
  if(timed()){const c=T.pointAt(nextCp<4?T.CHECKPOINTS[nextCp]:0);dot(c.x,c.z,'#ffd21e',4);}
  dot(car.p.x,car.p.z,'#ff3b30',4);
}
let lastT=performance.now(),acc=0,frames=0,fpsT=0,fps=0;
function loop(now){
  requestAnimationFrame(loop);
  const dt=Math.min(.1,Math.max(0,(now-lastT)/1000));lastT=now;
  gamepad();
  if(state==='play'){acc+=dt;while(acc>=DT&&state==='play'){simulate();acc-=DT;}
    fx.update(dt);if(msgT>0){msgT-=dt;if(msgT<=0)$('msg').textContent='';}}
  else {acc=0;if(state==='menu')savePrev();}
  if(state==='play'){const inp=input();audio.update(car.rpm,inp.throttle,car.wheels[2].sliding?car.wheels[2].slip:0,car.v.length(),inp.brake>0,car.gear);}
  draw(state==='play'?acc/DT:1,state==='pause'?0:dt);
  if(state!=='menu')hud();
  frames++;fpsT+=dt;
  if(fpsT>=1){fps=frames/fpsT;frames=0;fpsT=0;
    // resolución dinámica
    const goal=touch?30:55;
    if(state==='play'){if(fps<goal-5&&dyn>.6){dyn-=.1;resize();}else if(fps>goal+4&&dyn<1){dyn+=.05;resize();}}
    if(!$('stats').hidden)$('stats').textContent=`${fps.toFixed(0)} FPS · ${renderer.info.render.calls} draw calls · ${renderer.info.render.triangles} triángulos · ${renderer.info.memory.geometries} geometrías`;
  }
}
const click=(id,f)=>$(id).addEventListener('click',e=>{e.currentTarget.blur();f();});
click('ver-creditos',()=>show('creditos'));click('cerrar-creditos',()=>show('menu'));
click('libre',()=>start('libre'));click('una-vuelta',()=>start('vuelta'));click('ver-tiempos',verTiempos);click('cerrar-tiempos',()=>show('menu'));
click('contrarreloj',()=>start('crono'));
const cycle=()=>setQuality(NAMES[(NAMES.indexOf(quality)+1)%4]);
click('calidad',cycle);click('calidad2',cycle);
click('sonido',()=>{$('sonido').textContent='Sonido: '+(audio.toggle()?'sí':'no');});
click('seguir',resume);click('salir',toMenu);click('salir2',toMenu);click('repetir',()=>start(mode));click('reiniciar',()=>start(mode));
click('bpausa',pause);click('bcam',nextCam);click('breset',resetCar);
click('bstats',()=>{$('stats').hidden=!$('stats').hidden;});
click('pantalla',()=>{const p=document.fullscreenElement?document.exitFullscreen?.():document.documentElement.requestFullscreen?.();p?.catch?.(()=>{});});
if(!document.fullscreenEnabled)$('pantalla').hidden=true;
setQuality(quality);refreshMenu();placeCar(T.LENGTH-12);requestAnimationFrame(loop);
// acceso para pruebas automáticas
window.__juego={avanzar(sec,antes){for(let i=0;i<sec/DT&&state==='play';i++){antes?.();simulate();}},car,T,renderer,keys,start,pause,resume,toMenu,resetCar,nextCam,setQuality,get state(){return state;},get info(){return {state,mode,time,lap,nextCp,lapTimes,score,quality,camMode,fps,countdown,valid};}};
