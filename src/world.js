import * as THREE from '../vendor/three.module.js';
import * as T from './track.js';
function canvasTex(size,draw){const c=document.createElement('canvas');c.width=c.height=size;draw(c.getContext('2d'),size);
  const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t;}
const noise=(base,dots)=>canvasTex(256,(g,s)=>{g.fillStyle=base;g.fillRect(0,0,s,s);let r=7;const rnd=()=>(r=(r*16807)%2147483647)/2147483647;
  for(const [col,n] of dots){g.fillStyle=col;for(let i=0;i<n;i++)g.fillRect(rnd()*s,rnd()*s,2,2);}});
// cinta a lo largo de la pista entre los desplazamientos a y b
function ribbon(a,b,y,mat,vScale=8,color){
  const pos=[],uv=[],col=[],idx=[];
  for(let i=0;i<=T.N;i++){const p=T.pts[i%T.N],s=i===T.N?T.LENGTH:p.s;
    for(const [o,u] of [[a,0],[b,1]]){pos.push(p.x+p.nx*o,y,p.z+p.nz*o);uv.push(u,s/vScale);}
    if(i<T.N){const k=i*2;idx.push(k,k+2,k+1,k+1,k+2,k+3);}
    if(color){const c=color(i);col.push(...c,...c);}}
  const g=new THREE.BufferGeometry();g.setIndex(idx);g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));if(color)g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));
  g.computeVertexNormals();const m=new THREE.Mesh(g,mat);m.receiveShadow=true;mat.side=THREE.DoubleSide;return m;
}
export function makeWorld(scene){
  const L=o=>new THREE.MeshLambertMaterial(o);
  scene.background=new THREE.Color(0x9fd0ff);scene.fog=new THREE.Fog(0xbfdcf5,160,650);
  const hemi=new THREE.HemisphereLight(0xdcecff,0x4a5a38,1.5);scene.add(hemi);
  const sun=new THREE.DirectionalLight(0xfff0d8,2.2);sun.position.set(30,50,20);scene.add(sun,sun.target);
  const cloudGeo=new THREE.SphereGeometry(1,8,6),clouds=new THREE.InstancedMesh(cloudGeo,new THREE.MeshBasicMaterial({color:0xffffff,fog:false,transparent:true,opacity:.85}),90);
  {const o=new THREE.Object3D();for(let i=0;i<90;i++){const c=Math.floor(i/5),a=c*2.4,r=330+(c%4)*45;o.position.set(80+Math.cos(a)*r+(i%5)*13-26,95+(c%3)*22+(i%2)*4,60+Math.sin(a)*r+(i%3)*7);o.scale.set(17,6+(i%3)*2,11);o.updateMatrix();clouds.setMatrixAt(i,o.matrix);}scene.add(clouds);}
  const grassT=noise('#4f8a3a',[['#5c9a44',1400],['#447a31',1400]]);grassT.repeat.set(220,220);
  const ground=new THREE.Mesh(new THREE.PlaneGeometry(2000,2000),L({map:grassT}));ground.rotation.x=-Math.PI/2;ground.position.y=-.03;ground.receiveShadow=true;scene.add(ground);
  const asphalt=noise('#3c3e44',[['#4a4d54',2500],['#2f3136',2500]]);
  scene.add(ribbon(-T.WALL,T.WALL,0,L({map:noise('#b39a6b',[['#a58c5e',2000],['#c2aa7c',2000]])}),6));
  scene.add(ribbon(-T.HALF,T.HALF,.012,L({map:asphalt})));
  const white=L({color:0xf2f2f2});
  for(const s of [1,-1]){
    scene.add(ribbon(s*(T.HALF-.5),s*(T.HALF-.25),.022,white));
    // pianos rojos y blancos
    const k=ribbon(s*T.HALF,s*(T.HALF+1),.025,L({vertexColors:true}),8,i=>Math.floor(i/2)%2?[.8,.05,.05]:[.9,.9,.9]);scene.add(k.toNonIndexed?k:k);
    // muro
    const pos=[],col=[];
    for(let i=0;i<T.N;i++){const a=T.pts[i],b=T.pts[(i+1)%T.N],o=s*(T.WALL+.05);
      const A=[a.x+a.nx*o,a.z+a.nz*o],B=[b.x+b.nx*o,b.z+b.nz*o],c=Math.floor(i/4)%2?[.75,.77,.8]:(s>0?[.1,.25,.7]:[.75,.1,.1]);
      pos.push(A[0],0,A[1],B[0],0,B[1],B[0],1,B[1],A[0],0,A[1],B[0],1,B[1],A[0],1,A[1]);for(let j=0;j<6;j++)col.push(...c);}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));g.computeVertexNormals();
    scene.add(new THREE.Mesh(g,L({vertexColors:true,side:THREE.DoubleSide})));
  }
  // rampa
  { const R=T.RAMP,a=T.pointAt(R.s0),b=T.pointAt(R.s0+R.len);
    const P=(p,o,y)=>[p.x+p.nx*o,y,p.z+p.nz*o],l=R.off+R.w/2,r=R.off-R.w/2;
    const q=[P(a,r,.03),P(a,l,.03),P(b,l,R.h),P(b,r,R.h),P(b,r,0),P(b,l,0)];
    const tri=[0,1,2,0,2,3,3,2,5,3,5,4,0,3,4,1,5,2];const pos=tri.flatMap(i=>q[i]);
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.computeVertexNormals();
    scene.add(new THREE.Mesh(g,L({color:0xf0a21c,side:THREE.DoubleSide}))); }
  // meta y arco
  const check=canvasTex(64,(g)=>{for(let x=0;x<8;x++)for(let y=0;y<8;y++){g.fillStyle=(x+y)%2?'#111':'#fff';g.fillRect(x*8,y*8,8,8);}});
  const gate=(s,mat,isStart)=>{const p=T.pointAt(s),g=new THREE.Group();g.position.set(p.x,0,p.z);g.rotation.y=Math.atan2(p.tx,p.tz);
    for(const x of [1,-1]){const m=new THREE.Mesh(new THREE.BoxGeometry(.5,6,.5),white);m.position.set(x*(T.HALF+1.5),3,0);g.add(m);}
    const top=new THREE.Mesh(new THREE.BoxGeometry(T.HALF*2+3.5,isStart?1.4:.6,.4),mat);top.position.y=6;g.add(top);scene.add(g);return g;};
  const ct=check.clone();ct.repeat.set(10,1);gate(0,new THREE.MeshBasicMaterial({map:ct}),true);
  const lt=check.clone();lt.repeat.set(8,1);
  const line=new THREE.Mesh(new THREE.PlaneGeometry(T.HALF*2,2),new THREE.MeshBasicMaterial({map:lt}));
  {const p=T.pointAt(0);line.rotation.set(-Math.PI/2,0,Math.atan2(p.tx,p.tz));line.position.set(p.x,.03,p.z);scene.add(line);}
  const gates=T.CHECKPOINTS.map(s=>gate(s,new THREE.MeshBasicMaterial({color:0xffd21e}),false));
  // árboles, gradas y edificios (instanciados)
  let r=3;const rnd=()=>(r=(r*48271)%2147483647)/2147483647;
  const free=(x,z,m)=>{const q=T.project(x,z),p=T.pts[q.i];return Math.hypot(x-p.x,z-p.z)>m;};
  const spots=[];while(spots.length<700){const x=rnd()*640-160,z=rnd()*760-330;if(free(x,z,T.WALL+5))spots.push([x,z,.7+rnd()*.8]);}
  const inst=(geo,mat,n)=>{const m=new THREE.InstancedMesh(geo,mat,n);scene.add(m);return m;};
  const trunk=inst(new THREE.CylinderGeometry(.3,.4,2,6),L({color:0x6b4a2b}),spots.length),
        crown=inst(new THREE.ConeGeometry(2.2,5.5,7),L({color:0x2f6b33}),spots.length);
  const o=new THREE.Object3D();
  spots.forEach(([x,z,k],i)=>{o.scale.setScalar(k);o.position.set(x,k,z);o.updateMatrix();trunk.setMatrixAt(i,o.matrix);o.position.y=4.4*k;o.updateMatrix();crown.setMatrixAt(i,o.matrix);});
  const win=canvasTex(64,g=>{g.fillStyle='#c9c2b8';g.fillRect(0,0,64,64);g.fillStyle='#31465e';for(let x=4;x<64;x+=16)for(let y=4;y<64;y+=16)g.fillRect(x,y,9,10);});
  const blds=[];let guard=0;while(blds.length<45&&guard++<3000){const x=rnd()*700-190,z=rnd()*820-360;if(free(x,z,T.WALL+22))blds.push([x,z,8+rnd()*10,8+rnd()*22,8+rnd()*10]);}
  const b=inst(new THREE.BoxGeometry(1,1,1),L({map:win}),blds.length);
  blds.forEach(([x,z,w,h,d],i)=>{o.position.set(x,h/2,z);o.scale.set(w,h,d);o.updateMatrix();b.setMatrixAt(i,o.matrix);});
  // neumáticos apilados en las curvas cerradas
  const tyres=[];for(let i=0;i<T.N;i+=1){const a=T.pts[i],c=T.pts[(i+8)%T.N];const cross=a.tz*c.tx-a.tx*c.tz;
    if(Math.abs(cross)>.45){const s=cross>0?-1:1,off=s*(T.WALL-.55);tyres.push([a.x+a.nx*off,a.z+a.nz*off]);}}
  const ty=inst(new THREE.CylinderGeometry(.55,.55,.9,10),L({color:0x1b1b1e}),tyres.length);
  o.scale.set(1,1,1);tyres.forEach(([x,z],i)=>{o.position.set(x,.45,z);o.updateMatrix();ty.setMatrixAt(i,o.matrix);});
  return {sun,hemi,gates,trees:[trunk,crown],buildings:b,tyres:ty,treeCount:spots.length};
}
