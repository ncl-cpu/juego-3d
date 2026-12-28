// Taller estilo FR Legends (solo visual) + interior de los carros.
export function makeTaller({G,M,RBox,Geo,Attr,Mat,Tex,srgb,Basica,model,carros,store,car,enMenu}){
const $=i=>document.getElementById(i), W=model.wheels, body=model.body;
const BASE={pintura:null,aro:null,tam:100,altura:0,cd:0,ct:0,ad:0,at:0,vidrio:35,asiento:'#c4121c',jaula:1,diseno:1};
const id=()=>store.get('r34.coche')||'r34';
const leer=c=>{try{return {...BASE,...JSON.parse(store.get('r34.taller:'+c))}}catch{return {...BASE}}};
const mesh=(p,g,m,x,y,z,rx=0,ry=0,rz=0)=>{const o=new M(g,m);o.position.set(x,y,z);o.rotation.set(rx,ry,rz);p.add(o);return o;};
const mat=c=>new Mat({color:c,roughness:.7,metalness:.1});
const info={};
// formas redondeadas
const aro=(R,r)=>{const P=[],I=[],n=28,m=8;for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){const a=i/n*Math.PI*2,b=j/m*Math.PI*2,c=R+r*Math.cos(b);P.push(c*Math.cos(a),c*Math.sin(a),r*Math.sin(b));
  if(i<n&&j<m){const q=i*(m+1)+j;I.push(q,q+m+1,q+1,q+1,q+m+1,q+m+2);}}
  const g=new Geo();g.setAttribute('position',new Attr(new Float32Array(P),3));g.setIndex(I);g.computeVertexNormals();return g;};
const barra=(p,a,b,r,m)=>{const d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],l=Math.hypot(...d);
  const o=mesh(p,RBox(r*2,r*2,l+r,r),m,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2);o.rotation.order='YXZ';o.rotation.set(-Math.asin(d[1]/l),Math.atan2(d[0],d[2]),0);return o;};
const piel=mat(0xc68a5f),ropa=mat(0x1d4ed8),jean=mat(0x22304a),gorra=mat(0xd1101c),pelo=mat(0x1b120d),blanco=mat(0xf4f6fa);
const visor=new Mat({color:0x0b0d12,roughness:.12,metalness:.7}),botas=mat(0x17181c);
function cabeza(p,x,y,z,e=1){const g=new G();g.position.set(x,y,z);g.scale.setScalar(e);p.add(g);
  const c=(w,h,d,r,m,a,b,n)=>mesh(g,RBox(w,h,d,r),m,a,b,n);
  c(.33,.33,.34,.165,gorra,0,0,0);c(.27,.11,.08,.038,visor,0,.005,.14);c(.19,.05,.06,.022,blanco,0,-.1,.135);
  c(.06,.03,.3,.014,blanco,0,.158,0);for(const s of [1,-1]){c(.025,.025,.27,.012,ropa,s*.055,.158,0);c(.03,.09,.09,.014,blanco,s*.158,-.01,0);}}
// girar el fondo del menú con el dedo
const cam=globalThis.__cam={a:.8,h:1.6,t:0};let dedo=null,antes=0;
addEventListener('pointerdown',e=>{if(enMenu()&&!e.target.closest('button,input,a,label,select'))dedo=[e.clientX,e.clientY];});
addEventListener('pointermove',e=>{if(!dedo)return;cam.a-=(e.clientX-dedo[0])*.008;cam.h=Math.max(.4,Math.min(4,cam.h+(e.clientY-dedo[1])*.012));dedo=[e.clientX,e.clientY];cam.t=performance.now();});
for(const n of ['pointerup','pointercancel'])addEventListener(n,()=>dedo=null);
function girar(){const t=performance.now();if(!dedo&&t-cam.t>4000)cam.a+=(t-antes)*.00012;antes=t;
  for(const i of ['menu','garaje','taller']){const e=$(i);if(e&&!e.hidden)e.classList.toggle('fijo',e.scrollHeight<=e.clientHeight+1);}}
const propias=new Set();
function preparar(k){
  if(info[k])return info[k];
  const ms=carros[k].meshes, y0=[1e9,1e9,1e9], y1=[-1e9,-1e9,-1e9];
  const esVidrio=o=>{const n=Object.keys(carros[k].porNombre||{}).find(n=>carros[k].porNombre[n]===o.material);
    if(k==='r34')return n==='Windows'||n==='Glass';if(k==='rx7')return /^Material_[345]$/.test(n);
    return o.material.transparent&&o.material.opacity<.9;};
  const vidrios=new Set(),pintura=new Set();let largo=0;
  for(const o of ms){if(o.parent!==body)continue;const p=o.geometry.attributes.position;
    for(let i=0;i<p.count;i++)largo=Math.min(largo,p.getZ(i));
    if(esVidrio(o)){let alto=false;for(let i=0;i<p.count;i++){const v=[p.getX(i),p.getY(i),p.getZ(i)];if(v[1]<.15||Math.abs(v[2])>2)continue;alto=true;v.forEach((n,j)=>{y0[j]=Math.min(y0[j],n);y1[j]=Math.max(y1[j],n)});}
      if(alto){vidrios.add(o.material);o.children.forEach(h=>h.visible=false);}}
    else if(k==='rx7'?o.material===carros[k].porNombre['02_-_Default']:k==='r34'?o.material===carros[k].porNombre.Main_Color_1:!!o.material.map&&!o.material.transparent)pintura.add(o.material);}
  if(y0[0]>y1[0]){y0.splice(0,3,-.7,.2,-1.2);y1.splice(0,3,.7,.7,.6);}
  // interior y piloto, colocados según el hueco de los vidrios
  const int=new G(),tela=mat(0xc4121c),negro=mat(0x17181c),tubo=mat(0xb8bcc4),luz=new Mat({color:0x0,emissive:0x35d0ff});
  const zf=Math.min(y1[2],.9),piso=-.32,ancho=Math.min(y1[0],.82),techo=y1[1],zs=zf-1.05,xc=ancho*.48;
  const rb=(p,w,h,d,r,m,x,y,z,rx=0,ry=0,rz=0)=>mesh(p,RBox(w,h,d,r),m,x,y,z,rx,ry,rz);
  rb(int,ancho*1.9,.05,2,.02,negro,0,piso,zs);
  rb(int,ancho*1.85,.2,.3,.09,negro,0,y0[1]-.09,zf-.28);
  rb(int,.4,.13,.12,.06,negro,xc,y0[1]+.02,zf-.33);
  for(const x of [-.08,.08])mesh(int,aro(.05,.009),luz,xc+x,y0[1]+.03,zf-.4);
  rb(int,.2,.18,.9,.07,negro,0,piso+.11,zs+.25);
  barra(int,[0,piso+.18,zs+.3],[0,piso+.4,zs+.24],.018,tubo);rb(int,.08,.08,.08,.04,tela,0,piso+.43,zs+.23);
  const alto=Math.max(.45,techo-piso-.3);
  for(const s of [1,-1]){const x=s*xc,a=new G();a.position.set(x,piso+.14,zs);int.add(a);
    rb(a,.4,.11,.46,.05,tela,0,0,0);rb(a,.3,.05,.36,.025,negro,0,.06,.02);
    const r=new G();r.position.set(0,.03,-.22);r.rotation.x=-.16;a.add(r);
    rb(r,.36,alto,.1,.05,tela,0,alto/2,0);rb(r,.2,alto*.7,.04,.02,negro,0,alto*.4,.055);
    for(const q of [1,-1]){rb(a,.08,.12,.44,.04,negro,q*.21,.04,0);rb(r,.09,alto*.55,.17,.045,negro,q*.2,alto*.33,.04);rb(r,.1,.16,.13,.05,tela,q*.15,alto*.82,.02);}
    rb(r,.2,.15,.11,.055,negro,0,alto+.06,0);}
  const col=new G();col.position.set(xc,y0[1]-.04,zf-.55);col.rotation.x=.35;int.add(col);
  const vol=new G();col.add(vol);
  mesh(vol,aro(.165,.028),negro,0,0,0);rb(vol,.09,.09,.05,.035,tela,0,0,0);
  for(const a of [0,Math.PI,-Math.PI/2])barra(vol,[0,0,0],[Math.cos(a)*.16,Math.sin(a)*.16,0],.016,tubo);
  rb(vol,.04,.03,.04,.012,luz,0,.165,0);barra(col,[0,0,.02],[0,-.03,.2],.035,negro);
  const jaula=new G();int.add(jaula);const zj=zs-.45,hj=techo-.09-piso,ja=ancho*.8,yt=techo-.11;
  for(const s of [1,-1]){barra(jaula,[s*ja,piso,zj],[s*ja,yt-.08,zj],.028,tubo);barra(jaula,[s*ja,yt-.08,zj],[s*ja*.8,yt,zj+.05],.028,tubo);
    barra(jaula,[s*ja*.8,yt,zj+.05],[s*ja*.8,yt,zj+.9],.028,tubo);}
  barra(jaula,[-ja*.8,yt,zj+.05],[ja*.8,yt,zj+.05],.028,tubo);barra(jaula,[-ja,piso,zj],[ja*.8,yt,zj+.05],.022,tubo);
  // piloto sentado, con las manos en el volante
  const p=new G();int.add(p);const hy=techo-.2,hom=hy-.19,cad=piso+.25,za=zs-.1;
  barra(p,[xc,cad,za],[xc,hom,za-.04],.13,ropa);cabeza(p,xc,hy,za-.02,.82);
  for(const s of [1,-1]){const x=xc+s*.17,codo=[x+s*.03,hom-.17,za+.2],mano=[xc+s*.15,y0[1]-.04,zf-.55];
    barra(p,[x,hom-.02,za],codo,.055,ropa);barra(p,codo,mano,.045,ropa);rb(p,.08,.08,.08,.035,gorra,...mano);
    barra(p,[xc+s*.09,cad,za],[xc+s*.11,cad+.04,za+.45],.075,ropa);barra(p,[xc+s*.11,cad+.04,za+.45],[xc+s*.11,piso+.08,za+.8],.06,ropa);}
  if(k==='alfa')for(const o of ms)if(Math.abs(o.material.color.r-.1996)<.001)o.visible=false,propias.add(o);
  body.add(int);
  const orig=new Map([...pintura].map(m=>[m,m.color.getHex()]));
  return info[k]={int,p,tela,vol,jaula,vidrios,orig,pintura};
}
let aroOrig=new Map();
function aplicar(){
  const k=carros[id()]?id():'r34',c=leer(k),I=preparar(k);
  for(const [n,o] of Object.entries(info))o.int.visible=n===k;
  I.jaula.visible=!!c.jaula;I.tela.color.set(c.asiento);I.vol.rotation.z=-car.steer*4;const m0=enMenu();I.p.visible=!m0;girar();
  for(const m of I.vidrios){if(!m.transparent){m.transparent=true;m.depthWrite=false;m.needsUpdate=true;}m.opacity=c.vidrio/100;}
  for(const [m,h] of I.orig){if(c.pintura){m.color.set(c.pintura);m.userData.taller=1;}else if(m.userData.taller){m.color.setHex(h);m.userData.taller=0;}}
  for(const m of carros[k].aros||[]){if(c.aro){if(!aroOrig.has(m))aroOrig.set(m,m.color.getHex());m.color.set(c.aro);}else if(aroOrig.has(m)){m.color.setHex(aroOrig.get(m));aroOrig.delete(m);}}
  const h=c.altura/100;body.position.y=h;
  disenar(k,I,!!c.diseno);
  W.forEach((w,i)=>{const lado=i%2?-1:1,del=i<2;
    w.piv.position.x=lado*(.78+(del?c.ad:c.at)/100);
    w.piv.rotation.order='YZX';w.piv.rotation.z=lado*(del?c.cd:c.ct)*Math.PI/180;
    w.spin.scale.set(1,c.tam/100,c.tam/100);
    if(w.piv.parent===body)w.piv.position.y-=h;});
}
// ---- diseño pintado por el jugador ----
const VISTAS=[['izq','Lado izq.'],['der','Lado der.'],['arriba','Arriba'],['frente','Frente'],['atras','Atrás']];
const AN=768,AL=384,ESC=158,CY=.4,CZ=-.1;
// punto del carro -> píxel dentro de su vista
const proy=(n,x,y,z)=>n===0?[AN/2-(z-CZ)*ESC,AL/2-(y-CY)*ESC]:n===1?[AN/2+(z-CZ)*ESC,AL/2-(y-CY)*ESC]:
  n===2?[AN/2+(z-CZ)*ESC,AL/2-x*ESC]:n===3?[AN/2+x*ESC,AL/2-(y-CY)*ESC]:[AN/2-x*ESC,AL/2-(y-CY)*ESC];
const lienzo=(w=AN,h=AL)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c;};
const disenos={};
function diseno(k){
  if(disenos[k])return disenos[k];
  const caras=VISTAS.map(()=>lienzo()),atlas=lienzo(AN,AL*5),tex=new Tex(atlas);tex.colorSpace=srgb;tex.anisotropy=8;
  const D=disenos[k]={caras,atlas,tex,capas:null,hay:false};
  VISTAS.forEach(([v],n)=>{const u=store.get('r34.diseno:'+k+':'+v);if(!u)return;D.hay=true;
    const img=new Image();img.onload=()=>{caras[n].getContext('2d').drawImage(img,0,0);volcar(D,n);};img.src=u;});
  return D;
}
function volcar(D,n){const x=D.atlas.getContext('2d');x.clearRect(0,n*AL,AN,AL);x.drawImage(D.caras[n],0,n*AL);D.tex.needsUpdate=true;}
// triángulos de una malla en coordenadas de la carrocería
function triangulos(o,f){
  o.updateMatrix();const g=o.geometry,p=g.attributes.position,q=g.attributes.normal,ix=g.index,n=ix?ix.count:p.count,e=o.matrix.elements;
  for(let i=0;i<n;i+=3){const V=[],N=[];
    for(let j=0;j<3;j++){const a=ix?ix.getX(i+j):i+j,x=p.getX(a),y=p.getY(a),z=p.getZ(a);
      V.push([e[0]*x+e[4]*y+e[8]*z+e[12],e[1]*x+e[5]*y+e[9]*z+e[13],e[2]*x+e[6]*y+e[10]*z+e[14]]);
      const u=q?q.getX(a):0,v=q?q.getY(a):1,w=q?q.getZ(a):0;
      N.push([e[0]*u+e[4]*v+e[8]*w,e[1]*u+e[5]*v+e[9]*w,e[2]*u+e[6]*v+e[10]*w]);}
    const m=[0,1,2].map(j=>N[0][j]+N[1][j]+N[2][j]),ax=Math.abs(m[0]),ay=Math.abs(m[1]),az=Math.abs(m[2]);
    const vista=ay>=ax*.9&&ay>=az*.9?(m[1]>0?2:-1):ax>=az?(m[0]>0?0:1):(m[2]>0?3:4);
    f(V,N,vista,m);}
}
function capas(k,I){
  const mat=new Mat({map:diseno(k).tex,transparent:true,depthWrite:false,roughness:.34,metalness:.15,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4});
  const out=[];
  for(const o of carros[k].meshes){if(o.parent!==body||!I.pintura.has(o.material))continue;
    const P=[],N=[],U=[];
    triangulos(o,(V,Nn,n)=>{if(n<0)return;V.forEach((v,j)=>{P.push(...v);N.push(...Nn[j]);const [a,b]=proy(n,...v);U.push(a/AN,1-(n*AL+Math.max(1,Math.min(AL-1,b)))/(AL*5));});});
    const g=new Geo();g.setAttribute('position',new Attr(new Float32Array(P),3));g.setAttribute('normal',new Attr(new Float32Array(N),3));g.setAttribute('uv',new Attr(new Float32Array(U),2));
    const capa=new M(g,mat);capa.matrixAutoUpdate=false;capa.matrix.copy(o.matrix).invert();mat.envMap=o.material.envMap;mat.envMapIntensity=.8;capa.renderOrder=1;o.add(capa);out.push(capa);}
  return out;
}
function disenar(k,I,ver){
  const D=diseno(k);if(!D.hay)return;
  if(!D.capas)D.capas=capas(k,I);
  for(const c of D.capas)c.visible=ver;
}
// silueta del carro vista desde cada lado (plantilla para pintar)
function plantilla(k,n,color){
  const I=preparar(k),fondo=lienzo(),mascara=lienzo(),f=fondo.getContext('2d'),m=mascara.getContext('2d'),lista=[];
  const dir=[[0,1],[0,-1],[1,1],[2,1],[2,-1]][n];
  for(const o of carros[k].meshes){if(o.parent!==body||propias.has(o))continue;
    const tipo=I.pintura.has(o.material)?1:I.vidrios.has(o.material)?2:0;
    triangulos(o,(V,N,vista,nm)=>{const z=(V[0][dir[0]]+V[1][dir[0]]+V[2][dir[0]])*dir[1];
      lista.push({z,tipo,vista,l:Math.min(1,Math.abs(nm[dir[0]])/(Math.hypot(...nm)||1)),q:V.map(v=>proy(n,...v))});});}
  lista.sort((a,b)=>a.z-b.z);
  const tri=(x,q,c)=>{x.fillStyle=x.strokeStyle=c;x.lineWidth=.8;x.beginPath();x.moveTo(...q[0]);x.lineTo(...q[1]);x.lineTo(...q[2]);x.closePath();x.fill();x.stroke();};
  const rgb=[1,3,5].map(i=>parseInt(color.slice(i,i+2),16));
  for(const t of lista){const s=.55+.45*t.l;
    tri(f,t.q,t.tipo===1?`rgb(${rgb.map(c=>c*s|0)})`:t.tipo===2?'#1b2740':`rgb(${[92,96,108].map(c=>c*s|0)})`);
    m.globalCompositeOperation=t.tipo===1&&t.vista===n?'source-over':'destination-out';tri(m,t.q,'#000');}
  if(n<2)for(const i of [0,2]){const w=W[i].piv.position,[a,b]=proy(n,0,w.y-body.position.y,w.z);
    for(const [r,c] of [[.34,'#0b0c10'],[.22,'#8b919e'],[.07,'#2a2d35']]){f.fillStyle=c;f.beginPath();f.arc(a,b,r*ESC,0,7);f.fill();}
    m.globalCompositeOperation='destination-out';m.beginPath();m.arc(a,b,.34*ESC,0,7);m.fill();}
  return {fondo,mascara};
}
// ---- menú ----
const COLORES=['#ffffff','#c9ced8','#7d8492','#3a3f4b','#111216','#5c0613',
  '#d1101c','#ff3b4e','#ff6a00','#ff9f1c','#ffd21e','#fff08a',
  '#a3e635','#16a34a','#065f46','#14b8a6','#22d3ee','#7dd3fc',
  '#1d4ed8','#0b1f5c','#4f46e5','#8b5cf6','#c026d3','#ff4fa3',
  '#ffb3c7','#b7f0d0','#c9b8ff','#8d5524','#c9a227','#f5e6c8'];
const ICONOS={Diseño:'🖌️',Pintura:'🎨',Llantas:'🛞',Suspensión:'🔧',Vidrios:'🪟',Interior:'💺'};
const CATS={Diseño:[],Pintura:[['pintura','Color de carrocería']],Llantas:[['aro','Color del aro'],['tam','Tamaño',90,110]],
  Suspensión:[['altura','Altura',-8,5],['cd','Caída delante',0,12],['ct','Caída atrás',0,12],['ad','Anchura delante',0,12],['at','Anchura atrás',0,12]],
  Vidrios:[['vidrio','Oscuridad',15,85]],Interior:[['asiento','Color de asientos'],['jaula','Jaula antivuelco',{1:'Con jaula',0:'Sin jaula'}]]};
let cat='Pintura';
const css=document.createElement('style');
css.textContent=`.panel.fijo,.panel.fijo *{touch-action:none}
#taller.lateral{gap:8px;background:linear-gradient(100deg,#0b0d16f5,#0b0d16c0 40%,#0b0d1600 62%)}
#taller.lateral>*{width:min(350px,100%)}
#taller header{display:flex;align-items:center;justify-content:space-between;gap:8px}
#taller.lateral h1{font-size:28px;text-shadow:2px 2px 0 var(--rojo)}
#taller .carro-n{font:700 12px system-ui,sans-serif;background:#ffffff14;border:1px solid #ffffff2e;border-radius:20px;padding:4px 12px}
#taller nav{display:grid;grid-template-columns:repeat(6,1fr);gap:4px}
#taller nav button{display:flex;flex-direction:column;align-items:center;gap:2px;padding:6px 0 5px;font:700 9px system-ui,sans-serif;text-transform:none;letter-spacing:0;background:#ffffff10;border:1px solid #ffffff1f;border-radius:10px}
#taller nav i{font-style:normal;font-size:19px}
#taller nav button.sel{background:linear-gradient(#ffd654,#e09a10);color:#1a0a0d;border-color:#ffe9a0}
#taller .caja{background:#141826e0;border:1px solid #ffffff24;border-radius:14px;padding:10px 12px;box-shadow:0 8px 22px #0007}
#taller h2{font:700 11px system-ui,sans-serif;letter-spacing:1.5px;text-transform:uppercase;color:var(--oro);margin:2px 0 8px}
#taller .muestras,#pintar .muestras{display:grid;grid-template-columns:repeat(8,1fr);gap:6px;margin-bottom:6px;justify-items:center}
.muestras button,.muestras label{width:29px;height:29px;padding:0;margin:0;border-radius:50%;border:2px solid #ffffff55;box-shadow:inset 0 -5px 8px #0005,inset 0 4px 6px #fff4;cursor:pointer;display:grid;place-items:center;font:16px system-ui;color:#fff;position:relative;overflow:hidden}
.muestras button.sel,.muestras label.sel{outline:3px solid #fff;outline-offset:1px;border-color:#111}
.muestras button.sel{background:var(--c)}
.muestras label{background:conic-gradient(red,yellow,lime,cyan,blue,magenta,red)}
.muestras input[type=color]{position:absolute;inset:0;opacity:0;width:100%;height:100%;cursor:pointer}
#taller .ops{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-bottom:4px}
#taller .ops button,#taller footer button{padding:8px 6px;font-size:14px}
#taller .barra{display:block;font:600 12px system-ui,sans-serif;margin:6px 0}
#taller .barra b{float:right;color:var(--oro)}
#taller input[type=range]{width:100%;accent-color:#ffc93c;height:26px}
#taller .grandote{width:100%;font-size:18px;padding:12px;margin-bottom:8px;background:linear-gradient(100deg,#8b5cf6,#d946ef,#ff6a00);border-bottom-color:#4c1d95}
#taller p{font:12px system-ui,sans-serif;opacity:.8;margin-bottom:8px}
#taller footer{display:grid;grid-template-columns:1fr 1.4fr;gap:6px}
#pintar{gap:6px;padding:8px max(8px,env(safe-area-inset-right)) 8px max(8px,env(safe-area-inset-left));background:#0b0d16f7;justify-content:flex-start;overflow:hidden;z-index:8}
#pintar,#pintar *{touch-action:none}
#pintar button{font-size:13px;padding:7px 9px;border-radius:8px}
#pintar .arriba,#pintar .abajo{display:flex;gap:4px;align-items:center;justify-content:center;flex-wrap:wrap;width:100%}
#pintar .medio{flex:1;min-height:0;width:100%;display:grid;grid-template-columns:auto 1fr auto;gap:8px}
#pintar .herr{display:grid;grid-template-columns:1fr 1fr;gap:4px;align-content:center}
#pintar .herr button{width:40px;height:40px;padding:0;font-size:19px}
#pintar .hoja{min-width:0;min-height:0;display:flex;align-items:center;justify-content:center;container-type:size}
#pintar canvas{width:min(100cqw,200cqh);height:min(50cqw,100cqh);background:#232838;border:1px solid #ffffff30;border-radius:10px;cursor:crosshair}
#pintar .lado{width:190px;display:flex;flex-direction:column;justify-content:center}
#pintar .muestras{grid-template-columns:repeat(6,1fr);gap:4px}
#pintar .muestras button,#pintar .muestras label{width:27px;height:27px;border-radius:50%}
#pintar input[type=range]{width:110px;accent-color:#ffc93c}
#pintar input[type=text]{width:100px;padding:5px 8px;font-size:14px}
#pintar.mirando{background:none;pointer-events:none;justify-content:flex-end}
#pintar.mirando>*{display:none}#pintar.mirando>.seguir{display:block;pointer-events:auto;font-size:17px;padding:11px 22px}
#pintar .seguir{display:none}
@media (orientation:portrait){#pintar .medio{grid-template-columns:1fr;grid-template-rows:auto 1fr auto}#pintar .herr{display:flex;flex-wrap:wrap;justify-content:center}#pintar .lado{width:100%;align-items:center}#pintar .muestras{grid-template-columns:repeat(10,1fr)}}`;
document.head.append(css);
const p=document.createElement('div');p.id='taller';p.className='panel lateral';p.hidden=true;$('garaje').after(p);
const ed=document.createElement('div');ed.id='pintar';ed.className='panel';ed.hidden=true;p.after(ed);
const abrir=$('ir-taller');
const coche=()=>carros[id()]?id():'r34';
const NOMBRES={r34:'Skyline R34',rx7:'Mazda RX-7',alfa:'Alfa 155'};
function guarda(k,v){const c=leer(id());c[k]=v;store.set('r34.taller:'+id(),JSON.stringify(c));}
const muestras=(k,actual,fabrica)=>'<div class="muestras">'+(fabrica?`<button data-k="${k}" data-v="" title="De fábrica" class="${!actual?'sel':''}" style="--c:#2a2f3f;background:#2a2f3f">↺</button>`:'')+
  COLORES.map(v=>`<button data-k="${k}" data-v="${v}" class="${actual===v?'sel':''}" style="--c:${v};background:${v}"></button>`).join('')+
  `<label title="Otro color" class="${actual&&!COLORES.includes(actual)?'sel':''}">+<input type="color" data-k="${k}" value="${actual||'#ff0000'}"></label></div>`;
function pinta(){
  const c=leer(id());
  const cuerpo=cat==='Diseño'?`<h2>Tu propio diseño</h2><p>Pinta los lados, el techo, el frente y la parte de atrás. Se guarda para cada carro.</p><button id="t-pintar" class="grandote">🖌️ Pintar mi carro</button>
    <div class="ops"><button data-k="diseno" data-v="1" class="${c.diseno?'sel':'sec'}">Mostrar</button><button data-k="diseno" data-v="0" class="${c.diseno?'sec':'sel'}">Ocultar</button></div>`
    :CATS[cat].map(([k,a,min,max])=>typeof min==='number'?`<label class="barra">${a}<b>${c[k]}</b><input type="range" data-k="${k}" min="${min}" max="${max}" value="${c[k]}"></label>`
    :`<h2>${a}</h2>`+(min?'<div class="ops">'+Object.entries(min).map(([v,t])=>`<button data-k="${k}" data-v="${v}" class="${String(c[k])===v?'sel':'sec'}">${t}</button>`).join('')+'</div>'
      :muestras(k,c[k],k!=='asiento'))).join('');
  p.innerHTML=`<header><h1>Taller</h1><span class="carro-n">${NOMBRES[coche()]}</span></header><nav>`+
    Object.keys(CATS).map(n=>`<button data-cat="${n}" class="${n===cat?'sel':''}"><i>${ICONOS[n]}</i>${n}</button>`).join('')+
    `</nav><div class="caja">${cuerpo}</div><footer><button id="t-reset" class="sec">Restablecer</button><button id="t-volver" class="sec volver">‹ Volver</button></footer>`;
}
abrir.onclick=()=>{$('menu').hidden=true;p.hidden=false;pinta();};
const cerrar=()=>{p.hidden=true;$('menu').hidden=false;};
p.addEventListener('input',e=>{const k=e.target.dataset.k;if(!k)return;
  if(e.target.type==='range'){guarda(k,+e.target.value);e.target.previousElementSibling.textContent=e.target.value;}else guarda(k,e.target.value);});
p.addEventListener('change',e=>{if(e.target.type==='color')pinta();});
p.addEventListener('click',e=>{const t=e.target.closest('button');if(!t)return;
  if(t.id==='t-volver')return cerrar();
  if(t.id==='t-pintar')return editar();
  if(t.id==='t-reset')store.set('r34.taller:'+id(),'{}');
  else if(t.dataset.cat)cat=t.dataset.cat;
  else{const k=t.dataset.k,v=t.dataset.v;guarda(k,k==='jaula'||k==='diseno'?+v:v||(k==='asiento'?BASE.asiento:null));}
  pinta();});
// ---- editor de pintura ----
const HERR=[['pincel','🖌️','Pincel'],['spray','💨','Aerógrafo'],['linea','📏','Franja recta'],['borra','🧽','Borrador'],['todo','🪣','Pintar toda la cara'],['estrella','⭐','Estrella'],['rayo','⚡','Rayo'],['llama','🔥','Llama'],['bandera','🇨🇺','Bandera'],['texto','🔤','Texto o número']];
let K='r34',vista=0,herr='pincel',color='#d1101c',grosor=18,espejo=true,texto='07',plant=[],pila=[],trazo=null,hoja,hx;
const cara=(n=vista)=>diseno(K).caras[n];
const par=n=>espejo&&n<2?[n,1-n]:[n];
function colorCarro(){const c=leer(K).pintura;if(c)return c;const m=[...preparar(K).orig.values()];return K==='alfa'?'#9b1c24':K==='r34'?'#f4f6fa':'#e8eaef';}
function dibuja(){
  if(ed.hidden)return;
  if(!plant[vista])plant[vista]=plantilla(K,vista,colorCarro());
  const {fondo,mascara}=plant[vista],t=lienzo(),x=t.getContext('2d');
  x.drawImage(cara(),0,0);x.globalCompositeOperation='destination-in';x.drawImage(mascara,0,0);
  hx.clearRect(0,0,AN,AL);hx.drawImage(fondo,0,0);hx.drawImage(t,0,0);
}
function refresca(ns){const D=diseno(K);D.hay=true;for(const n of ns)volcar(D,n);dibuja();}
function guardaDiseno(ns){let ok=true;for(const n of ns){const k='r34.diseno:'+K+':'+VISTAS[n][0],u=cara(n).toDataURL();store.set(k,u);if(store.get(k)!==u)ok=false;}
  $('pt-aviso').textContent=ok?'':'No hay espacio para guardar';}
function foto(ns){pila.push(ns.map(n=>[n,cara(n).getContext('2d').getImageData(0,0,AN,AL)]));if(pila.length>12)pila.shift();}
function forma(x,t,px,py,r){
  x.save();x.translate(px,py);x.fillStyle=color;x.strokeStyle='#101114';x.lineWidth=Math.max(2,r*.08);x.lineJoin='round';
  const poli=q=>{x.beginPath();q.forEach(([a,b],i)=>x[i?'lineTo':'moveTo'](a*r,b*r));x.closePath();x.fill();x.stroke();};
  if(t==='estrella')poli([...Array(10)].map((_,i)=>{const a=i*Math.PI/5-Math.PI/2,d=i%2?.45:1;return [Math.cos(a)*d,Math.sin(a)*d];}));
  else if(t==='rayo')poli([[.15,-1],[-.55,.15],[-.05,.15],[-.2,1],[.55,-.2],[.05,-.2]]);
  else if(t==='llama')poli([[-1.6,-.1],[-.5,-.25],[-1.1,-.6],[0,-.45],[-.3,-.9],[.7,-.6],[1,0],[.7,.6],[-.3,.9],[0,.45],[-1.1,.6],[-.5,.25]]);
  else if(t==='bandera'){const w=r*2.4,h=r*1.5;x.translate(-w/2,-h/2);
    for(let i=0;i<5;i++){x.fillStyle=i%2?'#fff':'#0a3d91';x.fillRect(0,h*i/5,w,h/5+.5);}
    x.fillStyle='#cf142b';x.beginPath();x.moveTo(0,0);x.lineTo(w*.45,h/2);x.lineTo(0,h);x.fill();
    x.fillStyle='#fff';x.beginPath();for(let i=0;i<10;i++){const a=i*Math.PI/5-Math.PI/2,d=(i%2?.08:.2)*h;x[i?'lineTo':'moveTo'](w*.15+Math.cos(a)*d,h/2+Math.sin(a)*d);}x.fill();}
  else{x.font=`italic 900 ${r*1.5}px Impact,Arial Black,sans-serif`;x.textAlign='center';x.textBaseline='middle';x.lineWidth=r*.2;x.strokeText(texto,0,0);x.fillText(texto,0,0);}
  x.restore();
}
function raya(a,b){
  for(const n of par(vista)){const x=cara(n).getContext('2d'),m=v=>n===vista?v:[AN-v[0],v[1]],A=m(a),B=m(b);
    x.save();x.globalCompositeOperation=herr==='borra'?'destination-out':'source-over';x.strokeStyle=x.fillStyle=color;x.lineCap='round';x.lineWidth=grosor;
    if(herr==='spray'){const d=Math.hypot(B[0]-A[0],B[1]-A[1]);
      for(let s=0;s<=d;s+=6){const f=d?s/d:0,cx=A[0]+(B[0]-A[0])*f,cy=A[1]+(B[1]-A[1])*f;
        for(let i=0;i<14;i++){const g=Math.random()*7,r=Math.random()*grosor*1.4;x.globalAlpha=.35;x.fillRect(cx+Math.cos(g)*r,cy+Math.sin(g)*r,2,2);}}}
    else{x.beginPath();x.moveTo(...A);x.lineTo(B[0]+.01,B[1]);x.stroke();}
    x.restore();}
}
const punto=e=>{const r=hoja.getBoundingClientRect();return [(e.clientX-r.left)*AN/r.width,(e.clientY-r.top)*AL/r.height];};
function empieza(e){
  e.preventDefault();if(trazo)return;hoja.setPointerCapture?.(e.pointerId);
  const a=punto(e),ns=par(vista);foto(ns);
  if(herr==='todo'){for(const n of ns){const x=cara(n).getContext('2d');x.fillStyle=color;x.fillRect(0,0,AN,AL);}}
  else if(['estrella','rayo','llama','bandera','texto'].includes(herr)){
    for(const n of ns){const x=cara(n).getContext('2d'),px=n===vista?a[0]:AN-a[0];
      // la llama se voltea para que siempre corra hacia atrás
      if(herr==='llama'&&n===0){x.save();x.translate(px,a[1]);x.scale(-1,1);forma(x,herr,0,0,grosor*2);x.restore();}else forma(x,herr,px,a[1],grosor*2);}}
  else{trazo={id:e.pointerId,a,antes:herr==='linea'?ns.map(n=>[n,pila[pila.length-1].find(f=>f[0]===n)[1]]):null};if(herr!=='linea')raya(a,a);else raya(a,a);}
  refresca(ns);if(!trazo)guardaDiseno(ns);
}
function sigue(e){
  if(!trazo||e.pointerId!==trazo.id)return;const b=punto(e);
  if(trazo.antes){for(const [n,d] of trazo.antes)cara(n).getContext('2d').putImageData(d,0,0);raya(trazo.a,b);}else{raya(trazo.a,b);trazo.a=b;}
  refresca(par(vista));
}
function suelta(e){if(!trazo||e.pointerId!==trazo.id)return;trazo=null;guardaDiseno(par(vista));}
function pintaEditor(){
  for(const b of ed.querySelectorAll('[data-vista]'))b.className=+b.dataset.vista===vista?'sel':'sec';
  for(const b of ed.querySelectorAll('[data-h]'))b.className=b.dataset.h===herr?'sel':'sec';
  for(const b of ed.querySelectorAll('[data-c]'))b.classList.toggle('sel',b.dataset.c===color);
  const e=$('pt-espejo');e.className=espejo?'sel':'sec';e.textContent='Ambos lados: '+(espejo?'sí':'no');
  $('pt-texto').hidden=herr!=='texto';dibuja();
}
function editar(){
  K=coche();vista=0;plant=[];pila=[];trazo=null;guarda('diseno',1);
  ed.innerHTML='<div class="arriba">'+VISTAS.map(([,t],n)=>`<button data-vista="${n}">${t}</button>`).join('')+'<button id="pt-ver" class="sec">👁 Ver carro</button><button id="pt-listo" class="volver">✓ Listo</button></div>'+
    '<div class="medio"><div class="herr">'+HERR.map(([h,i,t])=>`<button data-h="${h}" title="${t}" aria-label="${t}">${i}</button>`).join('')+'</div><div class="hoja"><canvas width="768" height="384"></canvas></div>'+
    '<div class="lado"><div class="muestras">'+COLORES.map(v=>`<button data-c="${v}" style="--c:${v};background:${v}"></button>`).join('')+`<label title="Otro color">+<input type="color" id="pt-color" value="${color}"></label></div></div></div>`+
    `<div class="abajo">Tamaño<input type="range" id="pt-grosor" min="4" max="60" value="${grosor}"><input type="text" id="pt-texto" maxlength="10" value="" placeholder="Texto"><button id="pt-espejo"></button><button id="pt-deshacer" class="sec">↶ Deshacer</button><button id="pt-borrar" class="sec">🗑 Borrar cara</button><span id="pt-aviso" class="aviso"></span></div><button class="seguir">🖌️ Seguir pintando</button>`;
  $('pt-texto').value=texto;ed.classList.remove('mirando');p.hidden=true;ed.hidden=false;
  hoja=ed.querySelector('canvas');hx=hoja.getContext('2d');
  hoja.addEventListener('pointerdown',empieza);hoja.addEventListener('pointermove',sigue);
  for(const n of ['pointerup','pointercancel'])hoja.addEventListener(n,suelta);
  const D=diseno(K);D.hay=true;D.tex.needsUpdate=true;
  pintaEditor();
}
ed.addEventListener('pointerdown',e=>{if(!ed.classList.contains('mirando'))e.stopPropagation();});
ed.addEventListener('input',e=>{const t=e.target;
  if(t.id==='pt-grosor')grosor=+t.value;else if(t.id==='pt-texto')texto=t.value;else if(t.id==='pt-color'){color=t.value;pintaEditor();}});
ed.addEventListener('click',e=>{const t=e.target.closest('button');if(!t)return;
  if(t.dataset.vista)vista=+t.dataset.vista;
  else if(t.dataset.h)herr=t.dataset.h;
  else if(t.dataset.c)color=t.dataset.c;
  else if(t.id==='pt-espejo')espejo=!espejo;
  else if(t.id==='pt-deshacer'){const u=pila.pop();if(u){for(const [n,d] of u)cara(n).getContext('2d').putImageData(d,0,0);const ns=u.map(f=>f[0]);refresca(ns);guardaDiseno(ns);}}
  else if(t.id==='pt-borrar'){const ns=par(vista);foto(ns);for(const n of ns)cara(n).getContext('2d').clearRect(0,0,AN,AL);refresca(ns);guardaDiseno(ns);}
  else if(t.id==='pt-ver')return ed.classList.add('mirando');
  else if(t.classList.contains('seguir'))return ed.classList.remove('mirando');
  else if(t.id==='pt-listo'){ed.hidden=true;p.hidden=false;return pinta();}
  pintaEditor();});
addEventListener('keydown',e=>{if(e.key!=='Escape')return;
  if(!ed.hidden){e.stopImmediatePropagation();$('pt-listo').click();}else if(!p.hidden){e.stopImmediatePropagation();cerrar();}},true);
// ---- garaje tipo vitrina: un carro grande, flechas y sala de taller en 3D ----
const azar=(a,b)=>a+Math.random()*(b-a);
function pared(){
  const c=lienzo(2048,512),x=c.getContext('2d');
  x.fillStyle='#8b919c';x.fillRect(0,0,2048,512);
  for(let i=0;i<2048;i+=32){x.fillStyle='#a3a9b4';x.fillRect(i,0,12,512);x.fillStyle='#6d737f';x.fillRect(i+22,0,6,512);}
  for(const o of [0,1024]){
    // tablero de herramientas
    x.fillStyle='#a8713f';x.fillRect(o+90,200,380,150);x.strokeStyle='#5d3b1f';x.lineWidth=8;x.strokeRect(o+90,200,380,150);
    x.strokeStyle='#2b2f38';x.lineCap='round';
    for(let i=0;i<11;i++){const px=o+120+i*32,l=azar(60,105);x.lineWidth=7;x.beginPath();x.moveTo(px,222);x.lineTo(px,222+l);x.stroke();
      x.lineWidth=5;x.beginPath();x.arc(px,230+l,9,0,7);x.stroke();}
    // estante con latas
    x.fillStyle='#5d3b1f';x.fillRect(o+540,250,390,14);x.fillRect(o+540,350,390,14);
    const col=['#d1101c','#1d4ed8','#ffd21e','#16a34a','#ff6a00','#f4f6fa'];
    for(const y of [250,350])for(let i=0;i<12;i++){x.fillStyle=col[(i*5+y)%6];x.fillRect(o+552+i*31,y-48,21,48);x.fillStyle='#c9ced8';x.fillRect(o+558+i*31,y-58,9,10);}
  }
  x.font='italic 900 74px Impact,Arial Black,sans-serif';x.textAlign='center';x.fillStyle='#22060d';
  for(const o of [512,1536]){x.fillText('CUBADRIFT',o,130);x.fillStyle='#d1101c';x.fillRect(o-170,145,340,12);x.fillStyle='#22060d';}
  return c;
}
function suelo(){
  const c=lienzo(512,512),x=c.getContext('2d'),g=x.createRadialGradient(256,256,20,256,256,256);
  g.addColorStop(0,'#b9bec9');g.addColorStop(.35,'#777d89');g.addColorStop(1,'#353944');x.fillStyle=g;x.fillRect(0,0,512,512);
  x.strokeStyle='#ffc93c';x.lineWidth=4;x.beginPath();x.arc(256,256,66,0,7);x.stroke();
  return c;
}
const sala=new G();sala.visible=false;
{const liso=(c,extra)=>new Basica({color:c,...extra});
  const textura=c=>{const t=new Tex(c);t.colorSpace=srgb;t.anisotropy=4;return t;};
  const n=64,R=13,H=7,P=[],U=[],I=[];
  for(let i=0;i<=n;i++){const a=i/n*Math.PI*2;for(const j of [0,1]){P.push(Math.sin(a)*R,j*H,Math.cos(a)*R);U.push(1-i/n*2,j);}
    if(i<n){const q=i*2;I.push(q,q+1,q+2,q+2,q+1,q+3);}}
  const g=new Geo();g.setAttribute('position',new Attr(new Float32Array(P),3));g.setAttribute('uv',new Attr(new Float32Array(U),2));g.setIndex(I);
  const tp=textura(pared());tp.wrapS=1000;
  mesh(sala,g,liso(0xbbbbbb,{map:tp,side:2,fog:false}),0,0,0);
  const d=R*2.1,q=new Geo();q.setAttribute('position',new Attr(new Float32Array([-d/2,0,-d/2, d/2,0,-d/2, -d/2,0,d/2, d/2,0,d/2]),3));
  q.setAttribute('uv',new Attr(new Float32Array([0,0,1,0,0,1,1,1]),2));q.setIndex([0,2,1,1,2,3]);
  mesh(sala,q,liso(0xffffff,{map:textura(suelo()),fog:false}),0,.004,0);
  const goma=liso(0x15161a),caja=liso(0x8a5a30),borde=liso(0x5d3b1f),rojo=liso(0xc4121c),metal=liso(0x9aa0ac);
  const en=(ang,r)=>{const o=new G(),a=ang*Math.PI/180;o.position.set(Math.sin(a)*r,0,Math.cos(a)*r);o.rotation.y=a+Math.PI;sala.add(o);return o;};
  // los ángulos cuentan desde el frente de la cámara; lo de atrás queda cerca de 180
  for(const [a,r,n] of [[148,9,4],[216,9.5,3],[60,10,3],[300,10,4]]){const o=en(a,r);for(let i=0;i<n;i++)mesh(o,aro(.36,.15),goma,0,.16+i*.29,0,Math.PI/2);}
  for(const [a,r] of [[197,10],[95,10.5]]){const o=en(a,r);
    for(const [x,y,s] of [[0,.55,1.1],[1.05,.4,.8],[.15,1.45,.7]]){mesh(o,RBox(s,s,s,.04),caja,x,y,0);mesh(o,RBox(s+.04,.09,s+.04,.02),borde,x,y+s*.22,0);}}
  for(const [a,r] of [[167,9.5],[258,10]]){const o=en(a,r);
    mesh(o,RBox(1.1,1.2,.6,.06),rojo,0,.7,0);for(let i=0;i<4;i++)mesh(o,RBox(.9,.05,.05,.02),metal,0,.35+i*.24,.31);
    for(const s of [1,-1])mesh(o,aro(.09,.05),goma,s*.42,.1,.2,0,Math.PI/2);}
}
model.root.add(sala);
const gar=$('garaje'),ORDEN=['r34','rx7','alfa'],FICHA={r34:'Nissan Skyline GT-R',rx7:'Mazda RX-7',alfa:'Alfa Romeo 155 V6'};
const vit=document.createElement('div');vit.id='vitrina';
vit.innerHTML=`<div class="tira"><b>Garaje</b><span id="v-num"></span><button id="v-atras">◀ Atrás</button></div>
<div class="ficha">Modelo: <b id="v-modelo"></b><br>Tracción: trasera<br>Rendimiento: igual en todos</div>
<button class="flecha izq" id="v-ant" aria-label="Carro anterior">❮</button><button class="flecha der" id="v-sig" aria-label="Carro siguiente">❯</button>
<div class="pie"><h2 id="v-nombre"></h2><div><button id="v-elegir"></button><button id="v-jugar">▶ Jugar</button></div><small>Más carros pronto</small></div>`;
gar.append(vit);
const estilo=document.createElement('style');
estilo.textContent=`#garaje.lateral{background:none;padding:0;overflow:hidden}
#garaje>*:not(#vitrina){display:none!important}
#garaje.panel.lateral>#vitrina{position:absolute;inset:0;width:100%}
#vitrina .tira{position:absolute;left:0;right:0;top:0;display:flex;align-items:center;justify-content:space-between;background:#22060dee;padding:6px max(14px,env(safe-area-inset-right)) 8px max(14px,env(safe-area-inset-left));font:400 20px var(--titulo);font-style:italic;text-transform:uppercase}
#vitrina .tira::after{content:'';position:absolute;left:0;right:0;bottom:-6px;height:6px;background:repeating-linear-gradient(120deg,#ffc93c 0 16px,#111 16px 32px)}
#vitrina .tira button{font-size:16px;padding:5px 14px}
#vitrina .ficha{position:absolute;right:max(12px,env(safe-area-inset-right));top:58px;text-align:right;font:700 12px/1.5 system-ui,sans-serif;text-shadow:0 1px 3px #000,0 0 6px #000}
#vitrina .flecha{position:absolute;top:50%;translate:0 -50%;background:none;border:0;font:900 62px system-ui,sans-serif;padding:8px 18px;text-shadow:3px 4px 0 #000a}
#vitrina .flecha:focus:not(:focus-visible){outline:0}#vitrina .izq{left:env(safe-area-inset-left,0px)}#vitrina .der{right:env(safe-area-inset-right,0px)}
#vitrina .pie{position:absolute;left:0;right:0;bottom:max(6px,env(safe-area-inset-bottom));display:flex;flex-direction:column;align-items:center;gap:4px;pointer-events:none;text-shadow:0 1px 3px #000}
#vitrina .pie h2{font:400 26px var(--titulo);font-style:italic;color:#fff;border:0;letter-spacing:1px}
#vitrina .pie div{display:flex;gap:10px}
#vitrina .pie button{pointer-events:auto;font-size:19px;min-width:140px;padding:9px 18px}
#v-elegir{background:linear-gradient(#2a86f0,#1257b8);border-bottom-color:#08356f}
#v-elegir.ya{background:#000a;border-bottom-color:#000;color:#5dff8f}
#v-jugar{background:linear-gradient(#ffe066,#ffb800);color:#1a0a0d;border-bottom-color:#8a6100;text-shadow:none}
#vitrina .pie small{font:600 11px system-ui,sans-serif;opacity:.75}`;
document.head.append(estilo);
let visto='r34',elegido='r34';
// el juego ya sabe vestir y guardar cada carro: se usa su botón (oculto)
const poner=k=>$('carros').querySelector(`[data-coche="${k}"]`)?.click();
function ficha(){
  $('v-nombre').textContent=NOMBRES[visto];$('v-modelo').textContent=FICHA[visto];$('v-num').textContent=`Carro ${ORDEN.indexOf(visto)+1}/${ORDEN.length}`;
  const b=$('v-elegir'),ya=visto===elegido;b.textContent=ya?'✓ Elegido':'Elegir';b.className=ya?'ya':'';
}
const mirar=d=>{visto=ORDEN[(ORDEN.indexOf(visto)+d+ORDEN.length)%ORDEN.length];poner(visto);ficha();};
const salir=()=>{poner(elegido);$('volver-garaje').click();};
$('v-ant').onclick=()=>mirar(-1);$('v-sig').onclick=()=>mirar(1);
$('v-elegir').onclick=()=>{elegido=visto;ficha();};
$('v-atras').onclick=salir;
$('v-jugar').onclick=()=>{elegido=visto;salir();$('ir-correr').click();};
addEventListener('keydown',e=>{if(gar.hidden)return;
  if(e.key==='ArrowLeft')mirar(-1);else if(e.key==='ArrowRight')mirar(1);else if(e.key==='Escape'){e.stopImmediatePropagation();salir();}},true);
let enGaraje=false;
function escena(){
  const g=!gar.hidden,t=!p.hidden||!ed.hidden,m=enMenu();
  const q=model.root.quaternion,rumbo=Math.atan2(2*(q.x*q.z+q.w*q.y),1-2*(q.x*q.x+q.y*q.y));
  if(g&&!enGaraje){visto=elegido=coche();ficha();cam.a=rumbo+.62;cam.h=1.35;}
  if(!g&&enGaraje){cam.d=cam.fov=0;cam.h=1.6;cam.t=0;}
  enGaraje=g;
  if(g){cam.d=innerWidth<innerHeight?10.5:6.4;cam.fov=43;cam.t=performance.now();}
  sala.visible=m&&(g||t);
  if(sala.visible){const s=W[0].piv;sala.position.y=s.position.y+(s.parent===body?body.position.y:0)-.27;sala.rotation.y=(g?.62:.8-rumbo);}
}
(function paso(){aplicar();escena();requestAnimationFrame(paso);})();
}
