// IA de los rivales del modo historia: siguen la línea central de la pista mirando un poco
// por delante (como el piloto automático de las pruebas) y frenan antes de las curvas según
// su curvatura. `skill` escala la velocidad objetivo (rivales más rápidos o más lentos).
import {Car} from './physics.js';
import * as T from './track.js';
export function makeBot(){
  const car=new Car();
  function step(dt,skill=1){
    const q=T.project(car.p.x,car.p.z,car.hint), v=Math.max(car.speed,0);
    const a=T.pointAt(q.s+8+v*.6), f=car.axis(0,0,1), l=car.axis(1,0,0);
    const dx=a.x-car.p.x, dz=a.z-car.p.z;
    const ang=Math.atan2(dx*l.x+dz*l.z, dx*f.x+dz*f.z);
    let vm=26*skill;
    for(let d=10;d<70;d+=10){
      const u=T.pointAt(q.s+d), w=T.pointAt(q.s+d+10);
      const cu=Math.acos(Math.min(1,u.tx*w.tx+u.tz*w.tz))/10;
      vm=Math.min(vm,Math.sqrt(8/Math.max(cu,1e-4)+10*(d-10))*skill);
    }
    car.step({throttle:v<vm?1:0,brake:v>vm+3?1:0,steer:Math.max(-1,Math.min(1,ang*2.2)),handbrake:false},dt);
  }
  return {car,step};
}
