// Entradas aleatorias durante mucho tiempo: sin NaN, sin atravesar suelo/muros, sin quedarse volcado.
import {Car,DT} from '../src/physics.js';import * as T from '../src/track.js';
let seed=11;const R=()=>(seed=(seed*16807)%2147483647)/2147483647;
const c=new Car();let inp={},minY=9,maxY=0,maxLat=0,nan=0,volc=0,maxVolc=0,resets=0,maxW=0;
for(let i=0;i<1800/DT;i++){
  if(i%90===0)inp={throttle:R()<.75?1:0,brake:R()<.15?1:0,steer:[-1,0,0,1][R()*4|0],handbrake:R()<.12};
  if(i%(120*40)===0){c.reset(R()*T.LENGTH);c.v.copy(c.axis(0,0,1)).multiplyScalar(R()*70);c.v.x+=(R()-.5)*30;c.w.z=R()<.3?(R()-.5)*8:0;}
  c.step(inp);
  if(!Number.isFinite(c.p.x+c.p.y+c.p.z+c.q.w)){nan++;break;}
  minY=Math.min(minY,c.p.y);maxY=Math.max(maxY,c.p.y);maxLat=Math.max(maxLat,Math.abs(T.project(c.p.x,c.p.z,c.hint).lat));maxW=Math.max(maxW,c.w.length());
  volc=c.upY<.35?volc+DT:0;maxVolc=Math.max(maxVolc,volc);if(volc>5){c.reset(T.project(c.p.x,c.p.z).s);resets++;volc=0;}
}
console.log({nan,minY,maxY,maxLat,maxW,maxVolc,resets});
