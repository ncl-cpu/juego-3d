// Sonido sintetizado: motor de 6 cilindros en línea (explosión a explosión), turbo, petardeo,
// ruedas según el suelo y viento. No usa archivos de audio.
const REG=[1400,2600,4400,7000];                 // rpm a las que se "graba" cada bucle
const CIL=[1,.55,.86,.45,.95,.68];                  // cada cilindro suena distinto: eso da el gruñido
export function makeAudio(ctx){
  let ac,master,on=true,lastGear=1,cut=0,last=0,boost=0,prevLoad=0,pops=0,popT=0,ruido,capas,filtro,motor;
  let turbo,silbo,rodar,grava,chirrido,agudo,viento;
  let semilla=7;const azar=()=>(semilla=(semilla*16807)%2147483647)/2147483647;
  // un bucle sin costuras de ciclos completos del motor
  function bucle(rpm,carga){
    const sr=ac.sampleRate,f=rpm/20,ciclos=Math.max(4,Math.round(f/6)),n=Math.round(ciclos*6/f*sr),b=ac.createBuffer(1,n,sr),d=b.getChannelData(0);
    const res=[[95,1.3,48],[175,1.2,60],[290,.25,95],[590,carga?.7:.28,130],[1250,carga?.45:.08,280]]; // resonancias del escape
    // la forma del pulso se calcula una vez; solo el soplido cambia en cada explosión
    const largo=Math.round(sr*.045),forma=new Float32Array(largo),env=new Float32Array(largo);
    for(let i=0;i<largo;i++){const t=i/sr;for(const [hz,a,caida] of res)forma[i]+=a*Math.sin(6.2832*hz*t)*Math.exp(-t*caida);
      env[i]=(carga?1:.4)*Math.exp(-t*(carga?260:420));}
    const k=carga?.3:.15,cola=Math.round(sr*.015);
    for(let p=0;p<ciclos*6;p++){
      const t0=Math.round((p+(azar()-.5)*(carga?.05:.14))*sr/f),amp=CIL[p%6]*(1+(azar()-.5)*(carga?.2:.55));
      let hiss=0;
      for(let i=0;i<largo;i++){let v=forma[i];if(i<cola){hiss+=((azar()*2-1)-hiss)*k;v+=hiss*env[i];}
        d[((t0+i)%n+n)%n]+=v*amp*Math.min(1,i/24);}
    }
    let media=0,max=0;for(let i=0;i<n;i++)media+=d[i]/n;
    for(let i=0;i<n;i++){d[i]-=media;max=Math.max(max,Math.abs(d[i]));}
    for(let i=0;i<n;i++)d[i]=Math.tanh(d[i]/max*(carga?2.8:1.6))*.8;
    return b;
  }
  const loop=(buf,rate=1)=>{const s=ac.createBufferSource();s.buffer=buf;s.loop=true;s.playbackRate.value=rate;s.start(0,azar()*buf.duration);return s;};
  const gain=(v,out)=>{const g=ac.createGain();g.gain.value=v;g.connect(out);return g;};
  const filt=(type,hz,q,out)=>{const f=ac.createBiquadFilter();f.type=type;f.frequency.value=hz;f.Q.value=q;f.connect(out);return f;};
  // ruido con filtro y volumen propios
  function capa(type,hz,q,buf=ruido){const g=gain(0,master),f=filt(type,hz,q,g);loop(buf).connect(f);return {g,f};}
  function init(){
    if(ac){ac.resume?.()?.catch?.(()=>{});return;}
    try{ac=ctx||new (window.AudioContext||window.webkitAudioContext)();}catch{return;}
    const comp=ac.createDynamicsCompressor();comp.threshold.value=-10;comp.ratio.value=6;comp.connect(ac.destination);
    master=gain(on?.7:0,comp);
    const sr=ac.sampleRate;
    ruido=ac.createBuffer(1,sr*2,sr);{const d=ruido.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=azar()*2-1;}
    const piedras=ac.createBuffer(1,sr*2,sr);{const d=piedras.getChannelData(0);let e=0;for(let i=0;i<d.length;i++){if(azar()<.0016)e=.4+azar()*.6;e*=.985;d[i]=(azar()*2-1)*e;}}
    motor=gain(0,master);filtro=filt('lowpass',1500,.8,motor);
    const cuerpo=filt('peaking',180,1,filtro);cuerpo.gain.value=4;
    capas=REG.map(r=>[0,1].map(carga=>{const g=gain(0,cuerpo),s=loop(bucle(r,carga));s.connect(g);return {g,s};}));
    turbo=ac.createOscillator();silbo=gain(0,master);turbo.connect(silbo);turbo.start();
    rodar=capa('lowpass',420,.5);grava=capa('bandpass',1700,.7,piedras);viento=capa('highpass',900,.3);
    chirrido=gain(0,master);const banda=filt('bandpass',1000,9,chirrido);agudo=loop(ruido);agudo.connect(banda);
    const tono=ac.createOscillator();tono.type='sawtooth';tono.frequency.value=870;const lfo=ac.createOscillator(),prof=ac.createGain();lfo.frequency.value=23;prof.gain.value=38;
    lfo.connect(prof).connect(tono.frequency);const tg=gain(.07,banda);tono.connect(tg);tono.start();lfo.start();
  }
  const set=(p,v,t=.03)=>p.setTargetAtTime(v,ac.currentTime,t);
  // golpe de ruido: petardeos, válvula de descarga y salpicones
  function soplo(hz,dur,vol,{type='bandpass',q=1,hasta=hz,cuando=0}={}){
    const t=ac.currentTime+cuando,s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();s.buffer=ruido;f.type=type;f.Q.value=q;
    f.frequency.setValueAtTime(hz,t);f.frequency.exponentialRampToValueAtTime(hasta,t+dur);g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);
    s.connect(f).connect(g).connect(master);s.start(t,azar());s.stop(t+dur);
  }
  return {
    init,
    get enabled(){return on;},
    toggle(){on=!on;if(ac)master.gain.value=on?.7:0;return on;},
    update({rpm,load,slide,speed,braking,gear,loose,ground}){if(!ac)return;
      const now=ac.currentTime,dt=Math.min(.1,Math.max(0,now-last));last=now;
      rpm=Math.max(900,Math.min(9200,rpm));
      // cambio de marcha: corta gas, descarga el turbo y suelta un petardo
      if(gear!==lastGear){if(gear>lastGear&&load>.4){cut=.11;soplo(190,.12,.5,{type:'lowpass',cuando:.05});if(boost>.45)soplo(3200,.22,.09*boost,{hasta:1100,q:2});}lastGear=gear;}
      const gas=load;if(cut>0){cut-=dt;load=0;}
      // al soltar el acelerador: válvula de descarga y petardeo
      if(prevLoad>.5&&gas<.2){if(boost>.35)for(let i=0;i<3;i++)soplo(2800-i*500,.11,.13*boost,{q:3,cuando:i*.07});if(rpm>4200)pops=3+Math.floor(azar()*4);}
      prevLoad=gas;
      if(pops>0&&gas<.2){popT-=dt;if(popT<=0){pops--;popT=.04+azar()*.13;soplo(600+azar()*1800,.05,.22+azar()*.2,{q:1.5});soplo(140,.09,.35,{type:'lowpass'});}}
      boost+=((load>.5&&rpm>2800?1:0)-boost)*Math.min(1,dt*(load>.5?1.6:5));
      // mezcla de los dos bucles más cercanos a las rpm
      let k=0;while(k<REG.length-2&&rpm>REG[k+1])k++;
      const x=Math.max(0,Math.min(1,Math.log(rpm/REG[k])/Math.log(REG[k+1]/REG[k])));
      capas.forEach((par,i)=>{const w=i===k?Math.cos(x*Math.PI/2):i===k+1?Math.sin(x*Math.PI/2):0;
        par.forEach(({g,s},c)=>{set(g.gain,w*(c?load:1-load*.85));set(s.playbackRate,rpm/REG[i],.025);});});
      const limite=rpm>7900&&load>.5&&Math.floor(now*16)%2?.55:1; // corte de inyección al tope
      set(motor.gain,(.3+load*.26+rpm/9000*.08)*limite*(cut>0?.45:1),.018);
      set(filtro.frequency,800+rpm*.3+load*2200);
      set(turbo.frequency,1700+boost*2300+rpm*.18,.12);set(silbo.gain,boost*boost*.018,.08);
      const v=Math.min(1,speed/55),suelo=ground?1:0;
      set(rodar.g.gain,suelo*v*(loose?.1:.16));
      set(grava.g.gain,suelo*loose*Math.min(.3,speed*.008+slide*.035));set(grava.f.frequency,1100+speed*22+slide*60);
      set(chirrido.gain,suelo&&!loose?Math.min(.5,Math.max(0,slide-3)*.09+(braking&&speed>14?.08:0)):0);
      set(viento.g.gain,v*v*.06);
    },
    hit(v){if(!ac||v<2)return;soplo(900,.22,Math.min(.6,v*.06),{type:'lowpass',hasta:90});},
    beep(f=880){if(!ac)return;const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime,d=f>1000?.5:.2;o.type='triangle';o.frequency.value=f;
      g.gain.setValueAtTime(.28,t);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g).connect(master);o.start();o.stop(t+d);},
    splash(){if(!ac)return;soplo(2600,.45,.35,{type:'lowpass',hasta:500});},
    suspend(){ac?.suspend?.()?.catch?.(()=>{});},resume(){ac?.resume?.()?.catch?.(()=>{});}
  };
}
