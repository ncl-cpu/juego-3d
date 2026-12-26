export function makeAudio(){
  let ac,eng,eng2,lp,eg,sg,wg,master,on=true,lastGear=1,cut=0;
  function init(){
    if(ac){ac.resume();return;}
    try{ac=new (window.AudioContext||window.webkitAudioContext)();}catch{return;}
    master=ac.createGain();master.gain.value=on?.6:0;master.connect(ac.destination);
    eg=ac.createGain();eg.gain.value=0;lp=ac.createBiquadFilter();lp.type='lowpass';lp.frequency.value=800;lp.connect(eg).connect(master);
    eng=ac.createOscillator();eng.type='sawtooth';eng2=ac.createOscillator();eng2.type='square';
    const h=ac.createGain();h.gain.value=.4;eng.connect(lp);eng2.connect(h).connect(lp);eng.start();eng2.start();
    const buf=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate),d=buf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
    const src=()=>{const s=ac.createBufferSource();s.buffer=buf;s.loop=true;s.start();return s;};
    const bp=ac.createBiquadFilter();bp.type='bandpass';bp.frequency.value=1100;bp.Q.value=6;sg=ac.createGain();sg.gain.value=0;src().connect(bp).connect(sg).connect(master);
    const wl=ac.createBiquadFilter();wl.type='lowpass';wl.frequency.value=500;wg=ac.createGain();wg.gain.value=0;src().connect(wl).connect(wg).connect(master);
  }
  const set=(p,v,t=.04)=>p.setTargetAtTime(v,ac.currentTime,t);
  return {
    init,
    get enabled(){return on;},
    toggle(){on=!on;if(ac)master.gain.value=on?.6:0;return on;},
    update(rpm,load,slide,speed,braking,gear){if(!ac)return;
      if(gear!==lastGear){lastGear=gear;cut=8;} if(cut>0){cut--;load=0;}
      const f=rpm/60*3; // 6 cilindros: 3 explosiones por vuelta
      set(eng.frequency,f);set(eng2.frequency,f/2);set(lp.frequency,500+rpm*.25+load*900);set(eg.gain,.09+load*.11);
      set(sg.gain,Math.min(.25,slide*.03)+(braking&&speed>8?.05:0));set(wg.gain,Math.min(.35,speed*.004));},
    hit(v){if(!ac||v<2)return;const o=ac.createOscillator(),g=ac.createGain();o.frequency.setValueAtTime(110,ac.currentTime);o.frequency.exponentialRampToValueAtTime(30,ac.currentTime+.25);
      g.gain.setValueAtTime(Math.min(.8,v*.07),ac.currentTime);g.gain.exponentialRampToValueAtTime(.001,ac.currentTime+.3);o.connect(g).connect(master);o.start();o.stop(ac.currentTime+.3);},
    beep(f=880){if(!ac)return;const o=ac.createOscillator(),g=ac.createGain();o.frequency.value=f;g.gain.setValueAtTime(.2,ac.currentTime);g.gain.exponentialRampToValueAtTime(.001,ac.currentTime+.18);o.connect(g).connect(master);o.start();o.stop(ac.currentTime+.2);},
    splash(){if(!ac)return;const s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain(),n=ac.sampleRate*.4,b=ac.createBuffer(1,n,ac.sampleRate),d=b.getChannelData(0);
      for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*(1-i/n);s.buffer=b;f.type='lowpass';f.frequency.value=1800;g.gain.value=.35;s.connect(f).connect(g).connect(master);s.start();},
    suspend(){ac&&ac.suspend();},resume(){ac&&ac.resume();}
  };
}
