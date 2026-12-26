// Físicas propias del vehículo: cuerpo rígido + 4 ruedas con suspensión por rayo.
// Ejes locales: +X izquierda, +Y arriba, +Z adelante.
import {Vector3 as V, Quaternion as Q} from '../vendor/three.module.js';
import * as T from './track.js';
export const DT = 1/120;
export const SPEC = { mass:1500, wheelR:0.34, rest:0.32, k:48000, damp:4800, track:0.78, zf:1.33, zr:-1.33, comY:0.50 };
const G=9.81;
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
export class Car {
  constructor(){
    this.p=new V();this.v=new V();this.q=new Q();this.w=new V();
    const {track:t,zf,zr}=SPEC;
    this.wheels=[[t,zf],[-t,zf],[t,zr],[-t,zr]].map(([x,z],i)=>({local:new V(x,0,z),front:i<2,comp:0,contact:false,slip:0,spin:0,hit:new V(),sliding:false}));
    this.steer=0;this.gear=1;this.rpm=900;this.hint=-1;this.impact=0;this.airTime=0;this.reverse=false;
    this.reset(T.LENGTH-12);
  }
  reset(s){
    const c=T.pointAt(s);
    this.p.set(c.x,0.62,c.z);this.v.set(0,0,0);this.w.set(0,0,0);
    this.q.setFromAxisAngle(new V(0,1,0),Math.atan2(c.tx,c.tz));
    this.hint=c.i;this.steer=0;this.reverse=false;this.airTime=0;
    for(const w of this.wheels){w.comp=0;w.spin=0;w.slip=0;w.sliding=false;w.water=false;}
  }
  axis(x,y,z){return new V(x,y,z).applyQuaternion(this.q);}
  get speed(){return this.v.dot(this.axis(0,0,1));}
  get upY(){return this.axis(0,1,0).y;}
  get grounded(){return this.wheels.filter(w=>w.contact).length;}
  // input: {throttle 0..1, brake 0..1, steer -1..1 (+ = izquierda), handbrake bool}
  step(inp,dt=DT){
    const m=SPEC.mass, up=this.axis(0,1,0), fwd=this.axis(0,0,1);
    const F=new V(0,-G*m,0), Tq=new V();
    const add=(f,at)=>{F.add(f);Tq.add(at.clone().sub(this.p).cross(f));};
    const vf=this.v.dot(fwd), speed=Math.abs(vf);
    // marcha atrás automática al mantener freno parado
    let thr=inp.throttle, brk=inp.brake;
    if(!this.reverse && brk>0.1 && thr<0.1 && vf<0.8) this.reverse=true;
    if(this.reverse && thr>0.1 && vf>-0.8) this.reverse=false;
    let drive=thr, braking=brk;
    if(this.reverse){drive=brk;braking=thr;}
    // dirección: menos ángulo a alta velocidad
    const maxSteer=0.56/(1+(speed/24)**2)+0.07;
    const target=clamp(inp.steer,-1,1)*maxSteer;
    this.steer+=clamp(target-this.steer,-2.2*dt,2.2*dt);
    // ayuda de contravolante al derrapar
    const vl=this.v.dot(this.axis(1,0,0));
    let assist=0;
    if(speed>6 && !inp.handbrake) assist=clamp(Math.atan2(vl,Math.abs(vf))*0.55,-0.3,0.3);
    let driveForce=0;
    if(drive>0){
      if(this.reverse) driveForce=-drive*(vf>-10?6000:0);
      else driveForce=drive*Math.min(13500,330000/Math.max(speed,8))*(speed<72?1:0);
    }
    const inv=this.q.clone().invert();
    for(const w of this.wheels){
      const mount=w.local.clone().applyQuaternion(this.q).add(this.p);
      const gh=T.heightAt(mount.x,mount.z,this.hint);
      const reach=SPEC.rest+SPEC.wheelR;
      const dist=up.y>0.3?(mount.y-gh)/up.y:1e9;
      if(dist>reach){w.contact=false;w.water=false;w.comp=0;w.slip=0;w.sliding=false;w.spin+=vf/SPEC.wheelR*dt;continue;}
      w.contact=true;
      const comp=Math.min(reach-dist,SPEC.rest+0.1);
      const hit=mount.clone().addScaledVector(up,-dist);w.hit.copy(hit);
      const vel=this.w.clone().cross(mount.clone().sub(this.p)).add(this.v);
      const cv=-vel.y;
      let N=SPEC.k*comp+SPEC.damp*cv;
      // tope de suspensión
      if(comp>SPEC.rest*0.85) N+=(comp-SPEC.rest*0.85)*120000;
      N=clamp(N,0,m*G*2.2);
      w.comp=comp;
      add(new V(0,N,0),mount);
      // neumático: fuerzas en el plano del suelo, aplicadas algo por debajo del c.d.m.
      const ang=w.front?this.steer+assist:0;
      const wf=this.axis(Math.sin(ang),0,Math.cos(ang));wf.y=0;wf.normalize();
      const ws=new V(wf.z,0,-wf.x); // izquierda de la rueda
      const cp=hit.clone().addScaledVector(up,0.30);
      const cvel=this.w.clone().cross(cp.clone().sub(this.p)).add(this.v);
      const vx=cvel.dot(wf), vy=cvel.dot(ws);
      const hb=inp.handbrake&&!w.front;
      let mu=w.front?1.5:1.75;
      if(hb) mu=0.75;
      const q=T.project(hit.x,hit.z,this.hint);
      if(Math.abs(q.lat)>T.HALF+1) mu*=0.72; // escapatoria con menos agarre
      mu*=T.track.grip;
      w.water=T.inWater(hit.x,hit.z);
      if(w.water){mu*=0.7;F.addScaledVector(this.v,-m*0.03);} // el agua frena y resbala
      let Fy=-vy*m*0.25*(w.front?9:10);
      let Fx=0;
      if(!w.front) Fx+=driveForce*0.5;
      if(braking>0) Fx+=-Math.sign(vx)*Math.min(Math.abs(vx)*m*4,braking*(w.front?5200:3400));
      if(hb) Fx+=-Math.sign(vx)*Math.min(Math.abs(vx)*m,3200);
      Fx+=-vx*8;
      const max=mu*Math.max(N,0);
      // prioridad lateral suave: la tracción no quita todo el agarre trasero
      Fx=clamp(Fx,-max*0.92,max*0.92);
      const latMax=Math.sqrt(Math.max(max*max-(Fx*0.75)**2,(max*0.4)**2));
      w.sliding=Math.abs(Fy)>latMax*1.02&&Math.abs(vy)>2.2;
      Fy=clamp(Fy,-latMax,latMax);
      w.slip=Math.abs(vy);
      add(wf.clone().multiplyScalar(Fx).addScaledVector(ws,Fy),cp);
      w.spin+=(hb?0:vx/SPEC.wheelR)*dt;
    }
    // aerodinámica
    F.addScaledVector(this.v,-0.55*this.v.length());
    F.addScaledVector(up,-1.2*speed*speed*(this.grounded?1:0));
    // inercia (caja) en ejes locales
    const I=new V(2300,2700,850);
    const tl=Tq.applyQuaternion(inv), wl=this.w.clone().applyQuaternion(inv);
    wl.x+=tl.x/I.x*dt;wl.y+=tl.y/I.y*dt;wl.z+=tl.z/I.z*dt;
    const gr=this.grounded;
    if(gr>=2){
      wl.y*=1-dt*(inp.handbrake?0.3:1.4);
      wl.z*=1-dt*3;wl.x*=1-dt*2;
      // control de estabilidad: limita el giro para que el derrape sea recuperable
      const lim=inp.handbrake?2.3:1.7; if(Math.abs(wl.y)>lim) wl.y-=(wl.y-Math.sign(wl.y)*lim)*dt*8;
    } else { wl.multiplyScalar(1-dt*0.3); }
    this.w.copy(wl.applyQuaternion(this.q));
    this.v.addScaledVector(F,dt/m);
    this.collide(dt);
    this.p.addScaledVector(this.v,dt);
    const wn=this.w.length();
    if(wn>1e-6) this.q.premultiply(new Q().setFromAxisAngle(this.w.clone().divideScalar(wn),wn*dt)).normalize();
    this.airTime=gr===0?this.airTime+dt:0;
    this.hint=T.project(this.p.x,this.p.z,this.hint).i;
    // marchas y rpm (solo sonido y HUD)
    const gs=[0,14,25,36,47,59,80];
    if(this.reverse) this.gear=-1; else { if(this.gear<1)this.gear=1; if(speed>gs[this.gear]&&this.gear<6)this.gear++; else if(this.gear>1&&speed<gs[this.gear-1]*0.85)this.gear--; }
    const top=this.reverse?12:gs[this.gear];
    const goal=1200+6600*clamp(speed/top,0,1)+(gr===0&&drive>0?1500:0);
    this.rpm+=(goal-this.rpm)*Math.min(1,dt*10);
  }
  // esquinas de la carrocería contra suelo y muros
  collide(dt){
    this.impact=0;
    const inv=this.q.clone().invert();
    const resolve=(r,n,depth,fric)=>{
      const vel=this.w.clone().cross(r).add(this.v), vn=vel.dot(n);
      this.p.addScaledVector(n,depth*0.35);
      if(vn>=0) return;
      const Ii=v=>{const l=v.clone().applyQuaternion(inv);l.x/=2300;l.y/=2700;l.z/=850;return l.applyQuaternion(this.q);};
      const k=1/SPEC.mass+Ii(r.clone().cross(n)).cross(r).dot(n);
      const j=-(1.15)*vn/k;
      const tang=vel.addScaledVector(n,-vn), tl=tang.length();
      const J=n.clone().multiplyScalar(j);
      if(tl>0.01) J.addScaledVector(tang.divideScalar(tl),-Math.min(fric*j,tl/k));
      this.v.addScaledVector(J,1/SPEC.mass);
      this.w.add(Ii(r.clone().cross(J)));
      this.impact=Math.max(this.impact,-vn);
    };
    for(const x of [-0.85,0.85]) for(const y of [-0.18,0.72]) for(const z of [-2.2,0,2.2]){
      const r=this.axis(x,y,y>0?z*0.45:z), c=r.clone().add(this.p);
      const gh=T.heightAt(c.x,c.z,this.hint);
      if(c.y<gh+0.02) resolve(r,new V(0,1,0),gh+0.02-c.y,0.35);
      const q=T.project(c.x,c.z,this.hint), over=Math.abs(q.lat)-T.WALL;
      if(over>0){const s=Math.sign(q.lat),t=T.pts[q.i];resolve(r,new V(-t.nx*s,0,-t.nz*s),over,0.15);}
    }
    // red de seguridad: nunca atravesar muros ni suelo
    const q=T.project(this.p.x,this.p.z,this.hint), t=T.pts[q.i];
    if(Math.abs(q.lat)>T.WALL-0.5){const s=Math.sign(q.lat),d=Math.abs(q.lat)-(T.WALL-0.5);this.p.x-=t.nx*s*d;this.p.z-=t.nz*s*d;
      const o=(this.v.x*t.nx+this.v.z*t.nz)*s;if(o>0){this.v.x-=t.nx*s*o;this.v.z-=t.nz*s*o;}}
    if(this.p.y<0.2){this.p.y=0.2;if(this.v.y<0)this.v.y=0;}
  }
}
