// El progreso (dinero, compras, historia) viaja con la cuenta entre dos dispositivos.
// Dos contextos de Chrome hacen de "celulares" contra un servidor imitado (ejecutar desde la raíz).
import {createRequire} from 'module';const require=createRequire(import.meta.url);
const {chromium}=require('/opt/npm-tools/node_modules/playwright');
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox']});
const err=[],ok=(n,v,x='')=>console.log(v?'OK  ':'FALLA',n,x);
const srv={rev:0,datos:null,guardados:0};const red={A:true,B:true};
const CORS={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'POST,OPTIONS'};
async function telefono(id,token,local){
  const c=await b.newContext({viewport:{width:1000,height:600}}),p=await c.newPage();p.setDefaultTimeout(60000);
  p.on('pageerror',e=>err.push(id+': '+e.message));
  await p.addInitScript(([t,l])=>{localStorage.setItem('r34.sesion',JSON.stringify({nombre:'prueba',token:t}));if(l)localStorage.setItem('r34.misiones:prueba',JSON.stringify(l));},[token,local]);
  await p.route('**/rest/v1/rpc/*',async r=>{
    if(r.request().method()==='OPTIONS')return r.fulfill({status:204,headers:CORS});
    if(!red[id])return r.abort();
    const fn=r.request().url().split('/').pop(),q=JSON.parse(r.request().postData()||'{}');let res;if(process.env.DBG)console.log(id,fn,q.p_rev,JSON.stringify(q.p_datos));
    if(q.p_token!==token)res={error:'sesion'};
    else if(fn==='cargar_progreso')res={rev:srv.rev,datos:srv.datos};
    else if(fn==='guardar_progreso'){
      if(q.p_rev>=srv.rev){srv.rev=q.p_rev;srv.datos=q.p_datos;srv.guardados++;}
      res=srv.rev>q.p_rev?{conflicto:true,rev:srv.rev,datos:srv.datos}:{rev:srv.rev};
    }else res={error:'no imitado'};
    if(process.env.DBG)console.log(id,'->',JSON.stringify(res));
    await r.fulfill({status:200,headers:CORS,contentType:'application/json',body:JSON.stringify(res)}).catch(e=>console.log(id,'fulfill',e.message));
  });
  await p.goto('file://'+process.cwd()+'/dist/index.html');await p.waitForFunction(()=>window.__juego);
  return p;
}
const M=(p,f,...a)=>p.evaluate(([f,a])=>{const m=__juego.misiones;const v=m[f];return typeof v==='function'?v.apply(m,a):v;},[f,a]);
const esperar=async(f,ms=40000)=>{const t=Date.now();while(Date.now()-t<ms){if(await f())return true;await new Promise(r=>setTimeout(r,100));}return false;};

// A: jugó antes de que existiera la sincronización (sin rev) y tiene dinero y una compra
const A=await telefono('A','tA',{dinero:700,compras:['carro:x'],historia:1,nivel:{metros:1}});
ok('A sube su progreso antiguo al servidor',await esperar(()=>srv.datos?.dinero===700),JSON.stringify(srv.datos));
// B: teléfono nuevo con la misma cuenta, sin nada local
const B=await telefono('B','tB',null);
ok('B recibe el dinero de la cuenta',await esperar(async()=>await M(B,'dinero')===700),String(await M(B,'dinero')));
ok('B recibe compras e historia',await M(B,'tiene','carro:x')&&await M(B,'historia')===1);
await B.click('#empezar');
ok('el menú de B muestra el dinero',await esperar(async()=>(await B.textContent('#piloto')).includes('$700')),await B.textContent('#piloto'));
// B gana una carrera de historia -> sube solo; A lo recibe al sincronizar
await B.evaluate(()=>{__juego.misiones.completarHistoria(1,500);});
ok('lo de B llega al servidor',await esperar(()=>srv.datos?.dinero===1200&&srv.datos.historia===2),JSON.stringify(srv.datos));
await M(A,'sincronizar');
ok('A recibe $1200 y la carrera 2 desbloqueada',await esperar(async()=>await M(A,'dinero')===1200&&await M(A,'historia')===2),String(await M(A,'dinero')));
// los dos juegan sin conexión por separado y luego se unen
red.A=false;red.B=false;
await A.evaluate(()=>{__juego.misiones.completarHistoria(2,800);});            // A: 2000 y historia 3
await B.evaluate(()=>{__juego.misiones.comprar('carro:y',0);__juego.misiones.guardar();}); // B: compra nueva
await A.waitForTimeout(3500);
ok('sin conexión nada llega al servidor',srv.datos.dinero===1200,JSON.stringify(srv.datos));
red.A=true;red.B=true;
await M(A,'sincronizar');await M(B,'sincronizar');await M(A,'sincronizar');
ok('al volver la conexión se unen (A tiene lo de B)',await esperar(async()=>await M(A,'tiene','carro:y')),'');
ok('B tiene el dinero y la historia de A',await esperar(async()=>await M(B,'dinero')===2000&&await M(B,'historia')===3),String(await M(B,'dinero')));
ok('no se perdió ninguna compra',srv.datos.compras.includes('carro:x')&&srv.datos.compras.includes('carro:y'),JSON.stringify(srv.datos.compras));
// sin cambios no se vuelve a subir
const n=srv.guardados;await M(A,'sincronizar');await M(B,'sincronizar');await A.waitForTimeout(500);
ok('sin cambios no hay más subidas',srv.guardados===n,`${n} -> ${srv.guardados}`);
console.log('errores:',err.length?err:'ninguno');await b.close();
