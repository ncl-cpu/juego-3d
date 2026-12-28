// Modelo original de un coupé estilo Skyline GT-R R34, generado por código.
// Origen = centro de masas; el suelo en reposo queda en y ≈ -0.58.
import * as THREE from '../vendor/three.module.js';
import {SPEC} from './physics.js';
const lerp=(a,b,t)=>a+(b-a)*t;
function quad(pos,a,b,c,d){pos.push(...a,...b,...c,...a,...c,...d);}
// caja con bordes redondeados (perfil + bisel), para que los paneles no se vean cuadrados
export function roundedBoxGeometry(w,h,d,r){
  r=Math.max(.004,Math.min(r??Math.min(w,h,d)*.3,w/2-.004,h/2-.004,d/2-.004));
  const hw=w/2-r,hh=h/2-r,s=new THREE.Shape();
  s.absarc(hw,hh,r,0,Math.PI/2,false);s.absarc(-hw,hh,r,Math.PI/2,Math.PI,false);
  s.absarc(-hw,-hh,r,Math.PI,Math.PI*1.5,false);s.absarc(hw,-hh,r,Math.PI*1.5,Math.PI*2,false);
  const depth=Math.max(.004,d-2*r);
  const g=new THREE.ExtrudeGeometry(s,{depth,bevelEnabled:true,bevelThickness:r,bevelSize:r,bevelSegments:3,curveSegments:4});
  g.translate(0,0,r-d/2);g.computeVertexNormals();return g;
}
// Superficie entre secciones transversales: cada sección es una lista de [x,y] a una z.
export function loft(secs,mat,caps=true){
  const pos=[];
  for(let i=0;i<secs.length-1;i++){const A=secs[i],B=secs[i+1];
    for(let k=0;k<A.p.length-1;k++) quad(pos,[...A.p[k],A.z],[...A.p[k+1],A.z],[...B.p[k+1],B.z],[...B.p[k],B.z]);}
  if(caps) for(const [s,flip] of [[secs[0],false],[secs[secs.length-1],true]]){
    for(let k=1;k<s.p.length-1;k++){const t=[[...s.p[0],s.z],[...s.p[k],s.z],[...s.p[k+1],s.z]];
      if(flip)t.reverse();pos.push(...t[0],...t[2],...t[1]);}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.computeVertexNormals();
  return new THREE.Mesh(g,mat);
}
// Vinilos propios con la bandera cubana (se pintan en un canvas).
function decal(w,h,draw){
  const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'));
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;
  return new THREE.MeshStandardMaterial({map:t,transparent:true,alphaTest:.05,roughness:.3,metalness:.2,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2});
}
function star(g,x,y,r){g.beginPath();for(let i=0;i<10;i++){const a=i*Math.PI/5-Math.PI/2,q=i%2?r*.4:r;g.lineTo(x+Math.cos(a)*q,y+Math.sin(a)*q);}g.closePath();g.fillStyle='#fff';g.fill();}
// frenteIzq: true si el morro del coche queda a la izquierda del dibujo
const side=frenteIzq=>g=>{
  const X=x=>frenteIzq?x:512-x;
  const band=(y0,y1,col,x0)=>{g.fillStyle=col;g.beginPath();g.moveTo(X(x0),y0);g.lineTo(X(512),y0-22);g.lineTo(X(512),y1-22);g.lineTo(X(x0-14),y1);g.closePath();g.fill();};
  band(78,94,'#fff',60);band(100,108,'#fff',40);band(114,128,'#e8273c',24);
  g.fillStyle='#e8273c';g.beginPath();g.moveTo(X(0),6);g.lineTo(X(150),66);g.lineTo(X(0),126);g.closePath();g.fill();star(g,X(46),66,27);
  g.textAlign='center';g.textBaseline='middle';g.fillStyle='#fff';
  g.font='italic 900 38px Impact,sans-serif';g.fillText('CUBADRIFT',X(310),34);
  g.font='italic 700 22px sans-serif';g.fillText('maikkols',X(310),66);
};
function livery(body){
  const put=(geo,mat)=>{const m=new THREE.Mesh(geo,mat);m.receiveShadow=false;body.add(m);return m;};
  for(const s of [1,-1]){const g=new THREE.PlaneGeometry(1.46,.37);g.rotateY(s*Math.PI/2);g.translate(s*.908,-.005,-.06);put(g,decal(512,130,side(s>0)));}
  // capó: franjas y triángulo con estrella
  const hood=decal(256,384,g=>{for(const [x,w] of [[46,36],[110,36],[174,36]]){g.fillStyle='#fff';g.fillRect(x,0,w,384);}
    g.fillStyle='#e8273c';g.beginPath();g.moveTo(20,384);g.lineTo(128,210);g.lineTo(236,384);g.closePath();g.fill();star(g,128,322,38);});
  const Z=[1.02,1.33,1.8,2.17],Y=[.285,.243,.183,.118],X=[-.4,0,.4],pos=[],uv=[],idx=[];
  Z.forEach((z,i)=>X.forEach(x=>{pos.push(x,Y[i]+(x?.022:0),z);uv.push(.5-x/.8,1-(z-Z[0])/(Z[3]-Z[0]));}));
  for(let i=0;i<3;i++)for(let k=0;k<2;k++){const a=i*3+k;idx.push(a,a+3,a+1,a+1,a+3,a+4);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();
  put(g,hood);
}
export function makeCar(){
  const M=(c,o={})=>{const {P,...r}=o;return new (P?THREE.MeshPhysicalMaterial:THREE.MeshStandardMaterial)({color:c,roughness:.5,metalness:.2,side:THREE.DoubleSide,...r});};
  const paint=M(0x1a5cd6,{metalness:.55,roughness:.32,clearcoat:1,clearcoatRoughness:.04,envMapIntensity:1.3,P:1}), glass=M(0x0d1620,{metalness:.9,roughness:.04,envMapIntensity:1.6,P:1,clearcoat:1,clearcoatRoughness:0}),
    black=M(0x0c0d10,{roughness:.8}), chrome=M(0xc9ced6,{metalness:.9,roughness:.25}), rim=M(0xd6a22a,{metalness:.8,roughness:.3}), white=M(0xf2f4f7,{metalness:.3,roughness:.35}), lamp=M(0xfff6d0,{emissive:0xbba860,roughness:.15}),
    // luces: plástico traslúcido (dispersión interna aprox. con transmission+thickness) para que la luz "cale" en vez de verse opaco
    head=M(0xf4f8ff,{emissive:0x8899aa,roughness:.1,transmission:.45,thickness:.4,ior:1.45,attenuationColor:0xaebcff,attenuationDistance:.3,P:1}),
    red=M(0xd1101c,{emissive:0x500004,transmission:.5,thickness:.35,ior:1.45,attenuationColor:0xff3b3b,attenuationDistance:.2,P:1}),
    amber=M(0xff9a10,{emissive:0x442200,transmission:.5,thickness:.35,ior:1.45,attenuationColor:0xffb347,attenuationDistance:.2,P:1}),
    seat=M(0x2a2d36,{roughness:.95});
  const root=new THREE.Group(), body=new THREE.Group();root.add(body);
  const add=(m,x=0,y=0,z=0,p=body)=>{m.position.set(x,y,z);p.add(m);return m;};
  const box=(w,h,d,m)=>new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);
  const rbox=(w,h,d,m,r)=>new THREE.Mesh(roundedBoxGeometry(w,h,d,r),m);
  // carrocería inferior: z, media anchura, altura del hombro, altura central
  const K=[[-2.27,.74,.30,.31],[-2.2,.84,.36,.37],[-1.7,.90,.37,.39],[-1.33,.93,.36,.37],[-.9,.90,.30,.31],
    [0,.875,.28,.30],[.75,.875,.27,.30],[1.33,.92,.23,.27],[1.8,.88,.17,.21],[2.2,.83,.10,.13],[2.3,.74,.04,.07]];
  const at=z=>{let i=0;while(i<K.length-2&&z>K[i+1][0])i++;const a=K[i],b=K[i+1],t=(z-a[0])/(b[0]-a[0]);return [1,2,3].map(j=>lerp(a[j],b[j],t));};
  const secs=[];
  for(let i=0;i<=92;i++){
    const z=-2.27+4.57*i/92,[w,sh,cy]=at(z);
    let low=-.36;
    for(const wz of [SPEC.zf,SPEC.zr]){const d=Math.abs(z-wz);if(d<.43)low=Math.max(low,-.24+Math.sqrt(.43*.43-d*d));}
    const side=[[w*.95,low],[w,Math.max(low+.02,-.12)],[w*.99,Math.max(low+.04,sh-.1)],[w*.92,sh],[w*.55,cy+.015],[0,cy]];
    const p=[...side,...side.slice(0,-1).reverse().map(([x,y])=>[-x,y])];
    secs.push({z,p});
  }
  body.add(loft(secs,paint));
  add(box(1.3,.18,3.9,black),0,-.3,0);
  // cabina: z, anchura base, anchura techo, altura
  const roofSec=(z,wb,wt,h)=>{const b=.27;const s=[[wb,b],[lerp(wb,wt,.85),lerp(b,h,.85)],[wt*.85,h],[0,h+.025]];
    return {z,p:[...s,...s.slice(0,-1).reverse().map(([x,y])=>[-x,y])]};};
  body.add(loft([roofSec(-1.42,.8,.7,.37),roofSec(-.78,.79,.6,.74),roofSec(-.2,.8,.63,.79),roofSec(.28,.8,.61,.75),roofSec(.98,.79,.7,.30)],glass));
  // techo y pilares pintados
  body.add(loft([{z:-.8,p:[[.615,.73],[.54,.766],[0,.792],[-.54,.766],[-.615,.73]]},{z:-.2,p:[[.645,.775],[.56,.815],[0,.84],[-.56,.815],[-.645,.775]]},{z:.3,p:[[.625,.737],[.54,.774],[0,.8],[-.54,.774],[-.625,.737]]}],white,false));
  add(rbox(.34,.07,.3,white,.025),0,.855,-.05);add(box(.28,.04,.03,black),0,.855,.105); // toma de aire del techo
  const bar=(a,b,th,m)=>{const va=new THREE.Vector3(...a),vb=new THREE.Vector3(...b),o=box(th,th,va.distanceTo(vb),m);
    o.position.copy(va).add(vb).multiplyScalar(.5);o.lookAt(vb);body.add(o);return o;};
  for(const s of [1,-1]){
    bar([s*.62,.74,.3],[s*.8,.29,.98],.065,paint);       // pilar A
    bar([s*.66,.74,-.45],[s*.81,.29,-.38],.07,black);    // pilar B
    bar([s*.61,.73,-.78],[s*.8,.36,-1.4],.2,paint);      // pilar C ancho
    bar([s*.885,.22,.72],[s*.88,-.27,.72],.012,black);   // línea de puerta
    bar([s*.885,.24,-.55],[s*.885,-.27,-.55],.012,black);
    add(box(.04,.035,.17,black),s*.89,.13,-.32);          // manija
    add(rbox(.2,.11,.14,paint,.035),s*.95,.36,.72);       // retrovisor
    add(rbox(.1,.12,1.75,paint,.04),s*.86,-.31,0);        // faldón
    // faro delantero rasgado
    const h=add(box(.4,.085,.07,head),s*.5,.055,2.285);h.rotation.z=s*.09;h.rotation.y=s*.16;
    add(box(.11,.05,.06,amber),s*.74,.065,2.25).rotation.y=s*.45;
    // cuatro pilotos redondos
    for(const [x,r] of [[.62,.115],[.34,.09]]){
      const ring=new THREE.Mesh(new THREE.CylinderGeometry(r+.02,r+.02,.04,20),black);ring.rotation.x=Math.PI/2;add(ring,s*x,.17,-2.27);
      const l=new THREE.Mesh(new THREE.CylinderGeometry(r,r,.05,20),red);l.rotation.x=Math.PI/2;add(l,s*x,.17,-2.285);
      const c=new THREE.Mesh(new THREE.TorusGeometry(r*.45,.012,6,16),chrome);add(c,s*x,.17,-2.312);
    }
    add(box(.07,.2,.13,black),s*.6,.46,-1.98).userData.al=1;            // soporte del alerón
    add(box(.04,.17,.3,paint),s*.86,.565,-2.02).userData.al=1;          // placa lateral del alerón
    bar([s*.3,.33,.95],[s*.24,.18,2.05],.018,black);      // nervio del capó
  }
  {const a=add(box(1.72,.045,.32,paint),0,.575,-2.02);a.rotation.x=-.08;a.userData.al=1;} // alerón
  add(box(1.5,.05,.12,paint),0,.39,-2.17);                  // labio del maletero
  add(box(.5,.03,.02,red),0,.415,-2.232);                   // tercera luz
  add(box(.5,.11,.08,black),0,.045,2.3);                    // parrilla
  for(const y of [.02,.065]) add(box(.5,.008,.02,chrome),0,y,2.345);
  add(box(.07,.04,.02,red),0,.045,2.35);
  add(rbox(1.66,.2,.22,paint,.06),0,-.14,2.2);               // parachoques delantero
  add(rbox(.9,.13,.04,black,.02),0,-.17,2.315);              // toma de aire
  for(const s of [1,-1]) add(rbox(.24,.09,.04,black,.015),s*.66,-.15,2.31);
  add(rbox(1.7,.05,.3,black,.025),0,-.29,2.18);              // splitter
  add(rbox(1.74,.2,.2,paint,.06),0,-.13,-2.2);               // parachoques trasero
  add(rbox(1.2,.14,.14,black,.03),0,-.29,-2.21);             // difusor
  add(box(.42,.13,.02,head),0,.0,-2.305);                   // matrícula en blanco
  const ex=new THREE.Mesh(new THREE.CylinderGeometry(.08,.08,.25,14,1,true),chrome);ex.rotation.x=Math.PI/2;add(ex,-.55,-.29,-2.29);
  // equipo de rally: barra de focos y faldillas
  for(const x of [-.36,-.125,.125,.36]){
    const can=new THREE.Mesh(new THREE.CylinderGeometry(.105,.085,.11,16),black);can.rotation.x=Math.PI/2;add(can,x,.075,2.37);
    const l=new THREE.Mesh(new THREE.CylinderGeometry(.083,.083,.02,16),lamp);l.rotation.x=Math.PI/2;add(l,x,.075,2.43);}
  for(const s of [1,-1])for(const z of [SPEC.zf-.45,SPEC.zr-.45])add(box(.27,.27,.03,red),s*.78,-.39,z);
  // interior
  for(const s of [1,-1]){add(box(.36,.1,.4,seat),s*.34,.24,-.2);add(box(.36,.42,.1,seat),s*.34,.43,-.45).rotation.x=-.2;}
  const sw=new THREE.Mesh(new THREE.TorusGeometry(.15,.022,8,20),black);add(sw,-.34,.37,.42).rotation.x=-.3;
  // ruedas
  const tireG=new THREE.CylinderGeometry(SPEC.wheelR,SPEC.wheelR,.27,28);tireG.rotateZ(Math.PI/2);
  const wheels=[[1,SPEC.zf],[-1,SPEC.zf],[1,SPEC.zr],[-1,SPEC.zr]].map(([s,z])=>{
    const piv=new THREE.Group(), spin=new THREE.Group();piv.position.set(s*SPEC.track,-.24,z);root.add(piv);piv.add(spin);
    spin.add(new THREE.Mesh(tireG,black));
    const disc=new THREE.Mesh(new THREE.CylinderGeometry(.235,.235,.02,24),black);disc.rotation.z=Math.PI/2;disc.position.x=s*.132;spin.add(disc);
    const lip=new THREE.Mesh(new THREE.TorusGeometry(.228,.022,8,28),rim);lip.rotation.y=Math.PI/2;lip.position.x=s*.147;spin.add(lip);
    for(let i=0;i<6;i++){const a=i*Math.PI/3,sp=box(.025,.22,.055,rim);sp.position.set(s*.15,Math.cos(a)*.11,Math.sin(a)*.11);sp.rotation.x=a;spin.add(sp);}
    const hub=new THREE.Mesh(new THREE.CylinderGeometry(.055,.055,.05,12),chrome);hub.rotation.z=Math.PI/2;hub.position.x=s*.155;spin.add(hub);
    const cal=box(.03,.1,.16,red);cal.position.set(s*.137,.02,-.15);piv.add(cal);
    return {piv,spin};
  });
  // une las mallas fijas por material para ahorrar draw calls
  body.updateMatrixWorld(true);
  // el alerón se une aparte para poder cambiarlo en la tienda
  const groups=new Map(),aleron=[];
  for(const m of [...body.children]){let g=m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone();m.updateMatrix();g.applyMatrix4(m.matrix);
    const k=m.material.uuid+(m.userData.al?'a':'');(groups.get(k)||groups.set(k,{mat:m.material,al:m.userData.al,list:[]}).get(k)).list.push(g);body.remove(m);}
  for(const {mat,al,list} of groups.values()){const pos=[],nor=[];for(const g of list){pos.push(...g.attributes.position.array);nor.push(...g.attributes.normal.array);}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));
    const mesh=new THREE.Mesh(g,mat);mesh.castShadow=true;mesh.receiveShadow=false;body.add(mesh);if(al)aleron.push(mesh);}
  wheels.forEach(w=>w.spin.children.forEach(c=>c.castShadow=true));
  livery(body);
  return {root,body,wheels,tail:red,paint,rim,aleron};
}
