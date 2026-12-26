import * as THREE from '../vendor/three.module.js';
import * as T from './track.js';
// Aspecto de cada pista. Estilo rally: colores planos y cálidos, poligonal, cielo en degradado.
export const THEMES={
  ciudad:{top:0x2f6fd0,hor:0xcfe3f5,fog:[.25,.95],sun:0xfff0d8,sunI:2.2,hemi:[0xdcecff,0x4a5a38,1.5],
    ground:['#5c8f3c','#69a046','#4f7d33'],road:['#3c3e44','#4a4d54','#2f3136'],run:['#b39a6b','#a58c5e','#c2aa7c'],
    mount:0x6d86a8,leaf:0x2f6b33,dust:0xc7ad7a,clouds:0xffffff,water:0x2e86c8,buildings:true,trees:700},
  bosque:{top:0x8fa3a6,hor:0xbcc7c2,fog:[.03,.34],sun:0xe8ecda,sunI:1.2,hemi:[0xd5ded8,0x2c3a26,1.7],
    ground:['#34502c','#3f5e34','#2a4224'],road:['#6b4c34','#7c5a3e','#573d2a'],run:['#4c5a2e','#3f4b26','#5a6838'],
    mount:0x72857f,leaf:0x1f4a2e,dust:0x8a6a4c,clouds:null,water:0x4a6660,trees:1600,mist:60},
  lago:{top:0x2b2158,hor:0xf08a4b,fog:[.2,.9],sun:0xffb066,sunI:2,hemi:[0xffc9a8,0x33324a,1.4],
    ground:['#5a6b3a','#66793f','#4a5830'],road:['#2b2d35','#3a3d47','#202229'],run:['#8a735a','#79634c','#9c8568'],
    mount:0x4b3a66,leaf:0x2c5a3a,dust:0xbfa080,clouds:0xf2a27a,water:0x2f6fc4,trees:350,rain:true,lake:true},
  nieve:{top:0x6f90b8,hor:0xdde7f2,fog:[.08,.62],sun:0xeaf2ff,sunI:1.6,hemi:[0xffffff,0x8d9bb5,1.6],
    ground:['#dfe8f2','#eef4fb','#cbd8e8'],road:['#8c98a8','#a7b2c0','#778394'],run:['#e6edf6','#d3deec','#f6f9fd'],
    mount:0x9fb4d0,leaf:0x2d5248,dust:0xffffff,clouds:0xe8eef6,water:0xa9d8ee,trees:700,snow:true,snowCaps:true},
};
function canvasTex(size,draw){const c=document.createElement('canvas');c.width=c.height=size;draw(c.getContext('2d'),size);
  const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t;}
const noise=([base,a,b])=>canvasTex(256,(g,s)=>{g.fillStyle=base;g.fillRect(0,0,s,s);let r=7;const rnd=()=>(r=(r*16807)%2147483647)/2147483647;
  for(const col of [a,b]){g.fillStyle=col;for(let i=0;i<1600;i++)g.fillRect(rnd()*s,rnd()*s,3,3);}});
const soft=()=>canvasTex(64,g=>{const gr=g.createRadialGradient(32,32,2,32,32,31);gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(0,0,64,64);});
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
function skyColor(y,th,out){return out.set(th.hor).lerp(new THREE.Color(th.top),Math.min(1,Math.max(0,y)*2.2));}
// esfera con el degradado del cielo (también sirve de entorno para los reflejos)
function skyDome(th,r){const g=new THREE.SphereGeometry(r,24,16),col=[],a=g.attributes.position,c=new THREE.Color();
  for(let i=0;i<a.count;i++){skyColor(a.getY(i)/r,th,c);col.push(c.r,c.g,c.b);}
  g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));
  return new THREE.Mesh(g,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.BackSide,fog:false,depthWrite:false}));}
export function makeEnv(renderer,id){
  const th=THEMES[id],env=new THREE.Scene(),dome=skyDome(th,10),a=dome.geometry.attributes.position,col=dome.geometry.attributes.color;
  const g=new THREE.Color(th.ground[2]).multiplyScalar(.7);
  for(let i=0;i<a.count;i++)if(a.getY(i)<-.5)col.setXYZ(i,g.r,g.g,g.b);
  env.add(dome);const pm=new THREE.PMREMGenerator(renderer),rt=pm.fromScene(env);pm.dispose();dome.geometry.dispose();return rt;
}
export function makeWorld(scene){
  const hemi=new THREE.HemisphereLight(0xffffff,0x444444,1.5);scene.add(hemi);
  const sun=new THREE.DirectionalLight(0xffffff,2);sun.position.set(30,50,20);scene.add(sun,sun.target);
  let root=null,backdrop=null,w={},env=null;
  function dispose(){
    for(const g of [root,backdrop]){if(!g)continue;scene.remove(g);
      g.traverse(o=>{o.geometry?.dispose();for(const m of [o.material].flat()){if(!m)continue;m.map?.dispose();m.normalMap?.dispose();m.dispose();}});}
  }
  function build(id,renderer){
    dispose();const th=THEMES[id],L=o=>new THREE.MeshLambertMaterial(o);
    root=new THREE.Group();backdrop=new THREE.Group();scene.add(root,backdrop);
    const add=o=>(root.add(o),o);
    env?.dispose();env=makeEnv(renderer,id);
    scene.background=new THREE.Color(th.hor);scene.fog=new THREE.Fog(th.hor,160,650);
    hemi.color.set(th.hemi[0]);hemi.groundColor.set(th.hemi[1]);hemi.intensity=th.hemi[2];sun.color.set(th.sun);sun.intensity=th.sunI;
    let r=3;const rnd=()=>(r=(r*48271)%2147483647)/2147483647;
    const xs=T.pts.map(p=>p.x),zs=T.pts.map(p=>p.z),x0=Math.min(...xs),x1=Math.max(...xs),z0=Math.min(...zs),z1=Math.max(...zs),cx=(x0+x1)/2,cz=(z0+z1)/2;
    const dist=(x,z)=>{const p=T.pts[T.project(x,z).i];return Math.hypot(x-p.x,z-p.z);};
    const free=(x,z,m)=>dist(x,z)>m;
    // --- fondo lejano: cielo, sol, montañas y nubes (siguen a la cámara) ---
    const R=400;const sky=skyDome(th,R);sky.renderOrder=-10;backdrop.add(sky);
    const tex=soft();
    const disc=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,color:th.sun,fog:false,depthWrite:false,transparent:true,blending:THREE.AdditiveBlending,opacity:id==='bosque'?.45:.9}));
    disc.position.set(230,id==='lago'?55:190,150);disc.scale.setScalar(id==='lago'?110:70);disc.renderOrder=-9;backdrop.add(disc);
    for(const [ring,h,mix] of [[360,70,.38],[300,42,.16]]){
      const pos=[],col=[],base=new THREE.Color(th.mount).lerp(new THREE.Color(th.hor),mix),snow=new THREE.Color(0xffffff).lerp(new THREE.Color(th.hor),mix*.5),n=34;
      for(let i=0;i<n;i++){const a=i/n*6.2832,hh=h*(.45+rnd()*.75),wd=6.2832/n*(1+rnd()*.7);
        const P=(ang,y,rr=ring)=>[Math.cos(ang)*rr,y,Math.sin(ang)*rr],A=P(a-wd,-8),B=P(a+wd,-8),C=P(a,hh);
        const tri=(p,q,s,c)=>{pos.push(...p,...q,...s);for(let k=0;k<3;k++)col.push(c.r,c.g,c.b);};
        const M=P(a+wd*.15,-8,ring-14),dk=base.clone().multiplyScalar(.82);tri(A,M,C,base);tri(M,B,C,dk);
        if(th.snowCaps||hh>h){const k=.7,lerp=(p,q)=>p.map((v,j)=>(v+(q[j]-v)*k)*.995);tri(lerp(A,C),lerp(M,C),C.map(v=>v*.995),snow);tri(lerp(M,C),lerp(B,C),C.map(v=>v*.995),snow);}
      }
      const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));
      const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({vertexColors:true,fog:false,side:THREE.DoubleSide,depthWrite:false}));m.renderOrder=ring>320?-8:-7;backdrop.add(m);
    }
    if(th.clouds!=null){const clouds=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,1),new THREE.MeshBasicMaterial({color:th.clouds,fog:false,transparent:true,opacity:.8,depthWrite:false}),60);
      const o=new THREE.Object3D();for(let i=0;i<60;i++){const c=Math.floor(i/5),a=c*2.4,rr=270+(c%4)*16;o.position.set(Math.cos(a)*rr+(i%5)*11-22,100+(c%3)*26+(i%2)*4,Math.sin(a)*rr+(i%3)*6);o.scale.set(15,5+(i%3)*2,9);o.updateMatrix();clouds.setMatrixAt(i,o.matrix);}
      clouds.renderOrder=-6;backdrop.add(clouds);}
    backdrop.traverse(o=>o.frustumCulled=false);
    // --- suelo y pista ---
    const gt=noise(th.ground);gt.repeat.set(220,220);
    const ground=add(new THREE.Mesh(new THREE.PlaneGeometry(2400,2400),L({map:gt})));ground.rotation.x=-Math.PI/2;ground.position.y=-.03;ground.receiveShadow=true;
    add(ribbon(-T.WALL,T.WALL,0,L({map:noise(th.run)}),6));
    const roadMat=id==='lago'?new THREE.MeshStandardMaterial({map:noise(th.road),roughness:.32,metalness:.35,envMap:env.texture}):L({map:noise(th.road)});
    add(ribbon(-T.HALF,T.HALF,.012,roadMat));
    if(id==='bosque'||id==='nieve')for(const o of [-2.4,.9])add(ribbon(o,o+1.5,.018,L({color:id==='nieve'?0x6d7889:0x4a3222,transparent:true,opacity:.55}))); // roderas
    const white=L({color:0xf2f2f2});
    for(const s of [1,-1]){
      add(ribbon(s*(T.HALF-.5),s*(T.HALF-.25),.022,white));
      add(ribbon(s*T.HALF,s*(T.HALF+1),.025,L({vertexColors:true}),8,i=>Math.floor(i/2)%2?[.8,.05,.05]:[.9,.9,.9]));
      const pos=[],col=[];
      for(let i=0;i<T.N;i++){const a=T.pts[i],b=T.pts[(i+1)%T.N],o=s*(T.WALL+.05);
        const A=[a.x+a.nx*o,a.z+a.nz*o],B=[b.x+b.nx*o,b.z+b.nz*o],c=Math.floor(i/4)%2?[.85,.85,.83]:[.6,.02,.05];
        pos.push(A[0],0,A[1],B[0],0,B[1],B[0],1,B[1],A[0],0,A[1],B[0],1,B[1],A[0],1,A[1]);for(let j=0;j<6;j++)col.push(...c);}
      const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));g.computeVertexNormals();
      add(new THREE.Mesh(g,L({vertexColors:true,side:THREE.DoubleSide})));
    }
    // --- agua: charcos en la pista y lago ---
    const ripple=canvasTex(128,(g,s)=>{const im=g.createImageData(s,s),k=6.2832/s;for(let y=0;y<s;y++)for(let x=0;x<s;x++){
      const i=(y*s+x)*4;im.data[i]=128+55*Math.sin(k*(x+2*y))+30*Math.sin(k*3*y);im.data[i+1]=128+55*Math.sin(k*(2*y-x))+30*Math.sin(k*3*x);im.data[i+2]=255;im.data[i+3]=255;}g.putImageData(im,0,0);});
    ripple.colorSpace=THREE.NoColorSpace;
    const water=new THREE.MeshStandardMaterial({color:th.water,metalness:.55,roughness:.12,envMap:env.texture,envMapIntensity:1.1,normalMap:ripple,normalScale:new THREE.Vector2(.09,.09),transparent:true,opacity:.88,side:THREE.DoubleSide});
    T.PUDDLES.forEach((p,k)=>{const n=18,pos=[],uv=[],nor=[];
      const V=i=>{const a=-i/n*6.2832,rr=p.r*(1+.18*Math.sin(3*a+k)+.1*Math.sin(5*a));return [p.x+Math.cos(a)*rr,.03,p.z+Math.sin(a)*rr];};
      for(let i=0;i<n;i++)for(const v of [[p.x,.03,p.z],V(i),V(i+1)]){pos.push(...v);uv.push(v[0]/6,v[2]/6);nor.push(0,1,0);}
      const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));
      add(new THREE.Mesh(g,water));});
    const wet=new Set();
    if(th.lake){ // celdas de agua dentro del circuito, dejando orilla
      const inside=(x,z)=>{let c=false;for(let i=0,j=T.N-1;i<T.N;j=i++){const a=T.pts[i],b=T.pts[j];if((a.z>z)!==(b.z>z)&&x<(b.x-a.x)*(z-a.z)/(b.z-a.z)+a.x)c=!c;}return c;};
      const S=6,pos=[],uv=[],nor=[],sand=[];
      for(let x=x0;x<x1;x+=S)for(let z=z0;z<z1;z+=S){const mx=x+S/2,mz=z+S/2;if(!inside(mx,mz)||!free(mx,mz,T.WALL+9))continue;
        wet.add(Math.round(mx/S)+','+Math.round(mz/S));
        for(const [vx,vz] of [[x,z],[x,z+S],[x+S,z+S],[x,z],[x+S,z+S],[x+S,z]]){pos.push(vx,.02,vz);uv.push(vx/14,vz/14);nor.push(0,1,0);}
        const o=2.5;for(const [vx,vz] of [[x-o,z-o],[x-o,z+S+o],[x+S+o,z+S+o],[x-o,z-o],[x+S+o,z+S+o],[x+S+o,z-o]])sand.push(vx,.005,vz);}
      const mk=(p,m)=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.computeVertexNormals();return add(new THREE.Mesh(g,m));};
      mk(sand,L({color:0xc9a878,side:THREE.DoubleSide}));
      const lakeMat=water.clone();lakeMat.color.set(0x14559e);lakeMat.metalness=.2;lakeMat.roughness=.22;lakeMat.envMapIntensity=.45;lakeMat.opacity=1;lakeMat.normalMap=ripple;
      const lk=mk(pos,lakeMat);lk.geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    }
    const inLake=(x,z)=>th.lake&&!free(x,z,0)?false:wet.has(Math.round(x/6)+','+Math.round(z/6))||wet.has(Math.floor(x/6)+','+Math.floor(z/6));
    // rampa
    if(T.RAMP){const Rm=T.RAMP,a=T.pointAt(Rm.s0),b=T.pointAt(Rm.s0+Rm.len);
      const P=(p,o,y)=>[p.x+p.nx*o,y,p.z+p.nz*o],l=Rm.off+Rm.w/2,rr=Rm.off-Rm.w/2;
      const q=[P(a,rr,.03),P(a,l,.03),P(b,l,Rm.h),P(b,rr,Rm.h),P(b,rr,0),P(b,l,0)];
      const tri=[0,1,2,0,2,3,3,2,5,3,5,4,0,3,4,1,5,2];const pos=tri.flatMap(i=>q[i]);
      const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.computeVertexNormals();
      add(new THREE.Mesh(g,L({color:0xf0a21c,side:THREE.DoubleSide})));}
    // meta, pancartas y checkpoints
    const check=canvasTex(64,g=>{for(let x=0;x<8;x++)for(let y=0;y<8;y++){g.fillStyle=(x+y)%2?'#111':'#fff';g.fillRect(x*8,y*8,8,8);}});
    const banner=text=>{const c=document.createElement('canvas');c.width=512;c.height=48;const g=c.getContext('2d');g.fillStyle='#22060d';g.fillRect(0,0,512,48);
      g.fillStyle='#e8273c';g.fillRect(0,40,512,8);g.fillStyle='#fff';g.font='italic 900 30px Impact,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(text,256,22);
      const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;};
    const gate=(s,mat)=>{const p=T.pointAt(s),g=new THREE.Group();g.position.set(p.x,0,p.z);g.rotation.y=Math.atan2(p.tx,p.tz);
      for(const x of [1,-1]){const m=new THREE.Mesh(new THREE.BoxGeometry(.5,6,.5),white);m.position.set(x*(T.HALF+1.5),3,0);g.add(m);}
      const top=new THREE.Mesh(new THREE.BoxGeometry(T.HALF*2+3.5,1.6,.3),mat);top.position.y=6;g.add(top);return add(g);};
    gate(0,new THREE.MeshBasicMaterial({map:banner('FURIA R34  ·  '+T.track.nombre.toUpperCase())}));
    const cp=new THREE.MeshBasicMaterial({map:banner('CONTROL')});T.CHECKPOINTS.forEach(s=>gate(s,cp));
    check.repeat.set(8,1);
    const line=add(new THREE.Mesh(new THREE.PlaneGeometry(T.HALF*2,2),new THREE.MeshBasicMaterial({map:check})));
    {const p=T.pointAt(0);line.rotation.set(-Math.PI/2,0,Math.atan2(p.tx,p.tz));line.position.set(p.x,.035,p.z);}
    // --- vegetación y edificios (instanciados) ---
    const inst=(geo,mat,n)=>add(new THREE.InstancedMesh(geo,mat,n));
    const spots=[];let guard=0;
    while(spots.length<th.trees&&guard++<th.trees*8){const x=x0-120+rnd()*(x1-x0+240),z=z0-120+rnd()*(z1-z0+240);
      if(free(x,z,T.WALL+4)&&!inLake(x,z))spots.push([x,z,.6+rnd()*.9]);}
    const trunk=inst(new THREE.CylinderGeometry(.3,.45,2,5),L({color:0x5e4127}),spots.length),
          crown=inst(new THREE.ConeGeometry(2.3,4,6),L({color:th.leaf,flatShading:true}),spots.length),
          tip=inst(new THREE.ConeGeometry(1.6,3.2,6),L({color:th.snowCaps?0xeef4ff:new THREE.Color(th.leaf).multiplyScalar(1.3),flatShading:true}),spots.length);
    const o=new THREE.Object3D();
    spots.forEach(([x,z,k],i)=>{o.scale.setScalar(k);const put=(m,y)=>{o.position.set(x,y*k,z);o.updateMatrix();m.setMatrixAt(i,o.matrix);};put(trunk,1);put(crown,3.6);put(tip,5.6);});
    const rocks=[];guard=0;while(rocks.length<120&&guard++<900){const x=x0-60+rnd()*(x1-x0+120),z=z0-60+rnd()*(z1-z0+120);if(free(x,z,T.WALL+2)&&!inLake(x,z))rocks.push([x,z,.5+rnd()*1.6]);}
    const rk=inst(new THREE.DodecahedronGeometry(1,0),L({color:th.snowCaps?0xbac6d8:0x7d7870,flatShading:true}),rocks.length);
    rocks.forEach(([x,z,k],i)=>{o.scale.set(k,k*.7,k);o.position.set(x,k*.3,z);o.rotation.set(0,k*9,0);o.updateMatrix();rk.setMatrixAt(i,o.matrix);});o.rotation.set(0,0,0);
    let buildings=null;
    if(th.buildings){const win=canvasTex(64,g=>{g.fillStyle='#c9c2b8';g.fillRect(0,0,64,64);g.fillStyle='#31465e';for(let x=4;x<64;x+=16)for(let y=4;y<64;y+=16)g.fillRect(x,y,9,10);});
      const blds=[];guard=0;while(blds.length<45&&guard++<3000){const x=rnd()*700-190,z=rnd()*820-360;if(free(x,z,T.WALL+22))blds.push([x,z,8+rnd()*10,8+rnd()*22,8+rnd()*10]);}
      buildings=inst(new THREE.BoxGeometry(1,1,1),L({map:win}),blds.length);
      blds.forEach(([x,z,w,h,d],i)=>{o.position.set(x,h/2,z);o.scale.set(w,h,d);o.updateMatrix();buildings.setMatrixAt(i,o.matrix);});}
    // neumáticos apilados en las curvas cerradas
    const tyres=[];for(let i=0;i<T.N;i++){const a=T.pts[i],c=T.pts[(i+8)%T.N],cross=a.tz*c.tx-a.tx*c.tz;
      if(Math.abs(cross)>.3){const s=cross>0?-1:1,off=s*(T.WALL-.55);tyres.push([a.x+a.nx*off,a.z+a.nz*off]);}}
    const ty=inst(new THREE.CylinderGeometry(.55,.55,.9,10),L({color:0x1b1b1e}),tyres.length);
    o.scale.set(1,1,1);tyres.forEach(([x,z],i)=>{o.position.set(x,.45,z);o.updateMatrix();ty.setMatrixAt(i,o.matrix);});
    // bancos de niebla a ras de suelo
    const mist=[];
    for(let i=0;i<(th.mist||0);i++){const c=T.pointAt(i/(th.mist)*T.LENGTH+rnd()*20),off=(rnd()<.5?-1:1)*(6+rnd()*16);
      const s=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,color:0xdfe7e2,transparent:true,depthWrite:false,opacity:.28}));
      s.position.set(c.x+c.nx*off,.8+rnd()*1.6,c.z+c.nz*off);s.scale.set(22+rnd()*14,4+rnd()*3,1);s.userData={x:s.position.x,f:rnd()*6};add(s);mist.push(s);}
    w={env,ripple,mist,trees:[trunk,crown,tip],treeCount:spots.length,buildings,theme:th};
    return w;
  }
  // animación y fondo que sigue a la cámara
  function update(t,camera){
    if(!w.ripple)return;
    w.ripple.offset.set(t*.035%1,t*.022%1);
    for(const s of w.mist)s.position.x=s.userData.x+Math.sin(t*.15+s.userData.f)*4;
    backdrop.position.set(camera.position.x,0,camera.position.z);
    backdrop.scale.setScalar(camera.far*.9/400);
  }
  return {sun,hemi,build,update,get current(){return w;}};
}
