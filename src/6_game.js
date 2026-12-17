// ======================= ИГРА: игрок, бой, зомби, боссы, транспорт, задания =======================
const V3=THREE.Vector3;const _v=new V3(),_v2=new V3(),_v3=new V3();
const GAME={state:'menu',time:DAYLEN*.3,t:0};
const SET=Object.assign({infAmmo:false,sound:true,music:true,quality:1,sens:1,fov:72,tp:false,shadows:false,fps:false,vib:true},JSON.parse(localStorage.getItem('cz_settings')||'{}'));
const saveSet=()=>{try{localStorage.setItem('cz_settings',JSON.stringify(SET))}catch(e){}};
// ---------- игрок ----------
const P={pos:new V3(0,30,2),vel:new V3(),yaw:Math.PI,pitch:0,onGround:false,crouch:false,sprint:false,inWater:false,
  hp:100,armor:0,coins:0,xp:0,level:1,inv:{med:2,grenade:2},items:[],owned:{},cur:'glock',slots:[],upg:{},kills:0,bossKilled:{},
  mis:{idx:0,active:[],done:0},poison:0,burn:0,veh:null,visited:{},dead:false,maxArmor:100,stats:{zk:0,chests:0,dist:0}};
const maxHp=()=>100+(P.upg.hp||0)*20+(P.level-1)*5+gearStats().hp;
const maxArmor=()=>100+(P.upg.armor||0)*20+(P.bonusArmor||0);
Object.defineProperty(P,'maxArmor',{get:maxArmor,set(v){P.bonusArmor=(P.bonusArmor||0)+(v-maxArmor())}});
const xpNeed=l=>Math.round(120*Math.pow(l,1.45));
function giveWeapon(id,silent){if(!P.owned[id]){const w=WBY[id];P.owned[id]={ammo:magOf(w),res:Math.round(w.res*.5)};if(!silent)toast('Новое оружие: '+w.n,RAR[w.r].c)}else{const w=WBY[id];P.owned[id].res=Math.min(w.res,P.owned[id].res+w.mag*3)}}
const magOf=w=>w.mel?0:Math.round(w.mag*(1+(P.upg.mag||0)*.1)*(1+((P.wlv&&P.wlv[w.id])||0)*.1));
function refillAmmo(p,cur){for(const id in P.owned){if(cur&&id!==P.cur)continue;const w=WBY[id];if(!w.mel)P.owned[id].res=w.res}}
// ---------- столкновения ----------
function solidAt(x,y,z){const b=getBlock(x,y,z);return BT[b].solid}
function boxHits(x,y,z,hw,h){for(let bx=Math.floor(x-hw);bx<=Math.floor(x+hw-1e-4);bx++)for(let by=Math.floor(y);by<=Math.floor(y+h-1e-4);by++)for(let bz=Math.floor(z-hw);bz<=Math.floor(z+hw-1e-4);bz++)if(solidAt(bx,by,bz))return true;return false}
// движение тела с шагом на ступеньку (1 блок)
function moveBody(e,dt,hw,h,step){const p=e.pos,v=e.vel;let onG=false;
  // Y
  let ny=p.y+v.y*dt;if(boxHits(p.x,ny,p.z,hw,h)){if(v.y<0){ny=Math.floor(ny)+1;if(boxHits(p.x,ny,p.z,hw,h))ny=p.y;onG=true}else ny=p.y;v.y=0}p.y=ny;
  const tryAx=(ax,d)=>{if(!d)return false;const nx=ax==='x'?p.x+d:p.x,nz=ax==='z'?p.z+d:p.z;if(!boxHits(nx,p.y,nz,hw,h)){p[ax]+=d;return false}
    if(step&&(e.onGround||onG)&&!boxHits(nx,p.y+1.05,nz,hw,h)&&!boxHits(p.x,p.y+1.05,p.z,hw,h)){p.y+=1.05;p[ax]+=d;e.stepped=.12;return false}return true};
  const bx=tryAx('x',v.x*dt),bz=tryAx('z',v.z*dt);if(bx)v.x=0;if(bz)v.z=0;
  if(!onG&&v.y<=0&&boxHits(p.x,p.y-.05,p.z,hw,h))onG=true;e.onGround=onG;e.blocked=bx||bz;return onG}
// ---------- ввод ----------
const INP={mx:0,my:0,lx:0,ly:0,fire:false,aim:false,jump:false,sprint:false,crouch:false,keys:{}};
// ---------- оружие ----------
const WS={cd:0,reload:0,swing:0,recoil:0,spin:0,model:null,modelId:'',flash:null,aimK:0,firing:false,burstHeld:false};
function curW(){return WBY[P.cur]}
function dmgMul(){const w=curW();return (1+(P.upg.dmg||0)*.1)*(1+gearStats().dmg)*(1+((P.wlv&&w&&P.wlv[w.id])||0)*.12)}
function fireInterval(w){return 60/(w.rpm*(1+(P.upg.rate||0)*.06))}
function reloadTime(w){return w.rel*(1-(P.upg.reload||0)*.07)}
function critRoll(){const ch=.08+(P.upg.crit||0)*.02;return Math.random()<ch?1.6+(P.upg.crit||0)*.15:1}
function startReload(){const w=curW(),o=P.owned[P.cur];if(w.mel||WS.reload>0||!o||o.ammo>=magOf(w)||(o.res<=0&&!SET.infAmmo))return;WS.reload=reloadTime(w);SND.reload()}
function switchWeapon(dir){const ids=Object.keys(P.owned).sort((a,b)=>W.indexOf(WBY[a])-W.indexOf(WBY[b]));if(ids.length<2)return;let i=ids.indexOf(P.cur);i=(i+(dir||1)+ids.length)%ids.length;equip(ids[i])}
function equip(id){if(!P.owned[id])return;P.cur=id;WS.reload=0;WS.cd=.3;setViewModel();hudWeapon()}
function setViewModel(){if(WS.model){camera.remove(WS.model)}const w=curW();WS.model=weaponModel(w);WS.model.scale.setScalar(.75);WS.model.position.set(.28,-.26,-.55);camera.add(WS.model);WS.modelId=w.id;
  if(!WS.flash){WS.flash=new THREE.Mesh(new THREE.PlaneGeometry(.25,.25),new THREE.MeshBasicMaterial({color:0xffd27a,transparent:true,opacity:0,depthWrite:false}));}WS.model.add(WS.flash);WS.flash.position.set(0,.02,-(w.cat==='sniper'?1.1:w.cat==='pistol'?.25:.8))}
const TRACERS=[];
function tracer(from,to,col,life){const g=new THREE.BufferGeometry().setFromPoints([from.clone(),to.clone()]);const l=new THREE.Line(g,new THREE.LineBasicMaterial({color:col||0xffe08a,transparent:true,opacity:.9}));scene.add(l);TRACERS.push({o:l,t:life||.06,max:life||.06})}
function camDir(spread){const d=new V3(0,0,-1).applyQuaternion(camera.quaternion);if(spread){const s=spread*Math.PI/180*(WS.aimK>.5?.35:1)*(P.crouch?.7:1);d.x+=(Math.random()-.5)*s*2;d.y+=(Math.random()-.5)*s*2;d.z+=(Math.random()-.5)*s*2;d.normalize()}return d}
function eyePos(){return _v3.set(P.pos.x,P.pos.y+(P.crouch?1.25:1.6),P.pos.z)}
// луч по зомби: голова и тело — коробки
function rayEnts(o,d,maxD,skip){let best=null;for(const z of ZS){if(z.dead||skip&&skip.has(z))continue;const s=z.sc;const dx=z.pos.x-o.x,dz=z.pos.z-o.z;if(dx*dx+dz*dz>(maxD+4)*(maxD+4))continue;
  const boxes=z.spider?[[0,.3*s,.6*s,.9*s,.6,1]]:[[0,1.55*s,.32*s,.5*s,0,1],[0,0,.4*s,1.5*s,0,0]];
  for(const [oy,y0,hw,hh,_,head] of boxes){const lo=[z.pos.x-hw,z.pos.y+y0,z.pos.z-hw],hi=[z.pos.x+hw,z.pos.y+y0+hh,z.pos.z+hw];let t0=0,t1=maxD,ok=true;
    for(let a=0;a<3;a++){const oa=[o.x,o.y,o.z][a],da=[d.x,d.y,d.z][a];if(Math.abs(da)<1e-6){if(oa<lo[a]||oa>hi[a]){ok=false;break}}else{let ta=(lo[a]-oa)/da,tb=(hi[a]-oa)/da;if(ta>tb)[ta,tb]=[tb,ta];t0=Math.max(t0,ta);t1=Math.min(t1,tb);if(t0>t1){ok=false;break}}}
    if(ok&&(!best||t0<best.t))best={z,t:t0,head:!!head&&!z.spider}}}return best}
function tryFire(dt){const w=curW(),o=P.owned[P.cur];if(!w||!o)return;if(WS.cd>0||WS.reload>0)return;
  if(w.mel){WS.cd=60/w.rpm;WS.swing=.25;SND.melee();const e=eyePos(),d=camDir(0);let hit=0;for(const z of ZS){if(z.dead)continue;_v.set(z.pos.x-e.x,z.pos.y+z.sc-e.y,z.pos.z-e.z);const dist=_v.length();if(dist>w.rng+z.sc*.4)continue;_v.normalize();if(_v.dot(d)<.55)continue;
      const c=critRoll();hurtZombie(z,w.d*dmgMul()*c,{crit:c>1,from:e,knock:w.stun?8:3,stun:w.stun});hit++;if(w.id!=='hammer'&&w.id!=='axe'&&hit>=2)break}
    if(!hit){const hb=rayBlocks(e,d,w.rng,true);if(hb)chipFx(hb)}return}
  if(o.ammo<=0){if(o.res>0||SET.infAmmo)startReload();else{SND.empty();WS.cd=.25;toast('Нет патронов — купите в магазине','#ff8a8a',1)}return}
  if(w.spin&&WS.spin<.5){WS.spin+=dt*2;return}
  o.ammo--;WS.cd=fireInterval(w);WS.recoil=Math.min(1,WS.recoil+(w.cat==='sniper'?1:w.cat==='shotgun'?.8:.35));SND.shot(w);if(WS.flash){WS.flash.material.opacity=1;WS.flash.rotation.z=Math.random()*6}
  const e=eyePos().clone();P.pitch+=(w.cat==='sniper'?.03:w.cat==='shotgun'?.035:.006)*(WS.aimK>.5?.5:1);
  if(w.p==='rocket'||w.p==='plasma'){const d=camDir(w.spr);spawnProj({pos:e.clone().addScaledVector(d,.8),vel:d.multiplyScalar(w.p==='rocket'?38:55),dmg:w.d*dmgMul(),boom:w.boom,grav:0,owner:'p',kind:w.p,life:5});hudAmmo();return}
  if(w.p==='fire'){const d=camDir(0);for(const z of ZS){if(z.dead)continue;_v.set(z.pos.x-e.x,z.pos.y+z.sc-e.y,z.pos.z-e.z);const dist=_v.length();if(dist>w.rng)continue;_v.normalize();if(_v.dot(d)<.86)continue;if(!losClear(e,z.pos,z.sc))continue;hurtZombie(z,w.d*dmgMul(),{fire:1});z.burn=3}
    for(let i=0;i<4;i++)spawnPart(e.clone().addScaledVector(d,1.2),d.clone().multiplyScalar(14+Math.random()*6).add(new V3((Math.random()-.5)*3,(Math.random()-.5)*3,(Math.random()-.5)*3)),i%2?0xff7a1a:0xffd23a,.45,.25,true);hudAmmo();return}
  if(w.p==='elec'){const d=camDir(0);let tgt=null,bd=1e9;for(const z of ZS){if(z.dead)continue;_v.set(z.pos.x-e.x,z.pos.y+z.sc-e.y,z.pos.z-e.z);const dist=_v.length();if(dist>w.rng)continue;_v.normalize();if(_v.dot(d)<.9)continue;if(dist<bd&&losClear(e,z.pos,z.sc)){bd=dist;tgt=z}}
    if(!tgt){tracer(e.clone().add(new V3(0,-.2,0)),e.clone().addScaledVector(d,w.rng),0xb59bff,.08)}else{let from=e.clone().add(new V3(0,-.2,0)),cur=tgt,hitSet=new Set();for(let k=0;k<(w.chain||1)&&cur;k++){const to=cur.pos.clone().add(new V3(0,cur.sc,0));zigzag(from,to);hurtZombie(cur,w.d*dmgMul()*critRoll(),{elec:1});hitSet.add(cur);from=to;
      let nx=null,nd=8;for(const z of ZS){if(z.dead||hitSet.has(z))continue;const dd=z.pos.distanceTo(cur.pos);if(dd<nd){nd=dd;nx=z}}cur=nx}}hudAmmo();return}
  for(let i=0;i<w.pel;i++){const d=camDir(w.spr);let maxD=w.rng;const hb=rayBlocks(e,d,maxD,true);const bd=hb?hb.t:maxD;let skip=new Set(),pierced=0;let endT=bd;
    while(true){const he=rayEnts(e,d,bd,skip);if(!he)break;const c=critRoll()*(he.head?2:1);const fall=w.cat==='shotgun'?Math.max(.35,1-he.t/w.rng):1;hurtZombie(he.z,w.d*dmgMul()*c*fall,{crit:c>1,head:he.head,from:e,knock:w.cat==='shotgun'?2.5:w.cat==='sniper'?3:.6});
      skip.add(he.z);endT=he.t;if(!w.pierce||++pierced>3)break}
    const end=e.clone().addScaledVector(d,w.pierce?bd:endT);if(w.p==='laser')tracer(e.clone().add(new V3(.15,-.15,0).applyQuaternion(camera.quaternion)),end,w.col,.09);else if(i===0||Math.random()<.3)tracer(e.clone().add(new V3(.15,-.15,0).applyQuaternion(camera.quaternion)),end,0xffe7a0,.04);
    if(hb&&endT>=bd-.01)chipFx(hb)}
  hudAmmo()}
function zigzag(a,b){const pts=[a.clone()];for(let i=1;i<6;i++){const p=a.clone().lerp(b,i/6);p.x+=(Math.random()-.5)*.6;p.y+=(Math.random()-.5)*.6;p.z+=(Math.random()-.5)*.6;pts.push(p)}pts.push(b.clone());
  const g=new THREE.BufferGeometry().setFromPoints(pts);const l=new THREE.Line(g,new THREE.LineBasicMaterial({color:0xc8b5ff}));scene.add(l);TRACERS.push({o:l,t:.12,max:.12})}
function losClear(e,p,sc){const t=_v2.set(p.x-e.x,p.y+sc-e.y,p.z-e.z);const d=t.length();t.normalize();const hb=rayBlocks(e,t,d,true);return !hb||hb.t>=d-.3}
function glassFx(x,y,z){SND.hit();for(let i=0;i<8;i++)spawnPart(new V3(x+.5,y+.5,z+.5),new V3((Math.random()-.5)*5,Math.random()*4,(Math.random()-.5)*5),0xbfe6ff,.6,.1)}
function chipFx(hb){const c=BLOCK_COL[hb.b]||0x888888;for(let i=0;i<4;i++)spawnPart(new V3(hb.x+.5,hb.y+.5,hb.z+.5).add(new V3((Math.random()-.5),(Math.random()-.5),(Math.random()-.5))),new V3((Math.random()-.5)*4,Math.random()*4,(Math.random()-.5)*4),c,.5,.12)}
const BLOCK_COL={1:0x5a9a3a,2:0x7d583a,3:0x808080,4:0xdbcd96,6:0x684e2e,7:0x3a802c,8:0xaa8250,9:0xa04637,10:0xa5a5a0,11:0xa0d2f0,12:0x343438,13:0x8c949c,14:0xf0f5fa,22:0xebeef0};
// ---------- частицы ----------
const PARTS=[];let PART_G;
function spawnPart(pos,vel,col,life,size,glow){if(PARTS.length>260){const o=PARTS.shift();scene.remove(o.m)}if(!PART_G)PART_G=new THREE.BoxGeometry(1,1,1);
  const m=new THREE.Mesh(PART_G,glow?new THREE.MeshBasicMaterial({color:col,transparent:true}):lam(col));m.scale.setScalar(size||.15);m.position.copy(pos);scene.add(m);PARTS.push({m,vel,life,max:life,glow})}
function updParts(dt){for(let i=PARTS.length-1;i>=0;i--){const p=PARTS[i];p.life-=dt;p.vel.y-=(p.glow?-2:14)*dt;p.m.position.addScaledVector(p.vel,dt);if(p.glow)p.m.material.opacity=Math.max(0,p.life/p.max);if(p.life<=0){scene.remove(p.m);if(p.glow)p.m.material.dispose();PARTS.splice(i,1)}}
  for(let i=TRACERS.length-1;i>=0;i--){const t=TRACERS[i];t.t-=dt;t.o.material.opacity=Math.max(0,t.t/t.max);if(t.t<=0){scene.remove(t.o);t.o.geometry.dispose();t.o.material.dispose();TRACERS.splice(i,1)}}}
// ---------- снаряды ----------
const PROJ=[];
function spawnProj(o){const col={rocket:0x555555,plasma:0x37e0ff,grenade:0x3b4430,bullet:0xffe08a,boss:0xff5a1a,ice:0xbfeeff,poison:0x9bff3a,web:0xffffff,rock:0x6a5a4a}[o.kind]||0xffffff;
  const size={rocket:.25,plasma:.35,grenade:.22,bullet:.12,boss:.6,ice:.5,poison:.5,rock:.9}[o.kind]||.3;
  o.m=new THREE.Mesh(boxG(size,size,size),o.kind==='plasma'||o.kind==='boss'||o.kind==='ice'||o.kind==='poison'?new THREE.MeshBasicMaterial({color:col}):lam(col));o.m.position.copy(o.pos);scene.add(o.m);PROJ.push(o)}
function updProj(dt){for(let i=PROJ.length-1;i>=0;i--){const p=PROJ[i];p.life-=dt;p.vel.y-=(p.grav||0)*dt;const step=p.vel.clone().multiplyScalar(dt);const n=Math.max(1,Math.ceil(step.length()/.4));let hit=false;
    for(let k=0;k<n&&!hit;k++){p.pos.addScaledVector(step,1/n);
      {const gx=Math.floor(p.pos.x),gy=Math.floor(p.pos.y),gz=Math.floor(p.pos.z);if(getBlock(gx,gy,gz)===B.GLASS){if(p.boom||p.kind==='rock'){setBlock(gx,gy,gz,B.AIR);glassFx(gx,gy,gz)}else continue}}
      if(solidAt(Math.floor(p.pos.x),Math.floor(p.pos.y),Math.floor(p.pos.z))){if(p.kind==='grenade'){p.pos.addScaledVector(step,-1/n);const bl=new V3(Math.floor(p.pos.x),0,0);p.vel.multiplyScalar(-.35);p.vel.y=Math.abs(p.vel.y);continue}hit=true;break}
      if(p.owner==='p'&&p.kind!=='grenade'){for(const z of ZS){if(z.dead)continue;const s=z.sc;if(Math.abs(p.pos.x-z.pos.x)<.5*s&&Math.abs(p.pos.z-z.pos.z)<.5*s&&p.pos.y>z.pos.y&&p.pos.y<z.pos.y+1.95*s){hit=true;if(!p.boom)hurtZombie(z,p.dmg,{});break}}}
      if(p.owner==='z'){const dx=p.pos.x-P.pos.x,dz=p.pos.z-P.pos.z,dy=p.pos.y-(P.pos.y+.9);if(dx*dx+dz*dz<.5&&Math.abs(dy)<1.1){hit=true;if(!p.boom){hurtPlayer(p.dmg,p.kind);if(p.kind==='ice')P.slow=2.5;if(p.kind==='poison')P.poison=5}}}
      if(P.veh&&p.owner==='z'){const v=P.veh;if(Math.abs(p.pos.x-v.pos.x)<VT[v.t].w&&Math.abs(p.pos.z-v.pos.z)<VT[v.t].l/2&&p.pos.y<v.pos.y+VT[v.t].h+.5){hit=true;hurtVehicle(v,p.dmg)}}}
    p.m.position.copy(p.pos);p.m.rotation.x+=dt*6;if(p.kind==='rocket'&&Math.random()<.7)spawnPart(p.pos.clone(),new V3((Math.random()-.5),(Math.random()-.5)+.5,(Math.random()-.5)),0xbbbbbb,.6,.2,true);
    if(p.kind==='plasma'||p.kind==='boss')if(Math.random()<.5)spawnPart(p.pos.clone(),new V3(0,0,0),p.kind==='plasma'?0x37e0ff:0xff7a1a,.25,.2,true);
    if(hit||p.life<=0){if(p.boom)explode(p.pos,p.boom,p.dmg,p.owner);scene.remove(p.m);PROJ.splice(i,1)}}}
function throwGrenade(){if(P.inv.grenade<=0){toast('Нет гранат','#ff8a8a',1);return}P.inv.grenade--;const d=camDir(0);spawnProj({pos:eyePos().clone().addScaledVector(d,.6),vel:d.multiplyScalar(17).add(new V3(0,4,0)),dmg:180*dmgMul(),boom:4.5,grav:18,owner:'p',kind:'grenade',life:2.4});SND.melee();hudInv()}
function explode(pos,r,dmg,owner){SND.boom(pos.distanceTo(P.pos));shake(Math.max(0,1-pos.distanceTo(P.pos)/30)*.6);
  for(let i=0;i<26;i++)spawnPart(pos.clone(),new V3((Math.random()-.5)*12,Math.random()*10,(Math.random()-.5)*12),[0xff7a1a,0xffd23a,0x555555][i%3],.7+Math.random()*.4,.3+Math.random()*.3,i%3<2);
  if(owner==='p'){for(const z of ZS){if(z.dead)continue;const d=z.pos.distanceTo(pos);if(d<r+z.sc*.5)hurtZombie(z,dmg*(1-d/(r+z.sc)*.6),{knock:6,from:pos})}}
  {const d=_v.set(P.pos.x,P.pos.y+.9,P.pos.z).distanceTo(pos);if(d<r)hurtPlayer((owner==='p'?.35:1)*dmg*(1-d/r)*(owner==='p'?.5:1),'boom')}
  // разрушаемые блоки
  const br=Math.min(3,r*.55);for(let x=Math.floor(pos.x-br);x<=pos.x+br;x++)for(let y=Math.floor(pos.y-br);y<=pos.y+br;y++)for(let z=Math.floor(pos.z-br);z<=pos.z+br;z++){
    if((x+.5-pos.x)**2+(y+.5-pos.y)**2+(z+.5-pos.z)**2>br*br)continue;const b=getBlock(x,y,z);if(!b||b===B.WATER||b===B.CHEST)continue;if(BT[b].hard>=9)continue;if(Math.random()<.85/BT[b].hard*1.4)setBlock(x,y,z,B.AIR)}
  for(const v of VEHS){const d=v.pos.distanceTo(pos);if(d<r+2)hurtVehicle(v,dmg*.6*(1-d/(r+2)))}}
let shakeK=0;function shake(k){shakeK=Math.min(1.2,shakeK+k)}
// ---------- урон игроку ----------
function hurtPlayer(d,kind){if(P.dead||GAME.godT>0||GAME.state!=='play')return;if(P.veh){const v=P.veh;hurtVehicle(v,d);d*=v.t==='armored'?.1:.35}d*=1-gearStats().def;
  if(P.armor>0){const a=Math.min(P.armor,d*.6);P.armor-=a;d-=a}P.hp-=d;SND.hurt();hurtFlash(Math.min(1,d/30));if(SET.vib)try{navigator.vibrate&&navigator.vibrate(30)}catch(e){}
  if(P.hp<=0){P.hp=0;die()}hudBars()}
function die(){P.dead=true;GAME.state='dead';const lost=Math.floor(P.coins*.1);P.coins-=lost;if(P.veh)exitVehicle();
  showScreen('dead',{lost});saveGame()}
function respawn(){P.dead=false;P.hp=maxHp();P.poison=P.burn=0;let best=POI[0],bd=1e9;for(const p of POI)if(p.safe){const d=Math.hypot(p.x-P.pos.x,p.z-P.pos.z);if(d<bd){bd=d;best=p}}
  P.pos.set(best.x+.5,heightAt(best.x,best.z)+40,best.z+3.5);P.vel.set(0,0,0);GAME.spawnFall=true;GAME.godT=3;for(const z of ZS)if(!z.boss&&z.pos.distanceTo(P.pos)<40)z.dead=true;GAME.state='play';hideScreens();hudAll()}
// ---------- зомби ----------
const ZS=[];
function tierAt(x,z){return Math.min(10,Math.floor(Math.hypot(x,z)/110))}
function pickType(tier,night){const pool=[['slow',6],['fast',tier>=0?2:0],['spider',tier>=1?1.5:.3],['armored',tier>=1?2:0],['poison',tier>=1?1.5:0],['fire',tier>=2?1.5:0],['soldier',tier>=2?1.5:0],['big',tier>=3?1:tier>=1?.25:0],['mutant',tier>=3?1.2:tier>=2?.3:0]];
  if(night)pool.push(['night',4],['fast',2]);let s=0;for(const [,w] of pool)s+=w;let r=Math.random()*s;for(const [t,w] of pool){r-=w;if(r<=0)return t}return 'slow'}
function spawnZombie(type,x,y,z,o){o=o||{};const T=ZT[type],tier=o.tier!=null?o.tier:tierAt(x,z);const elite=!!o.elite;const k=1+tier*.35;
  const m=zombieModel(type,elite?{sc:T.sc*1.35,glow:0xffcc22}:{});m.position.set(x,y,z);scene.add(m);
  const hp=T.hp*k*(elite?6:1);const zo={type,T,m,pos:m.position,vel:new V3(),yaw:Math.random()*6,hp,maxHp:hp,tier,elite,sc:T.sc*(elite?1.35:1),spd:T.spd*.85*(tier===0?.72:tier===1?.85:1)*(1+tier*.04)*(.9+Math.random()*.2),dmg:T.dmg*(1+tier*.2)*(elite?1.8:1),
    coin:Math.round(T.coin*(1+tier*.25))*(elite?1:1),atk:0,ph:Math.random()*6,orbit:Math.random()*Math.PI*2,spider:!!T.spider,armor:T.armor||0,shootT:2+Math.random()*2,groanT:3+Math.random()*8,burn:0,boss:null,leapT:3};
  if(elite){zo.coin=250;zo.name='Мини-босс: '+T.n}
  ZS.push(zo);return zo}
function spawnBoss(id){const b=BOSSES[id],L=LAIRS[id];const y=Math.max(L.y,surfaceY(L.x,L.z,L.y+8)+1);const m=bossModel(id);m.position.set(L.x+.5,y,L.z+.5);scene.add(m);
  const z={type:'boss',T:b,m,pos:m.position,vel:new V3(),yaw:0,hp:b.hp,maxHp:b.hp,tier:10,sc:b.sc,spd:b.spd,dmg:b.dmg,coin:b.coin,atk:0,ph:0,spider:!!b.spider,armor:.1,boss:id,abT:3,leapT:4,shootT:2,groanT:2,burn:0,name:b.n,orbit:0};
  ZS.push(z);GAME.boss=z;SND.boss();toast('БОСС: '+b.n,'#ff5a5a',2);showBossBar(z);return z}
function hurtZombie(z,d,o){o=o||{};if(z.dead)return;if(z.armor)d*=1-z.armor*(o.elec||o.fire?.3:1);d=Math.max(1,d);z.hp-=d;z.hitT=.12;
  if(o.knock&&o.from&&!z.boss){_v.set(z.pos.x-o.from.x,0,z.pos.z-o.from.z).normalize();z.vel.x+=_v.x*o.knock;z.vel.z+=_v.z*o.knock;z.vel.y=Math.max(z.vel.y,o.knock*.4)}
  if(o.stun)z.stun=.8;
  dmgNum(z.pos.clone().add(new V3(0,2*z.sc+.2,0)),Math.round(d),o.crit||o.head?'#ffd23a':'#ffffff');(o.head?SND.head:SND.hit)();hitMarker(o.head||o.crit);
  for(let i=0;i<3;i++)spawnPart(z.pos.clone().add(new V3(0,z.sc*1.3,0)),new V3((Math.random()-.5)*4,Math.random()*4,(Math.random()-.5)*4),z.T.col?z.T.col[0]:0x5a9a3a,.5,.12);
  if(z.boss)updBossBar(z);if(z.hp<=0)killZombie(z)}
function killZombie(z){z.dead=true;if(!z.boss){const pp=P.veh?P.veh.pos:P.pos;zsPlay('death',Math.hypot(z.pos.x-pp.x,z.pos.z-pp.z),{gap:.2,rate:z.sc>1.4?.8:1})}P.kills++;P.stats.zk++;const gain=z.coin;dropCoins(z.pos.clone().add(new V3(0,1,0)),gain);if(z.boss||z.elite||Math.random()<.28)dropAmmo(z.pos.clone().add(new V3(0,1,0)),z.boss?3:z.elite?2:1);if(z.boss||Math.random()<(z.elite?.12:.03))dropMed(z.pos.clone().add(new V3(0,1.2,0)));addXP(Math.round(gain*2+5));
  for(let i=0;i<12;i++)spawnPart(z.pos.clone().add(new V3(0,z.sc,0)),new V3((Math.random()-.5)*6,Math.random()*6,(Math.random()-.5)*6),z.T.col[i%3],.8,.18*z.sc);
  if(z.T.burn&&!z.boss)explode(z.pos.clone().add(new V3(0,1,0)),2.5,15,'z');
  missionEvent('kill',z);
  if(z.boss){const b=BOSSES[z.boss];P.bossKilled[z.boss]=1;GAME.boss=null;hideBossBar();giveWeapon(b.wep);P.items.push(b.item);toast('Босс повержен! +'+b.coin+' монет, '+WBY[b.wep].n+', «'+b.item+'»','#ffd23a',4);SND.level();
    P.inv.med+=3;P.inv.grenade+=3;if(b.final)setTimeout(()=>showScreen('victory'),1500);saveGame()}
  scene.remove(z.m)}
const AMMOS=[];
// коробка патронов из зомби — подходит к оружию, которое у игрока есть
function dropMed(pos){const m=new THREE.Group();m.add(box(.4,.3,.3,0xf2f2f2,0,0,0),box(.08,.22,.02,0xd22a2a,0,0,.16,{emissive:0x661010}),box(.22,.08,.02,0xd22a2a,0,0,.16,{emissive:0x661010}),box(.08,.22,.02,0xd22a2a,0,0,-.16,{emissive:0x661010}),box(.22,.08,.02,0xd22a2a,0,0,-.16,{emissive:0x661010}));m.position.copy(pos);scene.add(m);
  AMMOS.push({m,pos:m.position,vel:new V3((Math.random()-.5)*3,5,(Math.random()-.5)*3),n:0,med:1,t:0})}
function dropAmmo(pos,n){const m=new THREE.Group();m.add(box(.42,.3,.3,0x3d5a2a,0,0,0),box(.44,.06,.32,0x2a3a1a,0,.13,0),box(.16,.1,.02,0xffcc22,0,0,.16,{emissive:0x664400}));m.position.copy(pos);scene.add(m);
  AMMOS.push({m,pos:m.position,vel:new V3((Math.random()-.5)*3,5,(Math.random()-.5)*3),n,t:0})}
function updAmmo(dt){for(let i=AMMOS.length-1;i>=0;i--){const a=AMMOS[i];a.t+=dt;const dx=P.pos.x-a.pos.x,dy=P.pos.y+.8-a.pos.y,dz=P.pos.z-a.pos.z,d=Math.hypot(dx,dy,dz);
    if(d<3.5&&a.t>.4){a.vel.set(dx,dy,dz).normalize().multiplyScalar(12);a.pos.addScaledVector(a.vel,dt)}
    else{a.vel.y-=18*dt;a.pos.addScaledVector(a.vel,dt);if(solidAt(Math.floor(a.pos.x),Math.floor(a.pos.y-.2),Math.floor(a.pos.z))){a.pos.y=Math.floor(a.pos.y-.2)+1.2;a.vel.set(0,0,0)}}
    a.m.rotation.y+=dt*2;a.m.position.y+=Math.sin(a.t*4)*.003;
    if(d<1.2){if(a.med){P.inv.med++;toast('+1 аптечка','#ff8a8a',1.4);SND.chest();hudAll()}else pickAmmo(a.n);scene.remove(a.m);AMMOS.splice(i,1)}else if(a.t>45){scene.remove(a.m);AMMOS.splice(i,1)}}}
function pickAmmo(n){const ids=Object.keys(P.owned).filter(id=>!WBY[id].mel);if(!ids.length)return;const got=[];
  for(let k=0;k<n;k++){// чаще — патроны к оружию в руках
    let id=!WBY[P.cur].mel&&Math.random()<.6?P.cur:ids[Math.random()*ids.length|0];const w=WBY[id],o=P.owned[id];const add=Math.max(1,Math.round(magOf(w)*(1+Math.random())));
    const before=o.res;o.res=Math.min(w.res,o.res+add);if(o.res>before)got.push(w.n+' +'+(o.res-before));else if(o.ammo<magOf(w)){o.ammo=magOf(w);got.push(w.n+': полный магазин')}}
  SND.reload();if(got.length)toast('Патроны: '+got.join(', '),'#b8ff8a',2);else toast('Патроны: запас уже полный','#aab4dd',1.2);hudAmmo()}
const COINS=[];
function dropCoins(pos,total){const n=Math.min(12,Math.max(1,Math.round(total/10)));let left=total;for(let i=0;i<n;i++){const v=i===n-1?left:Math.floor(total/n);left-=v;const m=coinMesh();m.position.copy(pos);scene.add(m);
  COINS.push({m,pos:m.position,vel:new V3((Math.random()-.5)*5,4+Math.random()*3,(Math.random()-.5)*5),v,t:0})}}
function updCoins(dt){for(let i=COINS.length-1;i>=0;i--){const c=COINS[i];c.t+=dt;const dx=P.pos.x-c.pos.x,dy=P.pos.y+1-c.pos.y,dz=P.pos.z-c.pos.z,d=Math.hypot(dx,dy,dz);
    if((d<7&&c.t>.5)||c.t>25){c.vel.set(dx,dy,dz).normalize().multiplyScalar(Math.max(14,30-d*2));c.pos.addScaledVector(c.vel,dt)}
    else{c.vel.y-=18*dt;c.pos.addScaledVector(c.vel,dt);if(solidAt(Math.floor(c.pos.x),Math.floor(c.pos.y-.2),Math.floor(c.pos.z))){c.pos.y=Math.floor(c.pos.y-.2)+1.2;c.vel.y=Math.abs(c.vel.y)*.35;c.vel.x*=.6;c.vel.z*=.6}}
    c.m.rotation.z+=dt*6;if(d<1.2||c.t>30){P.coins+=c.v;S_coinAnim(c.v);SND.coin();missionEvent('coins',c.v);scene.remove(c.m);COINS.splice(i,1)}}}
function addXP(x){P.xp+=x;while(P.xp>=xpNeed(P.level)){P.xp-=xpNeed(P.level);P.level++;P.hp=maxHp();toast('Новый уровень '+P.level+'! Здоровье восстановлено','#8dff8a',2.5);SND.level()}hudLevel()}
function updZombies(dt){const night=isNight(GAME.time),pp=P.veh?P.veh.pos:P.pos;
  for(let i=ZS.length-1;i>=0;i--){const z=ZS[i];if(z.dead){if(z.m.parent)scene.remove(z.m);ZS.splice(i,1);continue}
    const dx=pp.x-z.pos.x,dz=pp.z-z.pos.z,dist=Math.hypot(dx,dz),dy=pp.y-z.pos.y;
    if(!z.boss&&dist>90){scene.remove(z.m);ZS.splice(i,1);continue}
    if(z.boss&&dist>140){scene.remove(z.m);ZS.splice(i,1);GAME.boss=null;hideBossBar();continue}
    if(!chunkReady(z.pos.x,z.pos.z)){continue}
    if(z.T.nightOnly&&!night){z.hp-=dt*20;if(z.hp<=0){z.dead=true;continue}}
    if(z.burn>0){z.burn-=dt;z.hp-=dt*12;if(Math.random()<.3)spawnPart(z.pos.clone().add(new V3(0,z.sc,0)),new V3(0,2,0),0xff7a1a,.4,.2,true);if(z.hp<=0){killZombie(z);continue}}
    if(z.hitT>0)z.hitT-=dt;if(z.stun>0){z.stun-=dt}
    const detect=(night?48:34)+(z.boss?40:0);const chase=dist<detect||z.boss||z.alerted;if(chase&&!z.yelled&&!z.boss&&dist<22){z.yelled=1;if(Math.random()<.6)zsPlay('scream',dist,{gap:1.2,rate:z.sc>1.4?.8:1})}
    let tx=0,tz=0;
    if(chase&&!(z.stun>0)){// окружение: каждый зомби подходит со своей стороны
      let gx=pp.x,gz=pp.z;if(dist>2.2&&dist<9&&!z.boss){const a=z.orbit;gx+=Math.cos(a)*1.4;gz+=Math.sin(a)*1.4}
      tx=gx-z.pos.x;tz=gz-z.pos.z;const l=Math.hypot(tx,tz)||1;tx/=l;tz/=l}
    else{z.wT=(z.wT||0)-dt;if(z.wT<=0){z.wT=2+Math.random()*4;z.wa=Math.random()*6.28;z.wm=Math.random()<.6}if(z.wm){tx=Math.cos(z.wa)*.35;tz=Math.sin(z.wa)*.35}}
    let spd=z.spd*(z.boss&&z.charge>0?3:1);if(P.veh&&dist<4)spd*=.6;
    // отталкивание от соседей
    for(const o of ZS){if(o===z||o.dead)continue;const ax=z.pos.x-o.pos.x,az=z.pos.z-o.pos.z,ad=ax*ax+az*az,mr=(z.sc+o.sc)*.45;if(ad<mr*mr&&ad>1e-4){const k=(mr-Math.sqrt(ad))*3;tx+=ax*k;tz+=az*k}}
    const tv=Math.hypot(tx,tz);const acc=10*dt;z.vel.x+=((tx*spd)-z.vel.x)*Math.min(1,acc);z.vel.z+=((tz*spd)-z.vel.z)*Math.min(1,acc);
    if(tv>.05)z.yaw=Math.atan2(tx,tz);z.vel.y-=24*dt;
    const hw=z.spider?.5*z.sc:.3*z.sc,h=z.spider?.9*z.sc:1.9*z.sc;
    if(dist<70){moveBody(z,dt,Math.min(hw,.9),Math.min(h,6),true);if(z.blocked&&chase){if(z.spider||z.T.climb)z.vel.y=4;else if(z.onGround)z.vel.y=8}}
    else{z.pos.x+=z.vel.x*dt;z.pos.z+=z.vel.z*dt;const sy=surfaceY(Math.floor(z.pos.x),Math.floor(z.pos.z),Math.floor(z.pos.y)+3);z.pos.y=sy+1}
    if(z.pos.y<-5){z.dead=true;continue}
    // вода
    const inW=getBlock(Math.floor(z.pos.x),Math.floor(z.pos.y+.5),Math.floor(z.pos.z))===B.WATER;if(inW){z.vel.y=Math.max(z.vel.y,1.5)}
    z.m.rotation.y=z.yaw;z.ph+=dt*Math.hypot(z.vel.x,z.vel.z)*2.2;animWalk(z.m,z.ph,1);
    if(z.hitT>0)z.m.position.y+=.0;
    // атака вблизи
    z.atk-=dt;const reach=1.25+z.sc*.45;if(chase&&dist<reach&&Math.abs(dy)<2.2*z.sc&&z.atk<=0&&!(z.stun>0)){z.atk=z.boss?1.4:1.05;hurtPlayer(z.dmg,'melee');
      if(z.T.poison)P.poison=Math.max(P.poison,4);if(z.T.burn)P.burn=Math.max(P.burn,3);const u=z.m.userData;if(u.aL){u.aL.rotation.x=-2.2;u.aR.rotation.x=-2.2}}
    // стрелки
    if(z.T.ranged&&chase&&dist<24&&dist>4){z.shootT-=dt;if(z.shootT<=0){z.shootT=1.8+Math.random();const o=z.pos.clone().add(new V3(0,1.5*z.sc,0));const d=new V3(pp.x-o.x,pp.y+1.2-o.y,pp.z-o.z).normalize();d.x+=(Math.random()-.5)*.08;d.y+=(Math.random()-.5)*.05;if(losClear(o,new V3(pp.x,pp.y,pp.z),1)){spawnProj({pos:o,vel:d.multiplyScalar(30),dmg:z.dmg*.8,owner:'z',kind:'bullet',life:2});SND.shot(WBY.glock)}}}
    // прыжок мутанта
    if(z.T.leap&&chase&&dist<12&&dist>4&&z.onGround){z.leapT-=dt;if(z.leapT<=0){z.leapT=3;z.vel.y=9;z.vel.x=dx/dist*12;z.vel.z=dz/dist*12}}
    z.groanT-=dt;if(z.groanT<=0){z.groanT=5+Math.random()*10;if(dist<30&&!zsPlay(zsSlotFor(z),dist,{rate:z.sc>1.4?.8:1,gap:.25}))SND.groan(dist)}
    if(z.boss)bossAI(z,dt,dist,dx,dz,pp)}}
function later(fn,ms){const go=()=>{if(GAME.state==='play')fn();else if(GAME.state!=='menu')setTimeout(go,200)};setTimeout(go,ms)}
function bossAI(z,dt,dist,dx,dz,pp){const b=BOSSES[z.boss];if(z.charge>0)z.charge-=dt;z.abT-=dt;if(z.abT>0||dist>40)return;z.abT=2.5+Math.random()*2;
  const ab=b.ab[Math.random()*b.ab.length|0];const o=z.pos.clone().add(new V3(0,1.6*z.sc,0)),aim=new V3(pp.x-o.x,pp.y+1-o.y,pp.z-o.z).normalize();
  if(ab==='summon'){for(let i=0;i<3+(b.final?3:0);i++){const a=Math.random()*6.28;spawnZombie(pickType(Math.min(10,z.tier),isNight(GAME.time)),z.pos.x+Math.cos(a)*4,z.pos.y+1,z.pos.z+Math.sin(a)*4,{tier:6}).alerted=true}toast(b.n+' призывает подмогу!','#ff8a8a',1.5)}
  else if(ab==='scream'){toast(b.n+' кричит!','#ff8a5a',1.2);SND.boss();shake(.7);for(let k=0;k<3;k++)later(()=>{if(z.dead)return;for(let i=0;i<36;i++){const a2=i/36*6.28;spawnPart(o.clone(),new V3(Math.cos(a2)*18,(Math.random()-.5)*3,Math.sin(a2)*18),k%2?0xffffff:0xff5a3a,.8,.3)}},k*220);
    later(()=>{if(z.dead)return;const d=Math.hypot(pp.x-z.pos.x,pp.z-z.pos.z);if(d<24&&losClear(o,P.pos,1)){hurtPlayer(z.dmg*(1-d/40),'scream');if(!P.veh){P.vel.x+=(pp.x-z.pos.x)/Math.max(1,d)*14;P.vel.z+=(pp.z-z.pos.z)/Math.max(1,d)*14;P.vel.y=Math.max(P.vel.y,5)}}},350)}
  else if(ab==='slam'){z.vel.y=10;later(()=>{if(z.dead)return;explodeRing(z.pos.clone(),6+z.sc,z.dmg*1.2)},700)}
  else if(ab==='charge'||ab==='leap'){z.charge=1.2;if(ab==='leap'&&dist<25){z.vel.y=12;z.vel.x=dx/dist*16;z.vel.z=dz/dist*16}}
  else if(ab==='shoot'){for(let k=0;k<5;k++)later(()=>{if(z.dead)return;const d=aim.clone();d.x+=(Math.random()-.5)*.1;spawnProj({pos:o.clone(),vel:d.multiplyScalar(32),dmg:z.dmg*.4,owner:'z',kind:'bullet',life:2})},k*150)}
  else if(ab==='rockets'){for(let k=0;k<3;k++)later(()=>{if(z.dead)return;const d=aim.clone();d.x+=(Math.random()-.5)*.25;d.z+=(Math.random()-.5)*.25;spawnProj({pos:o.clone().add(new V3(0,1,0)),vel:d.multiplyScalar(22),dmg:z.dmg*1.1,boom:3,owner:'z',kind:'rocket',life:4})},k*300)}
  else if(ab==='laser'){for(let k=0;k<12;k++)later(()=>{if(z.dead)return;const d=new V3(pp.x-o.x,pp.y+1-o.y,pp.z-o.z).normalize();tracer(o.clone(),o.clone().addScaledVector(d,Math.min(40,dist+2)),0xff2a2a,.08);if(Math.random()<.5&&losClear(o,P.pos,1))hurtPlayer(z.dmg*.15,'laser')},k*80)}
  else if(ab==='fire'||ab==='ice'||ab==='poison'||ab==='throw'||ab==='grenade'){const kind=ab==='fire'?'boss':ab==='ice'?'ice':ab==='poison'?'poison':ab==='throw'?'rock':'grenade';
    for(let k=0;k<(ab==='throw'?1:3);k++){const d=aim.clone();d.x+=(Math.random()-.5)*.2;spawnProj({pos:o.clone(),vel:d.multiplyScalar(ab==='throw'?20:18).add(new V3(0,ab==='throw'||ab==='grenade'?5:0,0)),dmg:z.dmg*.7,boom:ab==='throw'||ab==='grenade'?3.5:2,grav:ab==='throw'||ab==='grenade'?14:0,owner:'z',kind,life:4})}}}
function explodeRing(pos,r,dmg){SND.boom(pos.distanceTo(P.pos));shake(.5);for(let i=0;i<30;i++){const a=i/30*6.28;spawnPart(pos.clone().add(new V3(Math.cos(a)*1.5,.3,Math.sin(a)*1.5)),new V3(Math.cos(a)*r*1.5,2,Math.sin(a)*r*1.5),0x8a7a6a,.6,.35)}
  const d=Math.hypot(P.pos.x-pos.x,P.pos.z-pos.z);if(d<r&&Math.abs(P.pos.y-pos.y)<3)hurtPlayer(dmg*(1-d/r*.5),'slam')}
let spawnT=0;
function spawner(dt){spawnT-=dt;if(spawnT>0)return;spawnT=.8;const night=isNight(GAME.time);const cap=Math.round((night?20:13)*[.6,1,1.3][SET.quality]);let n=0;for(const z of ZS)if(!z.boss)n++;if(n>=cap)return;
  const pp=P.veh?P.veh.pos:P.pos;const a=Math.random()*6.28,r=24+Math.random()*24;const x=Math.floor(pp.x+Math.cos(a)*r),z=Math.floor(pp.z+Math.sin(a)*r);if(!chunkReady(x,z))return;if(inSafe(x,z))return;
  const top=surfaceY(x,z,Math.min(WH-1,Math.floor(pp.y)+16));if(!top)return;const b=getBlock(x,top,z);if(b===B.WATER||b===B.LAVA)return;if(solidAt(x,top+1,z)||solidAt(x,top+2,z))return;
  if(Math.abs(top-pp.y)>14)return;const tier=tierAt(x,z);const elite=tier>=2&&Math.random()<.03;const t=pickType(tier,night);spawnZombie(t,x+.5,top+1,z+.5,{elite})}
function bossCheck(){const pp=P.veh?P.veh.pos:P.pos;if(GAME.boss)return;for(const id in BOSSES){if(P.bossKilled[id])continue;const L=LAIRS[id];if(!L)continue;if(Math.hypot(pp.x-L.x,pp.z-L.z)<45&&chunkReady(L.x,L.z)){spawnBoss(id);return}}}
// ---------- транспорт ----------
const VEHS=[];
function initVehicles(saved){for(const v of VEHS)scene.remove(v.m);VEHS.length=0;const src=saved&&saved.length?saved:VEH_SPAWNS.map(s=>({t:s.t,x:s.x+.5,z:s.z+.5,y:0,a:s.a,hp:VT[s.t].hp}));
  for(const s of src){const m=vehicleModel(s.t);m.visible=false;scene.add(m);VEHS.push({t:s.t,m,pos:m.position,a:s.a||0,v:0,vy:0,hp:s.hp||VT[s.t].hp,placed:!!s.y,dead:false});m.position.set(s.x,s.y||0,s.z)}}
function updVehicles(dt){for(const v of VEHS){if(!v.placed){if(chunkReady(v.pos.x,v.pos.z)){v.pos.y=surfaceY(Math.floor(v.pos.x),Math.floor(v.pos.z))+1;v.placed=true;v.m.visible=true}else continue}
  v.m.visible=true;if(v.dead)continue;
  if(P.veh===v)driveVehicle(v,dt);else{v.v*=Math.pow(.2,dt);if(Math.abs(v.v)>.1)driveVehicle(v,dt,true)}
  v.m.position.copy(v.pos);v.m.rotation.y=v.a}}
function groundUnder(x,z,y){for(let k=Math.floor(y+1.2);k>Math.floor(y)-6;k--){if(solidAt(Math.floor(x),k,Math.floor(z)))return k+1}return null}
function driveVehicle(v,dt,coast){const T=VT[v.t];if(!coast){const th=-INP.my,st=INP.mx;const max=T.spd*(1+(P.upg.speed||0)*.02);
    if(th>0.1)v.v+=(max-v.v)*Math.min(1,dt*.9*th);else if(th<-.1)v.v+=(-max*.4-v.v)*Math.min(1,dt*1.2*-th);else v.v*=Math.pow(.5,dt);
    const steer=st*Math.min(1,Math.abs(v.v)/6)*1.9*(v.v<0?-1:1);v.a-=steer*dt;if(Math.random()<dt*8)SND.engine()}
  const nx=v.pos.x-Math.sin(v.a)*v.v*dt,nz=v.pos.z-Math.cos(v.a)*v.v*dt;
  // проверяем перед машиной: стена выше 1 блока — удар
  const fx=nx-Math.sin(v.a)*T.l*.45*Math.sign(v.v||1),fz=nz-Math.cos(v.a)*T.l*.45*Math.sign(v.v||1);const g=groundUnder(fx,fz,v.pos.y);
  if(g!==null&&g-v.pos.y>1.1||solidAt(Math.floor(fx),Math.floor(v.pos.y+1),Math.floor(fz))){if(Math.abs(v.v)>12){hurtVehicle(v,Math.abs(v.v)*3);shake(.3)}v.v*=-.25}else{v.pos.x=nx;v.pos.z=nz}
  const gy=groundUnder(v.pos.x,v.pos.z,v.pos.y);v.vy-=25*dt;v.pos.y+=v.vy*dt;if(gy!==null&&v.pos.y<=gy){v.pos.y+=(gy-v.pos.y)*Math.min(1,dt*12);v.vy=0}
  if(getBlock(Math.floor(v.pos.x),Math.floor(v.pos.y+.3),Math.floor(v.pos.z))===B.WATER){v.v*=Math.pow(.15,dt);v.vy=Math.max(v.vy,.5)}
  if(v.pos.y<-10){v.pos.y=surfaceY(Math.floor(v.pos.x),Math.floor(v.pos.z))+2}
  // сбиваем зомби
  if(Math.abs(v.v)>5)for(const z of ZS){if(z.dead)continue;const d=Math.hypot(z.pos.x-v.pos.x,z.pos.z-v.pos.z);if(d<T.l*.5+z.sc*.3&&Math.abs(z.pos.y-v.pos.y)<2){hurtZombie(z,Math.abs(v.v)*(z.boss?2:7),{knock:Math.abs(v.v)*.6,from:v.pos});if(!z.boss)hurtVehicle(v,4)}}}
function hurtVehicle(v,d){v.hp-=d*(1-(VT[v.t].armor||0));if(v.hp<=0&&!v.dead){v.dead=true;explode(v.pos.clone().add(new V3(0,1,0)),4,80,'z');v.m.traverse(o=>{if(o.isMesh)o.material=lam(0x222222)});if(P.veh===v)exitVehicle();toast(VT[v.t].n+' уничтожен','#ff8a8a',2)}}
function enterVehicle(v){P.veh=v;v.v=0;camera.remove(WS.model);toast(VT[v.t].n+': джойстик — газ и руль, кнопка «Выйти»','#8ad2ff',2.5);hudAll()}
function exitVehicle(){const v=P.veh;if(!v)return;P.veh=null;const a=v.a+Math.PI/2;let x=v.pos.x+Math.cos(a)*(VT[v.t].w/2+.8),z=v.pos.z-Math.sin(a)*(VT[v.t].w/2+.8);let y=Math.floor(v.pos.y);
  while(boxHits(x,y,z,.3,1.8)&&y<WH)y++;P.pos.set(x,y,z);P.vel.set(0,0,0);if(WS.model)camera.add(WS.model);hudAll()}
// ---------- сундуки ----------
function nearChest(){const e=eyePos();const hb=rayBlocks(e,camDir(0),4.5);if(hb&&hb.b===B.CHEST)return CHEST_AT[hb.x+','+hb.y+','+hb.z]||{x:hb.x,y:hb.y,z:hb.z,tier:1,id:hb.x+','+hb.y+','+hb.z};
  for(let dx=-2;dx<=2;dx++)for(let dy=-1;dy<=2;dy++)for(let dz=-2;dz<=2;dz++){const x=Math.floor(P.pos.x)+dx,y=Math.floor(P.pos.y)+dy,z=Math.floor(P.pos.z)+dz;if(getBlock(x,y,z)===B.CHEST)return CHEST_AT[x+','+y+','+z]||{x,y,z,tier:1,id:x+','+y+','+z}}return null}
function openChest(c){OPENED.add(c.id);setBlock(c.x,c.y,c.z,B.AIR);SND.chest();P.stats.chests++;const tier=c.tier||0;const loot=[];
  const coins=Math.round((20+Math.random()*40)*(tier+1)*(1+tierAt(c.x,c.z)*.3));P.coins+=coins;loot.push('+'+coins+' монет');
  if(Math.random()<.55){P.inv.med++;loot.push('аптечка')}if(Math.random()<.45){P.inv.grenade++;loot.push('граната')}
  if(Math.random()<.6){const ids=Object.keys(P.owned).filter(i=>!WBY[i].mel);if(ids.length){const id=ids[Math.random()*ids.length|0],w=WBY[id];P.owned[id].res=Math.min(w.res,P.owned[id].res+magOf(w)*2);loot.push('патроны')}}
  if(Math.random()<.3+tier*.15||c.tag==='lab'&&tier>=4){const maxR=Math.min(5,tier+1+(c.tag==='lab'&&tier>=4?2:0));const pool=W.filter(w=>w.r<=maxR&&w.r>=Math.max(0,maxR-2)&&!P.owned[w.id]);
    let w=pool[Math.random()*pool.length|0];if(c.tag==='lab'&&tier>=4){const leg=W.filter(x=>x.r>=4&&!P.owned[x.id]);if(leg.length)w=leg[Math.random()*leg.length|0];missionEvent('legend')}
    if(w){giveWeapon(w.id,true);loot.push(w.n+' ('+RAR[w.r].n.toLowerCase()+')')}}
  if(c.tag==='supply'){const g=1+(Math.random()*3|0);P.inv.grenade+=g;loot.push(g+' гранат'+(g===1?'а':'ы'));
    let ammo=0;for(const id in P.owned){const w=WBY[id];if(w.mel)continue;P.owned[id].res=Math.min(w.res*2,P.owned[id].res+magOf(w)*3);ammo++}if(ammo)loot.push('патроны ко всему оружию');
    const legCh=.06+tier*.025;let w=null;if(Math.random()<legCh){const leg=W.filter(x=>x.r>=4&&!P.owned[x.id]);if(leg.length){w=leg[Math.random()*leg.length|0];toast('★ ЛЕГЕНДАРНОЕ ОРУЖИЕ: '+w.n+'!','#ffb02e',3.5);SND.level()}}
    if(!w&&Math.random()<.55){const maxR=Math.min(3,tier);const pool=W.filter(x=>x.r<=maxR&&!x.mel&&!P.owned[x.id]);if(pool.length)w=pool[Math.random()*pool.length|0]}
    if(w){giveWeapon(w.id,true);loot.push(w.n+' ('+RAR[w.r].n.toLowerCase()+')')}}
  if(Math.random()<.25){P.armor=Math.min(P.maxArmor,P.armor+30);loot.push('+30 брони')}
  toast('Сундук: '+loot.join(', '),'#ffd23a',3);addXP(15+tier*10);missionEvent('chest',c);hudAll()}
// ---------- задания ----------
const MTYPES=['kill','find','capture','clear','boss','legend','defend','dawn','coins','killtype','chests'];
function genMission(i){const r=(k)=>hash2(i,k,SEED+99);let t=MTYPES[Math.floor(r(1)*MTYPES.length)];if(i<3)t=['kill','find','capture'][i];
  const lvl=1+Math.floor(i/4);const m={i,t,prog:0,reward:{coins:150+i*40,xp:80+i*15},done:false};
  if(t==='kill'){m.need=Math.min(80,10+i*2);m.n='Уничтожить '+m.need+' зомби'}
  if(t==='killtype'){const ty=['fast','armored','spider','poison','fire','soldier','mutant','big','night'][Math.floor(r(2)*9)];m.zt=ty;m.need=Math.min(25,3+Math.floor(i/2));m.n='Убить: '+ZT[ty].n.toLowerCase()+' ×'+m.need}
  if(t==='find'){const cands=POI.filter(p=>!p.safe||i>5);const p=cands[Math.floor(r(3)*cands.length)];m.poi=POI.indexOf(p);m.need=1;m.n='Найти: '+p.name}
  if(t==='capture'){const tw=POI.filter(p=>p.type==='tower');const p=tw[Math.floor(r(4)*tw.length)];m.poi=POI.indexOf(p);m.need=15;m.n='Захватить вышку: '+p.name}
  if(t==='clear'){m.need=Math.min(60,20+i);m.n='Очистить город: '+m.need+' зомби в Мёртвом городе'}
  if(t==='boss'){const ids=Object.keys(BOSSES).filter(b=>!P.bossKilled[b]);if(!ids.length){m.t='kill';m.need=50;m.n='Уничтожить 50 зомби'}else{m.boss=ids[0];m.need=1;m.n='Убить босса: '+BOSSES[ids[0]].n;m.reward.coins*=2}}
  if(t==='legend'){m.need=1;m.n='Найти легендарное оружие (в подземной лаборатории)'}
  if(t==='defend'){const sh=POI.filter(p=>p.safe);const p=sh[Math.floor(r(5)*sh.length)];m.poi=POI.indexOf(p);m.need=60;m.n='Защитить убежище: '+p.name+' (60 с)'}
  if(t==='dawn'){m.need=1;m.n='Продержаться до рассвета'}
  if(t==='coins'){m.need=300+i*60;m.n='Собрать '+m.need+' монет'}
  if(t==='chests'){m.need=Math.min(6,2+Math.floor(i/5));m.n='Открыть сундуков: '+m.need}
  return m}
function ensureMissions(){while(P.mis.active.length<3){P.mis.active.push(genMission(P.mis.idx++))}}
function missionEvent(kind,arg){for(const m of P.mis.active){if(m.done)continue;
  if(kind==='kill'){if(m.t==='kill')m.prog++;if(m.t==='killtype'&&arg.type===m.zt)m.prog++;if(m.t==='clear'&&arg.pos.x>CITY.x0&&arg.pos.x<CITY.x1&&arg.pos.z>CITY.z0&&arg.pos.z<CITY.z1)m.prog++;if(m.t==='boss'&&arg.boss===m.boss)m.prog=1;if(m.t==='defend'&&m.started)m.kills=(m.kills||0)+1}
  if(kind==='coins'&&m.t==='coins')m.prog+=arg;if(kind==='legend'&&m.t==='legend')m.prog=1;if(kind==='chest'&&m.t==='chests')m.prog++;
  if(m.prog>=m.need)completeMission(m)}hudMissions()}
function completeMission(m){if(m.done)return;m.done=true;P.coins+=m.reward.coins;addXP(m.reward.xp);P.mis.done++;if(m.i%3===2){P.inv.med++;P.inv.grenade++}
  toast('Задание выполнено: '+m.n+' · +'+m.reward.coins+' монет','#8dff8a',3);SND.mission();setTimeout(()=>{P.mis.active=P.mis.active.filter(x=>x!==m);ensureMissions();hudMissions()},2500)}
function updMissions(dt){const pp=P.veh?P.veh.pos:P.pos;for(const m of P.mis.active){if(m.done)continue;
  if(m.t==='find'){const p=POI[m.poi];if(Math.hypot(pp.x-p.x,pp.z-p.z)<Math.max(14,p.r*.7))m.prog=1}
  if(m.t==='capture'){const p=POI[m.poi];if(Math.hypot(P.pos.x-p.x,P.pos.z-p.z)<4&&P.pos.y>=(p.top||0)){m.prog=Math.min(m.need,m.prog+dt);if(Math.random()<dt*.8){const a=Math.random()*6.28;const x=Math.floor(p.x+Math.cos(a)*20),z=Math.floor(p.z+Math.sin(a)*20);const top=surfaceY(x,z);if(top)spawnZombie(pickType(tierAt(x,z)+1,false),x+.5,top+1,z+.5).alerted=true}}}
  if(m.t==='defend'){const p=POI[m.poi];const inside=Math.hypot(pp.x-p.x,pp.z-p.z)<p.r+6;if(inside){m.started=true;m.prog=Math.min(m.need,m.prog+dt);if(Math.random()<dt*1.2){const a=Math.random()*6.28;const x=Math.floor(p.x+Math.cos(a)*(p.r+12)),z=Math.floor(p.z+Math.sin(a)*(p.r+12));const top=surfaceY(x,z);if(top&&chunkReady(x,z))spawnZombie(pickType(tierAt(x,z)+1,isNight(GAME.time)),x+.5,top+1,z+.5).alerted=true}}}
  if(m.t==='dawn'){if(isNight(GAME.time))m.started=true;else if(m.started)m.prog=1;}
  if(m.prog>=m.need)completeMission(m)}}
function missionTarget(m){if(m.poi!=null)return POI[m.poi];if(m.t==='boss'){const L=LAIRS[m.boss];return {x:L.x,z:L.z,name:BOSSES[m.boss].n}}if(m.t==='legend'){const labs=POI.filter(p=>p.type==='lab');let b=labs[0],bd=1e9;for(const l of labs){const d=Math.hypot(l.x-P.pos.x,l.z-P.pos.z);if(d<bd){bd=d;b=l}}return b}if(m.t==='clear')return POI.find(p=>p.type==='city');return null}
// ---------- сохранение ----------
const SAVEKEY='crafterzone_save_v1';
function saveGame(){try{const ed={};let n=0;for(const [k,m] of EDITS_BY_CHUNK){const a=[];for(const [kk,id] of m){a.push(kk+':'+id);n++}ed[k]=a;if(n>30000)break}
  const data={v:1,t:Date.now(),pos:[P.pos.x,P.pos.y,P.pos.z],yaw:P.yaw,hp:P.hp,armor:P.armor,coins:P.coins,xp:P.xp,level:P.level,inv:P.inv,items:P.items,owned:P.owned,cur:P.cur,upg:P.upg,kills:P.kills,bossKilled:P.bossKilled,mis:P.mis,bonusArmor:P.bonusArmor||0,stats:P.stats,
    marks:P.marks||[],res:P.res||{},gear:P.gear||{},picks:P.picks||{wood:1},wlv:P.wlv||{},time:GAME.time,opened:[...OPENED],edits:ed,veh:VEHS.filter(v=>v.placed).map(v=>({t:v.t,x:v.pos.x,y:v.pos.y,z:v.pos.z,a:v.a,hp:v.dead?0:v.hp})),visited:P.visited};
  localStorage.setItem(SAVEKEY,JSON.stringify(data));GAME.lastSave=Date.now()}catch(e){logErr('save '+e.message)}}
function hasSave(){try{return !!localStorage.getItem(SAVEKEY)}catch(e){return false}}
function loadGame(){const s=JSON.parse(localStorage.getItem(SAVEKEY));P.pos.set(...s.pos);P.yaw=s.yaw||0;P.hp=s.hp;P.armor=s.armor||0;P.coins=s.coins;P.xp=s.xp;P.level=s.level;P.inv=s.inv;P.items=s.items||[];P.owned=s.owned;P.cur=s.cur;P.upg=s.upg||{};P.kills=s.kills||0;
  P.bossKilled=s.bossKilled||{};P.mis=s.mis||{idx:0,active:[],done:0};P.bonusArmor=s.bonusArmor||0;P.stats=s.stats||P.stats;P.visited=s.visited||{};P.marks=s.marks||[];P.res=s.res||{};P.gear=s.gear||{};P.picks=s.picks||{wood:1};P.wlv=s.wlv||{};GAME.time=s.time||DAYLEN*.3;OPENED.clear();for(const id of s.opened||[])OPENED.add(id);
  EDITS_BY_CHUNK.clear();for(const k in s.edits||{}){const m=new Map();for(const e of s.edits[k]){const i=e.lastIndexOf(':');m.set(e.slice(0,i),+e.slice(i+1))}EDITS_BY_CHUNK.set(k,m)}
  initVehicles((s.veh||[]).filter(v=>v.hp>0).map(v=>v))}
function newGame(){P.pos.set(.5,SEA+5,4.5);P.yaw=Math.PI;P.pitch=0;P.hp=100;P.armor=0;P.coins=150;P.xp=0;P.level=1;P.inv={med:3,grenade:2};P.items=[];P.owned={};P.upg={};P.kills=0;P.bossKilled={};P.mis={idx:0,active:[],done:0};P.bonusArmor=0;P.visited={};P.marks=[];P.stats={zk:0,chests:0,dist:0};
  giveWeapon('glock',true);giveWeapon('sword',true);P.cur='glock';GAME.time=DAYLEN*.3;P.res={};P.gear={};P.picks={wood:1};P.wlv={};OPENED.clear();EDITS_BY_CHUNK.clear();initVehicles(null)}
