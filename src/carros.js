// Carros propios de CubaDrift (diseños originales), alerones y luces de neón.
import * as THREE from '../vendor/three.module.js';
import {SPEC} from './physics.js';
import {loft,roundedBoxGeometry} from './car.js';
const lerp=(a,b,t)=>a+(b-a)*t;
const M=(c,o={})=>{const {P,...r}=o;return new (P?THREE.MeshPhysicalMaterial:THREE.MeshStandardMaterial)({color:c,roughness:.5,metalness:.2,side:THREE.DoubleSide,...r});};

// carrocería inferior a partir de [z, media anchura, hombro, centro], con los pasos de rueda
function casco(K,mat){
  const at=z=>{let i=0;while(i<K.length-2&&z>K[i+1][0])i++;const a=K[i],b=K[i+1],t=(z-a[0])/(b[0]-a[0]);return [1,2,3].map(j=>lerp(a[j],b[j],t));};
  const z0=K[0][0],z1=K[K.length-1][0],secs=[];
  for(let i=0;i<=80;i++){const z=z0+(z1-z0)*i/80,[w,sh,cy]=at(z);let low=-.36;
    for(const wz of [SPEC.zf,SPEC.zr]){const d=Math.abs(z-wz);if(d<.43)low=Math.max(low,-.24+Math.sqrt(.43*.43-d*d));}
    const lado=[[w*.95,low],[w,Math.max(low+.02,-.12)],[w*.99,Math.max(low+.03,sh-.1)],[w*.9,Math.max(low+.05,sh)],[w*.55,cy+.015],[0,cy]];
    secs.push({z,p:[...lado,...lado.slice(0,-1).reverse().map(([x,y])=>[-x,y])]});}
  return loft(secs,mat);
}
// cabina: [z, anchura base, anchura techo, altura]
const cabina=(S,base,mat)=>loft(S.map(([z,wb,wt,h])=>{const s=[[wb,base],[lerp(wb,wt,.85),lerp(base,h,.85)],[wt*.85,h],[0,h+.025]];
  return {z,p:[...s,...s.slice(0,-1).reverse().map(([x,y])=>[-x,y])]};}),mat);

// junta las piezas por material en pocas mallas
function unir(piezas,destino){
  const g=new Map();
  for(const m of piezas){m.updateMatrix();const q=(m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone()).applyMatrix4(m.matrix);
    (g.get(m.material)||g.set(m.material,[]).get(m.material)).push(q);}
  return [...g].map(([mat,list])=>{const pos=[],nor=[];for(const q of list){pos.push(...q.attributes.position.array);nor.push(...q.attributes.normal.array);}
    const q=new THREE.BufferGeometry();q.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));q.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));
    const mesh=new THREE.Mesh(q,mat);mesh.castShadow=true;destino.add(mesh);return mesh;});
}
function taller(){
  const piezas=[];
  const add=(geo,mat,x=0,y=0,z=0)=>{const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);piezas.push(m);return m;};
  const box=(w,h,d,mat,x,y,z)=>add(new THREE.BoxGeometry(w,h,d),mat,x,y,z);
  const rbox=(w,h,d,mat,x,y,z,r)=>add(roundedBoxGeometry(w,h,d,r),mat,x,y,z); // bordes redondeados: menos "cuadrado"
  const cil=(r,l,mat,x,y,z)=>{const m=add(new THREE.CylinderGeometry(r,r,l,20),mat,x,y,z);m.rotation.x=Math.PI/2;return m;};
  const barra=(a,b,g,mat)=>{const va=new THREE.Vector3(...a),vb=new THREE.Vector3(...b),o=box(g,g,va.distanceTo(vb),mat);
    o.position.copy(va).add(vb).multiplyScalar(.5);o.lookAt(vb);return o;};
  return {piezas,add,box,rbox,cil,barra};
}
// alerones para cualquier carro: {z, y} del maletero y w media anchura
function alerones(body,paint,black,{z,y,w}){
  const hacer=f=>{const t=taller();f(t);return unir(t.piezas,body);};
  return {
    cola:hacer(({rbox})=>{rbox(w*1.9,.05,.2,paint,0,y+.05,z,.025).rotation.x=-.45;}),
    gt:hacer(({box,rbox})=>{for(const s of [1,-1]){box(.06,.34,.12,black,s*w*.62,y+.16,z);box(.04,.16,.34,black,s*w*1.06,y+.35,z-.03);}
      rbox(w*2.12,.04,.34,paint,0,y+.34,z-.03,.03).rotation.x=-.1;}),
    doble:hacer(({box,rbox})=>{for(const s of [1,-1])box(.05,.42,.3,black,s*w*.9,y+.2,z);
      rbox(w*1.85,.035,.24,paint,0,y+.22,z+.04,.025).rotation.x=-.12;rbox(w*1.95,.04,.28,paint,0,y+.42,z-.04,.025).rotation.x=-.18;}),
  };
}
const comunes=()=>({paint:M(0x17b3b0,{metalness:.55,roughness:.32,clearcoat:1,clearcoatRoughness:.04,envMapIntensity:1.3,P:1}),glass:M(0x0d1620,{metalness:.9,roughness:.04,envMapIntensity:1.6,P:1,clearcoat:1,clearcoatRoughness:0}),black:M(0x0c0d10,{roughness:.8}),
  chrome:M(0xd9dee6,{metalness:.9,roughness:.2}),white:M(0xf1ead8,{roughness:.35}),
  // luces con dispersión interna (transmission+thickness, aprox. subsurface) en vez de plástico opaco plano
  head:M(0xfff6d8,{emissive:0x99906a,roughness:.12,transmission:.45,thickness:.35,ior:1.45,attenuationColor:0xffeeb0,attenuationDistance:.3,P:1}),
  red:M(0xd1101c,{emissive:0x500004,transmission:.5,thickness:.3,ior:1.45,attenuationColor:0xff3b3b,attenuationDistance:.2,P:1}),
  amber:M(0xff9a10,{emissive:0x442200,transmission:.5,thickness:.3,ior:1.45,attenuationColor:0xffb347,attenuationDistance:.2,P:1})});

// Almendrón 57: el clásico de las calles de La Habana
function almendron(body){
  const c=comunes(),{paint,glass,black,chrome,white,head,red}=c,t=taller(),{add,box,rbox,cil,barra,piezas}=t;
  piezas.push(casco([[-2.35,.72,.2,.22],[-2.1,.86,.32,.33],[-1.33,.95,.36,.34],[-.8,.9,.3,.31],[.6,.9,.3,.32],[1.33,.94,.3,.4],[2,.86,.25,.35],[2.35,.7,.1,.18]],paint));
  piezas.push(cabina([[-1.35,.8,.55,.36],[-.95,.8,.62,.76],[-.3,.82,.66,.86],[.3,.82,.63,.82],[.8,.8,.68,.34]],.28,glass));
  piezas.push(loft([[-.98,.62,.79],[-.3,.66,.89],[.32,.63,.85]].map(([z,w,y])=>({z,p:[[w,y-.05],[w*.75,y],[0,y+.02],[-w*.75,y],[-w,y-.05]]})),white,false));
  for(const s of [1,-1]){
    barra([s*.66,.8,.32],[s*.8,.3,.8],.06,chrome);barra([s*.68,.83,-.35],[s*.82,.3,-.35],.06,chrome);barra([s*.64,.77,-.95],[s*.8,.34,-1.35],.16,paint);
    // aletas traseras
    barra([s*.82,.34,-1.35],[s*.86,.6,-2.3],.07,paint);box(.06,.2,.34,paint,s*.85,.42,-2.14);cil(.075,.06,red,s*.85,.5,-2.33);cil(.09,.03,chrome,s*.85,.5,-2.3);
    cil(.14,.08,chrome,s*.62,.06,2.33);cil(.11,.04,head,s*.62,.06,2.38);
    box(.02,.04,3.1,chrome,s*.95,.08,0);box(.12,.09,.1,chrome,s*.96,.36,.7);
  }
  rbox(.86,.22,.06,black,0,0,2.34,.025);for(const y of [-.07,0,.07])box(.9,.028,.04,chrome,0,y,2.38);
  rbox(1.8,.13,.2,chrome,0,-.24,2.34,.04);rbox(1.78,.13,.2,chrome,0,-.22,-2.33,.04);box(.4,.12,.02,white,0,0,-2.37);
  box(.07,.09,.22,chrome,0,.3,2.2);
  return {c,piezas,spoiler:{z:-1.95,y:.34,w:.82}};
}
// Guajiro 4x4: camioneta de campo
function guajiro(body){
  const c=comunes(),{paint,glass,black,chrome,head,red,amber}=c,t=taller(),{box,rbox,cil,barra,piezas}=t;c.paint.color.set(0xe06a14);
  piezas.push(casco([[-2.3,.9,.2,.2],[-1.33,.94,.22,.21],[0,.92,.25,.22],[.75,.92,.34,.38],[1.33,.94,.36,.4],[2.15,.9,.32,.36],[2.3,.84,.2,.22]],paint));
  piezas.push(cabina([[-.4,.86,.76,.95],[.35,.86,.74,.93],[.85,.84,.76,.38]],.32,glass));
  box(1.56,.06,.86,paint,0,.98,-.02);
  for(const s of [1,-1]){
    barra([s*.76,.96,.38],[s*.85,.34,.84],.08,paint);barra([s*.77,.97,-.38],[s*.87,.26,-.38],.1,paint);
    rbox(.1,.28,1.75,paint,s*.86,.33,-1.38,.035);box(.13,.05,1.78,black,s*.87,.49,-1.38);
    for(const z of [SPEC.zf,SPEC.zr])box(.14,.08,.94,black,s*.94,.22,z);
    box(.14,.06,1.2,black,s*.95,-.31,0);
    box(.24,.13,.05,head,s*.62,.16,2.3);box(.1,.08,.05,amber,s*.82,.16,2.28);box(.12,.24,.05,red,s*.8,.3,-2.3);
    barra([s*.72,.2,-.62],[s*.72,.82,-.62],.08,black);barra([s*.72,.82,-.62],[s*.72,.45,-1.2],.06,black);
  }
  rbox(1.8,.3,.08,paint,0,.33,-2.25,.05);box(1.5,.08,.08,black,0,.82,-.62);box(1.66,.04,1.7,black,0,.24,-1.38);
  for(const x of [-.5,-.17,.17,.5]){cil(.085,.09,black,x,1.08,.34);cil(.065,.02,head,x,1.08,.39);}
  rbox(.82,.2,.05,black,0,.14,2.31,.03);rbox(1.86,.18,.2,black,0,-.2,2.3,.05);rbox(1.86,.16,.18,chrome,0,-.2,-2.31,.05);
  for(const s of [1,-1])barra([s*.45,-.22,2.44],[s*.45,.3,2.42],.07,chrome);barra([-.45,.3,2.42],[.45,.3,2.42],.07,chrome);
  return {c,piezas,spoiler:{z:-2.05,y:.48,w:.85}};
}
// Rayo: deportivo bajo en cuña
function rayo(body){
  const c=comunes(),{paint,glass,black,chrome,head,red}=c,t=taller(),{box,rbox,cil,barra,piezas}=t;c.paint.color.set(0xf4c20d);
  piezas.push(casco([[-2.25,.9,.32,.34],[-1.33,.98,.34,.34],[-.4,.9,.22,.23],[.6,.89,.19,.19],[1.33,.95,.23,.19],[1.9,.84,.04,.04],[2.4,.6,-.18,-.16]],paint));
  piezas.push(cabina([[-1.2,.74,.45,.34],[-.55,.72,.54,.62],[.1,.74,.54,.62],[1,.7,.55,.2]],.18,glass));
  box(1,.04,.62,paint,0,.64,-.22);
  for(const s of [1,-1]){
    barra([s*.54,.63,.1],[s*.72,.2,.98],.05,paint);barra([s*.55,.63,-.52],[s*.78,.3,-1.3],.14,paint);
    rbox(.06,.16,.62,black,s*.93,.02,-.62,.02);barra([s*.89,.12,-.3],[s*.95,.3,-.95],.04,black);
    box(.3,.035,.1,head,s*.45,-.07,2.2).rotation.y=s*.35;
    box(.1,.09,.16,black,s*.93,.34,.55);box(.06,.12,1.9,black,s*.87,-.32,0);
    cil(.085,.18,chrome,s*.3,-.2,-2.3);
  }
  for(let i=0;i<5;i++)box(1.1,.03,.09,black,0,.42-i*.012,-1.25-i*.17);
  rbox(1.62,.07,.05,red,0,.2,-2.27,.02);rbox(1.7,.24,.06,black,0,.0,-2.26,.04);rbox(1.5,.04,.4,black,0,-.27,2.2,.03);rbox(1.5,.14,.2,black,0,-.3,-2.18,.04);
  return {c,piezas,spoiler:{z:-2.02,y:.36,w:.86}};
}
export function addCarros(model){
  const out={},body=model.body;
  for(const [id,f] of Object.entries({almendron,guajiro,rayo})){
    const {c,piezas,spoiler}=f(body);
    out[id]={meshes:unir(piezas,body),paint:c.paint,alerones:alerones(body,c.paint,c.black,spoiler)};
  }
  // el Skyline usa su alerón de fábrica y además los de la tienda
  out.r34={paint:model.paint,alerones:alerones(body,model.paint,M(0x0c0d10,{roughness:.8}),{z:-2.02,y:.34,w:.82})};
  // aros blancos en las gomas del Almendrón
  const blanco=M(0xf1ead8,{roughness:.6});
  out.almendron.aros=model.wheels.map((w,i)=>{const m=new THREE.Mesh(new THREE.TorusGeometry(.285,.028,6,28),blanco);m.rotation.y=Math.PI/2;m.position.x=(i%2?-1:1)*.14;w.spin.add(m);return m;});
  return out;
}
// neón bajo el carro: resplandor en el suelo y dos tubos en los estribos
export function makeNeon(scene){
  const c=document.createElement('canvas');c.width=64;c.height=128;const g=c.getContext('2d');
  g.shadowColor='#fff';g.shadowBlur=20;g.fillStyle='#fff';g.fillRect(17,24,30,80);g.fillRect(17,24,30,80);
  const map=new THREE.CanvasTexture(c);
  const suelo=new THREE.MeshBasicMaterial({map,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:.9,polygonOffset:true,polygonOffsetFactor:-6});
  const tubo=new THREE.MeshBasicMaterial({color:0xffffff});
  const geo=new THREE.PlaneGeometry(3.4,6.2);geo.rotateX(-Math.PI/2);
  const plano=new THREE.Mesh(geo,suelo),tubos=new THREE.Group();plano.renderOrder=2;
  for(const s of [1,-1]){const m=new THREE.Mesh(new THREE.BoxGeometry(.04,.04,1.6),tubo);m.position.set(s*.9,-.39,0);tubos.add(m);}
  scene.add(plano,tubos);
  let color=null;
  const f=new THREE.Vector3();
  return {meshes:[plano,tubos],
    set(v){color=v;plano.visible=tubos.visible=v!=null;if(typeof v==='number'){suelo.color.set(v);tubo.color.set(v);}},
    update(root,t){if(color==null)return;
      if(color==='arco'){suelo.color.setHSL(t*.25%1,1,.55);tubo.color.copy(suelo.color);}
      f.set(0,0,1).applyQuaternion(root.quaternion);plano.position.set(root.position.x,.07,root.position.z);plano.rotation.y=Math.atan2(f.x,f.z);
      suelo.opacity=Math.max(0,.9-Math.max(0,root.position.y-.6)*.6);
      tubos.position.copy(root.position);tubos.quaternion.copy(root.quaternion);}};
}
