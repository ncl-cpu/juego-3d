// Salas privadas con dos pilotos. El servidor de Supabase Realtime se imita en la prueba.
import {createRequire} from 'module';const require=createRequire(import.meta.url);
const {chromium}=require('/opt/npm-tools/node_modules/playwright');
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox','--disable-background-timer-throttling','--disable-renderer-backgrounding']});
const err=[],ok=(n,v,x='')=>console.log(v?'OK  ':'FALLA',n,x),clientes=new Set();let mensajes=0;
async function abre(){
  const c=await b.newContext({viewport:{width:844,height:390}}),p=await c.newPage();p.setDefaultTimeout(150000);p.on('pageerror',e=>err.push(e.message));
  await p.route('**/rest/v1/rpc/*',r=>r.abort());
  await p.routeWebSocket(/supabase\.co\/realtime/,ws=>{const yo={ws,topic:''};clientes.add(yo);
    ws.onMessage(t=>{const m=JSON.parse(t);
      if(m.event==='phx_join'){yo.topic=m.topic;ws.send(JSON.stringify({topic:m.topic,event:'phx_reply',ref:m.ref,payload:{status:'ok',response:{}}}));}
      if(m.event==='broadcast'){mensajes++;for(const o of clientes)if(o!==yo&&o.topic===m.topic)o.ws.send(JSON.stringify({topic:m.topic,event:'broadcast',ref:null,payload:m.payload}));}});
    ws.onClose(()=>clientes.delete(yo));});
  await p.addInitScript(()=>localStorage.setItem('r34.calidad','baja'));
  await p.goto('file://'+process.cwd()+'/dist/index.html');await p.waitForFunction(()=>window.__juego);await p.click('#empezar');return p;}
const a=await abre(),z=await abre(),txt=(p,s)=>p.textContent(s);
console.log('menu',await a.evaluate(()=>{const e=document.getElementById('menu');return e.scrollHeight+'/'+e.clientHeight;}));
await a.click('#ir-online');await a.click('#sala-crear');await a.waitForFunction(()=>document.getElementById('sala-codigo').textContent.length===5);
const codigo=await txt(a,'#sala-codigo');ok('crea sala',/^[A-Z2-9]{5}$/.test(codigo),codigo);
await z.click('#ir-online');await z.fill('#sala-entrada','ZZZZZ');await z.click('#sala-unirse');await z.waitForFunction(()=>document.getElementById('online-estado').textContent.includes('No existe'));ok('código inexistente avisa',true);
await z.fill('#sala-entrada',codigo.toLowerCase());await z.click('#sala-unirse');
await a.waitForFunction(()=>document.querySelectorAll('#sala-lista li').length===2);await z.waitForFunction(()=>document.querySelectorAll('#sala-lista li').length===2);ok('se unen los dos',true);
ok('solo el creador empieza',!(await z.isVisible('#sala-empezar')));
await a.click('#sala-pistas [data-id=lago]');await z.waitForFunction(()=>document.querySelector('#sala-pistas [data-id=lago]').classList.contains('sel'));ok('el invitado ve el mapa elegido',true);
await a.screenshot({path:'/tmp/s1.png'});
await a.click('#sala-empezar');await z.waitForFunction(()=>__juego.info.mode==='sala'&&__juego.info.state==='play');ok('arrancan los dos',(await a.evaluate(()=>__juego.info.mode))==='sala');
ok('mismo mapa y sin pisarse',await a.evaluate(()=>__juego.T.track.id)==='lago'&&await z.evaluate(()=>__juego.T.track.id)==='lago');
await a.waitForFunction(()=>document.getElementById('puesto').textContent.includes('de 2'));await z.waitForFunction(()=>document.getElementById('puesto').textContent.includes('de 2'));ok('se ven entre sí',true,await txt(z,'#puesto'));
await z.waitForTimeout(2000);await z.screenshot({path:'/tmp/s2.png'});
await a.evaluate(()=>__juego.toMenu());await z.waitForFunction(()=>document.getElementById('online-estado').textContent.includes('se fue'));ok('si se va el creador, avisa',(await z.evaluate(()=>__juego.info.state))==='menu');
console.log('mensajes enviados',mensajes,'errores:',err.length?err:'ninguno');await b.close();
