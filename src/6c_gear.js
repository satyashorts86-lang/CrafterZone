// ======================= СНАРЯЖЕНИЕ: кирки и трофеи боссов, влияющие на характеристики =======================
// кирки: скорость копки; крафт из добытых блоков
const PICKS=[
  {id:'wood',n:'Деревянная кирка',spd:1,col:0x9a6a3a,cost:{}},
  {id:'stone',n:'Каменная кирка',spd:1.7,col:0x8a8a8a,cost:{[B.COBBLE]:12,[B.PLANKS]:4}},
  {id:'iron',n:'Железная кирка',spd:2.6,col:0xd0d6de,cost:{[B.ORE]:10,[B.COBBLE]:10,[B.PLANKS]:4}},
  {id:'gold',n:'Боевая кирка',spd:3.8,col:0xffc83a,cost:{[B.ORE]:25,[B.METAL]:6,[B.CONCRETE]:10},dmg:.05}];
// трофеи боссов: бонусы к статам
const TROPHY={'Корона короля':{dmg:.10},'Сердце мутанта':{hp:30},'Бронеплита':{def:.15},'Ядро робота':{mine:.4,dmg:.04},'Вечный лёд':{spd:.08,def:.05},'Рог демона':{dmg:.15},
  'Жетон командира':{dmg:.06,def:.06},'Корона королевы':{hp:20,spd:.06},'Древний клык':{dmg:.12,mine:.2},'Череп Долговязого':{def:.18,hp:15},'Сердце Титана':{dmg:.2,hp:40,def:.1}};
const STAT_N={dmg:'Урон',hp:'Здоровье',def:'Защита',spd:'Скорость',mine:'Копка'};
function gearInit(){P.gear=P.gear||{};P.picks=P.picks||{wood:1};if(!P.gear.pick)P.gear.pick='wood';P.gear.t=P.gear.t||[null,null]}
function pickOf(){gearInit();return PICKS.find(p=>p.id===P.gear.pick)||PICKS[0]}
function gearStats(){gearInit();const s={dmg:0,hp:0,def:0,spd:0,mine:0};for(const it of P.gear.t){const b=it&&TROPHY[it];if(b)for(const k in b)s[k]+=b[k]}const pk=pickOf();if(pk.dmg)s.dmg+=pk.dmg;s.def=Math.min(.6,s.def);return s}
function fmtBonus(b){return Object.entries(b).map(([k,v])=>STAT_N[k]+' '+(k==='hp'?'+'+v:'+'+Math.round(v*100)+'%')).join(', ')}
function canCraft(p){P.res=P.res||{};for(const id in p.cost)if((P.res[id]||0)<p.cost[id])return false;return true}
function craftPick(id){const p=PICKS.find(x=>x.id===id);if(!p||P.picks[id]||!canCraft(p))return;for(const k in p.cost)P.res[k]-=p.cost[k];P.picks[id]=1;P.gear.pick=id;SND.buy();toast('Создано: '+p.n,'#8dff8a',1.8);hudBlocks();if(BUILD.on)setPickModel();saveGame()}
// модель кирки в руках в режиме стройки
function pickModel(p){const g=new THREE.Group();g.add(box(.05,.5,.05,0x6a4422,0,-.05,0));const h=new THREE.Group();h.position.set(0,.2,0);
  h.add(box(.34,.07,.07,p.col,0,0,0),box(.08,.06,.06,p.col,-.2,-.03,0),box(.08,.06,.06,p.col,.2,-.03,0));g.add(h);return g}
function setPickModel(){if(BUILD.pm){camera.remove(BUILD.pm);BUILD.pm=null}if(!BUILD.on)return;BUILD.pm=pickModel(pickOf());BUILD.pm.scale.setScalar(.7);BUILD.pm.position.set(.34,-.3,-.6);BUILD.pm.rotation.set(-.3,-1.2,-.35);camera.add(BUILD.pm)}
function gearViewTick(dt){if(WS.model)WS.model.visible=!BUILD.on;if(BUILD.on&&!BUILD.pm)setPickModel();if(!BUILD.on&&BUILD.pm)setPickModel();
  if(BUILD.pm){const sw=INP.fire&&BUILD.tgt?Math.sin(performance.now()/70)*.5:0;BUILD.pm.rotation.x=-.3+sw;BUILD.pm.position.y=-.3+Math.abs(sw)*.03}}
// экран снаряжения (вкладка в инвентаре)
function gearHTML(){gearInit();const s=gearStats(),pk=pickOf(),res=P.res||{};const nm=id=>BT[id].name;
  const statLine=`<div class="stats"><span>⚔ Урон +${Math.round(s.dmg*100)}%</span><span>❤ Здоровье ${maxHp()}</span><span>🛡 Защита ${Math.round(s.def*100)}%</span><span>👟 Скорость +${Math.round(s.spd*100)}%</span><span>⛏ Копка ×${(pk.spd*(1+s.mine)).toFixed(1)}</span></div>`;
  const slot=(i)=>{const it=P.gear.t[i];return `<div class="gslot ${it?'on':''}"><div class="gs1">ТРОФЕЙ ${i+1}</div>${it?`<b>🏆 ${esc(it)}</b><small>${fmtBonus(TROPHY[it]||{})}</small><button class="buy" style="background:#8a2a20" data-gun="${i}">СНЯТЬ</button>`:'<small>пусто — выберите трофей ниже</small>'}</div>`};
  return `<h3>Снаряжение</h3>${statLine}<div class="gslots"><div class="gslot on"><div class="gs1">КИРКА</div><b>⛏ ${pk.n}</b><small>скорость копки ×${pk.spd}${pk.dmg?', урон +'+Math.round(pk.dmg*100)+'%':''}</small></div>${slot(0)}${slot(1)}</div>
  <h3>Кирки</h3><div class="list">${PICKS.map(p=>{const have=P.picks[p.id];const cost=Object.entries(p.cost).map(([id,n])=>`<span style="color:${(res[id]||0)>=n?'#9ef07a':'#ff8a8a'}">${nm(+id)} ${(res[id]||0)}/${n}</span>`).join(' · ');
    return `<div class="item"><div class="ic">⛏</div><div class="nm"><b>${p.n}</b><small>копка ×${p.spd}${p.dmg?' · урон +'+Math.round(p.dmg*100)+'%':''}${have?'':' · нужно: '+cost}</small></div>${P.gear.pick===p.id?'<span class="tag">В РУКАХ</span>':have?`<button class="buy s" data-gpk="${p.id}">ВЗЯТЬ</button>`:`<button class="buy ${canCraft(p)?'s':''}" ${canCraft(p)?'':'disabled style="opacity:.45"'} data-gcr="${p.id}">СОЗДАТЬ</button>`}</div>`}).join('')}</div>
  <h3>Трофеи боссов</h3>${P.items.length?`<div class="list">${[...new Set(P.items)].map(it=>{const on=P.gear.t.includes(it);return `<div class="item"><div class="ic">🏆</div><div class="nm"><b>${esc(it)}</b><small>${fmtBonus(TROPHY[it]||{})||'без бонуса'}</small></div>${on?'<span class="tag">НАДЕТ</span>':`<button class="buy s" data-gt="${esc(it)}">НАДЕТЬ</button>`}</div>`}).join('')}</div>`:'<p class="note">Победите босса, чтобы получить трофей. Трофеи дают бонусы к урону, здоровью, защите, скорости и копке.</p>'}
  <h3>Блоки</h3>${Object.keys(res).filter(id=>res[id]>0).length?`<div class="stats">${Object.keys(res).filter(id=>res[id]>0).map(id=>`<span>${nm(+id)}: ${res[id]}</span>`).join('')}</div>`:'<p class="note">Пока пусто — включите ⛏ и копайте блоки.</p>'}`}
function gearBind(){const b=$('scrBody');const re=()=>showScreen('inv',{tab:'gear'});
  b.querySelectorAll('[data-gpk]').forEach(e=>e.onclick=()=>{P.gear.pick=e.dataset.gpk;SND.buy();if(BUILD.on)setPickModel();re()});
  b.querySelectorAll('[data-gcr]').forEach(e=>e.onclick=()=>{craftPick(e.dataset.gcr);re()});
  b.querySelectorAll('[data-gt]').forEach(e=>e.onclick=()=>{const it=e.dataset.gt;let i=P.gear.t.indexOf(null);if(i<0)i=1;P.gear.t[i]=it;if(P.hp>maxHp())P.hp=maxHp();SND.buy();hudBars();re()});
  b.querySelectorAll('[data-gun]').forEach(e=>e.onclick=()=>{P.gear.t[+e.dataset.gun]=null;if(P.hp>maxHp())P.hp=maxHp();hudBars();re()})}
