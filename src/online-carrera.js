// Sala privada dentro del juego: menú, salida conjunta, carros de los demás y posiciones.
import * as THREE from '../vendor/three.module.js';
import * as T from './track.js';
import {abrirSala,codigoNuevo,ritmo,MAX} from './sala.js';
export function makeCarrera(g){ // g: lo que necesita del juego
  const $=id=>document.getElementById(id),esc=g.esc;
  let sala=null,pista='',fantasmas=new Map(),envio=0,pos=new THREE.Vector3(),miProgreso=0,miTiempo=null;
  const invitado='Piloto'+Math.floor(100+Math.random()*900);
  const yo=()=>({n:g.usuario()||invitado,c:g.coche(),pista,corriendo:g.modo()==='sala'&&g.estado()!=='menu'});
  const pilotos=()=>[...sala.otros.values()].slice(0,MAX-1);
  const aviso=t=>$('online-estado').textContent=t;
  function pintar(){
    const dentro=!!sala;$('online-fuera').hidden=dentro;$('online-dentro').hidden=!dentro;if(!dentro)return;
    $('sala-codigo').textContent=sala.codigo;
    const h=pilotos().find(p=>p.host);if(!sala.host&&h?.pista)pista=h.pista;
    $('sala-lista').innerHTML=[{...yo(),host:sala.host,yo:1},...pilotos()].map(p=>`<li${p.yo?' class="yo"':''}><span>${esc(p.n)}${p.host?' 👑':''}</span>${p.c==='supra'?'Supra':'R34'}</li>`).join('');
    for(const b of $('sala-pistas').children){b.classList.toggle('sel',b.dataset.id===pista);b.disabled=!sala.host;}
    $('sala-empezar').hidden=!sala.host;
    aviso(sala.host?`Comparte el código · ${pilotos().length+1}/${MAX}`:`Esperando a que empiece el 👑 · ${pilotos().length+1}/${MAX}`);
  }
  function quitar(id){const f=fantasmas.get(id);if(f){g.scene.remove(f.o);f.etiqueta.material.map.dispose();fantasmas.delete(id);}}
  function limpiar(){for(const id of [...fantasmas.keys()])quitar(id);$('puesto').textContent='';}
  function salir(motivo){
    sala?.cerrar();sala=null;limpiar();pintar();aviso(motivo||'');
  }
  function on(tipo,d){
    if(!sala)return;
    if(tipo==='fuera'){const corriendo=g.modo()==='sala'&&g.estado()!=='menu';sala=null;limpiar();if(corriendo)g.alMenu();g.mostrar('online');pintar();aviso(d);return;}
    if(tipo==='lista'){for(const id of fantasmas.keys())if(!sala.otros.has(id))quitar(id);if(g.estado()==='menu')pintar();return;}
    if(tipo==='ya'){if(!sala.otros.get(d.id)?.host||!T.TRACKS.some(t=>t.id===d.pista))return;correr(d.pista,d.orden);return;}
    if(tipo==='p'&&g.modo()==='sala'&&g.estado()!=='menu'){
      const v=[...(d.p||[]),...(d.q||[]),...(d.v||[]),d.s];if(v.length!==10||!v.every(Number.isFinite))return;
      let f=fantasmas.get(d.id);if(!f)fantasmas.set(d.id,f=crear(sala.otros.get(d.id)));
      f.meta.set(...d.p);f.rot.set(...d.q).normalize();f.vel.set(d.v[0],0,d.v[1]);f.s=d.s;f.edad=0;
    }
    if(tipo==='fin'&&Number.isFinite(d.t)){const p=sala.otros.get(d.id);if(p){tiempos.set(d.id,{n:p.n,t:d.t});tabla();}}
  }
  function crear(p){
    const o=g.copiaCoche(p.c);const c=document.createElement('canvas');c.width=256;c.height=64;const x=c.getContext('2d');
    x.font='700 32px system-ui';x.textAlign='center';x.textBaseline='middle';x.lineWidth=6;x.strokeStyle='#000';x.strokeText(p.n,128,32);x.fillStyle='#fff';x.fillText(p.n,128,32);
    const etiqueta=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),depthTest:false,transparent:true}));etiqueta.scale.set(3,.75,1);etiqueta.position.y=1.7;o.add(etiqueta);
    o.visible=false;g.scene.add(o);
    return {o,etiqueta,meta:new THREE.Vector3(),rot:new THREE.Quaternion(),vel:new THREE.Vector3(),s:0,edad:0};
  }
  const tiempos=new Map();
  function tabla(){
    const el=$('sala-tiempos');if(!el||!sala)return;
    el.innerHTML=[...tiempos.values(),...(miTiempo?[{n:yo().n,t:miTiempo,yo:1}]:[])].sort((a,b)=>a.t-b.t).map((e,i)=>`<p${e.yo?' class="aviso"':''}>${i+1}º ${esc(e.n)}: <b>${g.fmt(e.t)}</b></p>`).join('');
  }
  function correr(id,orden){
    const n=Math.max(0,Array.isArray(orden)?orden.indexOf(sala.id):0);
    limpiar();tiempos.clear();miTiempo=null;miProgreso=0;pista=id;g.salida(id,n);
  }
  function crearSala(){sala?.cerrar();pista=g.pistaActual();sala=abrirSala({codigo:codigoNuevo(),host:true,yo,on});pintar();aviso('Conectando…');}
  function unirse(){
    const c=$('sala-entrada').value.toUpperCase().replace(/[^A-Z0-9]/g,'');if(c.length!==5){aviso('El código tiene 5 letras o números');return;}
    document.activeElement?.blur();sala?.cerrar();pista='';sala=abrirSala({codigo:c,host:false,yo,on});aviso('Buscando la sala…');
  }
  $('sala-crear').addEventListener('click',crearSala);
  $('form-sala').addEventListener('submit',e=>{e.preventDefault();unirse();});
  $('sala-salir').addEventListener('click',()=>salir());
  $('sala-empezar').addEventListener('click',()=>{
    if(!sala?.host)return;if(pilotos().some(p=>p.corriendo)){aviso('Espera: hay pilotos todavía en la carrera');return;}
    const orden=[sala.id,...pilotos().map(p=>p.id)];sala.enviar('ya',{pista,orden});correr(pista,orden);});
  for(const t of T.TRACKS){const b=document.createElement('button');b.textContent=t.nombre;b.dataset.id=t.id;b.className='sec';
    b.addEventListener('click',()=>{if(!sala?.host)return;pista=t.id;pintar();sala.anuncio();});$('sala-pistas').append(b);}
  return {
    pintar,salir,get activa(){return !!sala;},get codigo(){return sala?.codigo;},
    terminar(t){miTiempo=t;sala?.enviar('fin',{t});tabla();},
    // s = metros recorridos desde la salida
    paso(dt,car,s){
      if(!sala||g.modo()!=='sala'||g.estado()==='menu'){if(fantasmas.size)limpiar();return;}
      miProgreso=s;envio-=dt;
      const r=v=>Math.round(v*100)/100;
      if(envio<=0&&sala.otros.size){envio=1/ritmo(sala.otros.size+1);
        sala.enviar('p',{p:[car.p.x,car.p.y,car.p.z].map(r),q:[car.q.x,car.q.y,car.q.z,car.q.w].map(r),v:[car.v.x,car.v.z].map(r),s:r(s)});}
      for(const f of fantasmas.values()){f.edad+=dt;
        pos.copy(f.meta).addScaledVector(f.vel,Math.min(f.edad,.5));
        if(!f.o.visible){f.o.position.copy(pos);f.o.quaternion.copy(f.rot);f.o.visible=true;}
        const k=1-Math.exp(-dt*10);f.o.position.lerp(pos,k);f.o.quaternion.slerp(f.rot,k);}
      $('puesto').textContent=fantasmas.size?`${1+[...fantasmas.values()].filter(f=>f.s>miProgreso).length}º de ${fantasmas.size+1}`:'';
    }
  };
}
