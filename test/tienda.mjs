// Garaje y tienda: comprar, probar, equipar y conservar. Capturas de cada carro.
import {createRequire} from 'module';const require=createRequire(import.meta.url);
const {chromium}=require('/opt/npm-tools/node_modules/playwright');
const out=process.env.OUT||'capturas';
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox']});
const errors=[];const ok=(n,v,x='')=>console.log(v?'OK  ':'FALLA',n,x);
const p=await(await b.newContext({viewport:{width:844,height:390}})).newPage();
p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!m.text().includes('Failed to load'))errors.push(m.text());});
await p.route('**/rest/v1/rpc/*',r=>r.abort());
await p.route('http://localhost/juego',r=>r.fulfill({path:process.cwd()+'/dist/index.html',contentType:'text/html'}));
await p.addInitScript(()=>{localStorage.setItem('r34.sesion','{"nombre":"prueba","token":"t"}');if(!localStorage.getItem('r34.misiones:prueba'))localStorage.setItem('r34.misiones:prueba','{"dinero":30000}');});
await p.goto('http://localhost/juego');await p.waitForFunction(()=>window.__juego,null,{timeout:60000});
const wait=ms=>p.waitForTimeout(ms),shot=n=>p.screenshot({path:`${out}/${n}.png`}),txt=s=>p.textContent(s),dinero=()=>p.evaluate(()=>__juego.misiones.dinero);
await p.click('#empezar');await wait(2500);await shot('menu');
await p.click('#ir-garaje');ok('6 carros y 3 bloqueados',(await p.locator('#carros [data-coche]').count())===6&&(await p.locator('#carros .bloqueado').count())===3);
for(const id of ['almendron','guajiro','rayo','alfa']){
  await p.click(`[data-coche=${id}]`);const antes=await dinero();ok(id+' se prueba sin cobrar',await p.isVisible('#comprar-carro'));
  await p.click('#comprar-carro');ok(id+' comprado',(await dinero())<antes&&(await txt(`[data-coche=${id}] small`))==='Seleccionado');await wait(1800);await shot('carro-'+id);
}
ok('saldo tras 4 carros',(await dinero())===6000,await dinero());
await p.click('#volver-garaje');await p.click('#ir-tienda');await p.click('#cat-pintura');ok('pintura no aplica al Alfa',(await txt('#compra-aviso')).includes('Solo para'));
await p.click('#volver-tienda');await p.click('#ir-garaje');await p.click('[data-coche=rayo]');await p.click('#volver-garaje');await p.click('#ir-tienda');
for(const [cat,item] of [['neon','verde'],['pintura','morado'],['llantas','cromo'],['aleron','doble'],['humo','rojo']]){
  await p.click('#cat-'+cat);await p.click(`[data-item=${item}]`);await p.click('#comprar');ok(cat+' '+item,(await txt(`[data-item=${item}] small`))==='Puesto');}
ok('saldo tras mejoras',(await dinero())===1700,await dinero());await wait(2000);await shot('tienda-rayo');
await p.click('#cat-neon');await p.click('[data-item=arco]');await p.click('#comprar');ok('sin dinero no compra',(await txt('#compra-aviso')).includes('faltan')&&(await dinero())===1700);
for(const al of ['gt','cola','sin']){await p.click('#cat-aleron');await p.click(`[data-item=${al}]`);await wait(900);await shot('aleron-'+al);}
await p.click('#volver-tienda');await p.click('#ir-garaje');
for(const id of ['r34','supra','almendron','guajiro']){await p.click(`[data-coche=${id}]`);await wait(1800);await shot('carro-'+id);}
await p.click('#volver-garaje');await p.reload();await p.waitForFunction(()=>window.__juego,null,{timeout:60000});await p.click('#empezar');await p.click('#ir-garaje');
ok('se conserva tras recargar',(await txt('[data-coche=guajiro] small'))==='Seleccionado'&&(await dinero())===1700);
await p.click('#volver-garaje');await p.click('#ir-correr');await p.click('#libre');await p.keyboard.down('KeyW');await wait(3000);await shot('conduciendo');
console.log('errores:',errors.join(' | ')||'ninguno');await b.close();
