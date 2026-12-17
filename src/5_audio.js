// ======================= ЗВУК (синтез, без файлов) =======================
let AC=null,MASTER=null,MUSG=null,NOISE=null;
function audioInit(){if(AC){if(AC.state==='suspended')AC.resume().catch(()=>{});return}
  try{AC=new (window.AudioContext||window.webkitAudioContext)();MASTER=AC.createGain();MASTER.gain.value=.6;MASTER.connect(AC.destination);MUSG=AC.createGain();MUSG.gain.value=.25;MUSG.connect(MASTER);
    const len=AC.sampleRate*1.5,buf=AC.createBuffer(1,len,AC.sampleRate),d=buf.getChannelData(0);for(let i=0;i<len;i++)d[i]=Math.random()*2-1;NOISE=buf;startMusic()}catch(e){logErr('audio '+e.message)}}
function vol(v,dist){return v*Math.max(0,1-(dist||0)/60)}
function noiseHit(dur,f,q,v,type,when,dest){if(!AC||!SET.sound||v<.005)return;const t=AC.currentTime+(when||0),s=AC.createBufferSource();s.buffer=NOISE;const fl=AC.createBiquadFilter();fl.type=type||'bandpass';fl.frequency.value=f;fl.Q.value=q||1;
  const g=AC.createGain();g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0001,t+dur);s.connect(fl);fl.connect(g);g.connect(dest||MASTER);s.start(t,Math.random()*.5);s.stop(t+dur+.05)}
function osc(f,dur,type,v,when,f2,dest){if(!AC||!SET.sound||v<.005)return;const t=AC.currentTime+(when||0),o=AC.createOscillator(),g=AC.createGain();o.type=type||'sine';o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+dur);
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.008);g.gain.exponentialRampToValueAtTime(.0001,t+dur);o.connect(g);g.connect(dest||MASTER);o.start(t);o.stop(t+dur+.05)}
const SND={
 shot(w){const c=w.cat;if(w.p==='laser'){osc(1400,.12,'square',.08,0,300);return}if(w.p==='plasma'){osc(600,.3,'sawtooth',.12,0,90);osc(1200,.15,'sine',.08,0,200);return}
   if(w.p==='elec'){noiseHit(.18,3000,2,.2,'highpass');osc(180,.15,'square',.08,0,60);return}if(w.p==='fire'){noiseHit(.12,600,.7,.12,'lowpass');return}if(w.p==='rocket'){noiseHit(.6,400,.6,.35,'lowpass');osc(90,.4,'sawtooth',.12,0,40);return}
   const big=c==='sniper'?1:c==='shotgun'?.85:c==='mg'?.6:c==='rifle'?.5:.4;noiseHit(.08+big*.25,c==='sniper'?900:1500,.8,.25+big*.25,'bandpass');noiseHit(.15+big*.2,200,.7,.3*big,'lowpass');osc(120,.08+big*.1,'sine',.25*big,0,50)},
 melee(){noiseHit(.15,2500,1.5,.15,'highpass')},
 reload(){osc(900,.03,'square',.06,0);osc(600,.03,'square',.06,.25);osc(1100,.04,'square',.07,.5)},
 empty(){osc(1500,.03,'square',.05)},
 hit(){osc(220,.05,'square',.06,0,110)},head(){osc(880,.06,'square',.07,0,440)},
 coin(){osc(1320,.08,'sine',.1);osc(1760,.12,'sine',.1,.06)},
 boom(d){noiseHit(1.2,300,.5,vol(.7,d),'lowpass');osc(60,.8,'sine',vol(.5,d),0,25)},
 hurt(){osc(160,.2,'sawtooth',.15,0,70)},
 groan(d){if(!AC||!SET.sound)return;const v=vol(.12,d);if(v<.01)return;const t=AC.currentTime,o=AC.createOscillator(),g=AC.createGain(),lf=AC.createOscillator(),lg=AC.createGain(),fl=AC.createBiquadFilter();
   o.type='sawtooth';o.frequency.value=70+Math.random()*50;lf.frequency.value=5+Math.random()*4;lg.gain.value=8;lf.connect(lg);lg.connect(o.frequency);fl.type='lowpass';fl.frequency.value=600;
   g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.15);g.gain.exponentialRampToValueAtTime(.0001,t+1.1);o.connect(fl);fl.connect(g);g.connect(MASTER);o.start(t);lf.start(t);o.stop(t+1.2);lf.stop(t+1.2)},
 step(){noiseHit(.06,500,1,.035,'lowpass')},jump(){noiseHit(.08,400,1,.05,'lowpass')},
 thunder(){noiseHit(2.5,120,.4,.6,'lowpass');noiseHit(.5,800,.5,.25,'lowpass',.1)},
 level(){[523,659,784,1047].forEach((f,i)=>osc(f,.2,'square',.07,i*.09))},
 buy(){osc(880,.07,'square',.06);osc(1320,.12,'square',.06,.07)},
 chest(){osc(300,.08,'square',.06);osc(450,.1,'square',.06,.08);osc(700,.15,'square',.06,.16)},
 boss(){osc(80,1.5,'sawtooth',.2,0,40);noiseHit(1.2,200,.5,.3,'lowpass')},
 engine(){osc(70,.12,'sawtooth',.03)},
 mission(){[659,784,988,1319].forEach((f,i)=>osc(f,.18,'triangle',.09,i*.1))},
};
// фоновая музыка: тревожный эмбиент
let musT=0;function startMusic(){clearInterval(musT);let step=0;const ch=[[45,52,57],[43,50,55],[41,48,53],[40,47,52]];
  musT=setInterval(()=>{if(!AC||!SET.music||!SET.sound||document.hidden||GAME.state!=='play'||usingMyMusic())return;const c=ch[(step>>3)%4];const f=n=>440*Math.pow(2,(n-69)/12);
    if(step%8===0)for(const n of c)osc(f(n),4,'triangle',.05,0,0,MUSG);if(step%2===0)osc(f(c[step%3]+24),.4,'sine',.025,0,0,MUSG);step++},500)}
