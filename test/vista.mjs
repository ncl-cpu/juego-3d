// Capturas de las 4 pistas (y de la lluvia) para comparar el aspecto: node test/vista.mjs <prefijo> [calidad]
// Guarda en /tmp/vis/<prefijo>-<pista>.png (ejecutar desde la raíz; necesita dist/index.html).
import {createRequire} from 'module';const require=createRequire(import.meta.url);
const {chromium}=require('/opt/npm-tools/node_modules/playwright');
const pre=process.argv[2]||'vista',cal=process.argv[3]||'alta';
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox']});
const c=await b.newContext({viewport:{width:1280,height:720}}),p=await c.newPage();p.setDefaultTimeout(120000);
const err=[];p.on('pageerror',e=>err.push(e.message));
await p.addInitScript(()=>localStorage.setItem('r34.sesion','{"nombre":"prueba","token":"t"}'));
await p.route('**/rest/v1/rpc/*',r=>r.abort());
await p.goto('file://'+process.cwd()+'/dist/index.html');await p.waitForFunction(()=>window.__juego);
await p.evaluate(c=>__juego.setQuality(c),cal);
await p.click('#empezar');await p.waitForTimeout(800);
await p.screenshot({path:`/tmp/vis/${pre}-menu.png`});
for(const id of ['ciudad','bosque','lago','nieve']){
  await p.evaluate(id=>__juego.elegirPista(id),id);await p.waitForTimeout(600);
  await p.evaluate(()=>__juego.start('libre'));
  await p.evaluate(()=>{const k=__juego.keys;k.KeyW=true;});
  await p.evaluate(()=>__juego.avanzar(9,()=>{const g=__juego,{car:c,T,keys:k}=g,q=T.project(c.p.x,c.p.z,c.hint),v=Math.max(c.speed,0),a=T.pointAt(q.s+8+v*.6),f=c.axis(0,0,1),l=c.axis(1,0,0),dx=a.x-c.p.x,dz=a.z-c.p.z,ang=Math.atan2(dx*l.x+dz*l.z,dx*f.x+dz*f.z);k.KeyA=ang>.06;k.KeyD=ang<-.06;k.KeyW=v<20;}));
  await p.waitForTimeout(1800);
  await p.screenshot({path:`/tmp/vis/${pre}-${id}.png`});
  await p.evaluate(()=>{__juego.keys.KeyW=false;__juego.toMenu();});await p.waitForTimeout(300);
}
console.log('errores:',err.length?err:'ninguno');await b.close();
