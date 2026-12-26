// Coches de modelo 3D (Supra MK4 y Alfa 155): añade sus mallas al mismo coche (misma física); se alterna con el R34 por visibilidad.
import * as THREE from '../vendor/three.module.js';
import SUPRA from './supra-data.js';
import ALFA from './alfa-data.js';
const bytes=b=>Uint8Array.from(atob(b),c=>c.charCodeAt(0)).buffer;
export const addSupra=model=>addModelo(model,SUPRA), addAlfa=model=>addModelo(model,ALFA);
function addModelo(model,D){
  const tex=D.mats.map(m=>{if(!m.t)return null;const img=new Image(),t=new THREE.Texture(img);
    t.colorSpace=THREE.SRGBColorSpace;t.flipY=false;t.wrapS=t.wrapT=THREE.RepeatWrapping;img.onload=()=>t.needsUpdate=true;img.src=m.t;return t;});
  const cache=new Map();
  function material(i,cola){
    const k=i+':'+cola;if(cache.has(k))return cache.get(k);
    const d=D.mats[i],glass=d.b&&!d.t,m=new THREE.MeshStandardMaterial({color:new THREE.Color().setRGB(...d.c.slice(0,3)),map:tex[i],
      metalness:Math.min(d.m,.8),roughness:Math.max(d.r,.18),side:THREE.DoubleSide,
      transparent:!!glass,opacity:glass?Math.max(.55,d.c[3]):1,alphaTest:d.b&&d.t?.3:0});
    if(cola){m.emissive.set(0x550004);}
    cache.set(k,m);return m;
  }
  const meshes=[],tails=[];
  for(const p of D.partes){
    const g=new THREE.BufferGeometry(),P=new Int16Array(bytes(p.p)),U=new Int16Array(bytes(p.u));
    g.setAttribute('position',new THREE.BufferAttribute(Float32Array.from(P,v=>v/8000),3));
    g.setAttribute('normal',new THREE.BufferAttribute(new Int8Array(bytes(p.n)),3,true));
    g.setAttribute('uv',new THREE.BufferAttribute(Float32Array.from(U,v=>v/2048),2));
    g.setIndex(new THREE.BufferAttribute(new (p.g?Uint32Array:Uint16Array)(bytes(p.i)),1));
    const mat=material(p.m,p.c),mesh=new THREE.Mesh(g,mat);mesh.castShadow=true;
    (p.w<0?model.body:model.wheels[p.w].spin).add(mesh);meshes.push(mesh);
    if(p.c&&!tails.includes(mat))tails.push(mat);
  }
  return {meshes,tails};
}
