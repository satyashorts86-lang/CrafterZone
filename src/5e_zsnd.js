// ======================= СВОИ ЗВУКИ ЗОМБИ И БОССОВ =======================
// Файлы выбирает сам игрок, хранятся только на его устройстве (IndexedDB), в игру не встраиваются.
const ZS_SLOTS=[['groan','Обычные зомби — стон, хрип'],['runner','Быстрые зомби, мутанты, пауки — визг'],['fire','Огненные зомби'],['scream','Крик, когда зомби заметил вас'],
  ['death','Смерть зомби'],['boss','Рёв боссов'],['crowd','Толпа зомби (фон, когда их много рядом)']];
const ZSND={db:null,list:{},buf:{},ready:false,crowd:null,last:{},decoding:{}};
function zsDB(){return new Promise((res,rej)=>{if(ZSND.db)return res(ZSND.db);const r=indexedDB.open('cz_zsnd',1);r.onupgradeneeded=()=>r.result.createObjectStore('s',{keyPath:'id'});r.onsuccess=()=>{ZSND.db=r.result;res(ZSND.db)};r.onerror=()=>rej(r.error)})}
async function zsLoad(){try{const db=await zsDB();const all=await new Promise((res,rej)=>{const q=db.transaction('s').objectStore('s').getAll();q.onsuccess=()=>res(q.result);q.onerror=()=>rej(q.error)});
  ZSND.list={};for(const r of all.sort((a,b)=>a.order-b.order))(ZSND.list[r.slot]||(ZSND.list[r.slot]=[])).push({id:r.id,name:r.name});ZSND.ready=true}catch(e){logErr('zsnd db '+e.message)}}
async function zsAdd(slot,files){const db=await zsDB();let n=0;for(const f of files){if(!/^audio\//.test(f.type)&&!/\.(mp3|m4a|aac|ogg|wav|flac)$/i.test(f.name))continue;
    const id='z'+Date.now()+'_'+Math.random().toString(36).slice(2,7),name=f.name.replace(/\.[a-z0-9]+$/i,'').replace(/_/g,' ');
    await new Promise((res,rej)=>{const tx=db.transaction('s','readwrite');tx.objectStore('s').put({id,slot,name,blob:f,order:Date.now()+n});tx.oncomplete=res;tx.onerror=()=>rej(tx.error)});n++}
  await zsLoad();return n}
async function zsDel(id){const db=await zsDB();await new Promise(res=>{const tx=db.transaction('s','readwrite');tx.objectStore('s').delete(id);tx.oncomplete=res;tx.onerror=res});delete ZSND.buf[id];if(ZSND.crowd&&ZSND.crowd.id===id)zsCrowdStop();await zsLoad()}
// декодируем лениво; длинные записи обрезаем до 40 с, чтобы не тратить память
async function zsBuf(id){if(ZSND.buf[id])return ZSND.buf[id];if(!AC||ZSND.decoding[id])return null;ZSND.decoding[id]=1;
  try{const db=await zsDB();const rec=await new Promise((res,rej)=>{const q=db.transaction('s').objectStore('s').get(id);q.onsuccess=()=>res(q.result);q.onerror=()=>rej(q.error)});if(!rec)return null;
    const ab=await rec.blob.arrayBuffer();let b=await new Promise((res,rej)=>AC.decodeAudioData(ab,res,rej));
    if(b.duration>40){const len=Math.floor(40*b.sampleRate),nb=AC.createBuffer(b.numberOfChannels,len,b.sampleRate);for(let c=0;c<b.numberOfChannels;c++)nb.copyToChannel(b.getChannelData(c).subarray(0,len),c);b=nb}
    ZSND.buf[id]=b;return b}catch(e){logErr('zsnd decode '+e.message);return null}finally{ZSND.decoding[id]=0}}
const zsOn=()=>SET.zsnd!==false&&SET.sound;
// сыграть звук слота: true — если есть свой звук (тогда встроенный не нужен)
function zsPlay(slot,dist,o){o=o||{};const L=ZSND.list[slot];if(!zsOn()||!L||!L.length||!AC)return false;const v=vol((SET.zsVol!=null?SET.zsVol:.8)*(o.v||1),dist||0);if(v<.01)return true;
  const now=AC.currentTime;if(ZSND.last[slot]&&now-ZSND.last[slot]<(o.gap!=null?o.gap:.35))return true;ZSND.last[slot]=now;
  const it=L[Math.random()*L.length|0],b=ZSND.buf[it.id];if(!b){zsBuf(it.id);return true}
  const s=AC.createBufferSource(),g=AC.createGain();s.buffer=b;s.playbackRate.value=(o.rate||1)*(.92+Math.random()*.16);s.connect(g);g.connect(MASTER);
  let off=0,dur=b.duration;if(b.duration>8){dur=3.5+Math.random()*2;off=Math.random()*Math.max(0,b.duration-dur)}
  g.gain.setValueAtTime(0,now);g.gain.linearRampToValueAtTime(v,now+.06);g.gain.setValueAtTime(v,now+Math.max(.1,dur-.3));g.gain.linearRampToValueAtTime(0,now+dur);s.start(now,off,dur+.05);return true}
// фон толпы: включается, когда рядом 6+ зомби
function zsCrowd(n){const L=ZSND.list.crowd;if(!zsOn()||!L||!L.length||!AC||GAME.state!=='play'){zsCrowdStop();return}
  const want=Math.max(0,Math.min(1,(n-5)/8));if(want<=0&&!ZSND.crowd)return;
  if(!ZSND.crowd){const it=L[Math.random()*L.length|0],b=ZSND.buf[it.id];if(!b){zsBuf(it.id);return}const s=AC.createBufferSource(),g=AC.createGain();s.buffer=b;s.loop=true;g.gain.value=0;s.connect(g);g.connect(MASTER);s.start();ZSND.crowd={s,g,id:it.id}}
  const tgt=want*(SET.zsVol!=null?SET.zsVol:.8)*.55;ZSND.crowd.g.gain.setTargetAtTime(tgt,AC.currentTime,.8);if(want<=0){const c=ZSND.crowd;setTimeout(()=>{if(ZSND.crowd===c&&c.g.gain.value<.02)zsCrowdStop()},3000)}}
function zsCrowdStop(){if(ZSND.crowd){try{ZSND.crowd.s.stop()}catch(e){}ZSND.crowd=null}}
setInterval(()=>{try{let n=0;const pp=P.veh?P.veh.pos:P.pos;for(const z of ZS)if(!z.dead&&!z.boss&&Math.hypot(z.pos.x-pp.x,z.pos.z-pp.z)<30)n++;zsCrowd(n)}catch(e){}},700);
// предзагрузка, когда звук уже разрешён
setInterval(()=>{if(!AC||!ZSND.ready)return;for(const k in ZSND.list)for(const it of ZSND.list[k])if(!ZSND.buf[it.id]){zsBuf(it.id);return}},1500);
function zsSlotFor(z){if(z.boss)return 'boss';const t=z.type;return (t==='fast'||t==='night'||t==='spider'||t==='mutant')?'runner':t==='fire'?'fire':'groan'}
// встроенный рёв босса заменяется своим, если он есть
{const _b=SND.boss;SND.boss=function(){if(!zsPlay('boss',0,{gap:1}))_b.apply(SND,arguments)}}
zsLoad();
function zsScreenHTML(close){const tg=(id,on)=>`<span class="tg ${on?'on':''}" data-t="${id}"></span>`;
  return `${close}<h2>ЗВУКИ ЗОМБИ</h2><p class="note">Выберите свои звуки с телефона для каждого вида зомби и для боссов. Файлы хранятся только на вашем устройстве. Длинные записи можно — игра берёт из них случайные кусочки. Где своего звука нет, играет встроенный.</p>
  <div class="rows"><div class="row"><span>Свои звуки зомби</span>${tg('zsnd',SET.zsnd!==false)}</div><div class="row"><span>Громкость</span><input type="range" id="zsVol" min="0" max="1.5" step="0.05" value="${SET.zsVol!=null?SET.zsVol:.8}"></div></div>
  ${ZS_SLOTS.map(([k,n])=>`<h3 style="text-align:left">${n}</h3><div class="list">${(ZSND.list[k]||[]).map(t=>`<div class="item"><div class="ic">♪</div><div class="nm"><b>${esc(t.name)}</b></div><button class="buy s" data-zp="${k}|${t.id}">▶</button><button class="buy" style="background:#8a2a20" data-zd="${t.id}">✕</button></div>`).join('')}
    <label class="mb" style="cursor:pointer;margin:4px 0">＋ ДОБАВИТЬ<input type="file" data-za="${k}" accept="audio/*,.mp3,.m4a,.ogg,.wav" multiple style="display:none"></label></div>`).join('')}`}
function zsScreenBind(){document.querySelectorAll('[data-za]').forEach(i=>i.onchange=async e=>{const f=[...(e.target.files||[])];if(!f.length)return;audioInit();const n=await zsAdd(i.dataset.za,f);toast('Добавлено звуков: '+n,'#8dff8a',1.5);showScreen('zsnd')});
  document.querySelectorAll('[data-zd]').forEach(b=>b.onclick=async()=>{await zsDel(b.dataset.zd);showScreen('zsnd')});
  document.querySelectorAll('[data-zp]').forEach(b=>b.onclick=async()=>{audioInit();const [slot,id]=b.dataset.zp.split('|');const buf=await zsBuf(id);if(!buf){toast('Не удалось открыть файл','#ff8a8a',1.5);return}
    const s=AC.createBufferSource(),g=AC.createGain();s.buffer=buf;g.gain.value=SET.zsVol!=null?SET.zsVol:.8;s.connect(g);g.connect(MASTER);s.start(0,0,Math.min(buf.duration,5))});
  const v=$('zsVol');if(v)v.oninput=e=>{SET.zsVol=+e.target.value;saveSet()}}
