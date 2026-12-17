// ======================= СВОИ ЗВУКИ ЗОМБИ И БОССОВ =======================
// Файлы выбирает сам игрок, хранятся только на его устройстве (IndexedDB), в игру не встраиваются.
const ZS_SLOTS=[['groan','Обычные зомби — стон, хрип'],['runner','Быстрые зомби, мутанты, пауки — визг'],['fire','Огненные зомби'],['scream','Крик, когда зомби заметил вас'],
  ['death','Смерть зомби'],['boss','Рёв боссов'],['crowd','Толпа зомби (фон, когда их много рядом)']];
const WS_SLOTS=[['w_pistol','Пистолеты'],['w_rifle','Автоматы'],['w_shotgun','Дробовики'],['w_sniper','Снайперские винтовки'],['w_mg','Пулемёты'],['w_scifi','Фантастическое оружие'],
  ['w_melee','Холодное оружие — взмах'],['w_reload_pistol','Перезарядка пистолета'],['w_reload_rifle','Перезарядка автомата'],['w_reload_shotgun','Перезарядка дробовика'],['w_reload_sniper','Перезарядка снайперки'],['w_reload_mg','Перезарядка пулемёта'],['w_reload','Перезарядка (для остального оружия)'],['w_empty','Пустой магазин (щелчок)'],['w_boom','Взрывы, гранаты, ракеты']];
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
const zsOn=slot=>(slot&&slot[1]==='_'?SET.wsnd!==false:SET.zsnd!==false)&&SET.sound;
// сыграть звук слота: true — если есть свой звук (тогда встроенный не нужен)
function zsPlay(slot,dist,o){o=o||{};const L=ZSND.list[slot];if(!zsOn(slot)||!L||!L.length||!AC)return false;const vv=slot[1]==='_'?(SET.wsVol!=null?SET.wsVol:.8):(SET.zsVol!=null?SET.zsVol:.8);const v=vol(vv*(o.v||1),dist||0);if(v<.01)return true;
  const now=AC.currentTime;if(ZSND.last[slot]&&now-ZSND.last[slot]<(o.gap!=null?o.gap:.35))return true;ZSND.last[slot]=now;
  const it=L[Math.random()*L.length|0],b=ZSND.buf[it.id];if(!b){zsBuf(it.id);return true}
  const s=AC.createBufferSource(),g=AC.createGain();s.buffer=b;s.playbackRate.value=(o.rate||1)*(o.weapon?.97+Math.random()*.06:.92+Math.random()*.16);s.connect(g);g.connect(MASTER);
  let off=0,dur=b.duration;if(o.weapon){dur=Math.min(b.duration,o.max||1.4)}else if(b.duration>8){dur=3.5+Math.random()*2;off=Math.random()*Math.max(0,b.duration-dur)}
  if(o.weapon){const q=ZSND.voices||(ZSND.voices=[]);q.push(s);if(q.length>6){const old=q.shift();try{old.stop()}catch(e){}}s.onended=()=>{const i=q.indexOf(s);if(i>=0)q.splice(i,1)}}
  g.gain.setValueAtTime(0,now);g.gain.linearRampToValueAtTime(v,now+(o.weapon?.004:.06));g.gain.setValueAtTime(v,now+Math.max(.1,dur-.3));g.gain.linearRampToValueAtTime(0,now+dur);s.start(now,off,dur+.05);return true}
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
// оружие: свой звук выстрела по виду оружия
{const W0={shot:SND.shot,reload:SND.reload,empty:SND.empty,melee:SND.melee,boom:SND.boom};
  SND.shot=function(w){if(!zsPlay('w_'+(w.cat||'rifle'),0,{weapon:1,gap:0,max:w.auto?Math.max(.35,Math.min(1.2,60/(w.rpm||600)*4)):1.6}))W0.shot.apply(SND,arguments)};
  SND.reload=function(){let w=null;try{w=curW()}catch(e){}const mx=w&&w.rel?reloadTime(w)+.25:3;const o={weapon:1,gap:.2,max:mx};if(!(w&&zsPlay('w_reload_'+w.cat,0,o))&&!zsPlay('w_reload',0,o))W0.reload.apply(SND,arguments)};
  SND.empty=function(){if(!zsPlay('w_empty',0,{weapon:1,gap:.1,max:.6}))W0.empty.apply(SND,arguments)};
  SND.melee=function(){if(!zsPlay('w_melee',0,{weapon:1,gap:.05,max:1}))W0.melee.apply(SND,arguments)};
  SND.boom=function(d){if(!zsPlay('w_boom',d,{weapon:1,gap:.05,max:3}))W0.boom.apply(SND,arguments)}}
zsLoad();
function zsScreenHTML(close,wep){const tg=(id,on)=>`<span class="tg ${on?'on':''}" data-t="${id}"></span>`;const VK=wep?'wsVol':'zsVol',TK=wep?'wsnd':'zsnd';
  return `${close}<h2>${wep?'ЗВУКИ ОРУЖИЯ':'ЗВУКИ ЗОМБИ'}</h2><p class="note">${wep?'Выберите свои звуки выстрелов для каждого вида оружия, а также перезарядки и взрывов. Для автоматов и пулемётов лучше короткий звук одного выстрела — игра проигрывает его на каждый выстрел.':'Выберите свои звуки с телефона для каждого вида зомби и для боссов. Длинные записи можно — игра берёт из них случайные кусочки.'} Файлы хранятся только на вашем устройстве. Где своего звука нет, играет встроенный.</p>
  <label class="mb g" style="cursor:pointer">📦 ИМПОРТ ПАКЕТА ЗВУКОВ<input type="file" id="zsPack" accept="application/json,.json,*/*" style="display:none"></label>
  <label class="mb" style="cursor:pointer">⚡ ДОБАВИТЬ ВСЕ ЗВУКИ СРАЗУ<input type="file" id="zsAuto" data-w="${wep?1:0}" accept="audio/*,.mp3,.m4a,.ogg,.wav" multiple style="display:none"></label><p class="note" style="margin-top:2px">Выберите сразу все файлы — игра сама разложит их по слотам по названию файла. Потом можно поправить вручную.</p>
  <div class="rows"><div class="row"><span>${wep?'Свои звуки оружия':'Свои звуки зомби'}</span>${tg(TK,SET[TK]!==false)}</div><div class="row"><span>Громкость</span><input type="range" id="zsVol" data-vk="${VK}" min="0" max="1.5" step="0.05" value="${SET[VK]!=null?SET[VK]:.8}"></div></div>
  ${(wep?WS_SLOTS:ZS_SLOTS).map(([k,n])=>`<h3 style="text-align:left">${n}</h3><div class="list">${(ZSND.list[k]||[]).map(t=>`<div class="item"><div class="ic">♪</div><div class="nm"><b>${esc(t.name)}</b></div><button class="buy s" data-zp="${k}|${t.id}">▶</button><button class="buy" style="background:#8a2a20" data-zd="${t.id}">✕</button></div>`).join('')}
    <label class="mb" style="cursor:pointer;margin:4px 0">＋ ДОБАВИТЬ<input type="file" data-za="${k}" accept="audio/*,.mp3,.m4a,.ogg,.wav" multiple style="display:none"></label></div>`).join('')}`}
// разложить файлы по слотам по названию
function zsGuess(name,wep){const n=name.toLowerCase();const has=r=>r.test(n);
  if(wep){const rel=has(/perezar|reload|перезар|магазин|magazin/);const kind=has(/drob|shotgun|дроб/)?'shotgun':has(/pulem|machine|пулем|minigun/)?'mg':has(/snip|snaip|awp|снайп/)?'sniper':has(/pistol|glock|пистол|deagle/)?'pistol':has(/avtomat|kalash|kalash|ak-?47|rifle|автомат|калаш|m4/)?'rifle':null;
    if(rel)return kind?'w_reload_'+(kind==='mg'?'mg':kind):'w_reload';if(has(/vzryv|explo|boom|взрыв|granat|грана|rpg|rocket/))return 'w_boom';if(has(/empty|pust|пуст|щелч|click/))return 'w_empty';
    if(has(/sword|mech|меч|knife|нож|swing|udar|удар/))return 'w_melee';return 'w_'+(kind||'rifle')}
  if(has(/tolp|crowd|horde|толп|орда/))return 'crowd';if(has(/rev|roar|рёв|рев|boss|босс/))return 'boss';if(has(/gorja|gorya|fire|burn|огн|горящ/))return 'fire';
  if(has(/screech|vizg|визг|runner|fast|быстр/))return 'runner';if(has(/krik|scream|крик|yell|ори/))return 'scream';if(has(/death|smert|смерт|die|умир/))return 'death';return 'groan'}
async function zsAuto(files,wep){const by={};for(const f of files){const s=zsGuess(f.name,wep);(by[s]||(by[s]=[])).push(f)}let n=0;for(const s in by)n+=await zsAdd(s,by[s]);
  const names=(wep?WS_SLOTS:ZS_SLOTS);toast('Разложено звуков: '+n+' по '+Object.keys(by).length+' слотам','#8dff8a',2.5)}
// пакет звуков (.json): {crafterzone_sounds:1,items:[{slot,name,b64}]}
async function zsImportPack(file){try{const txt=await file.text();const j=JSON.parse(txt);if(!j||!j.crafterzone_sounds||!Array.isArray(j.items))throw new Error('не пакет звуков');
  const slots=new Set([...ZS_SLOTS,...WS_SLOTS].map(s=>s[0]));const by={};
  for(const it of j.items){if(!slots.has(it.slot))continue;const bin=atob(it.b64),u=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);
    const f=new File([u],(it.name||'звук')+'.mp3',{type:'audio/mpeg'});(by[it.slot]||(by[it.slot]=[])).push(f)}
  // убрать старые звуки в этих слотах, чтобы не было дублей
  for(const s in by)for(const t of (ZSND.list[s]||[]).slice())await zsDel(t.id);
  let n=0;for(const s in by)n+=await zsAdd(s,by[s]);SET.zsnd=true;SET.wsnd=true;saveSet();toast('Пакет звуков установлен: '+n+' звуков','#8dff8a',2.5);return n}
  catch(e){toast('Не удалось открыть пакет: '+e.message,'#ff8a8a',2.5);return 0}}
function zsScreenBind(){const pk=$('zsPack');if(pk)pk.onchange=async e=>{const f=e.target.files&&e.target.files[0];if(!f)return;audioInit();await zsImportPack(f);showScreen($('scr').dataset.k)};const au=$('zsAuto');if(au)au.onchange=async e=>{const f=[...(e.target.files||[])];if(!f.length)return;audioInit();await zsAuto(f,au.dataset.w==='1');showScreen(au.dataset.w==='1'?'wsnd':'zsnd')};document.querySelectorAll('[data-za]').forEach(i=>i.onchange=async e=>{const f=[...(e.target.files||[])];if(!f.length)return;audioInit();const n=await zsAdd(i.dataset.za,f);toast('Добавлено звуков: '+n,'#8dff8a',1.5);showScreen(i.dataset.za[1]==='_'?'wsnd':'zsnd')});
  document.querySelectorAll('[data-zd]').forEach(b=>b.onclick=async()=>{await zsDel(b.dataset.zd);showScreen($('scr').dataset.k)});
  document.querySelectorAll('[data-zp]').forEach(b=>b.onclick=async()=>{audioInit();const [slot,id]=b.dataset.zp.split('|');const buf=await zsBuf(id);if(!buf){toast('Не удалось открыть файл','#ff8a8a',1.5);return}
    const s=AC.createBufferSource(),g=AC.createGain();s.buffer=buf;g.gain.value=slot[1]==='_'?(SET.wsVol!=null?SET.wsVol:.8):(SET.zsVol!=null?SET.zsVol:.8);s.connect(g);g.connect(MASTER);s.start(0,0,Math.min(buf.duration,5))});
  const v=$('zsVol');if(v)v.oninput=e=>{SET[v.dataset.vk]=+e.target.value;saveSet()}}
