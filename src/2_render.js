// ======================= ГРАФИКА: текстуры, меши чанков, небо, погода =======================
const TS=16,ATW=8,ATH=8;
function makeAtlas(){
  const cv=document.createElement('canvas');cv.width=TS*ATW;cv.height=TS*ATH;const c=cv.getContext('2d');
  let rs=12345;const R=()=>{rs=(rs*1103515245+12345)&0x7fffffff;return rs/0x7fffffff};
  const tile=(i,fn)=>{const ox=(i%ATW)*TS,oy=(i/ATW|0)*TS;for(let y=0;y<TS;y++)for(let x=0;x<TS;x++){const col=fn(x,y);c.fillStyle=col;c.fillRect(ox+x,oy+y,1,1)}};
  const rgb=(r,g,b,v)=>{v=v||0;return `rgb(${Math.max(0,Math.min(255,r+v))|0},${Math.max(0,Math.min(255,g+v))|0},${Math.max(0,Math.min(255,b+v))|0})`};
  const nz=(r,g,b,a)=>()=>rgb(r,g,b,(R()-.5)*a);
  tile(0,()=>rgb(88,160,58,(R()-.5)*36));                                    // трава сверху
  tile(1,(x,y)=>y<3+(R()*2|0)?rgb(88,160,58,(R()-.5)*30):rgb(125,88,58,(R()-.5)*30)); // трава сбоку
  tile(2,nz(125,88,58,34));tile(3,()=>{const v=R();return rgb(128,128,128,(v-.5)*40+(v>.9?-30:0))});
  tile(4,nz(219,205,150,24));tile(5,()=>rgb(52,110,210,(R()-.5)*20));
  tile(6,(x,y)=>rgb(104,78,46,((x%4===0)?-25:0)+(R()-.5)*20));tile(7,(x,y)=>{const d=Math.hypot(x-7.5,y-7.5);return rgb(160,128,80,(Math.sin(d*1.6)*18)+(d>7?-40:0))});
  tile(8,()=>R()<.12?'rgba(0,0,0,0)':rgb(58,128,44,(R()-.5)*50));
  tile(9,(x,y)=>rgb(170,130,80,(y%4===0?-30:0)+((x+(y>>2)*5)%8===0?-20:0)+(R()-.5)*14));
  tile(10,(x,y)=>{const row=y>>2,off=row%2?4:0,mort=y%4===0||((x+off)%8===0);return mort?rgb(200,195,185,(R()-.5)*10):rgb(160,70,55,(R()-.5)*24)});
  tile(11,nz(165,165,160,18));tile(12,(x,y)=>(x===0||y===0||x===15||y===15)?rgb(200,230,240):(x+y===10||x+y===11?'rgba(255,255,255,.55)':'rgba(160,210,240,.25)'));
  tile(13,nz(52,52,56,16));tile(14,(x,y)=>rgb(140,148,156,((x%8===0||y%8===0)?-30:0)+((x===2||x===10)&&(y===2||y===10)?40:0)+(R()-.5)*10));
  tile(15,nz(240,245,250,12));tile(16,(x,y)=>y<4+(R()*2|0)?rgb(240,245,250,(R()-.5)*10):rgb(125,88,58,(R()-.5)*30));
  tile(17,()=>rgb(130,124,118,(R()-.5)*60));tile(18,(x,y)=>rgb(88,94,90,((x%8===0||y%8===0)?-20:0)+(R()-.5)*14));
  tile(19,(x,y)=>rgb(160,52,40,(y%4===0?-35:0)+(R()-.5)*16));
  tile(20,(x,y)=>rgb(150,105,50,(x===0||y===0||x===15||y===15?-50:0)+(R()-.5)*12));
  tile(21,(x,y)=>{if(y>=6&&y<=8&&x>=6&&x<=9)return rgb(220,200,80);return rgb(150,105,50,(x===0||y===0||x===15||y===15||y===7?-50:0)+(R()-.5)*12)});
  tile(22,(x,y)=>{const d=Math.hypot(x-7.5,y-7.5);return rgb(255,230,150,-d*6)});tile(23,()=>rgb(40,40,40,(R()-.5)*40));
  tile(24,(x,y)=>R()<.18?rgb(220,170,60,(R()-.5)*30):rgb(128,128,128,(R()-.5)*30));tile(25,(x,y)=>rgb(235,238,240,(x%8===0||y%8===0)?-30:(R()-.5)*6));
  tile(26,nz(200,40,40,20));tile(27,nz(230,200,40,20));tile(28,(x,y)=>rgb(120,120,120,((x+y*3)%7===0?-35:0)+(R()-.5)*40));
  tile(29,(x,y)=>rgb(170,210,245,(x===y||x===y+5?30:0)+(R()-.5)*10));tile(30,(x,y)=>rgb(160,120,70,(x<2||x>13||y<2||y>13||x===y||x===15-y?-45:0)+(R()-.5)*10));
  tile(31,()=>rgb(235,235,225,(R()-.5)*10));tile(32,(x,y)=>rgb(180,160,110,(y%5===0?-30:0)+(R()-.5)*16));tile(33,nz(45,48,58,14));
  tile(35,(x,y)=>{const rail=x===2||x===3||x===12||x===13,rung=(y%5===1||y%5===2)&&x>3&&x<12;return rail?rgb(120,82,44,x%2?-20:0):rung?rgb(150,105,58,y%5===2?-25:0):'rgba(0,0,0,0)'});
  tile(36,(x,y)=>{if(x===0||y===0||x===15||y===15)return rgb(90,60,30);if((y===5||y===6)&&x>2&&x<12)return rgb(150,155,165,x===3?-40:0);if(x>=10&&x<=11&&y>=8&&y<=13)return rgb(110,70,35);if(y>=8&&y<=9&&x>=8&&x<=13)return rgb(120,125,135);return rgb(170,125,70,(y%4===0?-25:0)+(R()-.5)*12)});
  tile(37,(x,y)=>{if(y<3)return rgb(170,125,70,(R()-.5)*12-10);if((x<3||x>12)&&y>2)return rgb(110,75,40,(R()-.5)*10);if(y>=6&&y<=9&&x>=5&&x<=10)return rgb(130,135,145,y===6?30:0);return y>12?rgb(90,60,30):'rgba(0,0,0,0)'});
  tile(38,(x,y)=>{if(x===0||x===15||y===0||y===15)return rgb(90,58,28);if(x===12&&(y===8||y===9))return rgb(230,200,90);if(y<6&&x>2&&x<13&&y>1)return (x===7||x===8||y===3)?rgb(110,75,40):'rgba(170,215,240,.35)';return rgb(150,100,55,((x+y*2)%9===0?-18:0)+(y%8===7?-25:0)+(R()-.5)*10)});
  tile(39,(x,y)=>{if(x<2||x>13||y<2||y>13)return rgb(120,80,42,(R()-.5)*10);if(x===7||x===8||y===7||y===8)return rgb(120,80,42);return (x+y===10||x+y===11)?'rgba(255,255,255,.6)':'rgba(170,215,240,.32)'});
  tile(34,(x,y)=>rgb(240,110,20,Math.sin(x*.8+y*.5)*30+(R()-.5)*30));
  const tex=new THREE.CanvasTexture(cv);tex.magFilter=THREE.NearestFilter;tex.minFilter=THREE.NearestFilter;tex.generateMipmaps=false;tex.encoding=THREE.sRGBEncoding;return tex}

let ATLAS,matSolid,matTransp,matWater,matGlow;
function initMaterials(){ATLAS=makeAtlas();
  matSolid=new THREE.MeshBasicMaterial({map:ATLAS,vertexColors:true});
  matTransp=new THREE.MeshBasicMaterial({map:ATLAS,vertexColors:true,alphaTest:.3,transparent:false,side:THREE.DoubleSide});
  matWater=new THREE.MeshBasicMaterial({map:ATLAS,vertexColors:true,transparent:true,opacity:.72,depthWrite:false});
  matGlow=new THREE.MeshBasicMaterial({map:ATLAS,vertexColors:true})}

// грани: направление, 4 вершины, яркость
const FACES=[
 {d:[1,0,0],v:[[1,0,1],[1,0,0],[1,1,0],[1,1,1]],s:.8,t:1},{d:[-1,0,0],v:[[0,0,0],[0,0,1],[0,1,1],[0,1,0]],s:.8,t:1},
 {d:[0,1,0],v:[[0,1,1],[1,1,1],[1,1,0],[0,1,0]],s:1,t:0},{d:[0,-1,0],v:[[0,0,0],[1,0,0],[1,0,1],[0,0,1]],s:.5,t:2},
 {d:[0,0,1],v:[[0,0,1],[1,0,1],[1,1,1],[0,1,1]],s:.65,t:1},{d:[0,0,-1],v:[[1,0,0],[0,0,0],[0,1,0],[1,1,0]],s:.65,t:1}];
const AOW=[1,.78,.62,.5];
function buildChunkMesh(c){
  const cx=c.cx,cz=c.cz,X0=cx*CH,Z0=cz*CH,d=c.data;
  const nb={};for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){const n=chunks.get((cx+a)+','+(cz+b));nb[a+','+b]=n&&n.data}
  const get=(x,y,z)=>{if(y<0)return B.BEDROCK;if(y>=WH)return B.AIR;if(x>=0&&x<CH&&z>=0&&z<CH)return d[idx(x,y,z)];
    let k,lx=x,lz=z;if(x<0){k='-1,0';lx+=CH}else if(x>=CH){k='1,0';lx-=CH}else if(z<0){k='0,-1';lz+=CH}else{k='0,1';lz-=CH}const n=nb[k];if(!n)return B.STONE;if(lz<0||lz>=CH||lx<0||lx>=CH)return B.STONE;return n[idx(lx,y,lz)]};
  const occ=(x,y,z)=>{const b=get(x,y,z);return BT[b].solid&&!BT[b].transp?1:0};
  const G=[{p:[],u:[],c:[],i:[]},{p:[],u:[],c:[],i:[]},{p:[],u:[],c:[],i:[]},{p:[],u:[],c:[],i:[]}];// solid, transp, water, glow
  const tu=1/ATW,tv=1/ATH,e=.0015;
  for(let y=0;y<WH;y++)for(let z=0;z<CH;z++)for(let x=0;x<CH;x++){const id=d[idx(x,y,z)];if(!id)continue;const bt=BT[id];
    const g=id===B.WATER?G[2]:(bt.glow?G[3]:(bt.transp?G[1]:G[0]));
    if(bt.panel){const T=.14,pp=bt.panel;let bx0=0,bx1=1,bz0=0,bz1=1;if(pp==='x'){bx0=.5-T/2;bx1=.5+T/2}else if(pp==='z'){bz0=.5-T/2;bz1=.5+T/2}else if(pp==='xo'){bz1=T}else{bx1=T}
      const tile=bt.tiles[1],u0=(tile%ATW)*tu+e,v0=1-((tile/ATW|0)+1)*tv+e,u1=u0+tu-2*e,v1=v0+tv-2*e;
      for(let f=0;f<6;f++){const F=FACES[f],base=g.p.length/3;for(let k=0;k<4;k++){const v=F.v[k];g.p.push(X0+x+(v[0]?bx1:bx0),y+v[1],Z0+z+(v[2]?bz1:bz0));g.c.push(F.s,F.s,F.s)}
        g.u.push(u0,v0,u1,v0,u1,v1,u0,v1);g.i.push(base,base+1,base+2,base,base+2,base+3)}continue}
    if(bt.ladder){let f=-1;for(const k of [4,5,0,1]){const F=FACES[k];if(isSolid(get(x+F.d[0],y,z+F.d[2]))){f=k;break}}if(f<0)f=4;const F=FACES[f];
      const tile=bt.tiles[1],u0=(tile%ATW)*tu+e,v0=1-((tile/ATW|0)+1)*tv+e,u1=u0+tu-2*e,v1=v0+tv-2*e;const base=g.p.length/3;
      for(let k=0;k<4;k++){const v=F.v[k];g.p.push(X0+x+v[0]-F.d[0]*.07,y+v[1],Z0+z+v[2]-F.d[2]*.07);g.c.push(.9,.9,.9)}
      g.u.push(u0,v0,u1,v0,u1,v1,u0,v1);g.i.push(base,base+1,base+2,base,base+2,base+3);continue}
    for(let f=0;f<6;f++){const F=FACES[f],n=get(x+F.d[0],y+F.d[1],z+F.d[2]);const nt=BT[n];
      if(id===B.WATER){if(n===B.WATER||(nt.solid&&!nt.transp))continue;if(f!==2&&n!==B.AIR)continue}
      else{if(nt.solid&&!nt.transp)continue;if(n===id&&bt.transp)continue}
      const tile=bt.tiles[F.t],u0=(tile%ATW)*tu+e,v0=1-((tile/ATW|0)+1)*tv+e,u1=u0+tu-2*e,v1=v0+tv-2*e;
      const base=g.p.length/3;const top=id===B.WATER&&f===2&&get(x,y+1,z)!==B.WATER?.88:1;
      for(let k=0;k<4;k++){const v=F.v[k];let vy=v[1];if(vy===1)vy=top;g.p.push(X0+x+v[0],y+vy,Z0+z+v[2]);
        // ambient occlusion
        let ao=1;if(!bt.glow&&id!==B.WATER){const ax=F.d[0],ay=F.d[1],az=F.d[2];const ox=v[0]*2-1,oy=v[1]*2-1,oz=v[2]*2-1;
          let s1,s2,cr;if(ax){s1=occ(x+ax,y+oy,z);s2=occ(x+ax,y,z+oz);cr=occ(x+ax,y+oy,z+oz)}else if(ay){s1=occ(x+ox,y+ay,z);s2=occ(x,y+ay,z+oz);cr=occ(x+ox,y+ay,z+oz)}else{s1=occ(x+ox,y,z+az);s2=occ(x,y+oy,z+az);cr=occ(x+ox,y+oy,z+az)}
          ao=AOW[s1&&s2?3:s1+s2+cr]}
        const sh=(bt.glow?1:F.s)*ao;g.c.push(sh,sh,sh)}
      g.u.push(u0,v0,u1,v0,u1,v1,u0,v1);g.i.push(base,base+1,base+2,base,base+2,base+3)}}
  const mk=(g,m)=>{if(!g.i.length)return null;const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(g.p,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(g.u,2));
    geo.setAttribute('color',new THREE.Float32BufferAttribute(g.c,3));geo.setIndex(g.i);geo.computeBoundingSphere();const me=new THREE.Mesh(geo,m);me.matrixAutoUpdate=false;me.updateMatrix();return me};
  if(c.group){scene.remove(c.group);c.group.traverse(o=>{if(o.geometry)o.geometry.dispose()})}
  const grp=new THREE.Group();for(const [g,m] of [[G[0],matSolid],[G[1],matTransp],[G[2],matWater],[G[3],matGlow]]){const me=mk(g,m);if(me){if(m===matWater)me.renderOrder=2;grp.add(me)}}
  c.group=grp;scene.add(grp);c.dirty=false;c.meshed=true}

// ---------- менеджер чанков ----------
let RD=4;const genQueue=[];
function updateChunks(px,pz,budgetMs){
  const pcx=Math.floor(px/CH),pcz=Math.floor(pz/CH),t0=performance.now();
  // нужные чанки — ближние первыми
  const need=[];for(let a=-RD-1;a<=RD+1;a++)for(let b=-RD-1;b<=RD+1;b++){if(a*a+b*b>(RD+1.5)*(RD+1.5))continue;need.push([pcx+a,pcz+b,a*a+b*b])}need.sort((p,q)=>p[2]-q[2]);
  for(const [cx,cz] of need){const k=cx+','+cz;let c=chunks.get(k);if(!c){c={cx,cz,data:null,group:null,dirty:true,meshed:false};chunks.set(k,c)}
    if(!c.data){c.data=genChunk(cx,cz);for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){const n=chunks.get((cx+a)+','+(cz+b));if(n&&n.meshed)n.dirty=true}if(performance.now()-t0>budgetMs)return}}
  for(const [cx,cz,dd] of need){if(dd>(RD+.5)*(RD+.5))continue;const c=chunks.get(cx+','+cz);if(c&&c.data&&c.dirty){let ok=true;for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){const n=chunks.get((cx+a)+','+(cz+b));if(!n||!n.data)ok=false}
    if(ok||dd>RD*RD){buildChunkMesh(c);if(performance.now()-t0>budgetMs)return}}}
  // выгрузка далёких
  if(Math.random()<.05)for(const [k,c] of chunks){const dx=c.cx-pcx,dz=c.cz-pcz;if(dx*dx+dz*dz>(RD+3)*(RD+3)){if(c.group){scene.remove(c.group);c.group.traverse(o=>{if(o.geometry)o.geometry.dispose()})}chunks.delete(k)}}}
function chunkReady(x,z){const c=chunks.get(Math.floor(x/CH)+','+Math.floor(z/CH));return c&&c.data&&c.meshed}

// ---------- луч по блокам (DDA) ----------
function rayBlocks(o,dir,maxD,glassOk){let x=Math.floor(o.x),y=Math.floor(o.y),z=Math.floor(o.z);const sx=Math.sign(dir.x),sy=Math.sign(dir.y),sz=Math.sign(dir.z);
  const tdx=Math.abs(1/dir.x),tdy=Math.abs(1/dir.y),tdz=Math.abs(1/dir.z);let tx=(sx>0?x+1-o.x:o.x-x)*tdx,ty=(sy>0?y+1-o.y:o.y-y)*tdy,tz=(sz>0?z+1-o.z:o.z-z)*tdz;let t=0,face=-1;
  for(let i=0;i<256;i++){const b=getBlock(x,y,z);if(b&&b!==B.WATER&&BT[b].solid&&!(glassOk&&b===B.GLASS))return {x,y,z,t,b,face};
    if(tx<ty&&tx<tz){x+=sx;t=tx;tx+=tdx;face=0}else if(ty<tz){y+=sy;t=ty;ty+=tdy;face=1}else{z+=sz;t=tz;tz+=tdz;face=2}if(t>maxD)return null}return null}

// ---------- небо, день/ночь, погода ----------
let scene,camera,renderer,sun,hemi,skyCol=new THREE.Color(),fogCol=new THREE.Color();
const WEATHER={kind:'clear',t:0,rain:null,flash:0,next:120};
function initScene(){
  scene=new THREE.Scene();camera=new THREE.PerspectiveCamera(70,innerWidth/innerHeight,.08,600);scene.add(camera);
  scene.fog=new THREE.Fog(0x9fd0ff,40,120);
  hemi=new THREE.HemisphereLight(0xdfefff,0x556644,.9);scene.add(hemi);sun=new THREE.DirectionalLight(0xffffff,.9);sun.position.set(40,80,20);scene.add(sun);
  // солнце и луна
  const sg=new THREE.PlaneGeometry(16,16);SUNM=new THREE.Mesh(sg,new THREE.MeshBasicMaterial({color:0xfff3b0,fog:false}));MOONM=new THREE.Mesh(sg,new THREE.MeshBasicMaterial({color:0xdde6ff,fog:false}));scene.add(SUNM,MOONM);
  // дождь
  const n=1400,pos=new Float32Array(n*6);for(let i=0;i<n;i++){const x=(Math.random()-.5)*50,y=Math.random()*30,z=(Math.random()-.5)*50;pos.set([x,y,z,x,y-.7,z],i*6)}
  const rg=new THREE.BufferGeometry();rg.setAttribute('position',new THREE.BufferAttribute(pos,3));WEATHER.rain=new THREE.LineSegments(rg,new THREE.LineBasicMaterial({color:0xaac6ff,transparent:true,opacity:.45}));WEATHER.rain.visible=false;WEATHER.rain.frustumCulled=false;scene.add(WEATHER.rain)}
let SUNM,MOONM;
const DAYLEN=720; // секунд на сутки
function dayLight(t){const a=(t/DAYLEN)*Math.PI*2;const s=Math.sin(a-Math.PI/2+Math.PI);return s} // >0 день
function isNight(t){return dayLight(t)<-.15}
function updateSky(t,pos,dt){
  const a=(t/DAYLEN)*Math.PI*2-Math.PI/2;const sy=Math.sin(a),sxv=Math.cos(a);const day=Math.max(0,Math.min(1,(sy+.15)*3));
  const wet=WEATHER.kind==='clear'?0:WEATHER.kind==='fog'?.5:1;
  const dayC=new THREE.Color(0x8ec9ff).lerp(new THREE.Color(0x8a96a6),wet*.8),nightC=new THREE.Color(0x0a1028),dusk=new THREE.Color(0xff9a5a);
  skyCol.copy(nightC).lerp(dayC,day);const dk=Math.max(0,1-Math.abs(sy)*4)*(1-wet);skyCol.lerp(dusk,dk*.45);
  if(WEATHER.flash>0){skyCol.lerp(new THREE.Color(0xffffff),WEATHER.flash);WEATHER.flash=Math.max(0,WEATHER.flash-dt*3)}
  renderer.setClearColor(skyCol);fogCol.copy(skyCol);scene.fog.color.copy(fogCol);
  const far=RD*CH;scene.fog.near=WEATHER.kind==='fog'?6:far*.45;scene.fog.far=WEATHER.kind==='fog'?38:WEATHER.kind==='rain'||WEATHER.kind==='storm'?far*.8:far*.95;
  const L=.22+.78*day*(1-wet*.35)+WEATHER.flash*.6;const lc=new THREE.Color(L,L,L*(1+(1-day)*.25));
  matSolid.color.copy(lc);matTransp.color.copy(lc);matWater.color.copy(lc);matGlow.color.setRGB(1,1,1);
  hemi.intensity=.25+.45*day;sun.intensity=.12+.45*day*(1-wet*.5);sun.position.set(pos.x+sxv*80,pos.y+Math.max(10,sy*80),pos.z+30);
  SUNM.position.set(pos.x+sxv*200,pos.y+sy*200,pos.z+60);SUNM.lookAt(pos.x,pos.y,pos.z);MOONM.position.set(pos.x-sxv*200,pos.y-sy*200,pos.z+60);MOONM.lookAt(pos.x,pos.y,pos.z);
  SUNM.visible=sy>-.1&&WEATHER.kind==='clear';MOONM.visible=sy<.1&&WEATHER.kind!=='storm';
  // погода
  WEATHER.next-=dt;if(WEATHER.next<=0){const r=Math.random();WEATHER.kind=r<.5?'clear':r<.72?'rain':r<.86?'fog':'storm';WEATHER.next=90+Math.random()*120;if(window.onWeather)onWeather(WEATHER.kind)}
  const rain=WEATHER.kind==='rain'||WEATHER.kind==='storm';WEATHER.rain.visible=rain;if(rain){WEATHER.rain.position.set(pos.x,pos.y-10,pos.z);const p=WEATHER.rain.geometry.attributes.position;const arr=p.array;
    for(let i=0;i<arr.length;i+=6){arr[i+1]-=dt*28;arr[i+4]-=dt*28;if(arr[i+1]<0){arr[i+1]+=30;arr[i+4]+=30}}p.needsUpdate=true}
  if(WEATHER.kind==='storm'&&Math.random()<dt*.12){WEATHER.flash=1;if(window.onThunder)onThunder()}
  return day}
