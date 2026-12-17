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
function nearBench(){for(const b of BENCHES){if(Math.abs(b.x+.5-P.pos.x)<3.2&&Math.abs(b.z+.5-P.pos.z)<3.2&&Math.abs(b.y-P.pos.y)<3&&getBlock(b.x,b.y,b.z)===B.BENCH)return b}return null}
function benchHTML(close){const w=curW(),lv=wLv(w.id);let up='';
  if(w.mel&&false){}else if(lv>=WLV_MAX)up=`<div class="item"><div class="ic">★</div><div class="nm"><b>${w.n} — уровень ${lv}/${WLV_MAX}</b><small>Максимум: урон +${lv*12}%, магазин +${lv*10}%</small></div><span class="tag">МАКС</span></div>`;
  else{const c=wlvCost(w,lv),ok=P.coins>=c.coins&&hasRes(c.blocks);up=`<div class="item" style="border-color:${RAR[w.r].c}"><div class="ic">⚒</div><div class="nm"><b style="color:${RAR[w.r].c}">${w.n} — уровень ${lv} → ${lv+1}</b><small>урон +${(lv+1)*12}%${w.mel?'':', магазин +'+(lv+1)*10+'%'} · нужно: ${costHTML(c.blocks,c.coins)}</small></div><button class="buy ${ok?'s':''}" ${ok?'':'disabled style="opacity:.45"'} id="bUpW">УЛУЧШИТЬ</button></div>`}
  return `${close}<h2>⚒ СТАНОК</h2><p class="note">Улучшайте оружие и создавайте вещи из добытых блоков. Блоки копаются в режиме ⛏.</p>
  <h3>Улучшить оружие в руках</h3><div class="list">${up}</div>
  <h3>Кирки</h3><div class="list">${PICKS.map(p=>{const have=P.picks[p.id];return `<div class="item"><div class="ic">⛏</div><div class="nm"><b>${p.n}</b><small>копка ×${p.spd}${p.dmg?' · урон +'+Math.round(p.dmg*100)+'%':''}${have?'':' · нужно: '+costHTML(p.cost)}</small></div>${have?(P.gear.pick===p.id?'<span class="tag">В РУКАХ</span>':`<button class="buy s" data-bpk="${p.id}">ВЗЯТЬ</button>`):`<button class="buy ${canCraft(p)?'s':''}" ${canCraft(p)?'':'disabled style="opacity:.45"'} data-bcr="${p.id}">СОЗДАТЬ</button>`}</div>`}).join('')}</div>
  <h3>Создать</h3><div class="list">${CRAFTS.map(c=>{const ok=P.coins>=c.coins&&hasRes(c.bl);return `<div class="item"><div class="ic">${c.ic}</div><div class="nm"><b>${c.n}</b><small>нужно: ${costHTML(c.bl,c.coins)}</small></div><button class="buy ${ok?'s':''}" ${ok?'':'disabled style="opacity:.45"'} data-bc="${c.id}">СОЗДАТЬ</button></div>`}).join('')}</div>`}
function benchBind(){const b=$('scrBody'),re=()=>showScreen('bench');
  const u=$('bUpW');if(u)u.onclick=()=>{const w=curW(),lv=wLv(w.id),c=wlvCost(w,lv);if(lv>=WLV_MAX||P.coins<c.coins||!hasRes(c.blocks))return;P.coins-=c.coins;payRes(c.blocks);P.wlv=P.wlv||{};P.wlv[w.id]=lv+1;SND.level();toast(w.n+': уровень '+(lv+1),'#ffd23a',2);hudAll();saveGame();re()};
  b.querySelectorAll('[data-bcr]').forEach(e=>e.onclick=()=>{craftPick(e.dataset.bcr);re()});b.querySelectorAll('[data-bpk]').forEach(e=>e.onclick=()=>{P.gear.pick=e.dataset.bpk;SND.buy();if(BUILD.on)setPickModel();re()});
  b.querySelectorAll('[data-bc]').forEach(e=>e.onclick=()=>{const c=CRAFTS.find(x=>x.id===e.dataset.bc);if(!c||P.coins<c.coins||!hasRes(c.bl))return;P.coins-=c.coins;payRes(c.bl);c.give();SND.buy();toast('Создано: '+c.n,'#8dff8a',1.5);hudAll();re()})}
// ---------- рюкзак: всё, что есть, и выбор ----------
function bagHTML(close){const cell=(ic,name,cnt,attr,on,col)=>`<div class="bcell ${on?'on':''}" ${attr} style="${col?'border-color:'+col:''}"><div class="bic">${ic}</div><div class="bn">${name}</div>${cnt!=null?`<b class="bct">${cnt}</b>`:''}</div>`;
  const ids=Object.keys(P.owned).sort((a,b)=>W.indexOf(WBY[a])-W.indexOf(WBY[b]));const res=resList();gearInit();
  return `${close}<h2>🎒 РЮКЗАК</h2><p class="note">Нажмите на вещь, чтобы взять её в руки, выбрать или использовать.</p>
  <h3>Оружие</h3><div class="bgrid">${ids.map(id=>{const w=WBY[id],o=P.owned[id],lv=wLv(id);return cell(w.mel?'🗡':'🔫',w.n+(lv?' ★'+lv:''),w.mel?null:o.ammo+'/'+o.res,`data-bw="${id}"`,P.cur===id&&!BUILD.on,RAR[w.r].c)}).join('')}</div>
  <h3>Инструменты</h3><div class="bgrid">${PICKS.filter(p=>P.picks[p.id]).map(p=>cell('⛏',p.n,null,`data-bp="${p.id}"`,BUILD.on&&P.gear.pick===p.id)).join('')}</div>
  <h3>Расходники</h3><div class="bgrid">${cell('✚','Аптечка',P.inv.med,'data-bu="med"')}${cell('💣','Граната',P.inv.grenade,'data-bu="gren"')}${cell('🛡','Броня',Math.ceil(P.armor)+'/'+P.maxArmor,'')}</div>
  <h3>Блоки</h3>${res.length?`<div class="bgrid">${res.map((id,i)=>cell(`<img src="${ICONS[id]||(ICONS[id]=tileIcon(id))}">`,BT[id].name,P.res[id],`data-bb="${i}"`,BUILD.on&&BUILD.sel===i)).join('')}</div>`:'<p class="note">Пусто — включите ⛏ и копайте.</p>'}
  ${P.items.length?`<h3>Трофеи</h3><div class="bgrid">${[...new Set(P.items)].map(it=>cell('🏆',esc(it),null,`data-bt="${esc(it)}"`,P.gear.t.includes(it))).join('')}</div>`:''}`}
function bagBind(){const b=$('scrBody'),re=()=>showScreen('bag');
  b.querySelectorAll('[data-bw]').forEach(e=>e.onclick=()=>{if(BUILD.on)toggleBuild(false);equip(e.dataset.bw);SND.buy();re()});
  b.querySelectorAll('[data-bp]').forEach(e=>e.onclick=()=>{P.gear.pick=e.dataset.bp;if(!BUILD.on)toggleBuild(true);else setPickModel();re()});
  b.querySelectorAll('[data-bb]').forEach(e=>e.onclick=()=>{BUILD.sel=+e.dataset.bb;if(!BUILD.on)toggleBuild(true);hudBlocks();re()});
  b.querySelectorAll('[data-bu]').forEach(e=>e.onclick=()=>{if(e.dataset.bu==='med'){const s=GAME.state;GAME.state='play';useMed();GAME.state=s}else{toast('Граната бросается кнопкой 💣 в игре','#aab4dd',1.5)}re()});
  b.querySelectorAll('[data-bt]').forEach(e=>e.onclick=()=>{const it=e.dataset.bt,i=P.gear.t.indexOf(it);if(i>=0)P.gear.t[i]=null;else{let j=P.gear.t.indexOf(null);if(j<0)j=1;P.gear.t[j]=it}if(P.hp>maxHp())P.hp=maxHp();hudBars();re()})}
