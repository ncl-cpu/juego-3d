// Pistas: línea central (Catmull-Rom cerrada), muros, altura, charcos y agarre.
// load(id) reconstruye la pista activa; los `export let` se actualizan para todos los módulos.
export const HALF = 8;        // media anchura del asfalto
export const WALL = 15;       // distancia del muro al centro
// pista generada en polares: nunca se cruza consigo misma
const polar=(R,sx,sz,waves,n=28)=>Array.from({length:n},(_,i)=>{const a=i/n*Math.PI*2;
  let r=R;for(const [k,amp,ph] of waves)r*=1+amp*Math.sin(k*a+ph);
  return [Math.round(Math.cos(a)*r*sx-R*sx),Math.round(Math.sin(a)*r*sz)];});
const CIUDAD=[[0,0],[0,140],[0,260],[30,320],[100,340],[170,310],[190,250],[160,200],[110,180],[100,130],
 [130,90],[190,80],[260,100],[320,70],[330,0],[300,-60],[250,-70],[220,-100],[240,-140],[220,-185],
 [150,-200],[60,-190],[15,-140]];
// charcos: [fracción de la vuelta, desplazamiento lateral, radio]
export const TRACKS = [
  {id:'ciudad',nombre:'Ciudad',desc:'Asfalto seco, de día',points:CIUDAD,grip:1,
    ramp:{s0:60,len:14,h:1.3,off:4.5,w:3.2},puddles:[[.31,-3,3.5],[.66,3,4]]},
  {id:'bosque',nombre:'Bosque',desc:'Tierra, niebla y charcos',points:polar(175,1,1.15,[[3,.17,.6],[5,.07,2]]),grip:.86,
    ramp:null,puddles:[[.08,3,4],[.22,-3,3],[.37,1,5],[.55,-4,3.5],[.71,2,4],[.88,-1,4.5]]},
  {id:'lago',nombre:'Lago',desc:'Atardecer, lluvia y agua',points:polar(190,1.25,.95,[[2,.1,1],[4,.09,.3]]),grip:.92,
    ramp:null,puddles:[[.12,-3,4],[.29,3,5],[.46,0,3.5],[.63,-4,4],[.8,3,4.5]]},
  {id:'nieve',nombre:'Nevado',desc:'Nieve, hielo y poco agarre',points:polar(165,1.1,1.05,[[4,.12,0],[3,.08,2.4]]),grip:.7,
    ramp:null,puddles:[[.18,2,4],[.41,-3,4],[.6,3,3.5],[.83,-2,4]]},
];
function cr(a,b,c,d,t){const t2=t*t,t3=t2*t;return .5*(2*b+(-a+c)*t+(2*a-5*b+4*c-d)*t2+(-a+3*b-3*c+d)*t3);}
export let track=TRACKS[0], pts=[], N=0, LENGTH=0, RAMP=null, CHECKPOINTS=[], PUDDLES=[];
export function load(id){
  track=TRACKS.find(t=>t.id===id)||TRACKS[0];
  const P=track.points,n=P.length,raw=[];
  for(let i=0;i<n;i++){const a=P[(i-1+n)%n],b=P[i],c=P[(i+1)%n],d=P[(i+2)%n];
    for(let k=0;k<40;k++){const t=k/40;raw.push([cr(a[0],b[0],c[0],d[0],t),cr(a[1],b[1],c[1],d[1],t)]);}}
  // remuestreo cada ~2 m
  let acc=0;pts=[{x:raw[0][0],z:raw[0][1]}];
  for(let i=1;i<raw.length;i++){acc+=Math.hypot(raw[i][0]-raw[i-1][0],raw[i][1]-raw[i-1][1]);
    if(acc>=2){pts.push({x:raw[i][0],z:raw[i][1]});acc=0;}}
  N=pts.length;
  let L=0;
  for(let i=0;i<N;i++){const a=pts[i],b=pts[(i+1)%N],p=pts[(i-1+N)%N];
    a.s=L;L+=Math.hypot(b.x-a.x,b.z-a.z);
    let tx=b.x-p.x,tz=b.z-p.z,l=Math.hypot(tx,tz);a.tx=tx/l;a.tz=tz/l;a.nx=a.tz;a.nz=-a.tx;} // n = izquierda
  LENGTH=L;RAMP=track.ramp;
  CHECKPOINTS=[0.2,0.4,0.6,0.8].map(f=>f*L);
  PUDDLES=track.puddles.map(([f,lat,r])=>{const c=pointAt(f*L);return {x:c.x+c.nx*lat,z:c.z+c.nz*lat,r};});
}
// Proyección de un punto sobre la línea central. hint = índice anterior.
export function project(x,z,hint=-1){
  let best=0,bd=1e18;
  const test=i=>{const p=pts[i],d=(x-p.x)**2+(z-p.z)**2;if(d<bd){bd=d;best=i;}};
  if(hint>=0){for(let k=-12;k<=12;k++)test((hint+k+N)%N);}
  if(hint<0||bd>900){for(let i=0;i<N;i++)test(i);}
  const p=pts[best],dx=x-p.x,dz=z-p.z;
  return {i:best,lat:dx*p.nx+dz*p.nz,s:(p.s+dx*p.tx+dz*p.tz+LENGTH)%LENGTH};
}
export function heightAt(x,z,hint=-1){
  if(!RAMP)return 0;
  const q=project(x,z,hint),u=(q.s-RAMP.s0)/RAMP.len;
  if(u>0&&u<1&&Math.abs(q.lat-RAMP.off)<RAMP.w/2) return RAMP.h*u;
  return 0;
}
export function inWater(x,z){for(const p of PUDDLES)if((x-p.x)**2+(z-p.z)**2<p.r*p.r)return true;return false;}
export function pointAt(s){ s=((s%LENGTH)+LENGTH)%LENGTH;
  let lo=0,hi=N-1;while(lo<hi){const m=(lo+hi+1)>>1;if(pts[m].s<=s)lo=m;else hi=m-1;}
  const p=pts[lo],d=s-p.s;return {x:p.x+p.tx*d,z:p.z+p.tz*d,tx:p.tx,tz:p.tz,nx:p.nx,nz:p.nz,i:lo};}
load('ciudad');
