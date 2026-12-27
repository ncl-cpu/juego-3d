// Prueba de modos con reloj y tabla de tiempos (ejecutar desde la raíz).
import {createRequire} from 'module';const require=createRequire(import.meta.url);
const {chromium,devices}=require('/opt/npm-tools/node_modules/playwright');
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox']});
const err=[],ok=(n,v,x='')=>console.log(v?'OK  ':'FALLA',n,x);
const piloto=()=>{window.__pilot=()=>{const g=__juego,{car:c,T,keys:k}=g,q=T.project(c.p.x,c.p.z,c.hint),v=Math.max(c.speed,0),a=T.pointAt(q.s+8+v*.6),f=c.axis(0,0,1),l=c.axis(1,0,0),dx=a.x-c.p.x,dz=a.z-c.p.z,ang=Math.atan2(dx*l.x+dz*l.z,dx*f.x+dz*f.z);
  let vm=26;for(let d=10;d<70;d+=10){const u=T.pointAt(q.s+d),w=T.pointAt(q.s+d+10),cu=Math.acos(Math.min(1,u.tx*w.tx+u.tz*w.tz))/10;vm=Math.min(vm,Math.sqrt(8/Math.max(cu,1e-4)+10*(d-10)));}
  k.KeyA=ang>.06;k.KeyD=ang<-.06;k.KeyW=v<vm;k.KeyS=v>vm+3;};};
for(const [n,o] of [['chico',devices['iPhone SE landscape']],['pc',{viewport:{width:1280,height:720}}]]){
  const c=await b.newContext(o),p=await c.newPage();p.on('pageerror',e=>err.push(e.message));p.on('console',m=>m.type()==='error'&&err.push(m.text()));
  const hit=s=>o.hasTouch?p.tap(s):p.click(s), J=f=>p.evaluate(f), info=()=>J(()=>__juego.info), txt=s=>p.textContent(s);
  const tabla=()=>J(()=>JSON.parse(localStorage.getItem('r34.tiempos')||'{"una":[],"tres":[]}'));
  const correr=()=>J(()=>__juego.avanzar(400,window.__pilot));
  await p.addInitScript(()=>localStorage.setItem('r34.sesion','{"nombre":"prueba","token":"t"}'));await p.route('**/rest/v1/rpc/*',r=>r.abort());await p.goto('file://'+process.cwd()+'/dist/index.html');await p.waitForFunction(()=>window.__juego);await p.click('#empezar');await p.waitForTimeout(1200);
  ok(n+' menú cabe',await J(()=>{const m=document.getElementById('menu');return m.scrollHeight<=m.clientHeight;}));
  ok(n+' v10.1 visible',await p.isVisible('#version')&&await txt('#version')==='v10.1');
  await p.screenshot({path:`/tmp/v-${n}-menu.png`});
  await hit('#ver-tiempos');ok(n+' tiempos vacío',await p.isVisible('#tiempos')&&(await txt('#top-lista')).includes('Sin tiempos'));await hit('#cerrar-tiempos');ok(n+' vuelve',await p.isVisible('#menu'));
  await hit('#ir-correr');await hit('#una-vuelta');await J(piloto);ok(n+' modo una vuelta',(await info()).mode==='vuelta');
  await correr();let f=await info();ok(n+' termina en 1 vuelta',f.state==='done'&&f.lapTimes.length===1,JSON.stringify(f.lapTimes));
  ok(n+' guarda el tiempo',(await tabla()).una.length===1);await p.screenshot({path:`/tmp/v-${n}-resultado.png`});
  if(n==='pc'){
    await hit('#repetir');ok('repetir mantiene 1 vuelta',(await info()).mode==='vuelta'&&(await info()).state==='play');
    await hit('#bpausa');await hit('#reiniciar');ok('empezar de nuevo mantiene modo',(await info()).mode==='vuelta'&&(await info()).time<1);
    await correr();let t=await tabla();ok('dos tiempos ordenados',t.una.length===2&&t.una[0].t<=t.una[1].t);
    await hit('#salir2');await hit('#ir-correr');await hit('#una-vuelta');await J(()=>{const g=__juego;g.avanzar(3.5);const q=g.T.pointAt(30);g.car.reset(30);g.car.p.x+=q.nx*12.5;g.car.p.z+=q.nz*12.5;g.avanzar(.2);g.car.reset(32);});
    await correr();ok('vuelta no válida no se guarda',(await info()).state==='done'&&(await tabla()).una.length===2&&(await txt('#tabla')).includes('No se guarda'));
    await hit('#salir2');await hit('#ir-correr');await hit('#contrarreloj');await correr();f=await info();ok('3 vueltas completa',f.state==='done'&&f.lapTimes.length===3,f.lapTimes.map(l=>l.t.toFixed(1)).join(' '));
    ok('guarda total de 3',(await tabla()).tres.length===1);
    await hit('#salir2');await p.reload();await p.waitForFunction(()=>window.__juego);await p.click('#empezar');await p.waitForTimeout(800);
    await hit('#ver-tiempos');const n1=await p.locator('#top-lista li').count();await hit('#top-tres');await p.waitForTimeout(400);ok('tiempos persisten',n1===2&&(await p.locator('#top-lista li').count())===1);
    await p.screenshot({path:`/tmp/v-pc-tiempos.png`});await p.keyboard.press('Escape');ok('Esc cierra tiempos',await p.isVisible('#menu'));
    await hit('#ir-correr');await hit('#libre');ok('libre sigue sin reloj',(await info()).mode==='libre'&&!(await p.isVisible('#crono')));
  }
  await c.close();}
console.log('errores:',err.length?err:'ninguno');await b.close();
