// Prueba de extremo a extremo en Chrome sin GPU (SwiftShader).
import {createRequire} from 'module';const require=createRequire(import.meta.url);
const {chromium,devices}=require('/opt/npm-tools/node_modules/playwright');
const out=process.env.OUT||'capturas';
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox']});
const errors=[];
async function open(o){const c=await b.newContext(o),p=await c.newPage();p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!m.text().includes('Failed to load'))errors.push(m.text());});
  await p.addInitScript(()=>localStorage.setItem('r34.sesion','{"nombre":"prueba","token":"t"}'));
  // se sirve por http: con file:// Chrome sin ventana pierde localStorage al recargar
  await p.route('**/rest/v1/rpc/*',r=>r.fulfill({status:500,headers:{'access-control-allow-origin':'*'},body:''}));
  await p.route('http://localhost/juego',r=>r.fulfill({path:process.cwd()+'/dist/index.html',contentType:'text/html'}));
  await p.goto('http://localhost/juego');await p.waitForFunction(()=>window.__juego);await p.evaluate(()=>document.getElementById('empezar').click());return p;}
const p=await open({viewport:{width:1280,height:720}});
const wait=ms=>p.waitForTimeout(ms), info=()=>p.evaluate(()=>__juego.info), J=f=>p.evaluate(f), shot=n=>p.screenshot({path:`${out}/${n}.png`});
const ok=(n,v,x='')=>console.log(v?'OK  ':'FALLA',n,x);
await wait(1500);await shot('01-menu');
await p.click('#ir-correr');await p.click('#libre');await p.keyboard.down('KeyW');await wait(5000);ok('acelera',await J(()=>__juego.car.speed>4),await J(()=>__juego.car.speed*3.6));await shot('02-atras');
await p.keyboard.down('KeyA');await p.keyboard.down('Space');await wait(2500);await shot('03-derrape');await p.keyboard.up('Space');await p.keyboard.up('KeyA');await p.keyboard.up('KeyW');
await p.keyboard.press('Escape');const a=await J(()=>__juego.car.p.toArray());await wait(1500);const a2=await J(()=>__juego.car.p.toArray());ok('pausa detiene',JSON.stringify(a)===JSON.stringify(a2));await shot('04-pausa');
await p.click('#seguir');ok('reanuda',(await info()).state==='play');
await J(()=>__juego.car.q.set(0,0,1,0));await J(()=>__juego.resetCar());await wait(800);ok('reinicia tras volcar',await J(()=>__juego.car.upY>.9));
await p.keyboard.press('KeyC');await wait(700);ok('cambia cámara',(await info()).camMode===1);await shot('05-capo');await p.keyboard.press('KeyC');await wait(700);await shot('06-cine');await p.keyboard.press('KeyC');
await J(()=>{const g=__juego;g.car.reset(52);const c=g.T.pointAt(52);g.car.p.x+=c.nx*4.5;g.car.p.z+=c.nz*4.5;g.car.v.set(c.tx*28,0,c.tz*28);});
await J(()=>new Promise(r=>{const f=()=>__juego.car.airTime>.15?r():requestAnimationFrame(f);f();setTimeout(r,8000);}));await J(()=>__juego.pause());await J(()=>document.getElementById('pausa').hidden=true);await wait(600);await shot('07-salto');await J(()=>__juego.resume());
for(const q of ['baja','media','alta','ultra']){await J(`__juego.setQuality('${q}')`);await wait(1500);
  ok('calidad '+q,true,JSON.stringify(await J(()=>({px:__juego.renderer.getPixelRatio(),sombras:__juego.renderer.shadowMap.enabled,calls:__juego.renderer.info.render.calls,tri:__juego.renderer.info.render.triangles}))));await shot('08-calidad-'+q);}
await J(()=>__juego.setQuality('alta'));
// coche de cerca
await J(()=>__juego.toMenu());await J(()=>document.getElementById('menu').hidden=true);
for(let i=0;i<4;i++){await wait(i?5600:800);await shot('09-coche-'+i);}
await J(()=>document.getElementById('menu').hidden=false);
// contrarreloj completa con un piloto automático que pulsa las teclas
await J(()=>__juego.setQuality('baja'));await p.click('#ir-correr');await p.click('#contrarreloj');
await J(()=>{const g=__juego,{car:c,T,keys:k}=g;window.__auto=setInterval(()=>{const q=T.project(c.p.x,c.p.z,c.hint),v=Math.max(c.speed,0),a=T.pointAt(q.s+8+v*.6),f=c.axis(0,0,1),l=c.axis(1,0,0),dx=a.x-c.p.x,dz=a.z-c.p.z,ang=Math.atan2(dx*l.x+dz*l.z,dx*f.x+dz*f.z);
  let vm=26;for(let d=10;d<70;d+=10){const u=T.pointAt(q.s+d),w=T.pointAt(q.s+d+10),cu=Math.acos(Math.min(1,u.tx*w.tx+u.tz*w.tz))/10;vm=Math.min(vm,Math.sqrt(8/Math.max(cu,1e-4)+10*(d-10)));}
  k.KeyA=ang>.06;k.KeyD=ang<-.06;k.KeyW=v<vm;k.KeyS=v>vm+3;},16);});
await wait(12000);await shot('10-crono');
await p.waitForFunction(()=>__juego.info.state==='done',null,{timeout:420000,polling:1000}).catch(()=>{});
const f=await info();ok('contrarreloj completa',f.state==='done',JSON.stringify(f.lapTimes)+' fps='+f.fps.toFixed(1));await shot('11-resultados');
await J(()=>clearInterval(window.__auto));const rec=await J(()=>localStorage.getItem('r34.mejorVuelta'));await p.reload();await p.waitForFunction(()=>window.__juego);await p.click('#empezar');
ok('récord persiste',!!rec&&await J(()=>localStorage.getItem('r34.mejorVuelta'))===rec,rec);
await p.click('#ir-correr');await p.click('#libre');await p.click('#bpausa');await p.click('#salir');ok('vuelve al menú',(await info()).state==='menu');
// mando simulado
await J(()=>{const bt=Array.from({length:17},()=>({value:0}));bt[7].value=1;navigator.getGamepads=()=>[{connected:true,buttons:bt,axes:[0,0]}];__juego.start('libre');});await wait(3000);ok('mando acelera',await J(()=>__juego.car.speed>2));
// mando: pausa y navegación del menú de pausa
const press=async i=>{await J(`window.__bt[${i}].value=1`);await wait(500);await J(`window.__bt[${i}].value=0`);await wait(500);};
await J(()=>{window.__bt=Array.from({length:17},()=>({value:0}));navigator.getGamepads=()=>[{connected:true,buttons:window.__bt,axes:[0,0]}];__juego.start('libre');});await wait(800);
await press(9);ok('mando pausa',(await info()).state==='pause');await press(13);await press(0);ok('mando reanuda',(await info()).state==='play');
await press(9);for(let i=0;i<4;i++)await press(13);await press(0);ok('mando vuelve al menú',(await info()).state==='menu');
// celular
const m=await open({...devices['iPhone 13 landscape']});await m.screenshot({path:`${out}/12-movil-menu.png`});await m.tap('#ir-correr');await m.tap('#libre');
const cdp=await m.context().newCDPSession(m);const box=await m.locator('[data-k=gas]').boundingBox();
await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:box.x+box.width/2,y:box.y+box.height/2}]});await m.waitForTimeout(4000);
ok('táctil acelera',await m.evaluate(()=>__juego.car.speed>2));await m.screenshot({path:`${out}/13-movil-juego.png`});await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
const v=await open({...devices['iPhone 13']});await v.screenshot({path:`${out}/14-movil-vertical.png`});
console.log('errores de consola:',errors.length?errors:'ninguno');await b.close();
