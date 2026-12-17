// ======================= ЗАПУСК, ЦИКЛ, КАМЕРА, УПРАВЛЕНИЕ, ИНТЕРФЕЙС =======================
const $=id=>document.getElementById(id);
let tpModel=null,lastT=0,fpsAcc=0,fpsN=0,fps=60,stepT=0,saveT=0,mapCache=null;
function applyQuality(){RD=[3,4,6][SET.quality];renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,[.8,1.1,1.5][SET.quality]));camera.far=RD*CH+40;camera.updateProjectionMatrix()}
function init(){
  renderer=new THREE.WebGLRenderer({canvas:$('cv'),antialias:false,powerPreference:'high-performance'});renderer.outputEncoding=THREE.sRGBEncoding;renderer.setSize(innerWidth,innerHeight);
  initScene();initMaterials();layoutWorld();applyQuality();
  tpModel=playerModel();tpModel.visible=false;scene.add(tpModel);
  newGame();ensureMissions();
  addEventListener('resize',()=>{renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()});
  setupInput();setupEditor();setupMinimap();mmApply();applyLayout();musBtn();menuOpen();requestAnimationFrame(loop)}
function resetWorld(){for(const [k,c] of chunks){if(c.group){scene.remove(c.group);c.group.traverse(o=>{if(o.geometry)o.geometry.dispose()})}}chunks.clear();
  for(const z of ZS)scene.remove(z.m);ZS.length=0;for(const c of COINS)scene.remove(c.m);COINS.length=0;for(const a of AMMOS)scene.remove(a.m);AMMOS.length=0;for(const p of PROJ)scene.remove(p.m);PROJ.length=0;GAME.boss=null;hideBossBar()}
function startPlay(load){audioInit();resetWorld();if(load){try{loadGame()}catch(e){logErr('load '+e.message);newGame()}}else{newGame();P.mis={idx:0,active:[],done:0}}
  ensureMissions();P.hp=Math.min(P.hp,maxHp());setViewModel();GAME.state='loading';hideScreens();$('menu').classList.remove('on');$('hud').classList.add('on');$('loading').classList.add('on');GAME.loadT=0;hudAll();
  if(!load){GAME.intro=true}}
// ---------- главный цикл ----------
function loop(t){requestAnimationFrame(loop);const dt=Math.min(.05,(t-(lastT||t))/1000);lastT=t;fpsAcc+=dt;fpsN++;if(fpsAcc>.5){fps=Math.round(fpsN/fpsAcc);fpsAcc=0;fpsN=0;if(SET.fps)$('fps').textContent=fps+' FPS'}
  try{frame(dt)}catch(e){logErr('frame '+e.message+' '+((e.stack||'').split('\n')[1]||''));console.error(e)}}
function frame(dt){
  const pp=P.veh?P.veh.pos:P.pos;
  if(GAME.state==='menu'){// облёт камеры над миром
    GAME.t+=dt;updateChunks(0,0,8);const a=GAME.t*.05;camera.position.set(Math.cos(a)*40,SEA+26,Math.sin(a)*40);camera.lookAt(0,SEA+8,0);updateSky(GAME.time,camera.position,dt);renderer.render(scene,camera);return}
  if(GAME.state==='loading'){updateChunks(pp.x,pp.z,30);GAME.loadT+=dt;let ready=0,tot=0;const pcx=Math.floor(pp.x/CH),pcz=Math.floor(pp.z/CH);for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++){tot++;const c=chunks.get((pcx+a)+','+(pcz+b));if(c&&c.meshed)ready++}
    $('loadBar').style.width=Math.round(ready/tot*100)+'%';if(ready>=tot){GAME.state='play';$('loading').classList.remove('on');
      if(!P.veh&&boxHits(P.pos.x,P.pos.y,P.pos.z,.3,1.8)){let y=Math.floor(P.pos.y);while(boxHits(P.pos.x,y,P.pos.z,.3,1.8)&&y<WH)y++;P.pos.y=y}
      if(GAME.intro){GAME.intro=false;showScreen('intro')}}
    updateCamera(dt);updateSky(GAME.time,pp,dt);renderer.render(scene,camera);return}
  updateChunks(pp.x,pp.z,SET.quality===0?5:8);
  if(GAME.state==='play'){
    GAME.time+=dt;if(GAME.godT>0)GAME.godT-=dt;
    if(P.veh)updVehDrive(dt);else updatePlayer(dt);updWeapon(dt);updZombies(dt);updProj(dt);updCoins(dt);updAmmo(dt);updVehicles(dt);spawner(dt);bossCheck();updMissions(dt);
    // яды и огонь
    if(P.poison>0){P.poison-=dt;P.hp-=dt*4;if(P.hp<=0)die();hudBars()}if(P.burn>0){P.burn-=dt;P.hp-=dt*6;if(P.hp<=0)die();hudBars()}if(P.slow>0)P.slow-=dt;
    // посещённые места
    for(const p of POI){if(!P.visited[p.name]&&Math.hypot(pp.x-p.x,pp.z-p.z)<p.r+6){P.visited[p.name]=1;toast('Найдено место: '+p.name,'#8ad2ff',2.5);addXP(40)}}
    saveT+=dt;if(saveT>15){saveT=0;saveGame()}
    hudTick(dt)}
  // на паузе мир полностью замирает: частицы, дождь, снаряды и зомби стоят на месте
  const live=GAME.state==='play'?dt:0;updParts(live);updateCamera(live);updateSky(GAME.time,pp,live);renderer.render(scene,camera)}
// ---------- игрок ----------
function updatePlayer(dt){
  const run=(INP.sprint||INP.runLock)&&!P.crouch&&INP.my<-.3;const sp=(P.crouch?2.2:run?(INP.runLock?8.6:7.2):4.6)*(1+(P.upg.speed||0)*.05)*(P.slow>0?.55:1)*(P.inWater?.55:1)*(1+gearStats().spd)*(WS.aimK>.5?.65:1);
  const fx=-Math.sin(P.yaw),fz=-Math.cos(P.yaw),rx=Math.cos(P.yaw),rz=-Math.sin(P.yaw);
  let mx=(-INP.my)*fx+INP.mx*rx,mz=(-INP.my)*fz+INP.mx*rz;const ml=Math.hypot(mx,mz);if(ml>1){mx/=ml;mz/=ml}
  const acc=P.onGround?14:4;P.vel.x+=(mx*sp-P.vel.x)*Math.min(1,acc*dt);P.vel.z+=(mz*sp-P.vel.z)*Math.min(1,acc*dt);
  P.inWater=getBlock(Math.floor(P.pos.x),Math.floor(P.pos.y+.6),Math.floor(P.pos.z))===B.WATER;
  const lad=!P.inWater&&!P.veh&&[0,.9,1.5].some(o=>getBlock(Math.floor(P.pos.x),Math.floor(P.pos.y+o),Math.floor(P.pos.z))===B.LADDER);
  if(lad){P.vel.x*=.6;P.vel.z*=.6;P.vel.y=(INP.my>.35)?-3.5:(ml>.2||INP.jump)?4.2:-.4;P.onLadder=true;GAME.spawnFall=true}
  else if(P.onLadder){P.onLadder=false;if(P.vel.y>0){P.vel.y=6;P.vel.x+=fx*2;P.vel.z+=fz*2}}
  if(lad){}else   if(P.inWater){P.vel.y-=8*dt;P.vel.y*=Math.pow(.3,dt);if(INP.jump)P.vel.y=Math.min(P.vel.y+20*dt,3.5)}else{P.vel.y-=25*dt;if(INP.jump&&P.onGround){P.vel.y=8.4;P.onGround=false;SND.jump()}}
  if(P.vel.y<-40)P.vel.y=-40;const wasAir=!P.onGround,vy=P.vel.y;
  // приседание: не падать с края
  const h=P.crouch?1.5:1.8;moveBody(P,dt,.3,h,true);
  if(P.onGround&&wasAir&&vy<-17&&!GAME.spawnFall)hurtPlayer((-vy-17)*3,'fall');if(P.onGround)GAME.spawnFall=false;
  if(P.crouch!==INP.crouch){if(!INP.crouch&&boxHits(P.pos.x,P.pos.y,P.pos.z,.3,1.8)){}else P.crouch=INP.crouch}
  if(P.pos.y<-10){P.pos.y=surfaceY(Math.floor(P.pos.x),Math.floor(P.pos.z))+2;P.vel.set(0,0,0)}
  const moving=Math.hypot(P.vel.x,P.vel.z);if(P.onGround&&moving>1){stepT+=dt*moving;if(stepT>2.2){stepT=0;SND.step()}}P.stats.dist+=moving*dt;
  if(P.stepped>0)P.stepped-=dt}
function updVehDrive(dt){P.pos.copy(P.veh.pos);}
// ---------- оружие (кадр) ----------
function updWeapon(dt){const w=curW();if(P.veh&&BUILD.hl){BUILD.hl.visible=false;BUILD.ghost.visible=false}if(!w||P.veh)return;buildTick(dt);gearViewTick(dt);WS.cd-=dt;WS.recoil=Math.max(0,WS.recoil-dt*4);if(WS.swing>0)WS.swing-=dt;
  if(WS.reload>0){WS.reload-=dt;if(WS.reload<=0){const o=P.owned[P.cur],need=magOf(w)-o.ammo,take=SET.infAmmo?need:Math.min(need,o.res);o.ammo+=take;if(!SET.infAmmo)o.res-=take;hudAmmo()}}
  if(SET.autoReload!==false&&!w.mel&&WS.reload<=0&&GAME.state==='play'){const o=P.owned[P.cur];if(o){if(INP.fire)WS.idle=0;else WS.idle=(WS.idle||0)+dt;
    if(o.ammo<=0&&(o.res>0||SET.infAmmo)&&WS.cd<=0)startReload();if(SET.autoReloadIdle&&WS.idle>2.5&&o.ammo<magOf(w)&&(o.res>0||SET.infAmmo)){WS.idle=0;startReload()}}}
  const wantAim=INP.aim&&!w.mel;WS.aimK+=((wantAim?1:0)-WS.aimK)*Math.min(1,dt*10);
  if(!BUILD.on&&INP.fire&&(w.auto||w.mel||!WS.burstHeld)){tryFire(dt);WS.burstHeld=true}if(!INP.fire){WS.burstHeld=false;if(w.spin)WS.spin=Math.max(0,WS.spin-dt)}
  if(WS.flash)WS.flash.material.opacity=Math.max(0,WS.flash.material.opacity-dt*25);
  // анимация оружия
  if(WS.model){const m=WS.model,bob=Math.sin(stepT*2.85)*.012*(P.onGround?1:0),sw=WS.swing>0?Math.sin((1-WS.swing/.25)*Math.PI):0,rl=WS.reload>0?Math.sin(Math.min(1,WS.reload/reloadTime(w))*Math.PI):0;
    const aimX=w.cat==='sniper'&&WS.aimK>.8?.0:.28*(1-WS.aimK),aimY=-.26+WS.aimK*.12;m.position.set(aimX+bob*.5,aimY+bob-rl*.25,-.55+WS.recoil*.08);m.rotation.set(WS.recoil*.18+rl*.9-sw*1.2,sw*.6,sw*.3);
    m.visible=!SET.tp&&!BUILD.on&&!(w.scope&&WS.aimK>.85);if(BUILD.pm)BUILD.pm.visible=!SET.tp;if(w.spin&&INP.fire){m.children.forEach((c,i)=>{if(i>0&&i<7)c.rotation.z+=dt*30})}}
  $('scope').classList.toggle('on',!!(w.scope&&WS.aimK>.85&&!SET.tp));
  const fov=SET.fov*(w.scope?1-WS.aimK*.68:1-WS.aimK*.18);if(Math.abs(camera.fov-fov)>.05){camera.fov=fov;camera.updateProjectionMatrix()}}
// ---------- камера ----------
function updateCamera(dt){
  const sens=SET.sens*(WS.aimK>.5&&curW().scope?.35:WS.aimK>.5?.7:1);
  P.yaw-=INP.lx*.0042*sens;P.pitch-=INP.ly*.0042*sens;INP.lx=0;INP.ly=0;P.pitch=Math.max(-1.5,Math.min(1.5,P.pitch));
  const sk=shakeK;shakeK=Math.max(0,shakeK-dt*2);
  if(P.veh){const v=P.veh,T=VT[v.t];const back=T.l*1.1+4;let dd=v.a-P.yaw;dd=Math.atan2(Math.sin(dd),Math.cos(dd));if(Math.abs(v.v)>1)P.yaw+=dd*Math.min(1,dt*2.5);P.pitch=Math.max(-.6,Math.min(.3,P.pitch));const ang=P.yaw;
    const cx=v.pos.x+Math.sin(ang)*back,cz=v.pos.z+Math.cos(ang)*back,cy=v.pos.y+T.h+2.2+Math.sin(-P.pitch)*3;camera.position.set(cx,cy,cz);camera.lookAt(v.pos.x,v.pos.y+T.h,v.pos.z);
    tpModel.visible=false;return}
  const e=new V3(P.pos.x,P.pos.y+(P.crouch?1.25:1.6),P.pos.z);
  camera.rotation.set(0,0,0);camera.quaternion.setFromEuler(new THREE.Euler(P.pitch+(Math.random()-.5)*sk*.05,P.yaw+(Math.random()-.5)*sk*.05,0,'YXZ'));
  if(SET.tp){const d=new V3(0,0,1).applyQuaternion(camera.quaternion);const want=3.6;const o=e.clone().add(new V3(0,.95,0));if(boxHits(o.x,o.y-.2,o.z,.15,.3))o.y=e.y+.2;
    const hb=rayBlocks(o,d,want);const dist=hb?Math.max(.3,hb.t-.25):want;camera.position.copy(o).addScaledVector(d,dist);const near=dist<1.3;
    tpModel.visible=!near;tpModel.position.copy(P.pos);tpModel.rotation.y=P.yaw+Math.PI;if(tpModel.userData.gunId!==P.cur)tpGun();tpModel.scale.y=P.crouch?.85:1;const sp=Math.hypot(P.vel.x,P.vel.z);tpModel.userData.ph=(tpModel.userData.ph||0)+dt*sp*2.2;animWalk(tpModel,tpModel.userData.ph,Math.min(1,sp/4));tpModel.userData.aR.rotation.x=-1.3-P.pitch;tpModel.userData.aL.rotation.x=-1.2-P.pitch}
  else{camera.position.copy(e);tpModel.visible=false}}
// ---------- взаимодействие ----------
function tpGun(){const u=tpModel.userData;if(u.gun)u.aR.remove(u.gun);const g=weaponModel(curW());g.traverse(o=>{if(o.isMesh){o.renderOrder=0}});g.scale.setScalar(1.6);g.rotation.x=-Math.PI/2;g.position.set(0,-.72,.06);u.aR.add(g);u.gun=g;u.gunId=P.cur}
function interact(){if(GAME.state!=='play')return;if(P.veh){exitVehicle();return}
  {const pd=panelLook(3.2);if(pd&&toggleDoor(pd))return}{const bn=nearBench();if(bn){showScreen('bench');return}}
  for(const v of VEHS){if(v.dead||!v.placed)continue;if(v.pos.distanceTo(P.pos)<Math.max(3,VT[v.t].l*.6)){enterVehicle(v);return}}
  const c=nearChest();if(c){openChest(c);return}toast('Рядом нет транспорта, сундука, двери или станка','#aab4dd',1)}
function useMed(){if(P.inv.med<=0){toast('Нет аптечек','#ff8a8a',1);return}if(P.hp>=maxHp()){toast('Здоровье полное','#aab4dd',1);return}P.inv.med--;P.hp=Math.min(maxHp(),P.hp+60);P.poison=0;P.burn=0;SND.buy();hudAll()}
function interactHint(){if(P.veh)return 'ВЫЙТИ';for(const v of VEHS){if(v.dead||!v.placed)continue;if(v.pos.distanceTo(P.pos)<Math.max(3,VT[v.t].l*.6))return 'СЕСТЬ';}if(nearChest())return 'ОТКРЫТЬ';const pd=panelLook(3.2);if(pd)return BT[pd.b].solid?'ОТКРЫТЬ':'ЗАКРЫТЬ';if(nearBench())return 'СТАНОК';return ''}
// ---------- управление ----------
function setupInput(){
  const cv=$('cv');const isTouch='ontouchstart' in window||navigator.maxTouchPoints>0;document.body.classList.toggle('touch',isTouch);
  // клавиатура и мышь
  const K={KeyW:['my',-1],KeyS:['my',1],KeyA:['mx',-1],KeyD:['mx',1],ArrowUp:['my',-1],ArrowDown:['my',1],ArrowLeft:['mx',-1],ArrowRight:['mx',1]};
  const keyAxis=()=>{let mx=0,my=0;for(const k in INP.keys){if(!INP.keys[k]||!K[k])continue;if(K[k][0]==='mx')mx+=K[k][1];else my+=K[k][1]}if(!JOY.id){INP.mx=mx;INP.my=my}};
  addEventListener('keydown',e=>{if(e.target.tagName==='INPUT'||e.target.tagName==='TEXTAREA')return;if(e.code==='Escape'){if(GAME.state==='play')pauseGame();else if(GAME.state==='pause')resumeGame();return}
    if(GAME.state!=='play')return;INP.keys[e.code]=true;keyAxis();
    if(e.code==='Space'){INP.jump=true;e.preventDefault()}if(e.code==='ShiftLeft')INP.sprint=true;if(e.code==='KeyC'||e.code==='ControlLeft')INP.crouch=!INP.crouch;
    if(e.code==='KeyX')toggleBuild();if(e.code==='KeyZ')placeBlock();if(e.code==='KeyR')startReload();if(e.code==='KeyQ')switchWeapon(1);if(e.code==='KeyE')interact();if(e.code==='KeyF')useMed();if(e.code==='KeyG')throwGrenade();if(e.code==='KeyV'){SET.tp=!SET.tp;saveSet()}
    if(e.code==='KeyM')showScreen('map');if(e.code==='KeyB')showScreen('shop');if(e.code==='KeyI'||e.code==='Tab'){e.preventDefault();showScreen('inv')}if(e.code==='KeyJ')showScreen('missions');
    if(/^Digit[1-9]$/.test(e.code)){const ids=Object.keys(P.owned).sort((a,b)=>W.indexOf(WBY[a])-W.indexOf(WBY[b]));const i=+e.code.slice(5)-1;if(ids[i])equip(ids[i])}});
  addEventListener('keyup',e=>{INP.keys[e.code]=false;keyAxis();if(e.code==='Space')INP.jump=false;if(e.code==='ShiftLeft')INP.sprint=false});
  cv.addEventListener('mousedown',e=>{if(isTouch||GAME.state!=='play')return;if(document.pointerLockElement!==cv){cv.requestPointerLock&&cv.requestPointerLock();return}if(e.button===0)INP.fire=true;if(e.button===2)INP.aim=true});
  addEventListener('mouseup',e=>{if(e.button===0)INP.fire=false;if(e.button===2)INP.aim=false});
  addEventListener('mousemove',e=>{if(document.pointerLockElement===cv){INP.lx+=e.movementX*.6;INP.ly+=e.movementY*.6}});
  addEventListener('wheel',e=>{if(GAME.state==='play'&&document.pointerLockElement===cv)switchWeapon(e.deltaY>0?1:-1)});
  cv.addEventListener('contextmenu',e=>e.preventDefault());
  // сенсорное управление: джойстик слева (появляется под пальцем), обзор — правая часть
  const look={};
  const tz=$('touchZone');
  tz.addEventListener('pointerdown',e=>{if(GAME.state!=='play')return;audioInit();const fr=$('bFire').getBoundingClientRect(),lefty=fr.left+fr.width/2<innerWidth/2;if(!SET.joyFix&&(lefty?e.clientX>innerWidth*.58:e.clientX<innerWidth*.42)&&!JOY.id){JOY.id=e.pointerId;JOY.x=e.clientX;JOY.y=e.clientY;JOY.r=55;JOY.knob=$('knob');$('joy').style.left=e.clientX+'px';$('joy').style.top=e.clientY+'px';$('joy').classList.add('on');moveJoy(e)}
    else{look[e.pointerId]={x:e.clientX,y:e.clientY}}try{tz.setPointerCapture(e.pointerId)}catch(_){}});
  tz.addEventListener('pointermove',e=>{if(e.pointerId===JOY.id)moveJoy(e);else if(look[e.pointerId]){const l=look[e.pointerId];INP.lx+=(e.clientX-l.x)*1.15;INP.ly+=(e.clientY-l.y)*1.15;l.x=e.clientX;l.y=e.clientY}});
  const up=e=>{if(e.pointerId===JOY.id)joyEnd();delete look[e.pointerId]};tz.addEventListener('pointerup',up);tz.addEventListener('pointercancel',up);
  // закреплённый джойстик
  const jf=$('bJoyFix');jf.addEventListener('pointerdown',e=>{if(GAME.state!=='play'||JOY.id)return;e.preventDefault();e.stopPropagation();audioInit();const r=jf.getBoundingClientRect();JOY.id=e.pointerId;JOY.x=r.left+r.width/2;JOY.y=r.top+r.height/2;JOY.r=r.width*.4;JOY.knob=jf.querySelector('.jk');try{jf.setPointerCapture(e.pointerId)}catch(_){}moveJoy(e)});
  jf.addEventListener('pointermove',e=>{if(e.pointerId===JOY.id)moveJoy(e)});const jup=e=>{if(e.pointerId===JOY.id)joyEnd()};jf.addEventListener('pointerup',jup);jf.addEventListener('pointercancel',jup);
  // кнопки
  const bind=(id,down,upf,drag)=>{const b=$(id);const st={};b.addEventListener('pointerdown',e=>{if(GAME.state==='edit')return;e.preventDefault();e.stopPropagation();audioInit();b.classList.add('dn');st[e.pointerId]={x:e.clientX,y:e.clientY};try{b.setPointerCapture(e.pointerId)}catch(_){}down&&down()});
    b.addEventListener('pointermove',e=>{if(drag&&st[e.pointerId]){INP.lx+=(e.clientX-st[e.pointerId].x)*1.15;INP.ly+=(e.clientY-st[e.pointerId].y)*1.15;st[e.pointerId]={x:e.clientX,y:e.clientY}}});
    const u=e=>{b.classList.remove('dn');delete st[e.pointerId];upf&&upf()};b.addEventListener('pointerup',u);b.addEventListener('pointercancel',u);b.addEventListener('lostpointercapture',u)};
  const fireHeld=new Set();bind('bFire',()=>{fireHeld.add(1);INP.fire=true},()=>{fireHeld.delete(1);INP.fire=fireHeld.size>0},true);bind('bFire2',()=>{fireHeld.add(2);INP.fire=true},()=>{fireHeld.delete(2);INP.fire=fireHeld.size>0},true);bind('bAim',()=>{INP.aim=!INP.aim;$('bAim').classList.toggle('act',INP.aim)});bind('bJump',()=>{INP.jump=true},()=>{INP.jump=false},true);
  bind('bReload',startReload);bind('bSwitch',()=>switchWeapon(1));bind('bBuild',()=>toggleBuild());bind('bPlace',placeBlock);$('hWepBox').addEventListener('pointerdown',e=>{if(GAME.state!=='play')return;e.stopPropagation();e.preventDefault();switchWeapon(1)});bind('bUse',interact);bind('bCrouch',()=>{INP.crouch=!INP.crouch;$('bCrouch').classList.toggle('act',INP.crouch)});bind('bRun',()=>{INP.runLock=!INP.runLock;if(INP.runLock){INP.crouch=false;$('bCrouch').classList.remove('act')}$('bRun').classList.toggle('act',!!INP.runLock);toast(INP.runLock?'Быстрый бег включён':'Быстрый бег выключен','#9ef07a',1)});
  bind('bGren',throwGrenade);bind('bMed',useMed);bind('bCam',()=>{SET.tp=!SET.tp;saveSet()});bind('bMus',()=>{SET.music=!SET.music;saveSet();musBtn();toast(SET.music?'Музыка включена'+(usingMyMusic()?' — ваши треки':''):'Музыка выключена','#c8b5ff',1.2)});
  $('mis').addEventListener('click',e=>{if(!e.target.closest('.misEye')||GAME.state==='edit')return;SET.misHide=!SET.misHide;saveSet();hudMissions()});
  $('tEdit').addEventListener('click',()=>{if(GAME.state==='play')editLayout()});
  for(const [id,scr] of [['tBag','bag'],['tPause','pause'],['tMap','map'],['tShop','shop'],['tInv','inv'],['tMis','missions']])$(id).addEventListener('click',()=>{audioInit();if(scr==='pause')pauseGame();else showScreen(scr)});
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&GAME.state==='play'){pauseGame();saveGame()}});
  window.__onPause=()=>{if(GAME.state==='play'){pauseGame()}saveGame()};
  window.__back=()=>{if($('scr').classList.contains('on')){closeScreen();return 'ok'}if(GAME.state==='play'){pauseGame();return 'ok'}if(GAME.state==='pause'){resumeGame();return 'ok'}return 'exit'};
}
const JOY={id:null,x:0,y:0,r:55,knob:null};
function moveJoy(e){const dx=e.clientX-JOY.x,dy=e.clientY-JOY.y,r=JOY.r,l=Math.hypot(dx,dy),k=Math.min(1,l/r);const nx=l?dx/l*k:0,ny=l?dy/l*k:0;INP.mx=Math.abs(nx)<.12?0:nx;INP.my=Math.abs(ny)<.12?0:ny;INP.sprint=l>r*1.25&&ny<-.5;if(JOY.knob)JOY.knob.style.transform=`translate(${nx*r}px,${ny*r}px)`;$('joy').classList.toggle('run',INP.sprint)}
function musBtn(){const b=$('bMus');if(!b)return;b.classList.toggle('off',!SET.music);$('musLbl').textContent=SET.music?'ВКЛ':'ВЫКЛ'}
function joyEnd(){if(JOY.knob)JOY.knob.style.transform='';JOY.id=null;INP.mx=INP.my=0;INP.sprint=false;$('joy').classList.remove('on')}
// ---------- расстановка кнопок ----------
// [привязка по X: r — от правого края, l — от левого, c — от центра; смещение; привязка по Y: b/t; смещение; размер]
const CTRL=['bFire','bFire2','bAim','bJump','bReload','bSwitch','bUse','bCrouch','bRun','bGren','bMed','bCam','bMus','bJoyFix','bBuild','bPlace'];
const PANELS=['hBars','hCoinBox','compass','hTools','mmWrap','mis','hWepBox','hBlocks'];
const PANEL_DEF={hBars:['l',10,'t',8,1],hCoinBox:['l',10,'t',72,1],compass:['c',0,'t',4,1],hTools:['r',10,'t',8,1],mmWrap:['r',10,'t',56,1],mis:['l',10,'t',110,1],hWepBox:['r',14,'b',10,1],hBlocks:['c',0,'t',118,1]};
const CTRL_N={hBars:'Здоровье и броня',hCoinBox:'Монеты',compass:'Компас',hTools:'Верхние кнопки',mmWrap:'Мини-карта',mis:'Задания',hWepBox:'Оружие и патроны',hBlocks:'Блоки для стройки',bBuild:'Стройка (кирка)',bPlace:'Поставить блок',bFire:'Огонь',bFire2:'Огонь (вторая)',bAim:'Прицел',bJump:'Прыжок',bReload:'Перезарядка',bSwitch:'Смена оружия',bUse:'Действие',bCrouch:'Присесть',bRun:'Быстрый бег',bGren:'Граната',bMed:'Аптечка',bCam:'Вид',bMus:'Музыка',bJoyFix:'Джойстик'};
const LAY_STD={bBuild:['l',130,'b',150,54],bPlace:['r',215,'b',150,58],bFire:['r',60,'b',102,96],bFire2:['l',62,'b',230,78],bAim:['r',147,'b',91,62],bJump:['r',49,'b',189,62],bReload:['r',215,'b',81,54],bSwitch:['r',143,'b',159,54],bUse:['r',115,'b',243,58],bCrouch:['r',45,'b',255,50],bRun:['l',200,'b',60,58],
  bGren:['c',-58,'b',32,48],bMed:['c',0,'b',32,48],bCam:['c',58,'b',32,48],bMus:['c',116,'b',32,48],bJoyFix:['l',115,'b',110,130]};
function layPreset(n){const L=JSON.parse(JSON.stringify(Object.assign({},LAY_STD,PANEL_DEF)));if(n==='left')for(const k in L){const a=L[k];a[0]=a[0]==='r'?'l':a[0]==='l'?'r':'c';if(a[0]==='c')a[1]=-a[1]}for(const p of PANELS)L[p]=PANEL_DEF[p].slice();if(n==='left')L.hWepBox=['l',14,'b',10,1];if(n==='compact'||n==='big'){const f=n==='big'?1.12:.9;for(const p of PANELS)L[p][4]=f}
  if(n==='compact')for(const k in L){const a=L[k];if(a[0]!=='c')a[1]=a[1]*.85;a[3]=a[3]*.85;a[4]=a[4]*.85}if(n==='big')for(const k in L){const a=L[k];if(a[0]!=='c')a[1]=a[1]*1.18;else a[1]*=1.2;a[3]=a[3]*1.18;a[4]=a[4]*1.18}return L}
function uiK(){return innerHeight<430?.86:1}
// полоса HP босса — сразу под компасом; оповещения — над полосками здоровья
function placeHud(){const H=innerHeight,hid=SET.hidden||{},bs=$('boss').style,ts=$('toasts').style;
  const c=$('compass').getBoundingClientRect();if(!hid.compass&&c.height>0){bs.top=Math.round(c.bottom+2)+'px';bs.left=Math.round(c.left+c.width/2)+'px'}else{bs.top='8px';bs.left='50%'}
  const r=$('hBars').getBoundingClientRect();if(!hid.hBars&&r.height>0){ts.left=Math.round(Math.min(innerWidth-160,Math.max(160,r.left+r.width/2)))+'px';
    if(r.top+r.height/2>H/2){ts.top='auto';ts.bottom=Math.round(H-r.top+6)+'px';ts.flexDirection='column-reverse'}else{ts.bottom='auto';ts.top=Math.round(Math.max(r.bottom+8,$('boss').classList.contains('on')?c.bottom+50:0))+'px';ts.flexDirection='column'}}
  else{ts.left='50%';ts.bottom='auto';ts.top='150px';ts.flexDirection='column'}}
function applyLayout(){const L=Object.assign(layPreset('std'),SET.layout||{}),W=innerWidth,H=innerHeight,k=uiK();for(const id of CTRL){const el=$(id),a=L[id];if(!el||!a)continue;const s=a[4]*k;
  const cx=a[0]==='r'?W-a[1]*k:a[0]==='l'?a[1]*k:W/2+a[1]*k,cy=a[2]==='b'?H-a[3]*k:a[3]*k;Object.assign(el.style,{left:(cx-s/2)+'px',top:(cy-s/2)+'px',width:s+'px',height:s+'px',fontSize:Math.max(9,Math.min(17,s*.2))+'px'})}
  for(const id of PANELS){const el=$(id),a=L[id]||PANEL_DEF[id];if(!el)continue;const s=(a[4]||1)*k;el.style.left=el.style.right=el.style.top=el.style.bottom='';
    if(a[0]==='l')el.style.left=a[1]+'px';else if(a[0]==='r')el.style.right=a[1]+'px';else el.style.left=`calc(50% + ${a[1]}px)`;if(a[2]==='t')el.style.top=a[3]+'px';else el.style.bottom=a[3]+'px';
    el.style.transformOrigin=(a[0]==='l'?'left':a[0]==='r'?'right':'center')+' '+(a[2]==='t'?'top':'bottom');el.style.transform=(a[0]==='c'?'translateX(-50%) ':'')+`scale(${s})`}
  const HID=SET.hidden||{};for(const id of CTRL.concat(PANELS)){const el=$(id);if(el)el.classList.toggle('hid',!!HID[id])}
  document.body.classList.toggle('joyfix',!!SET.joyFix);const fl=L.bFire;document.body.classList.toggle('lefty',fl&&(fl[0]==='l'||(fl[0]==='c'&&fl[1]<0)));requestAnimationFrame(placeHud)}
let EDIT=null;
function editLayout(){INP.fire=false;INP.jump=false;joyEnd();if(document.pointerLockElement)document.exitPointerLock();EDIT={prev:GAME.state==='shopPause'?'pause':GAME.state,sel:null,drag:null};GAME.state='edit';hideScreens();document.body.classList.add('editing');if(!document.body.classList.contains('touch')){document.body.classList.add('touch');EDIT.addedTouch=true}
  $('hud').classList.add('on');$('editBar').classList.add('top');updEditBar();applyLayout()}
function hideCtrl(id,lp){SET.hidden=SET.hidden||{};SET.hidden[id]=true;saveSet();applyLayout();if(EDIT)EDIT.sel=null;updEditBar();addList();toast('Удалено с экрана: '+CTRL_N[id]+' — вернуть: «＋ Добавить»','#ffb0a0',2);if(lp&&SET.vib)try{navigator.vibrate&&navigator.vibrate(25)}catch(e){}}
function addList(){const l=$('eAddList');if(!l)return;const hid=Object.keys(SET.hidden||{}).filter(k=>SET.hidden[k]);l.innerHTML=hid.length?hid.map(k=>`<button data-add="${k}">＋ ${CTRL_N[k]}</button>`).join(''):'<span style="font:600 12px var(--ui);opacity:.8">Все элементы уже на экране</span>';
  l.querySelectorAll('[data-add]').forEach(b=>b.onclick=()=>{delete SET.hidden[b.dataset.add];saveSet();applyLayout();if(EDIT){EDIT.sel=b.dataset.add;updEditBar()}addList();toast('Добавлено: '+CTRL_N[b.dataset.add],'#9ef07a',1.2)})}
function updEditBar(){$('eSel').textContent=EDIT&&EDIT.sel?CTRL_N[EDIT.sel]:'выберите элемент';const hd=EDIT&&EDIT.sel&&(SET.hidden||{})[EDIT.sel];$('eHide').innerHTML=(hd?'👁 Вернуть':'🚫 Удалить');$('eHide').disabled=!(EDIT&&EDIT.sel);$('eJoy').textContent='Джойстик: '+(SET.joyFix?'закреплённый':'плавающий');document.querySelectorAll('.sel').forEach(e=>e.classList.remove('sel'));if(EDIT&&EDIT.sel)$(EDIT.sel).classList.add('sel')}
function setupEditor(){const hud=$('hud');
  hud.addEventListener('pointerdown',e=>{if(GAME.state!=='edit')return;const b=e.target.closest('.cb,.edp');if(!b||!(CTRL.includes(b.id)||PANELS.includes(b.id)))return;e.preventDefault();e.stopPropagation();const r=b.getBoundingClientRect();
    EDIT.sel=b.id;const pan=PANELS.includes(b.id);if(pan){const L=Object.assign(layPreset('std'),SET.layout||{});const sc=(L[b.id][4]||1)*uiK();Object.assign(b.style,{left:r.left+'px',top:r.top+'px',right:'auto',bottom:'auto',transformOrigin:'left top',transform:`scale(${sc})`})}
    clearTimeout(EDIT.lp);const sx=e.clientX,sy=e.clientY;EDIT.lpXY=[sx,sy];EDIT.lp=setTimeout(()=>{if(!EDIT||!EDIT.drag||EDIT.drag.moved2)return;const id=EDIT.drag.id;EDIT.drag=null;hideCtrl(id,true)},650);
    EDIT.drag={id:b.id,pid:e.pointerId,pan,ox:e.clientX-r.left,oy:e.clientY-r.top,w:r.width,h:r.height,ocx:e.clientX-(r.left+r.width/2),ocy:e.clientY-(r.top+r.height/2),s:r.width};updEditBar();try{b.setPointerCapture(e.pointerId)}catch(_){}},true);
  hud.addEventListener('pointermove',e=>{if(GAME.state!=='edit'||!EDIT.drag||EDIT.drag.pid!==e.pointerId)return;e.stopPropagation();const d=EDIT.drag,el=$(d.id);if(!d.moved2&&Math.hypot(e.clientX-EDIT.lpXY[0],e.clientY-EDIT.lpXY[1])>9){d.moved2=true;clearTimeout(EDIT.lp)}if(!d.moved2)return;if(d.pan){const x=Math.max(0,Math.min(innerWidth-d.w,e.clientX-d.ox)),y=Math.max(0,Math.min(innerHeight-d.h,e.clientY-d.oy));el.style.left=x+'px';el.style.top=y+'px';d.moved=true;return}const cx=Math.max(d.s/2,Math.min(innerWidth-d.s/2,e.clientX-d.ox)),cy=Math.max(d.s/2,Math.min(innerHeight-d.s/2,e.clientY-d.oy));el.style.left=(cx-d.s/2)+'px';el.style.top=(cy-d.s/2)+'px';d.cx=cx;d.cy=cy},true);
  const end=e=>{if(GAME.state!=='edit'||!EDIT.drag||EDIT.drag.pid!==e.pointerId)return;e.stopPropagation();clearTimeout(EDIT.lp);const d=EDIT.drag;EDIT.drag=null;if(d.pan){if(d.moved)savePanel(d.id);applyLayout();updEditBar();return}if(d.cx==null)return;saveCtrl(d.id,d.cx,d.cy,d.s)};
  hud.addEventListener('pointerup',end,true);hud.addEventListener('pointercancel',end,true);
  const resize=f=>{if(!EDIT||!EDIT.sel)return;if(PANELS.includes(EDIT.sel)){const L=Object.assign(layPreset('std'),SET.layout||{});const a=L[EDIT.sel].slice();a[4]=Math.max(.5,Math.min(EDIT.sel==='mmWrap'?3:2.2,(a[4]||1)*f));SET.layout=L;SET.layout[EDIT.sel]=a;saveSet();applyLayout();return}const el=$(EDIT.sel),r=el.getBoundingClientRect();const s=Math.max(36,Math.min(170,r.width*f));saveCtrl(EDIT.sel,r.left+r.width/2,r.top+r.height/2,s);applyLayout()};
  $('eSmall').onclick=()=>resize(1/1.12);$('eBig').onclick=()=>resize(1.12);
  document.querySelectorAll('[data-pre]').forEach(b=>b.onclick=()=>{SET.layout=layPreset(b.dataset.pre);SET.hidden={};saveSet();applyLayout();toast('Раскладка: '+b.textContent,'#8dff8a',1.2)});
  $('eHide').onclick=()=>{if(!EDIT||!EDIT.sel)return;const id=EDIT.sel;if((SET.hidden||{})[id]){delete SET.hidden[id];saveSet();applyLayout();updEditBar();addList()}else hideCtrl(id,false)};
  $('eAdd').onclick=()=>{const l=$('eAddList');l.style.display=l.style.display==='none'?'flex':'none';addList()};
  $('eMove').onclick=()=>{const b=$('editBar');const p=b.classList.contains('top')?'mid':b.classList.contains('bot')?'top':'bot';b.classList.remove('top','bot');if(p!=='mid')b.classList.add(p)};
  $('eJoy').onclick=()=>{SET.joyFix=!SET.joyFix;saveSet();applyLayout();updEditBar()};
  $('eDone').onclick=()=>{document.body.classList.remove('editing');if(EDIT.addedTouch)document.body.classList.remove('touch');const prev=EDIT.prev;EDIT=null;document.querySelectorAll('.sel').forEach(e=>e.classList.remove('sel'));
    if(prev==='menu'){menuOpen()}else if(prev==='play'){GAME.state='play';lastT=0}else{GAME.state='pause';showScreen('pause')}};
  addEventListener('resize',applyLayout)}
function savePanel(id){const el=$(id),r=el.getBoundingClientRect(),W=innerWidth,H=innerHeight,cx=r.left+r.width/2,cy=r.top+r.height/2;const L=Object.assign(layPreset('std'),SET.layout||{});const sc=L[id][4]||1;
  const ax=cx<W*.36?'l':cx>W*.64?'r':'c',ay=cy<H/2?'t':'b';const x=ax==='l'?r.left:ax==='r'?W-r.right:cx-W/2,y=ay==='t'?r.top:H-r.bottom;SET.layout=L;SET.layout[id]=[ax,Math.round(x),ay,Math.round(y),sc];saveSet()}
function saveCtrl(id,cx,cy,s){const W=innerWidth,H=innerHeight,k=uiK();const ax=cx<W*.36?'l':cx>W*.64?'r':'c',ay=cy>H*.5?'b':'t';
  const x=ax==='l'?cx:ax==='r'?W-cx:cx-W/2,y=ay==='b'?H-cy:cy;SET.layout=Object.assign(layPreset('std'),SET.layout||{});SET.layout[id]=[ax,x/k,ay,y/k,s/k];saveSet()}
function pauseGame(){if(GAME.state!=='play')return;GAME.state='pause';INP.fire=false;INP.jump=false;if(document.pointerLockElement)document.exitPointerLock();showScreen('pause')}
function resumeGame(){hideScreens();GAME.state='play';lastT=0}
// ---------- HUD ----------
let toastQ=[],toastT=0;
function toast(t,col,dur){const e=document.createElement('div');e.className='toast';e.textContent=t;e.style.borderColor=col||'#8ad2ff';e.style.color=col||'#fff';$('toasts').appendChild(e);while($('toasts').children.length>4)$('toasts').firstChild.remove();setTimeout(()=>e.classList.add('out'),(dur||2)*1000);setTimeout(()=>e.remove(),(dur||2)*1000+400)}
function dmgNum(pos,n,col){const p=pos.clone().project(camera);if(p.z>1)return;const e=document.createElement('div');e.className='dnum';e.textContent=n;e.style.color=col;e.style.left=((p.x+1)/2*innerWidth)+'px';e.style.top=((1-p.y)/2*innerHeight)+'px';$('nums').appendChild(e);setTimeout(()=>e.remove(),700)}
let hmT=0;function hitMarker(big){const h=$('hitm');h.classList.remove('on','big');void h.offsetWidth;h.classList.add('on');if(big)h.classList.add('big')}
function hurtFlash(k){const h=$('hurt');h.style.opacity=Math.min(.75,.25+k);clearTimeout(hurtFlash.t);hurtFlash.t=setTimeout(()=>h.style.opacity=0,180)}
function S_coinAnim(v){const e=$('hCoins');e.textContent=P.coins.toLocaleString('ru-RU');e.parentElement.classList.remove('pop');void e.offsetWidth;e.parentElement.classList.add('pop')}
function hudBars(){const mh=maxHp();$('hpFill').style.width=(P.hp/mh*100)+'%';$('hpTxt').textContent=Math.ceil(P.hp)+'/'+mh;$('arFill').style.width=(P.armor/P.maxArmor*100)+'%';$('arTxt').textContent=Math.ceil(P.armor);
  $('hpBar').classList.toggle('pois',P.poison>0);$('hpBar').classList.toggle('burn',P.burn>0)}
function hudLevel(){$('hLvl').textContent=P.level;$('xpFill').style.width=(P.xp/xpNeed(P.level)*100)+'%'}
function hudAmmo(){const w=curW(),o=P.owned[P.cur];$('hAmmo').innerHTML=w.mel?'∞':`<b>${o.ammo}</b> / ${SET.infAmmo?'∞':o.res}`}
function hudWeapon(){wtSet();const w=curW();$('hWep').textContent=w.n;$('hWep').style.color=RAR[w.r].c;hudAmmo()}
function hudInv(){$('nGren').textContent=P.inv.grenade;$('nMed').textContent=P.inv.med}
function hudMissions(){const m=P.mis.active.slice(0,3);$('mis').innerHTML=`<button class="misEye ${SET.misHide?'off':''}" title="Скрыть задания"><svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>${SET.misHide?'<path d="M3 3l18 18"/>':''}</svg>${SET.misHide?'<span>Задания</span>':''}</button>`+(SET.misHide?'':m.map(x=>`<div class="${x.done?'ok':''}">${x.done?'✔ ':''}${x.n}${x.need>1?` <span>${Math.floor(x.prog)}/${x.need}</span>`:''}</div>`).join(''))}
function hudAll(){hudBlocks();hudBars();hudLevel();hudWeapon();hudInv();hudMissions();$('hCoins').textContent=P.coins.toLocaleString('ru-RU');document.body.classList.toggle('driving',!!P.veh)}
let hintT=0,mmT=0;
function hudTick(dt){$('hCoins').textContent=P.coins.toLocaleString('ru-RU');hintT-=dt;if(hintT<=0){hintT=.25;const h=interactHint();$('bUse').classList.toggle('hot',!!h);$('useLbl').textContent=h||'';
  const day=dayLight(GAME.time)>-.15;$('clock').textContent=(day?'☀ ':'☾ ')+clockStr()+(WEATHER.kind!=='clear'?' · '+{rain:'дождь',fog:'туман',storm:'гроза'}[WEATHER.kind]:'');$('hTier').textContent='Зона '+(tierAt(P.pos.x,P.pos.z)+1)+(inSafe(P.pos.x,P.pos.z)?' · безопасно':'');
  if(P.veh)$('hAmmo').innerHTML=VT[P.veh.t].n+' · '+Math.max(0,Math.round(P.veh.hp/VT[P.veh.t].hp*100))+'%'}
  mmT-=dt;if(mmT<=0){mmT=.2;drawMinimap();checkMarks()}drawCompass();wtTick(dt)}
// компас вверху: стороны света, метки игрока, цель задания
const MARK_COL=['#ff4a4a','#4ab8ff','#5fd35f','#ffb02e','#c46cff','#ff6ad5','#ffffff','#2ee6d6','#e6e62e'];
function drawCompass(){const c=$('cmp');const d=Math.min(2,window.devicePixelRatio||1),W=c.clientWidth,H=c.clientHeight;if(!W)return;if(c.width!==Math.round(W*d)){c.width=Math.round(W*d);c.height=Math.round(H*d)}
  const g=c.getContext('2d');g.setTransform(d,0,0,d,0,0);g.clearRect(0,0,W,H);const head=-P.yaw,span=Math.PI*.6,cx=W/2;const X=rel=>cx+rel/span*W/2;
  const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));g.textAlign='center';g.textBaseline='middle';
  const names=['С','СВ','В','ЮВ','Ю','ЮЗ','З','СЗ'];
  for(let deg=0;deg<360;deg+=15){const rel=wrap(deg*Math.PI/180-head);if(Math.abs(rel)>span)continue;const x=X(rel),main=deg%45===0;g.fillStyle=deg===0?'#ff5a4a':'#fff';g.globalAlpha=1-Math.abs(rel)/span*.6;
    if(main){g.font='bold 12px sans-serif';g.fillText(names[deg/45],x,10);g.fillRect(x-.5,20,1,8)}else{g.fillRect(x-.5,22,1,5)}}
  g.globalAlpha=1;g.fillStyle='#ffd23a';g.beginPath();g.moveTo(cx,H-1);g.lineTo(cx-5,H-7);g.lineTo(cx+5,H-7);g.fill();
  const pp=P.veh?P.veh.pos:P.pos;const pin=(x,z,col,label,shape)=>{const b=Math.atan2(x-pp.x,-(z-pp.z));let rel=wrap(b-head);const out=Math.abs(rel)>span*.92;if(out)rel=Math.sign(rel)*span*.92;const px=X(rel);
    g.fillStyle=col;g.strokeStyle='#000';g.lineWidth=2;g.beginPath();if(shape==='d'){g.moveTo(px,4);g.lineTo(px+6,11);g.lineTo(px,18);g.lineTo(px-6,11)}else{g.moveTo(px-6,4);g.lineTo(px+6,4);g.lineTo(px,15)}g.closePath();g.stroke();g.fill();
    if(out){g.font='bold 12px sans-serif';g.fillText(rel<0?'◀':'▶',px+(rel<0?-12:12),11)}g.font='bold 10px sans-serif';g.lineWidth=3;g.strokeText(label,px,24);g.fillStyle='#fff';g.fillText(label,px,24)};
  const dist=(x,z)=>{const m=Math.round(Math.hypot(x-pp.x,z-pp.z));return m>=1000?(m/1000).toFixed(1)+'км':m+'м'};
  const mt=P.mis.active.filter(m=>!m.done).map(missionTarget).find(Boolean);if(mt)pin(mt.x,mt.z,'#ffd23a',dist(mt.x,mt.z),'d');
  (P.marks||[]).forEach(mk=>pin(mk.x,mk.z,mk.c,dist(mk.x,mk.z)))}
function checkMarks(){const pp=P.veh?P.veh.pos:P.pos;if(!P.marks)return;for(let i=P.marks.length-1;i>=0;i--){const mk=P.marks[i];if(Math.hypot(mk.x-pp.x,mk.z-pp.z)<5){P.marks.splice(i,1);toast('Вы дошли до метки','#8dff8a',1.8);SND.coin()}}}
function clockStr(){const h=((GAME.time/DAYLEN*24)+6)%24;return String(Math.floor(h)).padStart(2,'0')+':'+String(Math.floor(h%1*60)).padStart(2,'0')}
let bossEl=null;function showBossBar(z){$('boss').classList.add('on');requestAnimationFrame(placeHud);$('bossName').textContent=z.name;updBossBar(z)}function updBossBar(z){$('bossFill').style.width=Math.max(0,z.hp/z.maxHp*100)+'%'}function hideBossBar(){$('boss').classList.remove('on')}
// ---------- карта ----------
const POI_ICON={shelter:'⛺',city:'🏙',hospital:'✚',shop:'🛒',plaza:'♛',base:'★',bunker:'▣',factory:'🏭',airport:'✈',gas:'⛽',tower:'▲',village:'⌂',mine:'⛏',lab:'⚗',lair:'☠'};
function surfCol(x,z){const r=inCityRoad(x,z);if(r)return '#3a3a40';const h=heightAt(x,z);if(h<=SEA)return '#2c6bc8';const b=biomeAt(x,z);if(h>58||b==='snow')return '#e8eef4';if(b==='desert'||h<=SEA+1)return '#d8c88a';const f=flatInfo(x,z);if(f&&f.w>.95)return '#8a8a7a';
  const k=Math.min(1,(h-SEA)/40);return b==='forest'?`rgb(${40+k*60|0},${110+k*40|0},${40+k*40|0})`:`rgb(${80+k*70|0},${150+k*30|0},${60+k*50|0})`}
const MM_SIZES=[1,1.4,1.8,2.3];
function mmZoom(f){SET.mmR=Math.max(20,Math.min(220,Math.round((SET.mmR||60)*f)));saveSet();drawMinimap();toast('Мини-карта: радиус '+SET.mmR+' бл.','#8ad2ff',.8)}
function mmApply(){const s=SET.mmS||1,c=$('mm');c.style.width=c.style.height=Math.round(84*s)+'px'}
function mmSize(){const cur=SET.mmS||1;let i=MM_SIZES.findIndex(s=>s>cur+.05);if(cur>=MM_SIZES[MM_SIZES.length-1]-.05)i=0;if(i<0)i=0;SET.mmS=MM_SIZES[i];saveSet();mmApply();applyLayout();drawMinimap()}
function setupMinimap(){const st=e=>{e.stopPropagation();e.preventDefault()};
  for(const [id,fn] of [['mmIn',()=>mmZoom(1/1.35)],['mmOut',()=>mmZoom(1.35)],['mmBig',mmSize]]){const b=$(id);b.addEventListener('pointerdown',e=>{if(GAME.state==='edit')return;st(e);fn()},true)}
  // щипок двумя пальцами — размер самой мини-карты (второй палец может быть рядом с картой)
  const c=$('mm'),pts=new Map();let d0=0,s0=1;
  const near=e=>{const r=c.getBoundingClientRect();return e.clientX>r.left-220&&e.clientX<r.right+40&&e.clientY>r.top-40&&e.clientY<r.bottom+220};
  window.addEventListener('pointerdown',e=>{if(GAME.state!=='play')return;const onMap=e.target===c;if(!onMap&&!(pts.size===1&&near(e)))return;st(e);pts.set(e.pointerId,[e.clientX,e.clientY]);
    if(pts.size===2){const [a,b]=[...pts.values()];d0=Math.hypot(a[0]-b[0],a[1]-b[1]);s0=SET.mmS||1}},true);
  window.addEventListener('pointermove',e=>{if(!pts.has(e.pointerId))return;st(e);pts.set(e.pointerId,[e.clientX,e.clientY]);if(pts.size===2&&d0>10){const [a,b]=[...pts.values()];const d=Math.hypot(a[0]-b[0],a[1]-b[1]);
    SET.mmS=Math.max(.7,Math.min(3.2,s0*d/d0));mmApply();if(!c._q){c._q=1;requestAnimationFrame(()=>{c._q=0;applyLayout();drawMinimap()})}}},true);
  const up=e=>{if(!pts.has(e.pointerId))return;st(e);pts.delete(e.pointerId);if(pts.size<2&&d0){d0=0;saveSet();applyLayout()}};window.addEventListener('pointerup',up,true);window.addEventListener('pointercancel',up,true);
  c.addEventListener('wheel',e=>{st(e);mmZoom(e.deltaY>0?1.2:1/1.2)},{passive:false})}
function drawChestIco(g,x,y,r){g.fillStyle='#000';g.fillRect(x-r-1,y-r*.8-1,r*2+2,r*1.6+2);g.fillStyle='#a8692a';g.fillRect(x-r,y-r*.8,r*2,r*1.6);g.fillStyle='#6a3a12';g.fillRect(x-r,y-r*.15,r*2,r*.3);g.fillStyle='#ffd23a';g.fillRect(x-r*.22,y-r*.3,r*.44,r*.6)}
function drawMinimap(){const c=$('mm'),g=c.getContext('2d'),S=c.width,RW=SET.mmR||60,A=Math.max(200,Math.ceil(RW*2.9+80)),N=A>320?112:64,ps=S/(2*RW),lim=A/2-RW*1.42;const px=P.pos.x,pz=P.pos.z;
  if(!mapCache||mapCache.A!==A||Math.abs(mapCache.x-px)>lim||Math.abs(mapCache.z-pz)>lim){const cv=(mapCache&&mapCache.cv)||document.createElement('canvas');cv.width=cv.height=N;const gg=cv.getContext('2d');const x0=Math.round(px),z0=Math.round(pz),st=A/N;
    for(let i=0;i<N;i++)for(let j=0;j<N;j++){gg.fillStyle=surfCol(Math.round(x0-A/2+i*st),Math.round(z0-A/2+j*st));gg.fillRect(i,j,1,1)}mapCache={cv,x:x0,z:z0,A}}
  g.clearRect(0,0,S,S);g.save();g.beginPath();g.arc(S/2,S/2,S/2-2,0,7);g.clip();g.fillStyle='#111';g.fillRect(0,0,S,S);g.translate(S/2,S/2);g.rotate(P.yaw);g.imageSmoothingEnabled=false;
  g.drawImage(mapCache.cv,(mapCache.x-A/2-px)*ps,(mapCache.z-A/2-pz)*ps,A*ps,A*ps);
  const R=(x,z)=>[(x-px)*ps,(z-pz)*ps],inR=(x,y,m)=>x*x+y*y<(S/2-(m||0))**2;
  g.font='bold '+Math.round(S/18)+'px sans-serif';g.textAlign='center';g.textBaseline='middle';
  for(const p of POI){const [x,y]=R(p.x,p.z);if(!inR(x,y,8))continue;g.save();g.translate(x,y);g.rotate(-P.yaw);g.fillStyle='#fff';g.fillText(POI_ICON[p.type]||'•',0,0);g.restore()}
  for(const b of BENCHES){const [x,y]=R(b.x,b.z);if(!inR(x,y,6))continue;g.save();g.translate(x,y);g.rotate(-P.yaw);g.font='bold '+Math.round(S/20)+'px sans-serif';g.fillStyle='#ffd88a';g.fillText('⚒',0,0);g.restore()}
  for(const c of CHESTS){if(c.tag!=='supply'||OPENED.has(c.id))continue;const [x,y]=R(c.x,c.z);if(!inR(x,y,6))continue;g.save();g.translate(x,y);g.rotate(-P.yaw);drawChestIco(g,0,0,S/34);g.restore()}
  for(const v of VEHS){if(v.dead||!v.placed||P.veh===v)continue;const [x,y]=R(v.pos.x,v.pos.z);if(!inR(x,y))continue;g.fillStyle='#8ad2ff';g.fillRect(x-3,y-3,6,6)}
  for(const mk of P.marks||[]){let [x,y]=R(mk.x,mk.z);const d=Math.hypot(x,y),lim=S/2-7;if(d>lim){x*=lim/d;y*=lim/d}g.fillStyle=mk.c;g.strokeStyle='#000';g.lineWidth=2;g.beginPath();g.moveTo(x,y+5);g.lineTo(x-5,y-4);g.lineTo(x+5,y-4);g.closePath();g.stroke();g.fill()}
  for(const z of ZS){if(z.dead)continue;const [x,y]=R(z.pos.x,z.pos.z);if(!inR(x,y))continue;g.fillStyle=z.boss?'#ff2a2a':z.elite?'#ffcc22':'#e04040';const s=z.boss?7:4;g.fillRect(x-s/2,y-s/2,s,s)}
  const mt=P.mis.active.filter(m=>!m.done).map(missionTarget).find(Boolean);if(mt){let [x,y]=R(mt.x,mt.z);const d=Math.hypot(x,y),lim=S/2-9;if(d>lim){x*=lim/d;y*=lim/d}g.fillStyle='#ffd23a';g.strokeStyle='#000';g.lineWidth=2;g.beginPath();g.arc(x,y,5,0,7);g.stroke();g.fill()}
  g.restore();g.fillStyle='#fff';g.strokeStyle='#000';g.lineWidth=2;g.beginPath();g.moveTo(S/2,S/2-8);g.lineTo(S/2-6,S/2+6);g.lineTo(S/2+6,S/2+6);g.closePath();g.stroke();g.fill()}
// большая карта с приближением: колесо, щипок двумя пальцами, кнопки + и −, перетаскивание
const MAPV={cx:0,cz:0,span:1700,img:null,iv:null,timer:0};
function mapTerrain(V,N){const c=document.createElement('canvas');c.width=c.height=N;const g=c.getContext('2d'),st=V.span/N,x0=V.cx-V.span/2,z0=V.cz-V.span/2;
  for(let i=0;i<N;i++)for(let j=0;j<N;j++){g.fillStyle=surfCol(Math.round(x0+(i+.5)*st),Math.round(z0+(j+.5)*st));g.fillRect(i,j,1,1)}return {c,cx:V.cx,cz:V.cz,span:V.span}}
function drawBigMap(cv){const g=cv.getContext('2d'),S=cv.width,H=cv.height,V=MAPV;const sc=Math.min(S,H)/V.span,ox=S/2-V.cx*sc,oy=H/2-V.cz*sc;
  g.fillStyle='#0b0f1a';g.fillRect(0,0,S,H);g.imageSmoothingEnabled=false;
  // фон: готовая картинка для старого вида растягивается, пока считается новая
  if(MAPV.base)g.drawImage(MAPV.base.c,ox+(MAPV.base.cx-MAPV.base.span/2)*sc,oy+(MAPV.base.cz-MAPV.base.span/2)*sc,MAPV.base.span*sc,MAPV.base.span*sc);
  if(MAPV.img)g.drawImage(MAPV.img.c,ox+(MAPV.img.cx-MAPV.img.span/2)*sc,oy+(MAPV.img.cz-MAPV.img.span/2)*sc,MAPV.img.span*sc,MAPV.img.span*sc);
  const M=(x,z)=>[ox+x*sc,oy+z*sc];g.textAlign='center';g.textBaseline='middle';const zoom=1700/V.span;
  const LBL=[];
  for(const id in LAIRS){if(!BOSSES[id])continue;const L=LAIRS[id];const [x,y]=M(L.x,L.z);if(x<-80||y<-80||x>S+80||y>H+80)continue;const dead=P.bossKilled[id];
    g.font='bold 24px sans-serif';g.lineWidth=4;g.strokeStyle='#000';g.strokeText('☠',x+18,y-14);g.fillStyle=dead?'#6a6a6a':'#ff4a4a';g.fillText('☠',x+18,y-14);
    const nm=BOSSES[id].n+(dead?' ✓':''),fs=15;g.font='bold '+fs+'px sans-serif';const tw=g.measureText(nm).width,lx=x+18;let ly=y-36,rc;for(const off of [-36,-60,8,32,-84,56]){ly=y-14+off+(off>0?14:0);rc=[lx-tw/2-5,ly-fs/2-3,tw+10,fs+6];if(!LBL.some(q=>rc[0]<q[0]+q[2]&&q[0]<rc[0]+rc[2]&&rc[1]<q[1]+q[3]&&q[1]<rc[1]+rc[3]))break}
    if(Math.abs(ly-(y-14))>30){g.strokeStyle='rgba(255,80,80,.9)';g.lineWidth=2;g.beginPath();g.moveTo(lx,y-14);g.lineTo(lx,ly+(ly<y?fs/2:-fs/2));g.stroke()}
    g.fillStyle=dead?'rgba(40,40,40,.8)':'rgba(120,10,10,.85)';g.fillRect(rc[0],rc[1],rc[2],rc[3]);g.strokeStyle='#000';g.lineWidth=2;g.strokeRect(rc[0],rc[1],rc[2],rc[3]);
    g.fillStyle=dead?'#aaa':'#fff';g.fillText(nm,lx,ly+1);LBL.push(rc)}const POIo=POI.slice().sort((p1,p2)=>(P.visited[p2.name]?1:0)-(P.visited[p1.name]?1:0)||(p1.type==='gas')-(p2.type==='gas'));
  for(const p of POIo){const [x,y]=M(p.x,p.z);if(x<-50||y<-50||x>S+50||y>H+50)continue;g.font='bold '+Math.round(19+Math.min(12,zoom*2))+'px sans-serif';g.fillStyle='#fff';g.strokeStyle='#000';g.lineWidth=3;g.strokeText(POI_ICON[p.type]||'•',x,y);g.fillText(POI_ICON[p.type]||'•',x,y);
    if(p.type!=='gas'||zoom>3){g.font='bold '+Math.round(15+Math.min(7,zoom))+'px sans-serif';const tw=g.measureText(p.name).width,fh=Math.round(15+Math.min(7,zoom)),rc=[x-tw/2-3,y+22-fh/2-2,tw+6,fh+4];if(LBL.some(q=>rc[0]<q[0]+q[2]&&q[0]<rc[0]+rc[2]&&rc[1]<q[1]+q[3]&&q[1]<rc[1]+rc[3]))continue;LBL.push(rc);g.lineWidth=4;g.strokeText(p.name,x,y+22);g.fillStyle=P.visited[p.name]?'#ffe08a':'#fff';g.fillText(p.name,x,y+22)}}
  for(const b of BENCHES){const [x,y]=M(b.x,b.z);if(x<-10||y<-10||x>S+10||y>H+10)continue;g.font='bold 16px sans-serif';g.lineWidth=3;g.strokeStyle='#000';g.strokeText('⚒',x,y);g.fillStyle='#ffd88a';g.fillText('⚒',x,y)}
  for(const c of CHESTS){if(c.tag!=='supply'||OPENED.has(c.id))continue;const [x,y]=M(c.x,c.z);if(x<-10||y<-10||x>S+10||y>H+10)continue;drawChestIco(g,x,y,8)}
  for(const v of VEHS){if(v.dead)continue;const [x,y]=M(v.pos.x,v.pos.z);g.fillStyle='#8ad2ff';g.strokeStyle='#000';g.lineWidth=1;g.fillRect(x-4,y-4,8,8);g.strokeRect(x-4,y-4,8,8)}
  if(zoom>4)for(const z of ZS){if(z.dead)continue;const [x,y]=M(z.pos.x,z.pos.z);g.fillStyle=z.boss?'#ff2a2a':'#e04040';g.fillRect(x-2,y-2,4,4)}
  for(const m of P.mis.active){const t=missionTarget(m);if(!t||m.done)continue;const [x,y]=M(t.x,t.z);g.strokeStyle='#ffd23a';g.lineWidth=3;g.beginPath();g.arc(x,y,12,0,7);g.stroke()}
  (P.marks||[]).forEach((mk,i)=>{const [x,y]=M(mk.x,mk.z);g.strokeStyle='#000';g.lineWidth=2;g.fillStyle=mk.c;g.fillRect(x-1,y-22,3,22);g.beginPath();g.moveTo(x+2,y-22);g.lineTo(x+16,y-16);g.lineTo(x+2,y-10);g.closePath();g.stroke();g.fill();g.font='bold 15px sans-serif';g.fillStyle='#fff';g.strokeText(String(i+1),x+8,y-16);g.fillText(String(i+1),x+8,y-16)});
  const [px,py]=M(P.pos.x,P.pos.z);g.save();g.translate(px,py);g.rotate(-P.yaw);g.fillStyle='#fff';g.strokeStyle='#000';g.lineWidth=2;g.beginPath();g.moveTo(0,-11);g.lineTo(-7,7);g.lineTo(7,7);g.closePath();g.stroke();g.fill();g.restore();
  // масштабная линейка
  const bl=V.span>800?200:V.span>300?100:V.span>120?50:20;g.fillStyle='#fff';g.fillRect(12,H-18,bl*sc,4);g.font='bold 16px sans-serif';g.textAlign='left';g.fillText(bl+' бл.',12,H-28)}
function mapRefine(cv){clearTimeout(MAPV.timer);MAPV.timer=setTimeout(()=>{if(!document.body.contains(cv))return;if(MAPV.span>=1600&&MAPV.base){MAPV.img=null;drawBigMap(cv);return}
  MAPV.img=mapTerrain({cx:MAPV.cx,cz:MAPV.cz,span:MAPV.span*1.25},Math.min(220,Math.round(Math.min(cv.width,cv.height)/3)));drawBigMap(cv)},140)}
function setupBigMap(cv){const r=cv.getBoundingClientRect();const d=Math.min(2,window.devicePixelRatio||1);cv.width=Math.round(r.width*d);cv.height=Math.round(r.height*d);
  if(!MAPV.base)MAPV.base=mapTerrain({cx:0,cz:0,span:1800},180);if(!MAPV.inited){MAPV.inited=1;MAPV.cx=P.pos.x;MAPV.cz=P.pos.z;MAPV.span=600}
  const clampV=()=>{MAPV.span=Math.max(60,Math.min(1800,MAPV.span));MAPV.cx=Math.max(-900,Math.min(900,MAPV.cx));MAPV.cz=Math.max(-900,Math.min(900,MAPV.cz))};
  const zoomAt=(k,sx,sy)=>{const sc=Math.min(cv.width,cv.height)/MAPV.span;const wx=MAPV.cx+(sx-cv.width/2)/sc,wz=MAPV.cz+(sy-cv.height/2)/sc;MAPV.span*=k;clampV();const s2=Math.min(cv.width,cv.height)/MAPV.span;MAPV.cx=wx-(sx-cv.width/2)/s2;MAPV.cz=wz-(sy-cv.height/2)/s2;clampV();drawBigMap(cv);mapRefine(cv)};
  const pts={};let pinch=null;const pos=e=>{const b=cv.getBoundingClientRect();return [(e.clientX-b.left)*cv.width/b.width,(e.clientY-b.top)*cv.height/b.height]};
  let tap=null;
  cv.onpointerdown=e=>{e.preventDefault();try{cv.setPointerCapture(e.pointerId)}catch(_){}pts[e.pointerId]=pos(e);tap=Object.keys(pts).length===1?{p:pos(e),t:performance.now()}:null;const ids=Object.keys(pts);if(ids.length===2){const [a,b]=ids.map(i=>pts[i]);pinch={d:Math.hypot(a[0]-b[0],a[1]-b[1]),span:MAPV.span}}};
  cv.onpointermove=e=>{if(!pts[e.pointerId])return;const p=pos(e),o=pts[e.pointerId];pts[e.pointerId]=p;if(tap&&Math.hypot(p[0]-tap.p[0],p[1]-tap.p[1])>10*(cv.width/cv.getBoundingClientRect().width))tap=null;const ids=Object.keys(pts);
    if(ids.length>=2&&pinch){const [a,b]=ids.slice(0,2).map(i=>pts[i]);const d=Math.hypot(a[0]-b[0],a[1]-b[1]);const mx=(a[0]+b[0])/2,my=(a[1]+b[1])/2;const want=pinch.span*pinch.d/Math.max(10,d);zoomAt(want/MAPV.span,mx,my);return}
    const sc=Math.min(cv.width,cv.height)/MAPV.span;MAPV.cx-=(p[0]-o[0])/sc;MAPV.cz-=(p[1]-o[1])/sc;clampV();drawBigMap(cv);mapRefine(cv)};
  const up=e=>{const was=pts[e.pointerId];delete pts[e.pointerId];if(Object.keys(pts).length<2)pinch=null;
    if(tap&&was&&e.type==='pointerup'&&performance.now()-tap.t<450){const sc=Math.min(cv.width,cv.height)/MAPV.span;const wx=MAPV.cx+(tap.p[0]-cv.width/2)/sc,wz=MAPV.cz+(tap.p[1]-cv.height/2)/sc;P.marks=P.marks||[];
      const hit=P.marks.findIndex(mk=>Math.hypot((mk.x-wx)*sc,(mk.z-wz)*sc)<28*(cv.width/cv.getBoundingClientRect().width));
      if(hit>=0){P.marks.splice(hit,1);toast('Метка убрана','#aab4dd',1)}else{if(P.marks.length>=9)P.marks.shift();const used=new Set(P.marks.map(m=>m.c));const c=MARK_COL.find(x=>!used.has(x))||MARK_COL[0];P.marks.push({x:Math.round(wx),z:Math.round(wz),c});toast('Метка поставлена — смотрите на компас вверху','#8dff8a',1.5)}
      SND.buy();drawBigMap(cv);saveGame()}tap=null};cv.onpointerup=up;cv.onpointercancel=up;
  cv.onwheel=e=>{e.preventDefault();const [x,y]=pos(e);zoomAt(e.deltaY>0?1.2:1/1.2,x,y)};
  $('mzClr').onclick=()=>{P.marks=[];drawBigMap(cv);saveGame();toast('Все метки убраны','#aab4dd',1)};
  $('mzIn').onclick=()=>zoomAt(1/1.5,cv.width/2,cv.height/2);$('mzOut').onclick=()=>zoomAt(1.5,cv.width/2,cv.height/2);$('mzMe').onclick=()=>{MAPV.cx=P.pos.x;MAPV.cz=P.pos.z;clampV();drawBigMap(cv);mapRefine(cv)};
  drawBigMap(cv);mapRefine(cv)}
