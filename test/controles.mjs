// Controles táctiles con varios dedos a la vez (ejecutar desde la raíz).
import {createRequire} from 'module';const require=createRequire(import.meta.url);
const {chromium}=require('/opt/npm-tools/node_modules/playwright');
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox']});
const err=[],ok=(n,v,x='')=>console.log(v?'OK  ':'FALLA',n,x);
for(const [w,h] of [[568,320],[667,375],[844,390],[932,430]]){
  const c=await b.newContext({viewport:{width:w,height:h},hasTouch:true,isMobile:true}),p=await c.newPage();p.setDefaultTimeout(150000);p.on('pageerror',e=>err.push(e.message));
  await p.addInitScript(()=>localStorage.setItem('r34.sesion','{"nombre":"prueba","token":"t"}'));await p.route('**/rest/v1/rpc/*',r=>r.abort());await p.goto('file://'+process.cwd()+'/dist/index.html');await p.waitForFunction(()=>window.__juego);
  await p.tap('#empezar');await p.tap('#ir-correr');await p.tap('#libre');await p.waitForTimeout(500);
  // ningún botón se sale ni pisa a otro, al velocímetro o al minimapa
  const mal=await p.evaluate(()=>{const els=[...document.querySelectorAll('.tb'),document.getElementById('velbox'),document.getElementById('mapa')].map(e=>[e.dataset.k||e.id,e.getBoundingClientRect()]);
    const r=[];els.forEach(([n,a],i)=>{if(a.left<0||a.top<0||a.right>innerWidth||a.bottom>innerHeight)r.push('fuera '+n);
      els.slice(i+1).forEach(([m,z])=>{if(a.left<z.right&&z.left<a.right&&a.top<z.bottom&&z.top<a.bottom)r.push(n+'/'+m);});});return r;});
  ok(`${w}x${h} sin solapes`,!mal.length,mal.join(' '));
  const cdp=await c.newCDPSession(p),centro={};
  for(const k of ['izq','der','gas','freno','mano']){const r=await p.locator(`[data-k=${k}]`).boundingBox();centro[k]={x:r.x+r.width/2,y:r.y+r.height/2};}
  const toca=(type,dedos)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:dedos.map(([id,k])=>({id,...(typeof k==='string'?centro[k]:k)}))});
  const lee=async()=>{await p.waitForTimeout(250);return p.evaluate(()=>__juego.input());};
  let i;
  await toca('touchStart',[[0,'izq']]);await toca('touchStart',[[0,'izq'],[1,'gas']]);i=await lee();ok('girar y acelerar a la vez',i.steer===1&&i.throttle===1,JSON.stringify(i));
  await toca('touchMove',[[0,'der'],[1,'gas']]);i=await lee();ok('deslizar de izquierda a derecha',i.steer===-1&&i.throttle===1,JSON.stringify(i));
  await toca('touchMove',[[0,{x:w/2,y:h/2}],[1,'gas']]);i=await lee();ok('salirse un poco no suelta el giro',i.steer===-1,JSON.stringify(i));
  await toca('touchMove',[[0,'der'],[1,'freno']]);i=await lee();ok('deslizar de gas a freno',i.throttle===0&&i.brake===1,JSON.stringify(i));
  await toca('touchMove',[[0,'der'],[1,'mano']]);i=await lee();ok('deslizar al freno de mano',i.brake===0&&i.handbrake,JSON.stringify(i));
  await toca('touchMove',[[0,'der'],[1,'izq']]);i=await lee();ok('el dedo derecho no pasa al lado izquierdo',i.steer===-1&&i.handbrake,JSON.stringify(i));
  await toca('touchEnd',[]);i=await lee();ok('soltar lo apaga todo',!i.steer&&!i.throttle&&!i.brake&&!i.handbrake&&!(await p.locator('.tb.on').count()),JSON.stringify(i));
  if(w===667)await p.screenshot({path:'/tmp/ctl.png'});
  await c.close();}
console.log('errores:',err.length?err:'ninguno');await b.close();
