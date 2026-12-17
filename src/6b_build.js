// ======================= ДОБЫЧА РЕСУРСОВ И СТРОИТЕЛЬСТВО =======================
// Режим стройки: огонь — копать блок в прицеле, «Поставить» — поставить выбранный блок.
const BUILD={on:false,sel:0,tgt:null,prog:0,key:'',hl:null,ghost:null};
// что выпадает при добыче
const DROP={[B.DOORX]:B.DOORZ,[B.DOORXO]:B.DOORZ,[B.DOORZO]:B.DOORZ,[B.WINX]:B.WINZ,[B.WINXO]:B.WINZ,[B.WINZO]:B.WINZ,[B.GRASS]:B.DIRT,[B.STONE]:B.COBBLE,[B.SNOW]:B.DIRT,[B.ORE]:B.ORE,[B.LEAVES]:B.LEAVES,[B.GLASS]:B.GLASS};
const NO_MINE=new Set([B.BEDROCK,B.BUNKER,B.CHEST,B.WATER,B.LAVA,B.AIR]);
function mineTime(b){const h=BT[b].hard||1;return (b===B.LEAVES||b===B.GLASS?.25:.3+h*.32)/(pickOf().spd*(1+gearStats().mine))}
function resList(){P.res=P.res||{};return Object.keys(P.res).map(Number).filter(id=>P.res[id]>0).sort((a,b)=>a-b)}
function buildInit(){if(BUILD.hl)return;const eg=new THREE.EdgesGeometry(new THREE.BoxGeometry(1.004,1.004,1.004));BUILD.hl=new THREE.LineSegments(eg,new THREE.LineBasicMaterial({color:0x111111}));BUILD.hl.visible=false;scene.add(BUILD.hl);
  BUILD.ghost=new THREE.Mesh(new THREE.BoxGeometry(1,1,1),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.18,depthWrite:false}));BUILD.ghost.visible=false;scene.add(BUILD.ghost)}
function toggleBuild(on){BUILD.on=on!=null?on:!BUILD.on;buildInit();document.body.classList.toggle('building',BUILD.on);$('bBuild').classList.toggle('act',BUILD.on);BUILD.prog=0;
  if(!BUILD.on){BUILD.hl.visible=false;BUILD.ghost.visible=false;$('mineRing').style.display='none'}
  toast(BUILD.on?'Режим стройки: огонь — копать, «Поставить» — строить':'Режим стройки выключен','#ffd23a',1.6);hudBlocks();applyLayout()}
// куда смотрит прицел: блок и соседняя клетка для установки
function buildTarget(){const o=eyePos().clone(),d=camDir(0);let h=rayBlocks(o,d,5.5);const pd=panelLook(5.5);if(pd&&(!h||pd.t<h.t))h={x:pd.x,y:pd.y,z:pd.z,b:pd.b,t:pd.t,face:-1};if(!h)return null;
  const ax=h.face,s=ax===0?Math.sign(d.x):ax===1?Math.sign(d.y):Math.sign(d.z);const p=[h.x,h.y,h.z];if(ax>=0)p[ax]-=s;return {x:h.x,y:h.y,z:h.z,b:h.b,px:p[0],py:p[1],pz:p[2]}}
function buildTick(dt){if(!BUILD.on||GAME.state!=='play'||P.veh){if(BUILD.hl){BUILD.hl.visible=false;BUILD.ghost.visible=false}return}
  const t=buildTarget();BUILD.tgt=t;BUILD.hl.visible=!!t;if(t)BUILD.hl.position.set(t.x+.5,t.y+.5,t.z+.5);
  const ids=resList(),sel=ids[Math.min(BUILD.sel,ids.length-1)];BUILD.ghost.visible=!!(t&&sel&&canPlace(t.px,t.py,t.pz));if(BUILD.ghost.visible)BUILD.ghost.position.set(t.px+.5,t.py+.5,t.pz+.5);
  const ring=$('mineRing');
  if(INP.fire&&t&&!NO_MINE.has(t.b)){const k=t.x+','+t.y+','+t.z;if(k!==BUILD.key){BUILD.key=k;BUILD.prog=0}const need=mineTime(t.b);BUILD.prog+=dt;WS.swing=.15;
    if(Math.random()<dt*10)spawnPart(new V3(t.x+.5,t.y+.5,t.z+.5),new V3((Math.random()-.5)*3,Math.random()*3,(Math.random()-.5)*3),0x9a8a6a,.25,.12);
    ring.style.display='block';ring.style.setProperty('--p',Math.min(1,BUILD.prog/need)*360+'deg');
    if(BUILD.prog>=need){mineBlock(t);BUILD.prog=0;BUILD.key=''}}
  else{BUILD.prog=0;BUILD.key='';ring.style.display='none';if(INP.fire&&t&&NO_MINE.has(t.b)&&t.b!==B.CHEST&&!BUILD.warn){BUILD.warn=1;toast('Этот блок не добыть','#ff8a8a',1);setTimeout(()=>BUILD.warn=0,1500)}}}
function mineBlock(t){const id=DROP[t.b]!=null?DROP[t.b]:t.b;setBlock(t.x,t.y,t.z,B.AIR);SND.hit();if(BT[t.b].door){for(const dy of [1,-1])if(BT[getBlock(t.x,t.y+dy,t.z)].door)setBlock(t.x,t.y+dy,t.z,B.AIR)}
  for(let i=0;i<10;i++)spawnPart(new V3(t.x+.5,t.y+.5,t.z+.5),new V3((Math.random()-.5)*5,Math.random()*4,(Math.random()-.5)*5),0x8a7a5a,.5,.15);
  P.res=P.res||{};const gain=t.b===B.LEAVES&&Math.random()<.5?0:1;if(gain){P.res[id]=(P.res[id]||0)+1}
  // над выбитым блоком висел ли блок лестницы — уберём тоже
  if(getBlock(t.x,t.y+1,t.z)===B.LADDER){}
  hudBlocks();if(gain)flyText('+1 '+BT[id].name)}
function canPlace(x,y,z){const b=getBlock(x,y,z);if(b!==B.AIR&&b!==B.WATER)return false;if(y<1||y>=WH-1)return false;
  const pp=P.pos,r=.3,h=P.crouch?1.5:1.8;if(x+1>pp.x-r&&x<pp.x+r&&z+1>pp.z-r&&z<pp.z+r&&y+1>pp.y&&y<pp.y+h)return false;
  for(const zz of ZS){if(zz.dead)continue;const s=.35*zz.sc;if(x+1>zz.pos.x-s&&x<zz.pos.x+s&&z+1>zz.pos.z-s&&z<zz.pos.z+s&&y+1>zz.pos.y&&y<zz.pos.y+1.8*zz.sc)return false}
  for(const v of VEHS){if(v.dead||!v.placed)continue;if(Math.abs(x+.5-v.pos.x)<1.8&&Math.abs(z+.5-v.pos.z)<2.6&&y<v.pos.y+2.2&&y+1>v.pos.y)return false}return true}
function placeBlock(){if(!BUILD.on){toggleBuild(true);return}const ids=resList();if(!ids.length){toast('Нет блоков — сначала накопайте','#ff8a8a',1.4);return}
  const id=ids[Math.min(BUILD.sel,ids.length-1)],t=BUILD.tgt||buildTarget();if(!t){toast('Наведите прицел на блок рядом','#ff8a8a',1.2);return}
  if(!canPlace(t.px,t.py,t.pz)){toast('Сюда не поставить','#ff8a8a',1);return}
  const d=camDir(0),alongZ=Math.abs(d.z)>Math.abs(d.x);
  if(id===B.DOORZ){if(!canPlace(t.px,t.py+1,t.pz)){toast('Для двери нужно 2 блока в высоту','#ff8a8a',1.2);return}const di=alongZ?B.DOORZ:B.DOORX;setBlock(t.px,t.py,t.pz,di);setBlock(t.px,t.py+1,t.pz,di);P.res[id]--;SND.chest();hudBlocks();return}
  if(id===B.WINZ){setBlock(t.px,t.py,t.pz,alongZ?B.WINZ:B.WINX);P.res[id]--;SND.hit();hudBlocks();return}
  setBlock(t.px,t.py,t.pz,id);P.res[id]--;SND.step&&SND.step();WS.swing=.15;hudBlocks()}
function flyText(s){const e=document.createElement('div');e.className='fly';e.textContent=s;$('hud').appendChild(e);setTimeout(()=>e.remove(),900)}
// панель блоков
function tileIcon(id){const c=document.createElement('canvas');c.width=c.height=32;const g=c.getContext('2d');g.imageSmoothingEnabled=false;const tl=BT[id].tiles[1],img=ATLAS.image;g.drawImage(img,(tl%ATW)*TS,(tl/ATW|0)*TS,TS,TS,0,0,32,32);return c.toDataURL()}
const ICONS={};
function hudBlocks(){const el=$('hBlocks');if(!el)return;const ids=resList();if(BUILD.sel>=ids.length)BUILD.sel=Math.max(0,ids.length-1);
  el.innerHTML=ids.length?ids.map((id,i)=>`<div class="blk ${i===BUILD.sel?'on':''}" data-bi="${i}" title="${BT[id].name}"><img src="${ICONS[id]||(ICONS[id]=tileIcon(id))}"><b>${P.res[id]}</b></div>`).join(''):'<div class="blkE">Накопайте блоки: включите ⛏ и держите огонь на блоке</div>';
  el.querySelectorAll('[data-bi]').forEach(b=>b.addEventListener('pointerdown',e=>{if(GAME.state==='edit')return;e.stopPropagation();e.preventDefault();BUILD.sel=+b.dataset.bi;hudBlocks();const ids2=resList();toast(BT[ids2[BUILD.sel]].name,'#ffd23a',.8)},true))}

// двери и окна: открыть/закрыть кнопкой «Действие»
function panelLook(maxD){const o=eyePos(),d=camDir(0);for(let s=.3;s<=(maxD||3.2);s+=.1){const x=Math.floor(o.x+d.x*s),y=Math.floor(o.y+d.y*s),z=Math.floor(o.z+d.z*s),b=getBlock(x,y,z);
  if(BT[b]&&BT[b].panel)return {x,y,z,b,t:s};if(BT[b]&&BT[b].solid&&!BT[b].transp)return null}return null}
function toggleDoor(p){const nb=OPEN_OF[p.b];if(nb==null)return false;const ys=[p.y];if(BT[p.b].door){if(BT[getBlock(p.x,p.y+1,p.z)].door)ys.push(p.y+1);if(BT[getBlock(p.x,p.y-1,p.z)].door)ys.push(p.y-1)}
  const opening=!BT[p.b].solid?false:true;
  // закрыть нельзя, если внутри стоит игрок
  if(!opening){const r=.3;for(const y of ys)if(p.x+1>P.pos.x-r&&p.x<P.pos.x+r&&p.z+1>P.pos.z-r&&p.z<P.pos.z+r&&y+1>P.pos.y&&y<P.pos.y+1.8){toast('Отойдите из проёма','#ff8a8a',1);return true}}
  for(const y of ys){const b=getBlock(p.x,y,p.z);if(OPEN_OF[b]!=null)setBlock(p.x,y,p.z,OPEN_OF[b])}SND.chest();return true}
