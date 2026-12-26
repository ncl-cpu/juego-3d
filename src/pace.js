// Notas de copiloto: detecta las curvas de la pista y las clasifica de 1 (horquilla) a 6 (suave).
import * as T from './track.js';
export function makeNotes(){
  const p=T.pts,N=p.length,ang=i=>Math.atan2(p[i].tx,p[i].tz),wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
  const len=i=>(p[(i+1)%N].s-p[i].s+T.LENGTH)%T.LENGTH;
  const k=p.map((_,i)=>wrap(ang((i+3)%N)-ang((i-3+N)%N))/(((p[(i+3)%N].s-p[(i-3+N)%N].s)+T.LENGTH)%T.LENGTH));
  let from=0;for(let i=1;i<N;i++)if(Math.abs(k[i])<Math.abs(k[from]))from=i;
  const segs=[];let cur=null;
  for(let n=0;n<N;n++){const i=(from+n)%N,sg=Math.abs(k[i])>1/120?Math.sign(k[i]):0;
    if(cur&&sg!==cur.sg){segs.push(cur);cur=null;}
    if(sg){cur??={sg,s:p[i].s,end:p[i].s,turn:0,max:0};cur.end=p[i].s;cur.turn+=wrap(ang((i+1)%N)-ang(i));cur.max=Math.max(cur.max,Math.abs(k[i]));}
  }
  if(cur)segs.push(cur);
  return segs.filter(c=>Math.abs(c.turn)>.3).map(c=>{const r=1/c.max,deg=Math.abs(c.turn)*180/Math.PI;
    let sev=r<18?1:r<28?2:r<40?3:r<55?4:r<80?5:6;if(deg>135&&r<30)sev=1;
    return {s:c.s,end:c.end,dir:c.sg>0?'izq':'der',sev,len:(c.end-c.s+T.LENGTH)%T.LENGTH};}).sort((a,b)=>a.s-b.s);
}
// curva actual (o la que viene) y la siguiente, vistas desde la distancia s de la pista
export function upcoming(notes,s){
  if(!notes.length)return [];
  const L=T.LENGTH,list=notes.map(n=>{const inside=(s-n.s+L)%L<n.len*.6;return {n,d:inside?0:(n.s-s+L)%L};}).sort((a,b)=>a.d-b.d);
  return list.slice(0,2);
}
// señal amarilla de carretera con la flecha de la curva
export function sign(n){
  let path,head;
  if(n.sev===1){path='M62 76V44a12 12 0 00-24 0v16';head='M26 56h24L38 72z';}
  else{const a=[0,0,115,90,68,48,32][n.sev]*Math.PI/180,x=46+26*Math.sin(a),y=46-26*Math.cos(a);
    path=`M46 76V52Q46 46 ${(46+9*Math.sin(a)).toFixed(1)} ${(46-9*Math.cos(a)).toFixed(1)}L${x.toFixed(1)} ${y.toFixed(1)}`;
    const u=[Math.sin(a),-Math.cos(a)],v=[-u[1],u[0]],P=(f,g)=>`${(x+u[0]*f+v[0]*g).toFixed(1)} ${(y+u[1]*f+v[1]*g).toFixed(1)}`;
    head=`M${P(14,0)}L${P(-2,11)}L${P(-2,-11)}z`;}
  const flip=n.sev===1?n.dir==='der':n.dir==='izq';
  return `<svg viewBox="0 0 100 100"><path d="M50 2L98 50L50 98L2 50z" fill="#ffd21e" stroke="#111" stroke-width="4" stroke-linejoin="round"/><g${flip?' transform="matrix(-1 0 0 1 100 0)"':''}><path d="${path}" fill="none" stroke="#111" stroke-width="9"/><path d="${head}" fill="#111"/></g></svg>`;
}
