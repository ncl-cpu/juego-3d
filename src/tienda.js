// Catálogo. Todos los carros corren igual: lo que se compra es solo estética.
// Precios pensados con las misiones: el nivel 1 completo da $1700 y cada nivel paga más.
export const CARROS=[
  {id:'r34',nombre:'Skyline R34',precio:0,propio:true},
  {id:'supra',nombre:'Supra MK4',precio:0},
  {id:'almendron',nombre:'Almendrón 57',precio:2500,propio:true},
  {id:'guajiro',nombre:'Guajiro 4x4',precio:4500,propio:true},
  {id:'rayo',nombre:'Rayo',precio:7000,propio:true},
  {id:'alfa',nombre:'Alfa 155 V6',precio:10000},
];
const op=(id,nombre,precio,color)=>({id,nombre,precio,color});
// propio: solo para los carros creados en CubaDrift. El primero de cada lista es el gratis.
export const MEJORAS={
  neon:{nombre:'Neón',items:[op('no','Sin neón',0,null),op('azul','Azul',800,0x1e7bff),op('rojo','Rojo',800,0xff1e3c),op('verde','Verde',800,0x22ff6a),op('morado','Morado',1000,0xa23bff),op('arco','Arcoíris',2500,'arco')]},
  humo:{nombre:'Humo',items:[op('blanco','Blanco',0,0xdddddd),op('rojo','Rojo',600,0xff3b4e),op('azul','Azul',600,0x3b8bff),op('rosa','Rosa',600,0xff6ad5),op('negro','Negro',900,0x222222)]},
  pintura:{nombre:'Pintura',propio:true,items:[op('fabrica','De fábrica',0),op('rojo','Rojo',400,0xc8102e),op('negro','Negro',400,0x101114),op('blanco','Blanco',400,0xeef0f4),op('verde','Verde',400,0x12a150),op('morado','Morado',600,0x6a2bd9),op('rosa','Rosa',600,0xff4fa3),op('oro','Oro',1500,0xd9a520)]},
  llantas:{nombre:'Llantas',propio:true,items:[op('fabrica','Doradas',0,0xd6a22a),op('cromo','Cromadas',500,0xdfe4ec),op('negro','Negras',500,0x17181c),op('rojo','Rojas',700,0xd1101c),op('azul','Azules',700,0x1e6bff)]},
  aleron:{nombre:'Alerón',propio:true,items:[op('fabrica','De fábrica',0),op('sin','Sin alerón',300),op('cola','Cola de pato',600),op('gt','GT alto',1200),op('doble','Doble',1800)]},
};
