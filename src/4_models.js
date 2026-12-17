// ======================= МОДЕЛИ: персонажи, зомби, боссы, оружие, транспорт =======================
const _matCache={};
function lam(col,o){const k=col+'|'+JSON.stringify(o||{});if(_matCache[k])return _matCache[k];const m=new THREE.MeshLambertMaterial(Object.assign({color:col},o||{}));_matCache[k]=m;return m}
const _boxG={};function boxG(w,h,d){const k=w+','+h+','+d;return _boxG[k]||(_boxG[k]=new THREE.BoxGeometry(w,h,d))}
function box(w,h,d,col,x,y,z,o){const m=new THREE.Mesh(boxG(w,h,d),typeof col==='object'&&col.isMaterial?col:lam(col,o));m.position.set(x||0,y||0,z||0);return m}
// пиксельное лицо
function faceTex(skin,eye,mouth){const cv=document.createElement('canvas');cv.width=cv.height=8;const c=cv.getContext('2d');c.fillStyle='#'+skin.toString(16).padStart(6,'0');c.fillRect(0,0,8,8);
  for(let i=0;i<10;i++){c.fillStyle=`rgba(0,0,0,${Math.random()*.15})`;c.fillRect(Math.random()*8|0,Math.random()*8|0,1,1)}
  c.fillStyle=eye;c.fillRect(1,3,2,1);c.fillRect(5,3,2,1);c.fillStyle='#111';c.fillRect(2,3,1,1);c.fillRect(5,3,1,1);c.fillStyle=mouth;c.fillRect(2,5,4,1);c.fillRect(3,6,1,1);
  const t=new THREE.CanvasTexture(cv);t.magFilter=THREE.NearestFilter;t.minFilter=THREE.NearestFilter;t.encoding=THREE.sRGBEncoding;return t}
// гуманоид из кубов: голова, тело, руки, ноги (для анимации ходьбы)
function humanoid(o){const g=new THREE.Group(),s=o.sc||1;const skin=o.col[0],shirt=o.col[1],pants=o.col[2];
  const legs=new THREE.Group();g.add(legs);
  const mk=(w,h,d,col,px,py,pz)=>{const piv=new THREE.Group();piv.position.set(px*s,py*s,pz*s);const m=box(w*s,h*s,d*s,col,0,-h*s/2,0);piv.add(m);return piv};
  const lL=mk(.25,.75,.25,pants,-.13,.75,0),lR=mk(.25,.75,.25,pants,.13,.75,0);
  const body=box(.52*s,.75*s,.27*s,shirt,0,1.12*s,0);
  const aL=mk(.23,.72,.23,o.zombie?skin:shirt,-.38,1.47,0),aR=mk(.23,.72,.23,o.zombie?skin:shirt,.38,1.47,0);
  const ft=faceTex(skin,o.eyes?'#'+o.eyes.toString(16).padStart(6,'0'):(o.zombie?'#e8ff9a':'#ffffff'),o.zombie?'#3a0a0a':'#7a4a3a');
  const hm=[lam(skin),lam(skin),lam(skin),lam(skin),new THREE.MeshLambertMaterial({map:ft}),lam(skin)];
  const head=new THREE.Mesh(boxG(.5*s,.5*s,.5*s),hm);head.position.set(0,1.75*s,0);
  g.add(lL,lR,body,aL,aR,head);
  if(o.zombie){aL.rotation.x=aR.rotation.x=-1.4}
  if(o.helmet){g.add(box(.56*s,.2*s,.56*s,0x4a5238,0,2.02*s,0))}
  if(o.crown){const cr=new THREE.Group();for(let i=0;i<5;i++){const a=i/5*Math.PI*2;cr.add(box(.1*s,.22*s,.1*s,0xffcc22,Math.cos(a)*.2*s,2.1*s,Math.sin(a)*.2*s,{emissive:0x553300}))}cr.add(box(.5*s,.08*s,.5*s,0xffcc22,0,2.02*s,0,{emissive:0x553300}));g.add(cr)}
  if(o.horns){g.add(box(.08*s,.35*s,.08*s,0x1a1a1a,-.2*s,2.1*s,0),box(.08*s,.35*s,.08*s,0x1a1a1a,.2*s,2.1*s,0))}
  if(o.glow){const gl=box(.54*s,.78*s,.3*s,o.glow,0,1.12*s,0,{transparent:true,opacity:.25,emissive:o.glow});g.add(gl)}
  if(o.ice){for(let i=0;i<6;i++)g.add(box(.1*s,(.3+i%3*.15)*s,.1*s,0xdff6ff,(-.25+i*.1)*s,1.55*s,-.18*s,{emissive:0x335577}))}
  if(o.mech){g.add(box(.7*s,.5*s,.4*s,0x55585e,0,1.3*s,-.2*s),box(.15*s,.15*s,.6*s,0x2a2d33,.45*s,1.6*s,.3*s),box(.12*s,.12*s,.02*s,0xff2a2a,0,1.78*s,.26*s,{emissive:0xff2a2a}))}
  if(o.tank){g.add(box(.9*s,.35*s,1.1*s,0x3b4430,0,.2*s,0),box(.25*s,.25*s,.9*s,0x2a3020,0,1.5*s,.5*s))}
  if(o.armorPlates){g.add(box(.56*s,.5*s,.31*s,0x7d838c,0,1.2*s,0))}
  g.userData={lL,lR,aL,aR,head,body,s};return g}
function spiderModel(o){const g=new THREE.Group(),s=o.sc||1;const body=box(.9*s,.45*s,1.1*s,o.col[0],0,.55*s,0);const head=box(.55*s,.45*s,.5*s,o.col[1],0,.6*s,.75*s);
  g.add(body,head);g.add(box(.08*s,.08*s,.02*s,0xff2a2a,-.12*s,.68*s,1.01*s,{emissive:0xff0000}),box(.08*s,.08*s,.02*s,0xff2a2a,.12*s,.68*s,1.01*s,{emissive:0xff0000}));
  const legs=[];for(let i=0;i<8;i++){const side=i<4?-1:1,k=i%4;const piv=new THREE.Group();piv.position.set(side*.45*s,.6*s,(-.4+k*.27)*s);const l=box(.9*s,.08*s,.08*s,o.col[2],side*.45*s,-.2*s,0);l.rotation.z=side*.5;piv.add(l);g.add(piv);legs.push(piv)}
  g.userData={legs,head,body,s,spider:1};return g}
function zombieModel(type,o){const t=Object.assign({},ZT[type]||{},o||{});if(t.spider)return spiderModel(t);return humanoid(Object.assign({zombie:1,armorPlates:t.armor},t))}
// Долговязый: тощий великан-скелет с длинными руками-когтями и черепом с горящими глазами
function lankyModel(o){const g=new THREE.Group(),s=o.sc||1,c1=o.col[0],c2=o.col[1],c3=o.col[2];
  const piv=(px,py,pz)=>{const p=new THREE.Group();p.position.set(px*s,py*s,pz*s);return p};
  const lL=piv(-.1,.95,0),lR=piv(.1,.95,0);
  for(const [L,sx] of [[lL,-1],[lR,1]]){L.add(box(.1*s,.46*s,.1*s,c1,0,-.23*s,0),box(.13*s,.08*s,.13*s,c3,0,-.47*s,0),box(.085*s,.44*s,.085*s,c1,0,-.71*s,.01*s),box(.14*s,.04*s,.26*s,c2,0,-.93*s,.07*s));for(let k=0;k<3;k++)L.add(box(.025*s,.025*s,.08*s,0xd8c8a8,(-.04+k*.04)*s,-.94*s,.22*s))}
  const body=new THREE.Group();
  body.add(box(.34*s,.13*s,.16*s,c2,0,1*s,0));
  for(let i=0;i<4;i++)body.add(box(.07*s,.06*s,.07*s,c3,0,(1.1+i*.065)*s,-.04*s));
  body.add(box(.38*s,.32*s,.22*s,c2,0,1.36*s,0));
  for(let i=0;i<5;i++){body.add(box(.4*s,.035*s,.23*s,c3,0,(1.24+i*.055)*s,.005*s))}
  body.add(box(.06*s,.3*s,.02*s,c1,0,1.36*s,.115*s));
  body.add(box(.6*s,.08*s,.16*s,c1,0,1.52*s,0));
  body.add(box(.06*s,.12*s,.06*s,c1,0,1.6*s,0));
  const aL=piv(-.29,1.52,0),aR=piv(.29,1.52,0);
  for(const A of [aL,aR]){A.add(box(.11*s,.07*s,.11*s,c3,0,-.02*s,0),box(.075*s,.58*s,.075*s,c1,0,-.32*s,0),box(.1*s,.07*s,.1*s,c3,0,-.63*s,0),box(.065*s,.55*s,.065*s,c1,0,-.92*s,0),box(.12*s,.1*s,.06*s,c2,0,-1.24*s,0));
    for(let k=0;k<4;k++){const f=box(.022*s,.26*s,.022*s,0xcfc2a8,(-.045+k*.03)*s,-1.42*s,.01*s);f.rotation.x=.25;A.add(f)}}
  const head=new THREE.Group();head.position.set(0,1.78*s,0);
  head.add(box(.3*s,.26*s,.3*s,0xb8a88a,0,.03*s,0),box(.24*s,.08*s,.22*s,0x9a8a6c,0,-.13*s,.03*s));
  for(const ex of [-.07,.07]){head.add(box(.09*s,.08*s,.02*s,0x120806,ex*s,.05*s,.15*s),box(.05*s,.045*s,.02*s,0xff3a1a,ex*s,.05*s,.158*s,{emissive:0xff2a00}))}
  head.add(box(.05*s,.04*s,.02*s,0x120806,0,-.03*s,.151*s));
  for(let k=0;k<6;k++)head.add(box(.025*s,.04*s,.02*s,0xe8dcc0,(-.075+k*.03)*s,-.11*s,.145*s));
  head.add(box(.32*s,.04*s,.32*s,c2,0,.17*s,0));
  g.add(lL,lR,body,aL,aR,head);
  g.userData={lL,lR,aL,aR,head,body,s,lanky:1,zombieArms:false};return g}
function bossModel(id){const b=BOSSES[id];if(b.lanky)return lankyModel(b);const m=b.spider?spiderModel(b):humanoid(Object.assign({zombie:1},b));return m}
function animWalk(m,ph,amp){const u=m.userData;if(u.spider){u.legs.forEach((l,i)=>{l.rotation.y=Math.sin(ph*2+i)*.4*amp});return}
  u.lL.rotation.x=Math.sin(ph)*.7*amp;u.lR.rotation.x=-Math.sin(ph)*.7*amp;if(u.lanky){u.aL.rotation.x=-Math.sin(ph)*.45*amp;u.aR.rotation.x=Math.sin(ph)*.45*amp;u.aL.rotation.z=-.08;u.aR.rotation.z=.08;return}if(u.zombieArms!==false){u.aL.rotation.x=-1.4+Math.sin(ph)*.15*amp;u.aR.rotation.x=-1.4-Math.sin(ph)*.15*amp}}
// игрок (вид от третьего лица) — свой персонаж: синяя куртка, тёмные штаны
function playerModel(){return skinnedPlayer()}

// оружие в руках (вид от первого лица) — своя модель по типу и цвету
function weaponModel(w){const g=new THREE.Group(),c=w.col,dk=0x1c1e22,acc=RAR[w.r].c;const ac=parseInt(acc.slice(1),16);
  const add=(...a)=>{const m=box(...a);g.add(m);return m};
  switch(w.cat){
   case 'pistol':add(.08,.1,.32,c,0,0,0);add(.07,.16,.08,dk,0,-.11,.08);add(.03,.03,.06,dk,0,.06,-.14);if(w.id==='magnum'){add(.09,.09,.12,0x444,0,0,.02);add(.05,.05,.22,c,0,.02,-.24)}if(w.auto)add(.06,.06,.12,dk,0,-.18,.08);break;
   case 'rifle':add(.08,.11,.62,c,0,0,0);add(.05,.05,.32,dk,0,.01,-.44);add(.07,.2,.08,dk,0,-.14,-.02);add(.07,.12,.22,c,0,-.02,.38);add(.06,.06,.18,dk,0,.09,-.02);
     if(w.id==='ak47'){g.children[2].rotation.x=-.25;add(.09,.06,.2,0x7a4a26,0,-.03,-.24)}if(w.id==='p90'){add(.1,.06,.4,0x1f2124,0,.08,0)}break;
   case 'sniper':add(.07,.1,.8,c,0,0,0);add(.04,.04,.5,dk,0,.01,-.62);add(.06,.06,.3,0x111,0,.1,-.05);add(.07,.07,.02,0x3af,0,.1,-.21,{emissive:0x113355});add(.07,.18,.08,dk,0,-.13,.05);add(.08,.13,.24,c,0,-.02,.46);break;
   case 'shotgun':add(.09,.1,.7,c,0,0,0);add(.05,.05,.55,dk,0,.04,-.5);if(w.id==='double')add(.05,.05,.55,dk,.05,.04,-.5);add(.08,.08,.2,0x6b4a2a,0,-.06,-.25);add(.08,.14,.26,c,0,-.03,.42);break;
   case 'mg':add(.14,.14,.8,c,0,0,0);if(w.spin){for(let i=0;i<6;i++){const a=i/6*Math.PI*2;add(.035,.035,.6,dk,Math.cos(a)*.05,Math.sin(a)*.05,-.6)}}else add(.06,.06,.5,dk,0,.02,-.6);add(.16,.16,.14,0x3b3f2c,0,-.12,0);add(.03,.2,.03,dk,0,-.17,.2);break;
   case 'scifi':add(.12,.13,.62,c,0,0,0,{emissive:w.p==='fire'?0x331100:0x113344});add(.16,.06,.4,0xdddddd,0,.09,-.05);add(.07,.07,.3,dk,0,0,-.42);add(.09,.09,.03,ac,0,0,-.58,{emissive:ac});add(.07,.18,.08,dk,0,-.14,.08);
     if(w.p==='rocket'){g.children[0].scale.set(1.6,1.6,1.3);add(.16,.16,.1,0x2a2a2a,0,0,-.42)}break;
   case 'melee':{if(w.id==='hammer'){add(.05,.05,.7,0x5a3a20,0,0,-.2);add(.22,.18,.32,c,0,0,-.55)}else if(w.id==='axe'){add(.05,.05,.6,0x5a3a20,0,0,-.15);add(.04,.22,.18,c,0,.05,-.42)}
     else if(w.id==='daggers'){add(.03,.04,.3,c,0,0,-.15);add(.05,.05,.1,0x2a2a2a,0,0,.02);const m2=add(.03,.04,.3,c,-.35,0,-.15);}else{add(.05,.05,.15,0x2a2a2a,0,0,.08);add(.16,.03,.04,0xc9a43a,0,0,0);add(.04,.07,w.id==='katana'?.8:.7,c,0,0,-.42)}break}}
  // полоска редкости
  if(w.cat!=='melee'&&w.r>0){add(.006,.025,.14,ac,.045,.01,.05,{emissive:ac});add(.006,.025,.14,ac,-.045,.01,.05,{emissive:ac})}
  g.traverse(o=>{if(o.isMesh){o.renderOrder=10;o.material=o.material.clone();o.material.depthTest=true}});return g}

function vehicleModel(t){const v=VT[t],g=new THREE.Group();const {w,l,h,col}=v;
  if(t==='moto'){g.add(box(.3,.4,1.6,col,0,.7,0),box(.5,.2,.6,0x111,0,.95,.2),box(.6,.06,.06,0x888,0,1.15,-.6));for(const z of [-.75,.75]){const wh=new THREE.Mesh(new THREE.CylinderGeometry(.35,.35,.2,12),lam(0x111));wh.rotation.z=Math.PI/2;wh.position.set(0,.35,z);g.add(wh)}return g}
  g.add(box(w,h*.45,l,col,0,.35+h*.22,0));g.add(box(w*.92,h*.42,l*(t==='truck'?.3:.5),t==='armored'?col:0x88b8d8,0,.35+h*.66,t==='truck'?-l*.3:-.05*l));
  if(t==='truck')g.add(box(w,h*.75,l*.62,0x8a6a3a,0,.35+h*.5,l*.18));
  if(t==='armored'){g.add(box(.4,.3,.9,0x2a3020,0,.35+h+.1,.2));g.add(box(.08,.08,.9,0x111,0,.35+h+.12,-.4))}
  if(t==='jeep'){g.add(box(w*.9,.06,.06,0x222,0,.35+h*.9,0))}
  g.add(box(.25,.12,.05,0xfff3b0,-w*.32,.35+h*.3,-l/2-.01,{emissive:0xffee99}),box(.25,.12,.05,0xfff3b0,w*.32,.35+h*.3,-l/2-.01,{emissive:0xffee99}));
  g.add(box(.25,.1,.05,0xff2a2a,-w*.32,.35+h*.3,l/2+.01,{emissive:0x880000}),box(.25,.1,.05,0xff2a2a,w*.32,.35+h*.3,l/2+.01,{emissive:0x880000}));
  const r=t==='truck'||t==='armored'?.5:.38;for(const sx of [-1,1])for(const sz of [-1,1]){const wh=new THREE.Mesh(new THREE.CylinderGeometry(r,r,.3,12),lam(0x151515));wh.rotation.z=Math.PI/2;wh.position.set(sx*(w/2-.05),r,sz*(l/2-.7));g.add(wh)}
  return g}
// монета
let COIN_G,COIN_M;function coinMesh(){if(!COIN_G){COIN_G=new THREE.CylinderGeometry(.22,.22,.06,12);COIN_M=new THREE.MeshLambertMaterial({color:0xffcc22,emissive:0x664400})}const m=new THREE.Mesh(COIN_G,COIN_M);m.rotation.x=Math.PI/2;return m}
