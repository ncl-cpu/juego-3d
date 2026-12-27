// Misiones que dan dinero. Cada vez que se completa una, sube de nivel (meta y premio mayores).
// El dinero y el avance se guardan en este dispositivo, separados por cuenta.
export const MISIONES=[
  {id:'metros',titulo:'Recorre pista',meta:3000,premio:200,unidad:'m'},
  {id:'derrape',titulo:'Suma puntos derrapando',meta:1500,premio:300,unidad:'pts'},
  {id:'saltos',titulo:'Salta en la rampa (Ciudad)',meta:3,premio:150,unidad:'saltos'},
  {id:'vueltas',titulo:'Completa vueltas válidas',meta:2,premio:250,unidad:'vueltas'},
  {id:'carreras',titulo:'Termina carreras (contrarreloj de 3 vueltas o historia)',meta:1,premio:600,unidad:'carreras'},
  {id:'velocidad',titulo:'Alcanza 140 km/h',meta:140,premio:200,unidad:'km/h',unica:true,pico:true},
];
export function makeMisiones(usuario,alCumplir){
  const clave=()=>'r34.misiones:'+(usuario()||'');
  let quien=null,d;
  function datos(){
    if(quien!==clave()){quien=clave();let v;try{v=JSON.parse(localStorage.getItem(quien));}catch{}
      d={dinero:+v?.dinero||0,av:v?.av||{},nivel:v?.nivel||{},compras:v?.compras||[],equipo:v?.equipo||{},historia:+v?.historia||0};}
    return d;
  }
  const guardar=()=>{if(d)try{localStorage.setItem(quien,JSON.stringify(d));}catch{}};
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
  return {sumar,guardar,tiene,comprar,equipo,equipar,completarHistoria,lista:()=>MISIONES.map(info),
    get dinero(){return datos().dinero;},get historia(){return datos().historia;}};
}
