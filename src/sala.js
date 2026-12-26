// Salas privadas por código sobre Supabase Realtime (solo "broadcast": no usa tablas).
// El plan gratis permite ~100 mensajes por segundo y cada envío cuenta 1 + los que lo reciben,
// por eso cuantos más pilotos hay, menos veces por segundo manda cada uno.
const URL_WS='wss://dhgudtfgunmmaqzcljyc.supabase.co/realtime/v1/websocket?vsn=1.0.0&apikey=';
const KEY='sb_publishable_tQw4yBGWJJgiVXm2U_l0Qw_EWN2Qzh5';
const LETRAS='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const MAX=5;
export const codigoNuevo=()=>Array.from({length:5},()=>LETRAS[Math.floor(Math.random()*LETRAS.length)]).join('');
export const ritmo=n=>Math.max(3,Math.min(10,Math.floor(80/(n*n||1))));
// yo(): datos que se anuncian; on(tipo,datos): avisos para el juego
export function abrirSala({codigo,host,yo,on}){
  const id=Math.random().toString(36).slice(2,10),topic='realtime:cubadrift-'+codigo,otros=new Map();
  let ws,ref=0,dentro=false,cerrada=false,hb,latido,limite;
  const raw=(t,event,payload)=>{if(ws.readyState===1)ws.send(JSON.stringify({topic:t,event,payload,ref:String(++ref),join_ref:'1'}));};
  const enviar=(event,payload={})=>{if(dentro||event==='hola')raw(topic,'broadcast',{type:'broadcast',event,payload:{...payload,id}});};
  const anuncio=()=>enviar('hola',{...yo(),host});
  function cerrar(motivo){
    if(cerrada)return;cerrada=true;clearInterval(hb);clearInterval(latido);clearTimeout(limite);
    if(dentro)enviar('adios');try{ws.close();}catch{}
    if(motivo)on('fuera',motivo);
  }
  function entrar(){dentro=true;anuncio();latido=setInterval(()=>{anuncio();
    for(const [k,p] of otros)if(Date.now()-p.visto>8000){otros.delete(k);on('lista');if(p.host&&!host)cerrar('El que creó la sala se fue');}},1500);on('lista');}
  function recibe(event,d){
    if(typeof d?.id!=='string'||d.id===id)return;
    if(event==='hola'){
      const nuevo=!otros.has(d.id);
      otros.set(d.id,{id:d.id,n:String(d.n??'Piloto').slice(0,16),c:d.c==='supra'?'supra':'r34',host:!!d.host,pista:String(d.pista??''),corriendo:!!d.corriendo,desde:otros.get(d.id)?.desde??Date.now(),visto:Date.now()});
      if(nuevo&&dentro)anuncio();
      if(dentro)on('lista');
    } else if(!dentro)return;
    else if(event==='adios'){const p=otros.get(d.id);otros.delete(d.id);if(p?.host&&!host)return cerrar('El que creó la sala se fue');on('lista');}
    else if(event==='lleno'&&d.para===id)cerrar('La sala está llena (máximo '+MAX+')');
    else if(otros.has(d.id)){otros.get(d.id).visto=Date.now();on(event,d);}
    // el anfitrión es quien cuida el cupo
    if(host&&event==='hola'&&otros.size>MAX-1){otros.delete(d.id);enviar('lleno',{para:d.id});on('lista');}
  }
  try{ws=new WebSocket(URL_WS+KEY);}catch{setTimeout(()=>on('fuera','Sin conexión con el servidor'));return {cerrar(){},enviar(){},otros,id,host,codigo};}
  limite=setTimeout(()=>{if(!dentro)cerrar('Sin conexión con el servidor');},9000);
  ws.onopen=()=>{raw(topic,'phx_join',{config:{broadcast:{ack:false,self:false},presence:{enabled:false},private:false}});
    hb=setInterval(()=>raw('phoenix','heartbeat',{}),20000);};
  ws.onmessage=e=>{let m;try{m=JSON.parse(e.data);}catch{return;}
    if(m.topic!==topic)return;
    if(m.event==='phx_reply'&&m.ref==='1'){
      if(m.payload?.status!=='ok')return cerrar('El servidor rechazó la sala');
      clearTimeout(limite);
      if(host)entrar();
      // el invitado se anuncia y espera a que conteste el anfitrión
      else{enviar('hola',{...yo(),host});limite=setTimeout(()=>{if(![...otros.values()].some(p=>p.host))cerrar('No existe una sala con ese código');else if(otros.size>MAX-1)cerrar('La sala está llena (máximo '+MAX+')');else entrar();},2500);}
    } else if(m.event==='broadcast')recibe(m.payload?.event,m.payload?.payload);
    else if(m.event==='phx_error'||m.event==='phx_close')cerrar('Se perdió la conexión');};
  ws.onclose=ws.onerror=()=>cerrar('Se perdió la conexión');
  return {cerrar:()=>cerrar(),enviar,anuncio,otros,id,host,codigo};
}
