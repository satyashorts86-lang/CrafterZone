// ======================= МОЯ МУЗЫКА: треки игрока с телефона =======================
// Файлы выбирает сам игрок; они хранятся только на его устройстве (IndexedDB), в игру не встраиваются.
const MUS={list:[],cur:-1,audio:null,db:null,ready:false};
function musDB(){return new Promise((res,rej)=>{if(MUS.db)return res(MUS.db);const r=indexedDB.open('cz_music',1);r.onupgradeneeded=()=>r.result.createObjectStore('t',{keyPath:'id'});r.onsuccess=()=>{MUS.db=r.result;res(MUS.db)};r.onerror=()=>rej(r.error)})}
async function musLoad(){try{const db=await musDB();const all=await new Promise((res,rej)=>{const q=db.transaction('t').objectStore('t').getAll();q.onsuccess=()=>res(q.result);q.onerror=()=>rej(q.error)});
  MUS.list=all.sort((a,b)=>a.order-b.order).map(t=>({id:t.id,name:t.name}));MUS.ready=true}catch(e){logErr('music db '+e.message)}}
async function musAdd(files){const db=await musDB();let n=0,ord=Date.now();for(const f of files){if(!/^audio\//.test(f.type)&&!/\.(mp3|m4a|aac|ogg|wav|flac)$/i.test(f.name))continue;const id='t'+Date.now()+'_'+Math.random().toString(36).slice(2,7);
    const name=f.name.replace(/\.[a-z0-9]+$/i,'').replace(/_/g,' ');await new Promise((res,rej)=>{const tx=db.transaction('t','readwrite');tx.objectStore('t').put({id,name,blob:f,order:ord+n});tx.oncomplete=res;tx.onerror=()=>rej(tx.error)});n++}
  await musLoad();return n}
async function musDel(id){const db=await musDB();await new Promise(res=>{const tx=db.transaction('t','readwrite');tx.objectStore('t').delete(id);tx.oncomplete=res;tx.onerror=res});if(MUS.list[MUS.cur]&&MUS.list[MUS.cur].id===id)musStop();await musLoad()}
async function musPlay(i){if(!MUS.list.length)return;MUS.cur=((i%MUS.list.length)+MUS.list.length)%MUS.list.length;const t=MUS.list[MUS.cur];try{const db=await musDB();
  const rec=await new Promise((res,rej)=>{const q=db.transaction('t').objectStore('t').get(t.id);q.onsuccess=()=>res(q.result);q.onerror=()=>rej(q.error)});if(!rec)return;
  if(!MUS.audio){MUS.audio=new Audio();MUS.audio.addEventListener('ended',()=>musNext());MUS.audio.addEventListener('error',()=>{logErr('music play error');setTimeout(musNext,500)})}
  if(MUS.url)URL.revokeObjectURL(MUS.url);MUS.url=URL.createObjectURL(rec.blob);MUS.audio.src=MUS.url;MUS.audio.volume=SET.musVol!=null?SET.musVol:.7;await MUS.audio.play().catch(()=>{});
  if(GAME.state==='play')toast('♪ '+t.name,'#c8b5ff',2)}catch(e){logErr('music '+e.message)}}
function musNext(){if(!MUS.list.length)return;musPlay(SET.shuffle&&MUS.list.length>2?MUS.cur+1+Math.floor(Math.random()*(MUS.list.length-1)):MUS.cur+1)}
function musStop(){if(MUS.audio){MUS.audio.pause()}}
const usingMyMusic=()=>MUS.list.length>0&&SET.myMusic!==false;
// следим за состоянием игры: свои треки играют в игре и замолкают на паузе и в меню
function musTick(){if(!MUS.ready)return;const want=usingMyMusic()&&SET.music&&SET.sound&&(GAME.state==='play'||GAME.state==='shopPause')&&!document.hidden;
  if(want){if(!MUS.audio||MUS.cur<0||!MUS.audio.src)musPlay(SET.shuffle?Math.floor(Math.random()*MUS.list.length):0);else if(MUS.audio.paused)MUS.audio.play().catch(()=>{});MUS.audio&&(MUS.audio.volume=SET.musVol!=null?SET.musVol:.7)}
  else if(MUS.audio&&!MUS.audio.paused)MUS.audio.pause()}
setInterval(musTick,400);musLoad();
