// Texturas generadas con ruido procedural (se repiten sin costuras).
import * as THREE from '../../vendor/three.module.js';
const hash=(x,y,s)=>{let h=Math.imul(x,374761393)+Math.imul(y,668265263)+Math.imul(s,2147483647)|0;h=Math.imul(h^(h>>>13),1274126177);return((h^(h>>>16))>>>0)/4294967295;};
const sm=t=>t*t*(3-2*t);
function value(u,v,p,s){const x=u*p,y=v*p,x0=Math.floor(x),y0=Math.floor(y),fx=sm(x-x0),fy=sm(y-y0),H=(i,j)=>hash((i%p+p)%p,(j%p+p)%p,s);
  const a=H(x0,y0),b=H(x0+1,y0),c=H(x0,y0+1),d=H(x0+1,y0+1);return a+(b-a)*fx+(c-a)*fy+(a-b-c+d)*fx*fy;}
export function fbm(u,v,p=4,oct=4,s=1){let a=.5,sum=0,n=0;for(let i=0;i<oct;i++){sum+=a*value(u,v,p<<i,s+i);n+=a;a*=.5;}return sum/n;}
// distancia al borde entre celdas (Voronoi): 0 = grieta
function cells(u,v,p,s){const x=u*p,y=v*p,x0=Math.floor(x),y0=Math.floor(y);let d1=9,d2=9;
  for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){const cx=x0+i,cy=y0+j,px=cx+hash((cx%p+p)%p,(cy%p+p)%p,s),py=cy+hash((cx%p+p)%p,(cy%p+p)%p,s+9),d=Math.hypot(px-x,py-y);
    if(d<d1){d2=d1;d1=d;}else if(d<d2)d2=d;}
  return d2-d1;}
function tex(size,pixel,color=true){const c=document.createElement('canvas');c.width=c.height=size;const g=c.getContext('2d'),im=g.createImageData(size,size);
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){const [r,gg,b]=pixel(x/size,y/size,x,y),i=(y*size+x)*4;im.data[i]=r;im.data[i+1]=gg;im.data[i+2]=b;im.data[i+3]=255;}
  g.putImageData(im,0,0);const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;if(color)t.colorSpace=THREE.SRGBColorSpace;return t;}
// mapa de normales a partir de un campo de alturas
function normalFrom(h,size,force){const H=(x,y)=>h[((y+size)%size)*size+(x+size)%size];
  return tex(size,(u,v,x,y)=>{const dx=(H(x-1,y)-H(x+1,y))*force,dy=(H(x,y+1)-H(x,y-1))*force,l=Math.hypot(dx,dy,1);return [128+127*dx/l,128+127*dy/l,128+127/l];},false);}
const hex=h=>{const n=parseInt(h.slice(1),16);return [n>>16,(n>>8)&255,n&255];};
const mix=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
const sat=v=>Math.max(0,Math.min(1,v));
// superficie genérica (suelo, arena): tres tonos mezclados con ruido y relieve
export function grain([base,hi,lo],{size=256,dunes=0,force=2}={}){
  const h=new Float32Array(size*size),A=hex(base),B=hex(hi),C=hex(lo);
  const map=tex(size,(u,v,x,y)=>{const n=fbm(u,v,4,5,3),g=hash(x,y,5),r=dunes?.5+.5*Math.sin((v*9+fbm(u,v,3,3,8)*2.2)*6.2832):0;
    h[y*size+x]=n*2+g*.5+r*dunes;let c=mix(A,B,sat((n-.45)*3));c=mix(c,C,sat((.5-n)*3));const k=.82+g*.32+(r-.5)*dunes*.18;return [c[0]*k,c[1]*k,c[2]*k];});
  return {map,normalMap:normalFrom(h,size,force)};
}
// pista: grava fina, grietas (normales + color) y rugosidad variable
export function road([base,hi,lo],{wet=false,cracks=1,size=512}={}){
  const h=new Float32Array(size*size),rough=new Float32Array(size*size),A=hex(base),B=hex(hi),C=hex(lo);
  const map=tex(size,(u,v,x,y)=>{const n=fbm(u,v,5,4,11),g=hash(x,y,13),wu=u+(fbm(u,v,8,3,21)-.5)*.09,wv=v+(fbm(u,v,8,3,22)-.5)*.09;
    const zona=sat((fbm(u,v,3,3,31)-.57)*6)*cracks,cr=sat(1-cells(wu,wv,7,41)*14)*zona,i=y*size+x;
    h[i]=g*.35+n*.6-cr*1.8;rough[i]=wet?sat(.12+sat((fbm(u,v,4,4,51)-.42)*4)*.55):sat(.72+(n-.5)*.6+g*.1);
    let c=mix(A,B,sat((g-.62)*2.5));c=mix(c,C,sat((.45-n)*4));const k=(.9+n*.22)*(1-cr*.5);return [c[0]*k,c[1]*k,c[2]*k];});
  return {map,normalMap:normalFrom(h,size,1.6),roughnessMap:tex(size,(u,v,x,y)=>{const r=rough[y*size+x]*255;return [r,r,r];},false)};
}
// chapa oxidada: el óxido es mate y el metal limpio brilla (cromo)
export function rust(size=256){
  const m=new Float32Array(size*size);
  const map=tex(size,(u,v,x,y)=>{const n=fbm(u,v,4,5,61),o=sat((n-.44)*6),g=hash(x,y,62);m[y*size+x]=o;
    const metal=[190,196,204],ox=mix([92,38,14],[186,92,30],sat(fbm(u,v,12,3,63)*1.6-.3)),c=mix(metal,ox,o),k=.85+g*.25;return [c[0]*k,c[1]*k,c[2]*k];});
  // canal G = rugosidad, canal B = metalizado
  const rm=tex(size,(u,v,x,y)=>{const o=m[y*size+x];return [0,255*(.14+o*.8),255*(1-o*.85)];},false);
  return {map,roughnessMap:rm,metalnessMap:rm};
}
// disco suave para sombras de contacto y resplandores
export function blob(){return tex(64,(u,v)=>{const d=sat(1-Math.hypot(u-.5,v-.5)*2),a=255*d*d*(3-2*d);return [a,a,a];},false);}
// bandera de Cuba
export function cubaFlag(g,x,y,w,h){
  for(let i=0;i<5;i++){g.fillStyle=i%2?'#fff':'#002a8f';g.fillRect(x,y+h*i/5,w,h/5+1);}
  g.fillStyle='#cf142b';g.beginPath();g.moveTo(x,y);g.lineTo(x+h*.866,y+h/2);g.lineTo(x,y+h);g.fill();
  const cx=x+h*.29,cy=y+h/2,r=h*.16;g.fillStyle='#fff';g.beginPath();
  for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,rr=i%2?r*.382:r;g[i?'lineTo':'moveTo'](cx+Math.cos(a)*rr,cy+Math.sin(a)*rr);}g.fill();
}
