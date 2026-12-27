// Cuentas y top online (Supabase). La clave "publishable" es pública por diseño:
// las tablas están cerradas y solo se accede por las funciones de supabase/esquema.sql.
const URL_API='https://dhgudtfgunmmaqzcljyc.supabase.co/rest/v1/rpc/';
const KEY='sb_publishable_tQw4yBGWJJgiVXm2U_l0Qw_EWN2Qzh5';
const store={get(k){try{return localStorage.getItem(k);}catch{return null;}},set(k,v){try{v==null?localStorage.removeItem(k):localStorage.setItem(k,v);}catch{}}};
let session=null;try{session=JSON.parse(store.get('r34.sesion'));}catch{}
const save=s=>{session=s;store.set('r34.sesion',s?JSON.stringify(s):null);};
async function rpc(fn,body){
  const c=new AbortController(),t=setTimeout(()=>c.abort(),8000);
  try{
    const r=await fetch(URL_API+fn,{method:'POST',headers:{apikey:KEY,'content-type':'application/json'},body:JSON.stringify(body),signal:c.signal});
    if(!r.ok)throw new Error('HTTP '+r.status);
    const txt=await r.text();return txt?JSON.parse(txt):null;
  }catch{throw new Error('Sin conexión con el servidor');}
  finally{clearTimeout(t);}
}
async function acceso(fn,nombre,clave){
  const r=await rpc(fn,{p_nombre:nombre,p_clave:clave});
  if(r.error)throw new Error(r.error);
  save({nombre:r.nombre,token:r.token});
}
export const online={
  get user(){return session?.nombre||null;},
  register:(n,c)=>acceso('registrar',n,c),
  login:(n,c)=>acceso('entrar',n,c),
  async logout(){const s=session;save(null);if(s)await rpc('salir',{p_token:s.token}).catch(()=>{});},
  async submit(pista,modo,seconds){
    const r=await rpc('guardar_tiempo',{p_token:session.token,p_pista:pista,p_modo:modo,p_ms:Math.round(seconds*1000)});
    if(r.error==='sesion'){save(null);throw new Error('Tu sesión caducó: vuelve a entrar');}
    if(r.error)throw new Error(r.error);
    return {puesto:r.puesto,mejor:r.mejor/1000};
  },
  top:(pista,modo)=>rpc('top_tiempos',{p_pista:pista,p_modo:modo}),
  // progreso (dinero, misiones, compras, historia) guardado en la cuenta para usarlo en otros dispositivos
  progreso:{
    async cargar(){if(!session)throw new Error('sesion');const r=await rpc('cargar_progreso',{p_token:session.token});if(r.error)throw new Error(r.error);return r;},
    async guardar(datos,rev){if(!session)throw new Error('sesion');const r=await rpc('guardar_progreso',{p_token:session.token,p_datos:datos,p_rev:rev});if(r.error)throw new Error(r.error);return r;},
  },
};
