// IA de los rivales del modo historia: siguen la línea central de la pista mirando un poco
// por delante (como el piloto automático de las pruebas) y frenan antes de las curvas según
// su curvatura. `skill` escala la velocidad objetivo (rivales más rápidos o más lentos).
// v2 (2026-12-27): más agresivos (frenan más tarde y entran más rápido a las curvas) y
// se liberan solos si quedan atascados contra un muro, en vez de quedarse parados.
import {Car} from './physics.js';
import * as T from './track.js';
export function makeBot(){
  const car=new Car();
  let stuckT=0;
  function step(dt,skill=1){
    const q=T.project(car.p.x,car.p.z,car.hint), v=Math.max(car.speed,0);
    const a=T.pointAt(q.s+9+v*.65), f=car.axis(0,0,1), l=car.axis(1,0,0);
    const dx=a.x-car.p.x, dz=a.z-car.p.z;
    const ang=Math.atan2(dx*l.x+dz*l.z, dx*f.x+dz*f.z);
    let vm=27*skill;
    for(let d=9;d<81;d+=9){
      const u=T.pointAt(q.s+d), w=T.pointAt(q.s+d+9);
      const cu=Math.acos(Math.min(1,u.tx*w.tx+u.tz*w.tz))/9;
      vm=Math.min(vm,Math.sqrt(8/Math.max(cu,1e-4)+14*(d-9))*skill);
    }
    const steer=Math.max(-1,Math.min(1,ang*2.4));
    // atascado contra un muro u otro coche: alterna marcha atrás y adelante, girando al revés, hasta soltarse
    stuckT=Math.abs(car.speed)<1.2?stuckT+dt:0;
    if(stuckT>1.2){
      const retro=(stuckT%1.6)<0.8;
      car.step({throttle:retro?0:1,brake:retro?1:0,steer:-steer,handbrake:false},dt);
    } else {
      car.step({throttle:v<vm?1:0,brake:v>vm+2.5?1:0,steer,handbrake:false},dt);
    }
  }
  return {car,step};
}
