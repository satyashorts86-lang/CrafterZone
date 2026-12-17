// ======================= СТАНКИ УЛУЧШЕНИЯ И РЮКЗАК =======================
const WLV_MAX=5;
const wLv=id=>(P.wlv&&P.wlv[id])||0;
function wlvCost(w,lv){const coins=Math.round(120*(lv+1)*(1+w.r*.6));const blocks=lv<2?{[B.COBBLE]:6+lv*4}:lv<4?{[B.ORE]:4+lv*2,[B.COBBLE]:6}:{[B.METAL]:4,[B.ORE]:8};return {coins,blocks}}
function hasRes(bl){P.res=P.res||{};for(const id in bl)if((P.res[id]||0)<bl[id])return false;return true}
function payRes(bl){for(const id in bl)P.res[id]-=bl[id]}
function costHTML(bl,coins){const r=P.res||{};return (coins?`<span style="color:${P.coins>=coins?'#9ef07a':'#ff8a8a'}">● ${coins.toLocaleString('ru-RU')}</span> · `:'')+Object.entries(bl).map(([id,n])=>`<span style="color:${(r[id]||0)>=n?'#9ef07a':'#ff8a8a'}">${BT[+id].name} ${(r[id]||0)}/${n}</span>`).join(' · ')}
const addRes=(id,n)=>{P.res=P.res||{};P.res[id]=(P.res[id]||0)+n;hudBlocks()};
const CRAFTS=[
  {id:'door',n:'Дверь (открывается)',ic:'🚪',bl:{[B.PLANKS]:4},coins:0,give:()=>addRes(B.DOORZ,1)},
  {id:'win',n:'Окно (открывается)',ic:'🪟',bl:{[B.GLASS]:2,[B.PLANKS]:1},coins:0,give:()=>addRes(B.WINZ,1)},
  {id:'glass',n:'Стекло ×2',ic:'◻',bl:{[B.SAND]:3},coins:0,give:()=>addRes(B.GLASS,2)},
  {id:'planks',n:'Доски ×4',ic:'▤',bl:{[B.LOG]:1},coins:0,give:()=>addRes(B.PLANKS,4)},
  {id:'med',n:'Аптечка',ic:'✚',bl:{[B.LEAVES]:4},coins:40,give:()=>{P.inv.med++}},
  {id:'gren',n:'Граната',ic:'💣',bl:{[B.ORE]:2,[B.COBBLE]:2},coins:30,give:()=>{P.inv.grenade++}},
  {id:'armor',n:'Бронепластина (+50 брони)',ic:'🛡',bl:{[B.METAL]:2,[B.CONCRETE]:4},coins:60,give:()=>{P.armor=Math.min(P.maxArmor,P.armor+50)}},
  {id:'ammo',n:'Патроны ко всему оружию',ic:'▮',bl:{[B.ORE]:3},coins:50,give:()=>{for(const id in P.owned){const w=WBY[id];if(!w.mel)P.owned[id].res=Math.min(w.res*2,P.owned[id].res+magOf(w)*3)}}}];
function nearBench(){for(const b of BENCHES){if(Math.abs(b.x+.5-P.pos.x)<3.2&&Math.abs(b.z+.5-P.pos.z)<3.2&&Math.abs(b.y-P.pos.y)<3&&getBlock(b.x,b.y,b.z)===B.BENCH)return b}
  const px=Math.floor(P.pos.x),py=Math.floor(P.pos.y),pz=Math.floor(P.pos.z);for(let x=-2;x<=2;x++)for(let y=-1;y<=2;y++)for(let z=-2;z<=2;z++)if(getBlock(px+x,py+y,pz+z)===B.BENCH)return {x:px+x,y:py+y,z:pz+z};return null}
// ещё рецепты: блоки и вещи
const BLOCK_CRAFTS=[
  {n:'Доски ×4',ic:B.PLANKS,bl:{[B.LOG]:1},give:()=>addRes(B.PLANKS,4)},{n:'Стекло ×2',ic:B.GLASS,bl:{[B.SAND]:3},give:()=>addRes(B.GLASS,2)},
  {n:'Камень ×2',ic:B.STONE,bl:{[B.COBBLE]:2},give:()=>addRes(B.STONE,2)},{n:'Кирпич ×4',ic:B.BRICK,bl:{[B.DIRT]:2,[B.SAND]:2},give:()=>addRes(B.BRICK,4)},
  {n:'Бетон ×4',ic:B.CONCRETE,bl:{[B.GRAVEL]:2,[B.SAND]:2},give:()=>addRes(B.CONCRETE,4)},{n:'Гравий ×2',ic:B.GRAVEL,bl:{[B.COBBLE]:1},give:()=>addRes(B.GRAVEL,2)},
  {n:'Металл',ic:B.METAL,bl:{[B.ORE]:3},give:()=>addRes(B.METAL,1)},{n:'Белая плитка ×4',ic:B.WHITE,bl:{[B.CONCRETE]:2,[B.SAND]:1},give:()=>addRes(B.WHITE,4)},
  {n:'Тёмная плитка ×4',ic:B.DARK,bl:{[B.CONCRETE]:2,[B.COBBLE]:2},give:()=>addRes(B.DARK,4)},{n:'Ящик',ic:B.CRATE,bl:{[B.PLANKS]:3},give:()=>addRes(B.CRATE,1)},
  {n:'Мешки с песком ×2',ic:B.SANDBAG,bl:{[B.SAND]:3},give:()=>addRes(B.SANDBAG,2)},{n:'Красный блок ×2',ic:B.RED,bl:{[B.BRICK]:2},give:()=>addRes(B.RED,2)},
  {n:'Жёлтый блок ×2',ic:B.YELLOW,bl:{[B.SAND]:2,[B.ORE]:1},give:()=>addRes(B.YELLOW,2)},{n:'Черепица ×4',ic:B.ROOF,bl:{[B.BRICK]:2,[B.PLANKS]:1},give:()=>addRes(B.ROOF,4)},
  {n:'Бревно',ic:B.LOG,bl:{[B.PLANKS]:4},give:()=>addRes(B.LOG,1)}];
const ITEM_CRAFTS=[
  {n:'Дверь (открывается)',ic:B.DOORZ,bl:{[B.PLANKS]:4},give:()=>addRes(B.DOORZ,1)},{n:'Окно (открывается)',ic:B.WINZ,bl:{[B.GLASS]:2,[B.PLANKS]:1},give:()=>addRes(B.WINZ,1)},
  {n:'Лестница ×4 (лазить вверх)',ic:B.LADDER,bl:{[B.PLANKS]:3},give:()=>addRes(B.LADDER,4)},{n:'Лампа',ic:B.LAMP,bl:{[B.GLASS]:1,[B.ORE]:1},give:()=>addRes(B.LAMP,1)},
  {n:'Верстак (поставить как блок)',ic:B.BENCH,bl:{[B.PLANKS]:6,[B.COBBLE]:2},give:()=>addRes(B.BENCH,1)},{n:'Сундук для красоты',ic:B.CRATE,bl:{[B.PLANKS]:5},give:()=>addRes(B.CRATE,1)},
  ...CRAFTS.filter(c=>!['door','win','glass','planks'].includes(c.id)).map(c=>({n:c.n,emo:c.ic,bl:c.bl,coins:c.coins,give:c.give}))];
const WCOST=[{[B.PLANKS]:4,[B.COBBLE]:6},{[B.ORE]:4,[B.COBBLE]:8},{[B.ORE]:8,[B.METAL]:2},{[B.ORE]:12,[B.METAL]:5},{[B.ORE]:20,[B.METAL]:10,[B.CONCRETE]:10},{[B.ORE]:30,[B.METAL]:20,[B.DARK]:10}];
const wCraftCost=w=>({coins:Math.round((w.$||100)*.5),bl:WCOST[Math.min(5,w.r)]});
const icoImg=id=>`<img class="bimg" src="${ICONS[id]||(ICONS[id]=tileIcon(id))}">`;
function benchHTML(close,o){o=o||{};const tab=o.tab||BENCH_TAB.t||'up';BENCH_TAB.t=tab;const T=[['up','Улучшить'],['wep','Оружие'],['pick','Кирки'],['blk','Блоки'],['item','Вещи']];
  const btn=(ok,attr,label)=>`<button class="buy ${ok?'s':''}" ${ok?'':'disabled style="opacity:.45"'} ${attr}>${label||'СОЗДАТЬ'}</button>`;let body='';
  if(tab==='up'){const ids=Object.keys(P.owned).sort((a,b)=>W.indexOf(WBY[a])-W.indexOf(WBY[b]));body=ids.map(id=>{const w=WBY[id],lv=wLv(id);if(lv>=WLV_MAX)return `<div class="item" style="border-color:${RAR[w.r].c}"><div class="ic">★</div><div class="nm"><b style="color:${RAR[w.r].c}">${w.n} — ${lv}/${WLV_MAX}</b><small>урон +${lv*12}%${w.mel?'':', магазин +'+lv*10+'%'}</small></div><span class="tag">МАКС</span></div>`;
    const c=wlvCost(w,lv),ok=P.coins>=c.coins&&hasRes(c.blocks);return `<div class="item" style="border-color:${RAR[w.r].c}"><div class="ic">⚒</div><div class="nm"><b style="color:${RAR[w.r].c}">${w.n} — уровень ${lv} → ${lv+1}</b><small>урон +${(lv+1)*12}%${w.mel?'':', магазин +'+(lv+1)*10+'%'} · ${costHTML(c.blocks,c.coins)}</small></div>${btn(ok,`data-bup="${id}"`,'УЛУЧШИТЬ')}</div>`}).join('')}
  if(tab==='wep'){body=W.filter(w=>!P.owned[w.id]).map(w=>{const c=wCraftCost(w),ok=P.coins>=c.coins&&hasRes(c.bl);return `<div class="item" style="border-color:${RAR[w.r].c}"><div class="ic">${w.mel?'🗡':'🔫'}</div><div class="nm"><b style="color:${RAR[w.r].c}">${w.n}</b><small>${CATS[w.cat]} · ${RAR[w.r].n} · ${costHTML(c.bl,c.coins)}</small></div>${btn(ok,`data-bw="${w.id}"`)}</div>`}).join('')||'<p class="note">У вас уже есть всё оружие!</p>'}
  if(tab==='pick')body=PICKS.map(p=>{const have=P.picks[p.id];return `<div class="item"><div class="ic">⛏</div><div class="nm"><b>${p.n}</b><small>копка ×${p.spd}${p.dmg?' · урон +'+Math.round(p.dmg*100)+'%':''}${have?'':' · '+costHTML(p.cost)}</small></div>${have?(P.gear.pick===p.id?'<span class="tag">В РУКАХ</span>':`<button class="buy s" data-bpk="${p.id}">ВЗЯТЬ</button>`):btn(canCraft(p),`data-bcr="${p.id}"`)}</div>`}).join('');
  if(tab==='blk'||tab==='item'){const L=tab==='blk'?BLOCK_CRAFTS:ITEM_CRAFTS;body=L.map((c,i)=>{const ok=P.coins>=(c.coins||0)&&hasRes(c.bl);return `<div class="item"><div class="ic">${c.emo||icoImg(c.ic)}</div><div class="nm"><b>${c.n}</b><small>${costHTML(c.bl,c.coins)}</small></div>${btn(ok,`data-bk="${tab}|${i}"`)}</div>`}).join('')}
  return `${close}<h2>⚒ ВЕРСТАК</h2><div class="tabs">${T.map(([k,n])=>`<button class="tab ${k===tab?'on':''}" data-btab="${k}">${n}</button>`).join('')}</div><p class="note">● ${P.coins.toLocaleString('ru-RU')} монет · блоки копаются в режиме ⛏ (руда — под землёй, металл — у вышек и заводов)</p><div class="list">${body}</div>`}
const BENCH_TAB={t:'up'};
function benchBind(){const b=$('scrBody'),re=()=>showScreen('bench',{tab:BENCH_TAB.t});
  b.querySelectorAll('[data-btab]').forEach(e=>e.onclick=()=>showScreen('bench',{tab:e.dataset.btab}));
  b.querySelectorAll('[data-bup]').forEach(e=>e.onclick=()=>{const w=WBY[e.dataset.bup],lv=wLv(w.id),c=wlvCost(w,lv);if(lv>=WLV_MAX||P.coins<c.coins||!hasRes(c.blocks))return;P.coins-=c.coins;payRes(c.blocks);P.wlv=P.wlv||{};P.wlv[w.id]=lv+1;SND.level();toast(w.n+': уровень '+(lv+1),'#ffd23a',2);hudAll();saveGame();re()});
  b.querySelectorAll('[data-bw]').forEach(e=>e.onclick=()=>{const w=WBY[e.dataset.bw],c=wCraftCost(w);if(P.owned[w.id]||P.coins<c.coins||!hasRes(c.bl))return;P.coins-=c.coins;payRes(c.bl);giveWeapon(w.id,true);SND.level();toast('Создано оружие: '+w.n,'#ffd23a',2);hudAll();saveGame();re()});
  b.querySelectorAll('[data-bcr]').forEach(e=>e.onclick=()=>{craftPick(e.dataset.bcr);re()});b.querySelectorAll('[data-bpk]').forEach(e=>e.onclick=()=>{P.gear.pick=e.dataset.bpk;SND.buy();if(BUILD.on)setPickModel();re()});
  b.querySelectorAll('[data-bk]').forEach(e=>e.onclick=()=>{const [tb,i]=e.dataset.bk.split('|');const c=(tb==='blk'?BLOCK_CRAFTS:ITEM_CRAFTS)[+i];if(!c||P.coins<(c.coins||0)||!hasRes(c.bl))return;P.coins-=(c.coins||0);payRes(c.bl);c.give();SND.buy();toast('Создано: '+c.n,'#8dff8a',1.3);hudAll();re()})}
// ---------- рюкзак: всё, что есть, и выбор ----------
function bagHTML(close){const cell=(ic,name,cnt,attr,on,col)=>`<div class="bcell ${on?'on':''}" ${attr} style="${col?'border-color:'+col:''}"><div class="bic">${ic}</div><div class="bn">${name}</div>${cnt!=null?`<b class="bct">${cnt}</b>`:''}</div>`;
  const ids=Object.keys(P.owned).sort((a,b)=>W.indexOf(WBY[a])-W.indexOf(WBY[b]));const res=resList();gearInit();
  return `${close}<h2>🎒 РЮКЗАК</h2><button class="mb g" id="bagBench">⚒ ОТКРЫТЬ ВЕРСТАК — крафт и улучшения</button><p class="note">Нажмите на вещь, чтобы взять её в руки, выбрать или использовать.</p>
  <h3>Оружие</h3><div class="bgrid">${ids.map(id=>{const w=WBY[id],o=P.owned[id],lv=wLv(id);return cell(w.mel?'🗡':'🔫',w.n+(lv?' ★'+lv:''),w.mel?null:o.ammo+'/'+o.res,`data-bw="${id}"`,P.cur===id&&!BUILD.on,RAR[w.r].c)}).join('')}</div>
  <h3>Инструменты</h3><div class="bgrid">${cell('⚒','Верстак',null,'data-bbench="1"')}${PICKS.filter(p=>P.picks[p.id]).map(p=>cell('⛏',p.n,null,`data-bp="${p.id}"`,BUILD.on&&P.gear.pick===p.id)).join('')}</div>
  <h3>Расходники</h3><div class="bgrid">${cell('✚','Аптечка',P.inv.med,'data-bu="med"')}${cell('💣','Граната',P.inv.grenade,'data-bu="gren"')}${cell('🛡','Броня',Math.ceil(P.armor)+'/'+P.maxArmor,'')}</div>
  <h3>Блоки</h3>${res.length?`<div class="bgrid">${res.map((id,i)=>cell(`<img src="${ICONS[id]||(ICONS[id]=tileIcon(id))}">`,BT[id].name,P.res[id],`data-bb="${i}"`,BUILD.on&&BUILD.sel===i)).join('')}</div>`:'<p class="note">Пусто — включите ⛏ и копайте.</p>'}
  ${P.items.length?`<h3>Трофеи</h3><div class="bgrid">${[...new Set(P.items)].map(it=>cell('🏆',esc(it),null,`data-bt="${esc(it)}"`,P.gear.t.includes(it))).join('')}</div>`:''}`}
function bagBind(){const b=$('scrBody'),re=()=>showScreen('bag');const ob=()=>showScreen('bench');$('bagBench').onclick=ob;b.querySelectorAll('[data-bbench]').forEach(e=>e.onclick=ob);
  b.querySelectorAll('[data-bw]').forEach(e=>e.onclick=()=>{if(BUILD.on)toggleBuild(false);equip(e.dataset.bw);SND.buy();re()});
  b.querySelectorAll('[data-bp]').forEach(e=>e.onclick=()=>{P.gear.pick=e.dataset.bp;if(!BUILD.on)toggleBuild(true);else setPickModel();re()});
  b.querySelectorAll('[data-bb]').forEach(e=>e.onclick=()=>{BUILD.sel=+e.dataset.bb;if(!BUILD.on)toggleBuild(true);hudBlocks();re()});
  b.querySelectorAll('[data-bu]').forEach(e=>e.onclick=()=>{if(e.dataset.bu==='med'){const s=GAME.state;GAME.state='play';useMed();GAME.state=s}else{toast('Граната бросается кнопкой 💣 в игре','#aab4dd',1.5)}re()});
  b.querySelectorAll('[data-bt]').forEach(e=>e.onclick=()=>{const it=e.dataset.bt,i=P.gear.t.indexOf(it);if(i>=0)P.gear.t[i]=null;else{let j=P.gear.t.indexOf(null);if(j<0)j=1;P.gear.t[j]=it}if(P.hp>maxHp())P.hp=maxHp();hudBars();re()})}
