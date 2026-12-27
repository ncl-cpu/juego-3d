import * as THREE from '../vendor/three.module.js';
import * as T from './track.js';
import {grain,road,blob,cubaFlag} from './gfx/textures.js';
import {makeScenery} from './gfx/scenery.js';
// Aspecto de cada pista. Estilo rally: colores planos y cálidos, poligonal, cielo en degradado.
export const THEMES={
  ciudad:{bed:0xc9b98a,dust3d:.0016,exposure:1.12,tint:[1.02,1,.98],bloom:.55,sat:1.02,top:0x2f6fd0,hor:0xcfe3f5,fog:[.25,.95],sun:0xfff0d8,sunI:2.2,hemi:[0xdcecff,0x4a5a38,1.5],
    ground:['#5c8f3c','#69a046','#4f7d33'],road:['#3c3e44','#4a4d54','#2f3136'],run:['#b39a6b','#a58c5e','#c2aa7c'],
    mount:0x6d86a8,leaf:0x2f6b33,dust:0xc7ad7a,clouds:0xffffff,water:0x2e86c8,buildings:true,trees:700},
  bosque:{bed:0x6e7a55,dust3d:.011,exposure:1.18,tint:[.96,1.02,1],bloom:.7,sat:.98,top:0x8fa3a6,hor:0xbcc7c2,fog:[.03,.34],sun:0xe8ecda,sunI:1.2,hemi:[0xd5ded8,0x2c3a26,1.7],
    ground:['#34502c','#3f5e34','#2a4224'],road:['#6b4c34','#7c5a3e','#573d2a'],run:['#4c5a2e','#3f4b26','#5a6838'],
    mount:0x72857f,cloudy:true,fogD:.0046,leaf:0x1f4a2e,dust:0x8a6a4c,clouds:null,water:0x4a6660,trees:1600,mist:60},
  lago:{bed:0xb99a70,dust3d:.0035,exposure:1.15,tint:[1.06,.98,.97],bloom:.8,sat:.97,top:0x2b2158,hor:0xf08a4b,fog:[.2,.9],sun:0xffb066,sunI:2,hemi:[0xffc9a8,0x33324a,1.4],
    ground:['#5a6b3a','#66793f','#4a5830'],road:['#2b2d35','#3a3d47','#202229'],run:['#8a735a','#79634c','#9c8568'],
    mount:0x4b3a66,leaf:0x2c5a3a,dust:0xbfa080,clouds:0xf2a27a,water:0x2f6fc4,trees:350,rain:true,lake:true,cloudy:true,fogD:.0042},
  nieve:{bed:0xbfe0ee,dust3d:.004,exposure:.9,tint:[.97,1,1.05],bloom:.4,sat:1.05,top:0x6f90b8,hor:0xdde7f2,fog:[.08,.62],sun:0xeaf2ff,sunI:1.6,hemi:[0xffffff,0x8d9bb5,1.6],
    ground:['#dfe8f2','#eef4fb','#cbd8e8'],road:['#8c98a8','#a7b2c0','#778394'],run:['#e6edf6','#d3deec','#f6f9fd'],
    mount:0x9fb4d0,leaf:0x2d5248,dust:0xffffff,clouds:0xe8eef6,water:0xa9d8ee,trees:700,snow:true,snowCaps:true},
};
function canvasTex(size,draw){const c=document.createElement('canvas');c.width=c.height=size;draw(c.getContext('2d'),size);
  const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t;}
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
const _sd=new THREE.Vector3(),_c2=new THREE.Color();
// ruido de valor barato para las bandas de nubes del cielo
const hash=(x,y)=>{const n=Math.sin(x*127.1+y*311.7)*43758.5453;return n-Math.floor(n);};
const vnoise=(x,y)=>{const ix=Math.floor(x),iy=Math.floor(y),fx=x-ix,fy=y-iy,u=fx*fx*(3-2*fx),v=fy*fy*(3-2*fy);
  return hash(ix,iy)*(1-u)*(1-v)+hash(ix+1,iy)*u*(1-v)+hash(ix,iy+1)*(1-u)*v+hash(ix+1,iy+1)*u*v;};
const fbm2=(x,y)=>vnoise(x,y)*.5+vnoise(x*2.03,y*2.03)*.3+vnoise(x*4.1,y*4.1)*.2;
const fbm=(x,y)=>vnoise(x,y)*.5+vnoise(x*2.1,y*2.1)*.27+vnoise(x*4.3,y*4.3)*.15;
// color del cielo en la dirección (x,y,z): degradado + banda cálida en el horizonte + halo del sol + nubes alargadas
function skyColor(x,y,z,th,sunDir,out){
  const e=Math.max(0,y);out.set(th.hor).lerp(_c2.set(th.top),Math.min(1,Math.pow(e,.65)*1.7));
  if(sunDir){const d=Math.max(0,x*sunDir.x+y*sunDir.y+z*sunDir.z);
    const cl=th.cloudy?Math.max(0,Math.min(1,(fbm(Math.atan2(z,x)*3.2,e*9)-.28)*2.4))*Math.min(1,e*5+.15)*Math.min(1,(1-e)*3):0;
    out.multiplyScalar(1-cl*.55).lerp(_c2.set(th.hor).multiplyScalar(.55),cl*.3);
    const glow=Math.pow(d,10)*.55+Math.pow(d,60)*.9+Math.pow(d,900)*6;
    out.add(_c2.set(th.sun).multiplyScalar(glow*(1-cl*.65)));
    out.add(_c2.set(th.sun).multiplyScalar(Math.pow(1-Math.min(1,e*4),3)*.18*(1-cl*.4)));}  // calima cálida a ras de horizonte
  return out;}
// esfera con el degradado del cielo (también sirve de entorno para los reflejos)
function skyDome(th,r,sunDir,seg=[24,16]){const g=new THREE.SphereGeometry(r,seg[0],seg[1]),col=[],a=g.attributes.position,c=new THREE.Color();
  for(let i=0;i<a.count;i++){const x=a.getX(i)/r,y=a.getY(i)/r,z=a.getZ(i)/r;skyColor(x,y,z,th,sunDir,c);col.push(c.r,c.g,c.b);}
  g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));
  return new THREE.Mesh(g,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.BackSide,fog:false,depthWrite:false}));}
const sunDirOf=id=>new THREE.Vector3(230,id==='lago'?95:id==='bosque'?170:200,150).normalize();
export function makeEnv(renderer,id){
  const th=THEMES[id],env=new THREE.Scene(),dome=skyDome(th,10,sunDirOf(id),[48,24]),a=dome.geometry.attributes.position,col=dome.geometry.attributes.color;
  const g=new THREE.Color(th.ground[2]).multiplyScalar(.7);
  for(let i=0;i<a.count;i++)if(a.getY(i)<-.5)col.setXYZ(i,g.r,g.g,g.b);
  env.add(dome);const pm=new THREE.PMREMGenerator(renderer),rt=pm.fromScene(env);pm.dispose();dome.geometry.dispose();return rt;
}
export function makeWorld(scene,water){
  const hemi=new THREE.HemisphereLight(0xffffff,0x444444,1.5);scene.add(hemi);
  const sun=new THREE.DirectionalLight(0xffffff,2);sun.position.set(30,50,20);scene.add(sun,sun.target);
  let root=null,backdrop=null,w={},env=null;
  const sunDir=new THREE.Vector3();
  function dispose(){
    for(const g of [root,backdrop]){if(!g)continue;scene.remove(g);
      g.traverse(o=>{o.geometry?.dispose();for(const m of [o.material].flat()){if(!m||m===water.material)continue;
        for(const k of ['map','normalMap','roughnessMap','metalnessMap','alphaMap'])m[k]?.dispose();m.uniforms?.map?.value?.dispose();m.dispose();}});}
  }
  function build(id,renderer){
    dispose();const th=THEMES[id],L=o=>new THREE.MeshLambertMaterial(o);
    root=new THREE.Group();backdrop=new THREE.Group();scene.add(root,backdrop);
    const add=o=>(root.add(o),o);
    env?.dispose();env=makeEnv(renderer,id);
    scene.background=new THREE.Color(th.hor);scene.fog=new THREE.FogExp2(th.hor,th.fogD||.0034);
    hemi.color.set(th.hemi[0]);hemi.groundColor.set(th.hemi[1]);hemi.intensity=th.hemi[2];sun.color.set(th.sun);sun.intensity=th.sunI;
    sunDir.copy(sunDirOf(id));
    water.setTheme(th,sunDir);
    const flat=[];const addF=o=>(flat.push(o),add(o));
    let r=3;const rnd=()=>(r=(r*48271)%2147483647)/2147483647;
    const xs=T.pts.map(p=>p.x),zs=T.pts.map(p=>p.z),x0=Math.min(...xs),x1=Math.max(...xs),z0=Math.min(...zs),z1=Math.max(...zs),cx=(x0+x1)/2,cz=(z0+z1)/2;
    const dist=(x,z)=>{const p=T.pts[T.project(x,z).i];return Math.hypot(x-p.x,z-p.z);};
    const free=(x,z,m)=>dist(x,z)>m;
    // --- fondo lejano: cielo, sol, montañas y nubes (siguen a la cámara) ---
    const R=400;const sky=skyDome(th,R,sunDirOf(id),[96,40]);sky.renderOrder=-10;backdrop.add(sky);
    const tex=soft();
    const disc=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,color:th.sun,fog:false,depthWrite:false,transparent:true,blending:THREE.AdditiveBlending,opacity:id==='bosque'?.45:.9}));
    disc.position.set(230,id==='lago'?55:190,150);disc.scale.setScalar(id==='lago'?110:70);disc.renderOrder=-9;backdrop.add(disc);
    // cordilleras orgánicas: silueta de crestas (ruido fractal), degradado de calima en la base y luz según la pendiente
    for(const [ring,h,mix,sd] of [[372,84,.5,3.1],[330,60,.34,7.7],[292,40,.16,12.3]]){
      const pos=[],col=[],hor=new THREE.Color(th.hor),base=new THREE.Color(th.mount).multiplyScalar(.85).lerp(hor,mix),lit=new THREE.Color(th.sun).multiplyScalar(.5),
        snow=new THREE.Color(0xffffff).lerp(hor,mix*.5),n=360,hs=[];
      for(let i=0;i<=n;i++){const ang=i/n*6.2832,u=Math.cos(ang),v=Math.sin(ang),r1=fbm2(u*2.2+sd,v*2.2+sd),r2=fbm2(u*7+sd*2,v*7),ridge=1-Math.abs(r2*2-1);
        hs.push(h*(.18+r1*.7)*(.6+ridge*.5));}
      hs[n]=hs[0];
      for(let i=0;i<n;i++){const a0=i/n*6.2832,a1=(i+1)/n*6.2832,h0=hs[i],h1=hs[i+1],sl=(h1-h0)/(h*.05),shade=Math.max(.55,Math.min(1.25,1+sl*.35));
        const top=base.clone().multiplyScalar(shade).lerp(lit,Math.max(0,sl)*.22),bot=base.clone().lerp(hor,id==='nieve'?.35:.7),
          sn=th.snowCaps,sc=snow.clone().multiplyScalar(.82+shade*.18);
        const c0=sn&&h0>h*.45?sc:top,c1=sn&&h1>h*.45?sc:top;
        const P=(ang,y)=>[Math.cos(ang)*ring,y,Math.sin(ang)*ring];
        const A=P(a0,-10),B=P(a1,-10),C=P(a1,h1),D=P(a0,h0);
        pos.push(...A,...B,...C,...A,...C,...D);
        col.push(bot.r,bot.g,bot.b,bot.r,bot.g,bot.b,c1.r,c1.g,c1.b,bot.r,bot.g,bot.b,c1.r,c1.g,c1.b,c0.r,c0.g,c0.b);}
      const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));
      const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({vertexColors:true,fog:false,side:THREE.DoubleSide,depthWrite:false}));m.renderOrder=ring>320?-8:-7;backdrop.add(m);
    }
    if(th.clouds!=null){const clouds=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,1),new THREE.MeshBasicMaterial({color:th.clouds,fog:false,transparent:true,opacity:.8,depthWrite:false}),60);
      const o=new THREE.Object3D();for(let i=0;i<60;i++){const c=Math.floor(i/5),a=c*2.4,rr=270+(c%4)*16;o.position.set(Math.cos(a)*rr+(i%5)*11-22,100+(c%3)*26+(i%2)*4,Math.sin(a)*rr+(i%3)*6);o.scale.set(15,5+(i%3)*2,9);o.updateMatrix();clouds.setMatrixAt(i,o.matrix);}
      clouds.renderOrder=-6;backdrop.add(clouds);}
    backdrop.traverse(o=>o.frustumCulled=false);
    // --- suelo y pista ---
    const std=o=>new THREE.MeshStandardMaterial({metalness:0,roughness:.95,...o});
    const gt=grain(th.ground,{force:1.4});gt.map.repeat.set(200,200);gt.normalMap.repeat.set(200,200);
    const ground=addF(new THREE.Mesh(new THREE.PlaneGeometry(2400,2400),std(gt)));ground.rotation.x=-Math.PI/2;ground.position.y=-.03;ground.receiveShadow=true;
    const sandT=grain(th.run,{dunes:id==='bosque'?.3:1,force:2.6});
    for(const t of [sandT.map,sandT.normalMap])t.repeat.set(3,1);
    addF(ribbon(-T.WALL,T.WALL,0,std(sandT),9));
    const hormigon=grain(['#c9c9c6','#e1e1de','#a9a9a6'],{size:256,force:2.2});for(const t of [hormigon.map,hormigon.normalMap])t.repeat.set(1,1);
    const rd=road(th.road,{wet:id==='lago',cracks:id==='ciudad'?1:.55});
    for(const t of Object.values(rd))t.repeat.set(2,1);
    addF(ribbon(-T.HALF,T.HALF,.012,std({...rd,roughness:id==='lago'?.38:1,metalness:id==='lago'?.2:0,envMap:env.texture,envMapIntensity:id==='lago'?1.2:.2})));
    if(id==='bosque'||id==='nieve')for(const o of [-2.4,.9])addF(ribbon(o,o+1.5,.018,L({color:id==='nieve'?0x6d7889:0x4a3222,transparent:true,opacity:.55}))); // roderas
    const white=L({color:0xf2f2f2});
    for(const s of [1,-1]){
      addF(ribbon(s*(T.HALF-.5),s*(T.HALF-.25),.022,white));
      addF(ribbon(s*T.HALF,s*(T.HALF+1),.025,L({vertexColors:true}),8,i=>Math.floor(i/2)%2?[.8,.05,.05]:[.9,.9,.9]));
      const pos=[],col=[],wuv=[];
      for(let i=0;i<T.N;i++){const a=T.pts[i],b=T.pts[(i+1)%T.N],o=s*(T.WALL+.05);
        const A=[a.x+a.nx*o,a.z+a.nz*o],B=[b.x+b.nx*o,b.z+b.nz*o],c=Math.floor(i/4)%2?[.85,.85,.83]:[.6,.02,.05];
        pos.push(A[0],0,A[1],B[0],0,B[1],B[0],1,B[1],A[0],0,A[1],B[0],1,B[1],A[0],1,A[1]);for(let j=0;j<6;j++)col.push(...c);const u0=i*.22,u1=(i+1)*.22;wuv.push(u0,0,u1,0,u1,1,u0,0,u1,1,u0,1);}
      const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(wuv,2));g.computeVertexNormals();
      {const m=add(new THREE.Mesh(g,std({vertexColors:true,side:THREE.DoubleSide,roughness:.85,envMap:env.texture,envMapIntensity:.4,...hormigon})));m.receiveShadow=true;m.castShadow=true;}
      const ac=document.createElement('canvas');ac.width=64;ac.height=4;const ag=ac.getContext('2d'),gr=ag.createLinearGradient(0,0,64,0);
      gr.addColorStop(s>0?0:1,'#000');gr.addColorStop(s>0?1:0,'#fff');ag.fillStyle=gr;ag.fillRect(0,0,64,4);
      addF(ribbon(s*(T.WALL-1.6),s*T.WALL,.03,new THREE.MeshBasicMaterial({color:0,alphaMap:new THREE.CanvasTexture(ac),transparent:true,opacity:.55,depthWrite:false})));
    }
    // --- agua: charcos en la pista y lago ---
    const flatGeo=(pos,depth)=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('aDepth',new THREE.Float32BufferAttribute(depth,1));return g;};
    T.PUDDLES.forEach((p,k)=>{const n=24,pos=[],dep=[];
      const V=i=>{const a=-i/n*6.2832,rr=p.r*(1+.18*Math.sin(3*a+k)+.1*Math.sin(5*a));return [p.x+Math.cos(a)*rr,.034,p.z+Math.sin(a)*rr];};
      for(let i=0;i<n;i++){pos.push(p.x,.034,p.z,...V(i),...V(i+1));dep.push(.75,0,0);}
      addF(new THREE.Mesh(flatGeo(pos,dep),water.material));});
    const wet=new Set();
    if(th.lake){ // celdas de agua dentro del circuito, dejando orilla
      const inside=(x,z)=>{let c=false;for(let i=0,j=T.N-1;i<T.N;j=i++){const a=T.pts[i],b=T.pts[j];if((a.z>z)!==(b.z>z)&&x<(b.x-a.x)*(z-a.z)/(b.z-a.z)+a.x)c=!c;}return c;};
      const S=6,pos=[],dep=[],sand=[];const hondo=(x,z)=>Math.min(1,Math.max(0,(dist(x,z)-T.WALL-7)/22));
      for(let x=x0;x<x1;x+=S)for(let z=z0;z<z1;z+=S){const mx=x+S/2,mz=z+S/2;if(!inside(mx,mz)||!free(mx,mz,T.WALL+9))continue;
        wet.add(Math.round(mx/S)+','+Math.round(mz/S));
        for(const [vx,vz] of [[x,z],[x,z+S],[x+S,z+S],[x,z],[x+S,z+S],[x+S,z]]){pos.push(vx,.02,vz);dep.push(hondo(vx,vz));}
        const o=2.5;for(const [vx,vz] of [[x-o,z-o],[x-o,z+S+o],[x+S+o,z+S+o],[x-o,z-o],[x+S+o,z+S+o],[x+S+o,z-o]])sand.push(vx,.005,vz);}
      const sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.Float32BufferAttribute(sand,3));sg.computeVertexNormals();
      addF(new THREE.Mesh(sg,L({color:0xc9a878,side:THREE.DoubleSide})));
      addF(new THREE.Mesh(flatGeo(pos,dep),water.material));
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
      cubaFlag(g,12,6,56,28);cubaFlag(g,444,6,56,28);
      const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;};
    const gate=(s,mat)=>{const p=T.pointAt(s),g=new THREE.Group();g.position.set(p.x,0,p.z);g.rotation.y=Math.atan2(p.tx,p.tz);
      for(const x of [1,-1]){const m=new THREE.Mesh(new THREE.BoxGeometry(.5,6,.5),white);m.position.set(x*(T.HALF+1.5),3,0);g.add(m);}
      const top=new THREE.Mesh(new THREE.BoxGeometry(T.HALF*2+3.5,1.6,.3),mat);top.position.y=6;g.add(top);return add(g);};
    gate(0,new THREE.MeshBasicMaterial({map:banner('CUBADRIFT  ·  '+T.track.nombre.toUpperCase())}));
    const cp=new THREE.MeshBasicMaterial({map:banner('CONTROL')});T.CHECKPOINTS.forEach(s=>gate(s,cp));
    check.repeat.set(8,1);
    const line=addF(new THREE.Mesh(new THREE.PlaneGeometry(T.HALF*2,2),new THREE.MeshBasicMaterial({map:check})));
    {const p=T.pointAt(0);line.rotation.set(-Math.PI/2,0,Math.atan2(p.tx,p.tz));line.position.set(p.x,.035,p.z);}
    // --- vegetación y edificios (instanciados) ---
    const inst=(geo,mat,n)=>add(new THREE.InstancedMesh(geo,mat,n));
    const spots=[];let guard=0;
    while(spots.length<th.trees&&guard++<th.trees*8){const x=x0-120+rnd()*(x1-x0+240),z=z0-120+rnd()*(z1-z0+240);
      if(free(x,z,T.WALL+4)&&!inLake(x,z))spots.push([x,z,.6+rnd()*.9]);}
    // copas orgánicas: icosferas suavizadas y deformadas con degradado de color (oscuro abajo, claro arriba); cada árbol varía de tono
    const blob3=(r,det,sy,seed)=>{const g=new THREE.IcosahedronGeometry(r,det),a=g.attributes.position,c=new Float32Array(a.count*3),k=new THREE.Color();
      for(let i=0;i<a.count;i++){let x=a.getX(i),y=a.getY(i),z=a.getZ(i);const n=1+.16*Math.sin(x*2.3+seed)*Math.cos(z*2.1-seed)+.1*Math.sin(y*3.1+x*1.7);
        a.setXYZ(i,x*n,y*n*sy,z*n);const h=Math.max(0,Math.min(1,(y/r+1)/2));k.setRGB(.55+.55*h,.55+.55*h,.6+.45*h);c.set([k.r,k.g,k.b],i*3);}
      g.setAttribute('color',new THREE.BufferAttribute(c,3));g.computeVertexNormals();return g;};
    const pino=th.snowCaps||id==='bosque',leaf=new THREE.Color(th.leaf);
    const trunk=inst(new THREE.CylinderGeometry(.26,.46,2.4,7),L({color:0x4f3822}),spots.length),
          crown=inst(pino?new THREE.ConeGeometry(2.1,5.2,9,3):blob3(2.1,2,1.15,1),L({color:0xffffff,vertexColors:!pino}),spots.length),
          tip=inst(pino?new THREE.ConeGeometry(1.5,3.6,9,2):blob3(1.45,1,1,5),L({color:0xffffff,vertexColors:!pino}),spots.length);
    {const k=new THREE.Color();spots.forEach((_,i)=>{const v=.8+Math.random()*.4,h=(Math.random()-.5)*.05;
      k.copy(leaf).multiplyScalar(v).offsetHSL(h,0,0);crown.setColorAt(i,k);
      k.copy(th.snowCaps?new THREE.Color(0xeef4ff):leaf).multiplyScalar(th.snowCaps?1:v*1.18).offsetHSL(h,0,0);tip.setColorAt(i,k);});}
    const o=new THREE.Object3D();
    // palmeras (costa y ciudad): tronco curvo con anillos + copa de frondas caídas, instanciadas
    const palmaDe=id==='lago'?2:id==='ciudad'?3:0,esPalma=i=>palmaDe&&i%palmaDe===0,palmas=spots.map((p,i)=>[p,i]).filter(([,i])=>esPalma(i));
    let ptrunk=null,pcrown=null;
    if(palmas.length){
      const H=7.2,seg=8,rad=6,tp=[],tc=[],ti=[],bend=t=>t*t*1.5;
      for(let i=0;i<=seg;i++){const t=i/seg,r=.34-.17*t,cx=bend(t);
        for(let j=0;j<rad;j++){const a=j/rad*6.2832,ring=(i%2?.78:1)*(.62+.16*Math.sin(a*2));tp.push(cx+Math.cos(a)*r,t*H,Math.sin(a)*r);tc.push(ring*.62,ring*.5,ring*.36);}}
      for(let i=0;i<seg;i++)for(let j=0;j<rad;j++){const a=i*rad+j,b=i*rad+(j+1)%rad;ti.push(a,b,a+rad,b,b+rad,a+rad);}
      const tg=new THREE.BufferGeometry();tg.setIndex(ti);tg.setAttribute('position',new THREE.Float32BufferAttribute(tp,3));tg.setAttribute('color',new THREE.Float32BufferAttribute(tc,3));tg.computeVertexNormals();
      const fp=[],fc=[],fi=[],F=9,S=6,topX=bend(1),c0=new THREE.Color(0x2f6b2a),c1=new THREE.Color(0x8fbd4a);let vi=0;
      for(let f=0;f<F;f++){const az=f/F*6.2832+(f%2)*.3,L=3+((f*7)%3)*.45,droop=.55+(f%3)*.18,dx=Math.cos(az),dz=Math.sin(az);
        for(let k=0;k<=S;k++){const t=k/S,w=Math.sin(Math.min(1,t*1.15)*Math.PI*.92)*.55*(1-t*.3),out=t*L,y=H+Math.sin(t*1.6)*.9-droop*t*t*L*.55;
          const col=c0.clone().lerp(c1,t*.8+.1*(f%2)),px=topX+dx*out,pz=dz*out,sx=-dz*w,sz=dx*w;
          fp.push(px-sx,y-.12*t,pz-sz,px+sx,y-.12*t,pz+sz);fc.push(col.r,col.g,col.b,col.r*.9,col.g*.9,col.b*.9);}
        for(let k=0;k<S;k++){const a=vi+k*2;fi.push(a,a+1,a+2,a+1,a+3,a+2);}vi+=(S+1)*2;}
      const fg=new THREE.BufferGeometry();fg.setIndex(fi);fg.setAttribute('position',new THREE.Float32BufferAttribute(fp,3));fg.setAttribute('color',new THREE.Float32BufferAttribute(fc,3));fg.computeVertexNormals();
      ptrunk=inst(tg,L({vertexColors:true}),palmas.length);pcrown=inst(fg,L({vertexColors:true,side:THREE.DoubleSide}),palmas.length);
      const k2=new THREE.Color();palmas.forEach(([[x,z,k],i],n)=>{const ry=(i*2.399)%6.2832,sc=.75+k*.35;o.rotation.set(0,ry,.05*Math.sin(i));o.scale.setScalar(sc);o.position.set(x,0,z);o.updateMatrix();ptrunk.setMatrixAt(n,o.matrix);pcrown.setMatrixAt(n,o.matrix);
        k2.setRGB(.85+(i%5)*.07,.9+(i%3)*.05,.8+(i%4)*.06);pcrown.setColorAt(n,k2);});o.rotation.set(0,0,0);
      ptrunk.castShadow=pcrown.castShadow=true;
    }
    spots.forEach(([x,z,k],i)=>{const hid=esPalma(i);o.scale.setScalar(hid?.0001:k);const put=(m,y)=>{o.position.set(x,y*k,z);o.updateMatrix();m.setMatrixAt(i,o.matrix);};put(trunk,1);put(crown,pino?4.4:3.8);put(tip,pino?6.6:5.5);});
    const rocks=[];guard=0;while(rocks.length<120&&guard++<900){const x=x0-60+rnd()*(x1-x0+120),z=z0-60+rnd()*(z1-z0+120);if(free(x,z,T.WALL+2)&&!inLake(x,z))rocks.push([x,z,.5+rnd()*1.6]);}
    const rk=inst(new THREE.DodecahedronGeometry(1,0),L({color:th.snowCaps?0xbac6d8:0x7d7870,flatShading:true}),rocks.length);
    rocks.forEach(([x,z,k],i)=>{o.scale.set(k,k*.7,k);o.position.set(x,k*.3,z);o.rotation.set(0,k*9,0);o.updateMatrix();rk.setMatrixAt(i,o.matrix);});o.rotation.set(0,0,0);
    const glow=blob();
    const ao=new THREE.PlaneGeometry(1,1);ao.rotateX(-Math.PI/2);
    const under=[...spots.map(([x,z,k])=>[x,z,k*5.2]),...rocks.map(([x,z,k])=>[x,z,k*3])];
    const shade=inst(ao,new THREE.MeshBasicMaterial({color:0,alphaMap:glow,transparent:true,opacity:.6,depthWrite:false}),under.length);
    under.forEach(([x,z,k],i)=>{o.scale.set(k,1,k);o.position.set(x,.025,z);o.updateMatrix();shade.setMatrixAt(i,o.matrix);});flat.push(shade);o.scale.set(1,1,1);
    trunk.castShadow=crown.castShadow=tip.castShadow=rk.castShadow=true;
    const scenery=makeScenery(add,th,sunDir,env.texture,glow,flat);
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
    w={env,flat,scenery,sunDir,mist,trees:[trunk,crown,tip],treeCount:spots.length,buildings,theme:th};
    return w;
  }
  // animación y fondo que sigue a la cámara
  function update(t,camera){
    if(!w.scenery)return;
    w.scenery.tick(t);water.material.uniforms.uTime.value=t;
    for(const s of w.mist)s.position.x=s.userData.x+Math.sin(t*.15+s.userData.f)*4;
    backdrop.position.set(camera.position.x,0,camera.position.z);
    backdrop.scale.setScalar(camera.far*.9/400);
  }
  return {sun,hemi,build,update,get current(){return w;}};
}
