// Coche sencillo (pocos triángulos) para los rivales del modo historia: no necesitan todo el
// detalle del coche del jugador, así que esto evita bajar el rendimiento en celulares.
import * as THREE from '../vendor/three.module.js';
import {SPEC} from './physics.js';
export function makeBotCar(color){
  const root=new THREE.Group();
  const body=new THREE.Mesh(new THREE.BoxGeometry(1.7,.5,4.2),new THREE.MeshStandardMaterial({color,roughness:.5,metalness:.3}));
  body.position.y=.15;body.castShadow=true;root.add(body);
  const cab=new THREE.Mesh(new THREE.BoxGeometry(1.25,.4,2),new THREE.MeshStandardMaterial({color:0x1a1d24,roughness:.35,metalness:.4}));
  cab.position.set(0,.58,-.25);cab.castShadow=true;root.add(cab);
  const tail=new THREE.Mesh(new THREE.BoxGeometry(1.5,.12,.08),new THREE.MeshStandardMaterial({color:0xd1101c,emissive:0x500004}));
  tail.position.set(0,.22,-2.08);root.add(tail);
  const tireG=new THREE.CylinderGeometry(SPEC.wheelR,SPEC.wheelR,.26,14);tireG.rotateZ(Math.PI/2);
  const tireM=new THREE.MeshStandardMaterial({color:0x111214,roughness:.9});
  const wheels=[[1,SPEC.zf],[-1,SPEC.zf],[1,SPEC.zr],[-1,SPEC.zr]].map(([s,z])=>{
    const piv=new THREE.Group(), spin=new THREE.Group();piv.position.set(s*SPEC.track,-.24,z);root.add(piv);piv.add(spin);
    const m=new THREE.Mesh(tireG,tireM);m.castShadow=true;spin.add(m);
    return {piv,spin};
  });
  return {root,wheels,tail};
}
