// Cuentas, top, pistas y zoom en Chrome sin GPU. La API se simula en memoria (la real se prueba con SQL).
import {createRequire} from 'module';const require=createRequire(import.meta.url);
const {chromium,devices}=require('/opt/npm-tools/node_modules/playwright');
const out=process.env.OUT||'capturas';
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox']});
const errors=[],top=[{nombre:'rival',ms:65000}];let caido=false;
const ok=(n,v,x='')=>console.log(v?'OK  ':'FALLA',n,x);
async function open(o){const c=await b.newContext(o),p=await c.newPage();p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!m.text().includes('Failed to load'))errors.push(m.text());});
  await p.route('**/rest/v1/rpc/*',async r=>{if(caido)return r.abort();const fn=r.request().url().split('/').pop(),d=r.request().postDataJSON();let res=null;
    if(fn==='registrar'||fn==='entrar')res=d.p_clave.length<6?{error:'La contraseña debe tener de 6 a 72 caracteres'}:{nombre:d.p_nombre,token:'t'};
    if(fn==='guardar_tiempo'){top.push({nombre:'maikkols',ms:d.p_ms});top.sort((a,b)=>a.ms-b.ms);res={puesto:top.findIndex(e=>e.nombre==='maikkols')+1,mejor:d.p_ms};}
    if(fn==='top_tiempos')res=top;
    await r.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify(res)});});
  await p.goto('file://'+process.cwd()+'/dist/index.html');await p.waitForFunction(()=>window.__juego);return p;}
const p=await open({viewport:{width:1280,height:720}});
const J=f=>p.evaluate(f),txt=s=>p.textContent(s),wait=ms=>p.waitForTimeout(ms),shot=n=>p.screenshot({path:`${out}/${n}.png`});
await wait(2000);await shot('portada');await p.click('#empezar');await wait(1500);
// sin cuenta no se corre
await p.click('#ir-correr');await p.click('#libre');ok('sin cuenta pide crear una',await p.isVisible('#cuenta')&&(await J(()=>__juego.state))==='menu');
await p.fill('#nombre','maikkols');await p.fill('#clave','123');await p.click('#registrar');await wait(500);ok('clave corta rechazada',(await txt('#cuenta-estado')).includes('contraseña'));
await p.locator('#clave').pressSequentially('45 c r');{const v=await p.inputValue('#clave');ok('escribir no activa atajos',v.length===9&&v.includes(' c r'),v);}
await p.fill('#clave','secreto1');await p.click('#registrar');await wait(1500);ok('al registrarse arranca la carrera',(await J(()=>__juego.state))==='play');
await J(()=>__juego.toMenu());await p.click('#ir-misiones');ok('misiones',(await p.locator('#lista-misiones li').count())===6);await shot('misiones');await p.click('#volver-misiones');
for(const id of ['ciudad','bosque','lago','nieve']){
  await p.click('#ir-correr');await p.click('#pista-'+id);await wait(2500);await shot('menu-'+id);
  await p.click('#libre');await J(()=>{const g=__juego,{car:c,T}=g;const q=T.PUDDLES[0],s=T.project(q.x,q.z).s-28;g.car.reset(s);const a=T.pointAt(s);c.v.set(a.tx*18,0,a.tz*18);});
  await p.keyboard.down('KeyW');await wait(2500);await shot('pista-'+id);await p.keyboard.up('KeyW');
  const r=await J(()=>{const g=__juego;return {calls:g.renderer.info.render.calls,tri:g.renderer.info.render.triangles,y:g.car.p.y,up:g.car.upY};});ok('pista '+id,r.up>.9,JSON.stringify(r));
  await J(()=>__juego.toMenu());
}
// contrarreloj de 1 vuelta con piloto automático
await J(()=>__juego.setQuality('baja'));await p.click('#ir-correr');await p.click('#una-vuelta');
await J(()=>{const g=__juego,{car:c,T,keys:k}=g;const auto=()=>{const q=T.project(c.p.x,c.p.z,c.hint),v=Math.max(c.speed,0),a=T.pointAt(q.s+8+v*.6),f=c.axis(0,0,1),l=c.axis(1,0,0),dx=a.x-c.p.x,dz=a.z-c.p.z,ang=Math.atan2(dx*l.x+dz*l.z,dx*f.x+dz*f.z);
  let vm=26;for(let d=10;d<70;d+=10){const u=T.pointAt(q.s+d),w=T.pointAt(q.s+d+10),cu=Math.acos(Math.min(1,u.tx*w.tx+u.tz*w.tz))/10;vm=Math.min(vm,Math.sqrt(8/Math.max(cu,1e-4)+10*(d-10)));}
  k.KeyA=ang>.06;k.KeyD=ang<-.06;k.KeyW=v<vm;k.KeyS=v>vm+3;};g.avanzar(200,auto);});
await wait(1500);ok('vuelta completa y subida',(await txt('#res-online')).includes('Puesto'),await txt('#tabla'));await shot('resultados');
await p.click('#salir2');await p.click('#ver-tiempos');await wait(600);ok('top online',(await p.locator('#top-lista li').count())===2&&(await p.locator('#top-lista li.yo').count())===1);await shot('top');
caido=true;await p.click('#top-una');await wait(600);ok('sin conexión muestra locales',(await txt('#top-estado')).includes('Sin conexión')&&(await p.locator('#top-lista li').count())===1);caido=false;
// celular
const m=await open({...devices['iPhone 13'],viewport:{width:844,height:390}});m.setDefaultTimeout(150000);
await m.waitForTimeout(1500);await m.screenshot({path:`${out}/m-portada.png`});await m.tap('#empezar');await m.waitForTimeout(1500);await m.screenshot({path:`${out}/m-menu.png`});
ok('menú cabe en celular',await m.evaluate(()=>{const e=document.getElementById('menu');return e.scrollHeight<=e.clientHeight+1;}),await m.evaluate(()=>document.getElementById('menu').scrollHeight));
await m.tap('#ir-config');await m.tap('#calidad');await m.tap('#calidad');await m.tap('#calidad');await m.tap('#calidad');ok('toques rápidos cuentan todos',(await m.textContent('#calidad')).includes('media'),await m.textContent('#calidad'));
await m.tap('#ver-cuenta');await m.screenshot({path:`${out}/m-cuenta.png`});await m.setViewportSize({width:390,height:844});ok('cuenta usable en vertical',!(await m.isVisible('#girar')));
await m.tap('#cerrar-cuenta');ok('juego pide horizontal',await m.isVisible('#girar'));await m.setViewportSize({width:844,height:390});
await m.tap('#volver-config');await m.evaluate(()=>localStorage.setItem('r34.sesion','{"nombre":"prueba","token":"t"}'));await m.reload();await m.waitForFunction(()=>window.__juego);await m.tap('#empezar');await m.tap('#ir-correr');await m.tap('#libre');await m.waitForTimeout(800);for(let i=0;i<6;i++)await m.tap('[data-k=gas]');await m.waitForTimeout(500);await m.screenshot({path:`${out}/m-juego.png`});
ok('sin zoom',await m.evaluate(()=>visualViewport.scale===1));
console.log('errores:',errors.length?errors:'ninguno');await b.close();
