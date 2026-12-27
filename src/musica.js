// Música del lobby: un tema original (son-house cubano a 100 BPM, 16 compases en La menor) sintetizado por código.
// Se "graba" una sola vez en un OfflineAudioContext y se repite en bucle; no usa archivos de audio ni música ajena.
// Capas: bombo, palmas, hi-hats, clave (son 3-2), congas, bajo tumbao, pad con ducking al bombo, montuno en piano eléctrico y melodía.
const BPM=100,P=60/BPM/4,BAR=P*16,BARS=16,SR=32000;
const mtof=m=>440*Math.pow(2,(m-69)/12);
// bajo (raíz) y voces del acorde, escritas para que cada acorde pase al siguiente casi por grados conjuntos
const AC={Am9:{b:45,v:[60,64,67,71]},Dm9:{b:50,v:[60,64,65,69]},E7b9:{b:52,v:[59,62,65,68]},Fmaj9:{b:53,v:[60,64,67,69]},E7:{b:52,v:[59,62,66,68]}};
const PROG=['Am9','Am9','Dm9','Dm9','E7b9','E7b9','Am9','E7b9','Fmaj9','Fmaj9','Dm9','E7','Am9','Am9','Dm9','E7b9'];
const MONTUNO=[[0,2],[3,1],[6,3],[8,2],[11,1],[14,2]];            // [paso de semicorchea, nota del acorde]
const CLAVE=[[0,6,12],[4,8]];                                      // son 3-2 repartido en dos compases
const CONGA=[[2,'g'],[4,'o'],[6,'s'],[10,'g'],[12,'o'],[14,'s']];
const KICK=[0,6,10],HAT=[1,.35,.6,.35,.85,.35,.6,.4,1,.35,.6,.35,.85,.4,.6,.45];
// melodía de la segunda mitad: [paso, nota MIDI, duración en pasos]
const MEL={8:[[0,76,4],[4,72,2],[8,69,6]],9:[[0,67,2],[4,69,2],[8,72,4],[12,69,4]],10:[[0,77,4],[6,76,2],[8,74,4],[12,69,4]],11:[[0,68,3],[4,71,2],[8,74,3],[12,71,3]],
  12:[[0,69,6],[8,72,2],[10,76,2],[12,74,4]],13:[[0,76,4],[4,72,2],[6,71,2],[8,69,6]],14:[[0,74,3],[4,77,2],[6,76,2],[8,74,2],[10,72,2],[12,69,4]],15:[[0,68,2],[2,71,2],[4,74,2],[8,77,2],[10,76,6]]};
export function makeMusica(){
  let ac,out,src,buf=null,pidiendo=false,rindiendo=false,on=true,fin=null;
  const VOL=.5;
  async function render(){
    const OC=window.OfflineAudioContext||window.webkitOfflineAudioContext,cola=2.5,oc=new OC(2,Math.ceil((BAR*BARS+cola)*SR),SR);
    let s=11;const az=()=>(s=(s*16807)%2147483647)/2147483647;
    const g=(v,to)=>{const n=oc.createGain();n.gain.value=v;if(to)n.connect(to);return n;};
    const filt=(type,hz,q,to)=>{const f=oc.createBiquadFilter();f.type=type;f.frequency.value=hz;f.Q.value=q;if(to)f.connect(to);return f;};
    const ruido=oc.createBuffer(1,SR,SR);{const d=ruido.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=az()*2-1;}
    // salida: compresor suave; reverb y eco (corchea con puntillo) compartidos
    const comp=oc.createDynamicsCompressor();comp.threshold.value=-16;comp.knee.value=12;comp.ratio.value=3;comp.attack.value=.005;comp.release.value=.15;comp.connect(oc.destination);
    const master=g(1,comp);
    const ir=oc.createBuffer(2,Math.round(SR*1.8),SR);for(let c=0;c<2;c++){const d=ir.getChannelData(c);for(let i=0;i<d.length;i++)d[i]=(az()*2-1)*Math.pow(1-i/d.length,3);}
    const conv=oc.createConvolver();conv.buffer=ir;const rev=g(1,conv);conv.connect(master);
    const eco=oc.createDelay(1);eco.delayTime.value=P*3;const fb=g(.36,filt('lowpass',2200,.5,eco));eco.connect(fb);const ecoIn=g(1,eco);eco.connect(master);
    const bus=(v,r=0,e=0)=>{const n=g(v,master);if(r)n.connect(g(r,rev));if(e)n.connect(g(e,ecoIn));return n;};
    const dru=bus(.9),per=bus(.5,.08),bajo=bus(.75),pad=bus(1,.3),teclas=bus(.55,.22,.2),lead=bus(.5,.3,.3);
    // un oscilador con envolvente: ataque a, caída exponencial hasta el final
    const osc=(type,f,t,dur,v,a,to,rel=.04)=>{const o=oc.createOscillator(),e=g(0,to);o.type=type;o.frequency.setValueAtTime(f,t);
      e.gain.setValueAtTime(0,t);e.gain.linearRampToValueAtTime(v,t+a);e.gain.exponentialRampToValueAtTime(.0001,t+dur+rel);o.connect(e);o.start(t);o.stop(t+dur+rel+.05);return o;};
    const soplo=(t,dur,v,type,hz,q,to)=>{const n=oc.createBufferSource();n.buffer=ruido;const e=g(0,to),f=filt(type,hz,q,e);e.gain.setValueAtTime(v,t);e.gain.exponentialRampToValueAtTime(.0001,t+dur);n.connect(f);n.start(t,az()*.5);n.stop(t+dur+.02);};
    const bombo=(t,v)=>{const o=oc.createOscillator(),e=g(0,dru);o.frequency.setValueAtTime(135,t);o.frequency.exponentialRampToValueAtTime(46,t+.13);
      e.gain.setValueAtTime(v,t);e.gain.exponentialRampToValueAtTime(.0001,t+.42);o.connect(e);o.start(t);o.stop(t+.45);soplo(t,.012,v*.5,'highpass',2500,.5,dru);};
    const palma=(t,v)=>{for(const d of [0,.011,.022])soplo(t+d,.03,v*.6,'bandpass',1500,.9,dru);soplo(t+.03,.16,v*.55,'bandpass',1300,.7,dru);osc('triangle',190,t,.07,v*.3,.002,dru);};
    const hat=(t,v,abierto)=>soplo(t,abierto?.2:.04,v*.22,'highpass',7500,.6,per);
    const clave=(t,v)=>{osc('sine',2450,t,.07,v*.5,.001,per);osc('sine',1850,t,.05,v*.3,.001,per);};
    const conga=(t,k)=>{if(k==='s'){soplo(t,.07,.3,'bandpass',1800,2,per);osc('sine',620,t,.05,.18,.002,per);}
      else{const v=k==='o'?.45:.16,o=osc('sine',330,t,.22,v,.002,per);o.frequency.exponentialRampToValueAtTime(270,t+.2);soplo(t,.02,v*.4,'bandpass',900,1,per);}};
    const bajoNota=(t,m,dur,v)=>{const f=mtof(m),l=filt('lowpass',900,2,bajo);l.frequency.setValueAtTime(900,t);l.frequency.exponentialRampToValueAtTime(260,t+Math.max(.1,dur*.8));
      osc('sawtooth',f,t,dur,v*.5,.005,l);osc('sine',f,t,dur,v,.005,bajo);};
    const padAcorde=(t,dur,notas)=>{for(const m of notas)for(const d of [-7,7]){const l=filt('lowpass',1100,.7,pad),o=osc('sawtooth',mtof(m),t,dur,.05,.5,l,.9);o.detune.value=d;}};
    const piano=(t,m,v)=>{const f=mtof(m);osc('sine',f,t,.9,v*.5,.004,teclas);osc('sine',f*2,t,.35,v*.22,.003,teclas);osc('sine',f*4,t,.08,v*.08,.002,teclas);};
    const melodia=(t,m,dur,v)=>{const f=mtof(m),l=filt('lowpass',2600,.7,lead);osc('triangle',f,t,dur,v*.5,.01,l,.1);osc('square',f,t,dur*.6,v*.1,.01,l,.05);};
    for(let b=0;b<BARS;b++){
      const t0=b*BAR,a=AC[PROG[b]],sig=AC[PROG[(b+1)%BARS]],p=n=>t0+n*P,fill=b===BARS-1,B=b>=8,sinBateria=b<2;
      // el pad se sostiene todo el acorde y se agacha con cada golpe de bombo
      if(b===0||PROG[b]!==PROG[b-1])padAcorde(t0,BAR*(PROG[b+1]===PROG[b]?2:1)+.3,a.v);
      for(const n of KICK){if(sinBateria)break;bombo(p(n),.95);pad.gain.setValueAtTime(.35,p(n));pad.gain.linearRampToValueAtTime(1,p(n)+.22);}
      if(!sinBateria){palma(p(4),.8);palma(p(12),.9);if(fill)for(const n of [13,14,15])palma(p(n),.5+(n-13)*.15);}
      for(let n=0;n<16;n++)if(!sinBateria||n%4===0)hat(p(n),HAT[n]*(sinBateria?.6:1),B&&n===10);
      for(const n of CLAVE[b%2])clave(p(n),.8);
      for(const [n,k] of CONGA)conga(p(n),k);
      if(!sinBateria){bajoNota(p(0),a.b,P*5,.8);bajoNota(p(6),a.b,P*2,.65);bajoNota(p(10),a.b+7,P*2,.6);bajoNota(p(14),sig.b,P*2,.7);}
      for(const [n,k] of MONTUNO)piano(p(n),a.v[k]+(n===6||n===11?0:0),n===3||n===6||n===11?.9:.65);
      if(B)for(const [n,m,d] of MEL[b])melodia(p(n),m,d*P,.7);
    }
    const r=await oc.startRendering(),L=Math.round(BAR*BARS*SR),fin=oc.createBuffer(2,L,SR);let pico=0;
    for(let c=0;c<2;c++){const d=r.getChannelData(c),o=fin.getChannelData(c);
      for(let i=0;i<L;i++){o[i]=d[i]+(i<d.length-L?d[L+i]:0);}   // la cola de la reverb vuelve al inicio: el bucle no se corta
      for(let i=0;i<L;i++)pico=Math.max(pico,Math.abs(o[i]));}
    const k=pico>0?.85/pico:1;for(let c=0;c<2;c++){const o=fin.getChannelData(c);for(let i=0;i<L;i++)o[i]*=k;}
    return fin;
  }
  function arrancar(){
    if(!ac||!buf||!pidiendo||src||!on)return;
    src=ac.createBufferSource();src.buffer=buf;src.loop=true;out=ac.createGain();out.gain.value=0;src.connect(out).connect(ac.destination);src.start();
    out.gain.setTargetAtTime(VOL,ac.currentTime,.7);
  }
  return {
    render,
    // se llama con un toque del jugador (los navegadores no dejan sonar antes)
    init(){
      if(ac){ac.resume?.()?.catch?.(()=>{});return;}
      try{ac=new (window.AudioContext||window.webkitAudioContext)();}catch{return;}
      if(!rindiendo){rindiendo=true;render().then(b=>{buf=b;arrancar();}).catch(()=>{rindiendo=false;});}
    },
    play(){pidiendo=true;if(ac){ac.resume?.()?.catch?.(()=>{});arrancar();}},
    stop(){pidiendo=false;if(!src)return;const s=src,o=out;src=null;o.gain.setTargetAtTime(0,ac.currentTime,.25);setTimeout(()=>{try{s.stop();s.disconnect();}catch{}},1400);},
    toggle(){on=!on;if(!on)this.stop();else arrancar();return on;},
    set enabled(v){on=!!v;},get enabled(){return on;},
    suspend(){ac?.suspend?.()?.catch?.(()=>{});},resume(){if(pidiendo)ac?.resume?.()?.catch?.(()=>{});},
    get listo(){return !!buf;},get sonando(){return !!src;}
  };
}
