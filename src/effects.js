import * as THREE from '../vendor/three.module.js';
export function makeEffects(scene){
  // marcas de neumáticos: búfer circular de cuadros
  const MAX=1200,pos=new Float32Array(MAX*18),g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.BufferAttribute(pos,3));
  const skid=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:0x08080a,transparent:true,opacity:.45,depthWrite:false,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2}));
  skid.frustumCulled=false;scene.add(skid);
  let n=0;const last=[null,null];
  function mark(i,p){
    if(!p){last[i]=null;return;}
    const a=last[i];
    if(a){const dx=p.x-a.x,dz=p.z-a.z,l=Math.hypot(dx,dz);if(l<.25)return;
      if(l<3){const ox=-dz/l*.13,oz=dx/l*.13,y=p.y+.04,ay=a.y+.04;
        pos.set([a.x+ox,ay,a.z+oz,a.x-ox,ay,a.z-oz,p.x-ox,y,p.z-oz,a.x+ox,ay,a.z+oz,p.x-ox,y,p.z-oz,p.x+ox,y,p.z+oz],(n++%MAX)*18);
        g.attributes.position.needsUpdate=true;}}
    last[i]={x:p.x,y:p.y,z:p.z};
  }
  // humo, polvo, salpicaduras y llamas del escape
  const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),gr=x.createRadialGradient(32,32,2,32,32,30);
  gr.addColorStop(0,'rgba(255,255,255,.9)');gr.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=gr;x.fillRect(0,0,64,64);
  const tex=new THREE.CanvasTexture(c);
  const puffs=Array.from({length:160},()=>{const s=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,transparent:true,depthWrite:false,opacity:0}));s.visible=false;scene.add(s);return {s,life:0};});
  let k=0,limit=160;
  const KIND={humo:{up:.8,g:0,grow:3.3,fade:.95,size:.85,alpha:.48},rocio:{up:1.3,g:0,grow:3.6,fade:1.7,size:.55,alpha:.2},chispa:{up:2.6,g:15,grow:-.4,fade:3.2,size:.16,alpha:1,v:5},agua:{up:4.5,g:11,grow:2.2,fade:1.8,size:.6,alpha:.75},fuego:{up:.2,g:0,grow:-1.5,fade:8,size:.55,alpha:1}};
  function puff(p,color,kind='humo'){if(!limit)return;const q=puffs[k++%limit],d=KIND[kind];q.d=d;q.life=1;q.vy=d.up*(.6+Math.random()*.6);q.vx=d.v?(Math.random()-.5)*d.v:0;q.vz=d.v?(Math.random()-.5)*d.v:0;q.s.visible=true;
    q.s.position.set(p.x+(Math.random()-.5)*.4,p.y+.2,p.z+(Math.random()-.5)*.4);q.s.material.color.set(color);
    q.s.material.blending=kind==='fuego'||kind==='chispa'?THREE.AdditiveBlending:THREE.NormalBlending;q.s.scale.setScalar(d.size);}
  // lluvia o nieve alrededor de la cámara
  let weather=null;
  function setWeather(type,count){
    if(weather){scene.remove(weather.o);weather.o.geometry.dispose();weather.o.material.dispose();weather=null;}
    if(!type||!count)return;
    const rain=type==='rain',v=rain?2:1,p=new Float32Array(count*v*3),base=Array.from({length:count},()=>[Math.random()*60-30,Math.random()*24,Math.random()*60-30]);
    const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(p,3));
    const o=rain?new THREE.LineSegments(geo,new THREE.LineBasicMaterial({color:0xb9cde6,transparent:true,opacity:.32,depthWrite:false}))
      :new THREE.Points(geo,new THREE.PointsMaterial({color:0xffffff,size:.22,map:tex,transparent:true,depthWrite:false}));
    o.frustumCulled=false;scene.add(o);weather={o,p,base,rain,t:0};
  }
  const mod=(a,m)=>((a%m)+m)%m;
  function updateWeather(dt,cam,vel){const sx=vel?-vel.x*.035:0,sz=vel?-vel.z*.035:0;
    if(!weather)return;const {p,base,rain}=weather;weather.t+=dt;const t=weather.t,fall=rain?26:2.4;
    base.forEach(([bx,by,bz],i)=>{const wob=rain?0:Math.sin(t+i)*.8;
      const X=cam.x+mod(bx+wob-cam.x,60)-30,Z=cam.z+mod(bz-cam.z,60)-30,Y=mod(by-t*fall,24);
      if(rain)p.set([X,Y,Z,X+.14+sx,Y+1.7,Z+sz],i*6);else p.set([X,Y,Z],i*3);});
    weather.o.geometry.attributes.position.needsUpdate=true;
  }
  return {
    skid,mark,puff,setWeather,updateWeather,
    setLimit(v){limit=v;puffs.forEach((p,i)=>{if(i>=v){p.life=0;p.s.visible=false;}});},
    update(dt){for(const q of puffs){if(q.life<=0)continue;const d=q.d;q.life-=dt*d.fade;q.vy-=d.g*dt;q.s.position.y+=dt*q.vy;if(q.vx){q.s.position.x+=dt*q.vx;q.s.position.z+=dt*q.vz;}q.s.scale.addScalar(dt*d.grow);q.s.material.opacity=Math.max(0,q.life)*d.alpha;if(q.life<=0||q.s.position.y<0)q.s.visible=false;}},
    clear(){pos.fill(0);g.attributes.position.needsUpdate=true;last.fill(null);for(const q of puffs){q.life=0;q.s.visible=false;}}
  };
}
