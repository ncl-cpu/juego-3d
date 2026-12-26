import * as THREE from '../vendor/three.module.js';
export function makeEffects(scene){
  // marcas de neumáticos: búfer circular de cuadros
  const MAX=1200,pos=new Float32Array(MAX*18),g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.BufferAttribute(pos,3));
  const skid=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:0x08080a,transparent:true,opacity:.55,depthWrite:false,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2}));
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
  // humo y polvo
  const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),gr=x.createRadialGradient(32,32,2,32,32,30);
  gr.addColorStop(0,'rgba(255,255,255,.9)');gr.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=gr;x.fillRect(0,0,64,64);
  const tex=new THREE.CanvasTexture(c);
  const puffs=Array.from({length:120},()=>{const s=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,transparent:true,depthWrite:false,opacity:0}));s.visible=false;scene.add(s);return {s,life:0};});
  let k=0,limit=120;
  return {
    mark,
    setLimit(v){limit=v;puffs.forEach((p,i)=>{if(i>=v){p.life=0;p.s.visible=false;}});},
    puff(p,color){if(!limit)return;const q=puffs[k++%limit];q.life=1;q.s.visible=true;q.s.position.set(p.x+(Math.random()-.5)*.4,p.y+.2,p.z+(Math.random()-.5)*.4);q.s.material.color.set(color);q.s.scale.setScalar(.7);},
    update(dt){for(const q of puffs){if(q.life<=0)continue;q.life-=dt*1.1;q.s.position.y+=dt*.8;q.s.scale.addScalar(dt*2.6);q.s.material.opacity=Math.max(0,q.life)*.4;if(q.life<=0)q.s.visible=false;}},
    clear(){pos.fill(0);g.attributes.position.needsUpdate=true;last.fill(null);for(const q of puffs){q.life=0;q.s.visible=false;}}
  };
}
