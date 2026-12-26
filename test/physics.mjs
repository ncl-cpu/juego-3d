import {Car,DT} from '../src/physics.js';
import * as T from '../src/track.js';
const run=(c,inp,sec,cb)=>{for(let i=0;i<sec/DT;i++){c.step({throttle:0,brake:0,steer:0,handbrake:false,...(typeof inp==='function'?inp(c):inp)});cb&&cb();}};
const out=(n,o)=>console.log(n.padEnd(10),JSON.stringify(o,(k,v)=>typeof v==='number'?+v.toFixed(2):v));
let c=new Car();run(c,{},2);out('reposo',{y:c.p.y,v:c.speed,up:c.upY,ruedas:c.grounded});
c.reset(150);run(c,{throttle:1},3);out('acel3s',{kmh:c.speed*3.6,up:c.upY});
run(c,{brake:1},2);out('freno2s',{kmh:c.speed*3.6,rev:c.reverse});
run(c,{brake:1},2);out('atras',{kmh:c.speed*3.6});
c.reset(120);run(c,{throttle:1},2.5);let yaw=0;run(c,{throttle:.6,steer:1},1.5,()=>yaw=Math.max(yaw,Math.abs(c.w.y)));out('giro',{yaw,up:c.upY,kmh:c.speed*3.6});
c.reset(120);run(c,{throttle:1},3);let slip=0;run(c,{throttle:.5,steer:1,handbrake:true},1.2,()=>slip=Math.max(slip,c.wheels[2].slip));out('derrape',{slip,up:c.upY});
run(c,{throttle:.4},2);out('recupera',{slip:c.wheels[2].slip,yaw:c.w.y,up:c.upY});
// piloto automático: dos vueltas
function pilot(c){const q=T.project(c.p.x,c.p.z,c.hint),v=Math.max(c.speed,0),a=T.pointAt(q.s+8+v*0.45);
  const f=c.axis(0,0,1),l=c.axis(1,0,0),dx=a.x-c.p.x,dz=a.z-c.p.z;
  const ang=Math.atan2(dx*l.x+dz*l.z,dx*f.x+dz*f.z);
  let vmax=50;for(let d=10;d<90;d+=10){const p=T.pointAt(q.s+d),p2=T.pointAt(q.s+d+10);const k=Math.acos(Math.min(1,p.tx*p2.tx+p.tz*p2.tz))/10;vmax=Math.min(vmax,Math.sqrt(11/Math.max(k,1e-4)+2*8*(d-10)));}
  return {steer:Math.max(-1,Math.min(1,ang*3)),throttle:v<vmax?1:0,brake:v>vmax+3?1:0};}
c=new Car();let dist=0,last=T.project(c.p.x,c.p.z).s,t=0,maxLat=0,minUp=1,maxImp=0,airMax=0;
while(dist<2*T.LENGTH&&t<300){c.step(pilot(c));t+=DT;const q=T.project(c.p.x,c.p.z,c.hint);let d=q.s-last;if(d>T.LENGTH/2)d-=T.LENGTH;if(d<-T.LENGTH/2)d+=T.LENGTH;dist+=d;last=q.s;maxLat=Math.max(maxLat,Math.abs(q.lat));minUp=Math.min(minUp,c.upY);maxImp=Math.max(maxImp,c.impact);airMax=Math.max(airMax,c.airTime);}
out('vueltas',{len:T.LENGTH,dist,t,maxLat,minUp,maxImp,airMax});
// salto y muro a tope
c.reset(20);run(c,p=>{const q=T.project(c.p.x,c.p.z);return {throttle:1,steer:Math.max(-1,Math.min(1,(4.5-q.lat)*.15-Math.atan2(c.axis(0,0,1).x,c.axis(0,0,1).z)*3))}},6,()=>airMax=Math.max(airMax,c.airTime));out('salto',{airMax,up:c.upY,y:c.p.y});
c.reset(150);let ml=0;run(c,{throttle:1,steer:.5},12,()=>ml=Math.max(ml,Math.abs(T.project(c.p.x,c.p.z).lat)));out('muro',{ml,up:c.upY,y:c.p.y});
