// Misiones que dan dinero. Cada vez que se completa una, sube de nivel (meta y premio mayores).
// El dinero y el avance se guardan en este dispositivo por cuenta y se copian a la cuenta online (Supabase) para usarlos en otros dispositivos.
export const MISIONES=[
  {id:'metros',titulo:'Recorre pista',meta:3000,premio:200,unidad:'m'},
  {id:'derrape',titulo:'Suma puntos derrapando',meta:1500,premio:300,unidad:'pts'},
  {id:'saltos',titulo:'Salta en la rampa (Ciudad)',meta:3,premio:150,unidad:'saltos'},
  {id:'vueltas',titulo:'Completa vueltas válidas',meta:2,premio:250,unidad:'vueltas'},
  {id:'carreras',titulo:'Termina carreras (contrarreloj de 3 vueltas o historia)',meta:1,premio:600,unidad:'carreras'},
  {id:'velocidad',titulo:'Alcanza 140 km/h',meta:140,premio:200,unidad:'km/h',unica:true,pico:true},
];
const normal=v=>({dinero:+v?.dinero||0,av:v?.av||{},nivel:v?.nivel||{},compras:v?.compras||[],equipo:v?.equipo||{},historia:+v?.historia||0});
// une dos avances distintos de la misma cuenta (dos dispositivos jugados por separado): se queda con lo mejor de cada uno
function fusionar(a,b){
  const mx=(x,y)=>{const o={...x};for(const k in y)o[k]=Math.max(o[k]||0,y[k]);return o;},eq={...b.equipo};
  for(const c in a.equipo)eq[c]={...eq[c],...a.equipo[c]};
  return {dinero:Math.max(a.dinero,b.dinero),av:mx(a.av,b.av),nivel:mx(a.nivel,b.nivel),compras:[...new Set([...a.compras,...b.compras])],equipo:eq,historia:Math.max(a.historia,b.historia)};
}
export function makeMisiones(usuario,alCumplir){
  const clave=()=>'r34.misiones:'+(usuario()||'');
  // rev: versión local (sube con cada cambio); base: última versión del servidor con la que se sincronizó
  let quien=null,d,rev=0,base=0,ultimo='',api=null,puede=()=>true,alCambiar=()=>{},temp=null,ocupado=false,fallos=0;
  function datos(){
    if(quien!==clave()){quien=clave();let v;try{v=JSON.parse(localStorage.getItem(quien));}catch{}
      d=normal(v);rev=v?+v.rev||1:0;base=v?+v.base||0:0;ultimo=JSON.stringify(d);}
    return d;
  }
  const escribir=()=>{try{localStorage.setItem(quien,JSON.stringify({...d,rev,base}));}catch{}};
  const guardar=()=>{if(!d)return;const s=JSON.stringify(d);if(s!==ultimo){ultimo=s;rev++;escribir();subirLuego();}};
  // ---- sincronización con la cuenta (si no hay conexión, sigue todo en este dispositivo y se reintenta luego) ----
  const subirLuego=()=>{if(!api||!usuario())return;clearTimeout(temp);temp=setTimeout(()=>sincronizar(),3000);};
  async function sincronizar(){
    if(!api||!usuario()||ocupado)return;ocupado=true;let fallo=false;
    try{
      datos();const yo=quien;
      for(let vez=0;vez<2;vez++){
        const r=await api.cargar();if(yo!==clave())return;
        if(r.rev<base)base=0; // el servidor perdió los datos: se vuelven a subir
        const nuevo=r.rev>base&&r.datos,cambie=rev>base;
        if(!nuevo&&!cambie){base=Math.max(base,r.rev);escribir();return;}
        if(nuevo&&!cambie){if(!puede())return;d=normal(r.datos);rev=base=r.rev;ultimo=JSON.stringify(d);escribir();alCambiar();return;}
        if(nuevo){if(!puede())return;d=fusionar(d,normal(r.datos));rev=Math.max(rev,r.rev)+1;ultimo=JSON.stringify(d);escribir();alCambiar();}
        const enviado=rev,g=await api.guardar(d,enviado);if(yo!==clave())return;
        if(!g.conflicto){base=enviado;escribir();return;}
      }
    }catch{fallo=true;}
    finally{ocupado=false;
      // sin conexión o servidor lento: se reintenta con espera creciente (5, 15 y 30 s); si no, en el próximo cambio o al volver a la app
      fallos=fallo?fallos+1:0;if(fallo&&fallos<=3){clearTimeout(temp);temp=setTimeout(sincronizar,[5000,15000,30000][fallos-1]);}
      else if(quien===clave()&&rev>base)subirLuego();}
  }
  const info=m=>{const n=datos().nivel[m.id]||0,hecha=!!m.unica&&n>0;
    return {...m,nivel:n+1,hecha,meta:m.unica?m.meta:m.meta*(n+1),premio:m.premio*(n+1),av:hecha?m.meta:Math.floor(datos().av[m.id]||0)};};
  function sumar(id,v){
    const m=MISIONES.find(x=>x.id===id),i=info(m);if(i.hecha||!(v>0))return;
    d.av[id]=m.pico?Math.max(d.av[id]||0,v):(d.av[id]||0)+v;
    if(d.av[id]<i.meta)return;
    d.dinero+=i.premio;d.nivel[id]=(d.nivel[id]||0)+1;d.av[id]=0;guardar();alCumplir(i);
  }
  // compras de la tienda: se pagan con el dinero de las misiones
  const tiene=k=>datos().compras.includes(k);
  function comprar(k,precio){if(tiene(k))return true;if(!usuario()||datos().dinero<precio)return false;d.dinero-=precio;d.compras.push(k);guardar();return true;}
  const equipo=coche=>datos().equipo[coche]||{};
  function equipar(coche,cat,id){datos();d.equipo[coche]={...equipo(coche),[cat]:id};guardar();}
  // modo historia: n es el índice de la carrera ganada; solo paga y desbloquea si era la siguiente pendiente
  function completarHistoria(n,premio){datos();if(n>=d.historia){d.dinero+=premio;d.historia=n+1;guardar();}}
  return {sumar,guardar,sincronizar,conectar:o=>{api=o.api;puede=o.puede||puede;alCambiar=o.alCambiar||alCambiar;},tiene,comprar,equipo,equipar,completarHistoria,lista:()=>MISIONES.map(info),
    get dinero(){return datos().dinero;},get historia(){return datos().historia;}};
}
