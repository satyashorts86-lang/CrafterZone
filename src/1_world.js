// ======================= МИР: шум, блоки, генерация, чанки =======================
const CH=16, WH=72, SEA=20;              // размер чанка, высота мира, уровень воды
const B={AIR:0,GRASS:1,DIRT:2,STONE:3,SAND:4,WATER:5,LOG:6,LEAVES:7,PLANKS:8,BRICK:9,CONCRETE:10,GLASS:11,ASPHALT:12,METAL:13,SNOW:14,
  GRAVEL:15,BUNKER:16,ROOF:17,CHEST:18,LAMP:19,BEDROCK:20,ORE:21,WHITE:22,RED:23,YELLOW:24,COBBLE:25,ICE:26,CRATE:27,LINE:28,SANDBAG:29,DARK:30,LAVA:31,LADDER:32,BENCH:33,DOORX:34,DOORZ:35,DOORXO:36,DOORZO:37,WINX:38,WINZ:39,WINXO:40,WINZO:41};
// свойства блоков: [имя, прозрачный, твёрдый, плитки атласа top/side/bottom]
const BT=[];
function defB(id,name,o){BT[id]=Object.assign({name,solid:true,transp:false,tiles:[0,0,0],hard:1},o)}
defB(B.AIR,'воздух',{solid:false,transp:true});
defB(B.GRASS,'трава',{tiles:[0,1,2]});defB(B.DIRT,'земля',{tiles:[2,2,2]});defB(B.STONE,'камень',{tiles:[3,3,3],hard:2});
defB(B.SAND,'песок',{tiles:[4,4,4]});defB(B.WATER,'вода',{solid:false,transp:true,tiles:[5,5,5]});
defB(B.LOG,'бревно',{tiles:[7,6,7]});defB(B.LEAVES,'листва',{transp:true,tiles:[8,8,8]});defB(B.PLANKS,'доски',{tiles:[9,9,9]});
defB(B.BRICK,'кирпич',{tiles:[10,10,10],hard:2});defB(B.CONCRETE,'бетон',{tiles:[11,11,11],hard:3});defB(B.GLASS,'стекло',{transp:true,tiles:[12,12,12]});
defB(B.ASPHALT,'асфальт',{tiles:[13,13,13],hard:2});defB(B.METAL,'металл',{tiles:[14,14,14],hard:4});defB(B.SNOW,'снег',{tiles:[15,16,2]});
defB(B.GRAVEL,'гравий',{tiles:[17,17,17]});defB(B.BUNKER,'бронебетон',{tiles:[18,18,18],hard:9});defB(B.ROOF,'черепица',{tiles:[19,19,19]});
defB(B.CHEST,'сундук',{tiles:[20,21,20]});defB(B.LAMP,'лампа',{tiles:[22,22,22],glow:true});defB(B.BEDROCK,'коренная порода',{tiles:[23,23,23],hard:99});
defB(B.ORE,'руда',{tiles:[24,24,24],hard:2});defB(B.WHITE,'белая плитка',{tiles:[25,25,25],hard:2});defB(B.RED,'красный блок',{tiles:[26,26,26]});
defB(B.YELLOW,'жёлтый блок',{tiles:[27,27,27]});defB(B.COBBLE,'булыжник',{tiles:[28,28,28],hard:2});defB(B.ICE,'лёд',{tiles:[29,29,29]});
defB(B.CRATE,'ящик',{tiles:[30,30,30]});defB(B.LINE,'разметка',{tiles:[31,31,31],hard:2});defB(B.SANDBAG,'мешки',{tiles:[32,32,32]});
defB(B.DARK,'тёмная плитка',{tiles:[33,33,33],hard:3});defB(B.LAVA,'лава',{solid:false,transp:false,tiles:[34,34,34],glow:true});
defB(B.DOORX,'дверь',{tiles:[38,38,38],transp:true,panel:'x',door:1});defB(B.DOORZ,'дверь',{tiles:[38,38,38],transp:true,panel:'z',door:1});
defB(B.DOORXO,'дверь',{tiles:[38,38,38],transp:true,solid:false,panel:'xo',door:1});defB(B.DOORZO,'дверь',{tiles:[38,38,38],transp:true,solid:false,panel:'zo',door:1});
defB(B.WINX,'окно',{tiles:[39,39,39],transp:true,panel:'x',win:1});defB(B.WINZ,'окно',{tiles:[39,39,39],transp:true,panel:'z',win:1});
defB(B.WINXO,'окно',{tiles:[39,39,39],transp:true,solid:false,panel:'xo',win:1});defB(B.WINZO,'окно',{tiles:[39,39,39],transp:true,solid:false,panel:'zo',win:1});
const OPEN_OF={[B.DOORX]:B.DOORXO,[B.DOORZ]:B.DOORZO,[B.WINX]:B.WINXO,[B.WINZ]:B.WINZO,[B.DOORXO]:B.DOORX,[B.DOORZO]:B.DOORZ,[B.WINXO]:B.WINX,[B.WINZO]:B.WINZ};
defB(B.BENCH,'станок',{tiles:[36,37,9],hard:2,transp:true});defB(B.LADDER,'лестница',{solid:false,transp:true,tiles:[35,35,35],ladder:true});
const isSolid=id=>BT[id]&&BT[id].solid;

// ---------- шум ----------
const hash2=(x,z,s)=>{let h=(x|0)*374761393+(z|0)*668265263+(s|0)*1442695041;h=(h^(h>>>13))*1274126177;h=h^(h>>>16);return (h>>>0)/4294967296};
const hash3=(x,y,z,s)=>hash2(x*31+y*977,z*13-y*71,s);
function vnoise(x,z,s){const xi=Math.floor(x),zi=Math.floor(z),xf=x-xi,zf=z-zi,u=xf*xf*(3-2*xf),v=zf*zf*(3-2*zf);
  const a=hash2(xi,zi,s),b=hash2(xi+1,zi,s),c=hash2(xi,zi+1,s),d=hash2(xi+1,zi+1,s);return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v}
function fbm(x,z,s,o){let t=0,a=1,f=1,n=0;for(let i=0;i<o;i++){t+=vnoise(x*f,z*f,s+i*17)*a;n+=a;a*=.5;f*=2}return t/n}
function vnoise3(x,y,z,s){const xi=Math.floor(x),yi=Math.floor(y),zi=Math.floor(z),xf=x-xi,yf=y-yi,zf=z-zi;
  const u=xf*xf*(3-2*xf),v=yf*yf*(3-2*yf),w=zf*zf*(3-2*zf),h=(a,b,c)=>hash3(xi+a,yi+b,zi+c,s);
  const l=(a,b,t)=>a+(b-a)*t;return l(l(l(h(0,0,0),h(1,0,0),u),l(h(0,1,0),h(1,1,0),u),v),l(l(h(0,0,1),h(1,0,1),u),l(h(0,1,1),h(1,1,1),u),v),w)}
const SEED=1337;

// ---------- места на карте (точки интереса) ----------
// flat — выровненная площадка под постройку
const BENCHES=[];const POI=[];const FLAT=[];const STRUCTS=[];const CHESTS=[];const VEH_SPAWNS=[];const LAIRS={};
function addPOI(type,name,x,z,o){const p=Object.assign({type,name,x,z,r:20},o||{});POI.push(p);return p}
function addFlat(x0,z0,x1,z1,h,m){FLAT.push({x0,z0,x1,z1,h,m:m||10})}

// ---------- высота рельефа ----------
function rawHeight(x,z){
  const base=fbm(x/180,z/180,SEED,4);const hills=fbm(x/60,z/60,SEED+5,3);
  const mnt=Math.max(0,fbm(x/320,z/320,SEED+9,3)-.52)*2.2;           // маска гор
  const ridge=1-Math.abs(fbm(x/90,z/90,SEED+13,4)*2-1);
  let h=SEA+2+base*14+hills*6+mnt*mnt*90*ridge;
  // реки
  const rv=Math.abs(fbm(x/260,z/260,SEED+21,3)-.5);if(rv<.025){const k=1-rv/.025;h=h*(1-k)+(SEA-3)*k}
  return h}
function flatInfo(x,z){let best=null,bw=0;for(const f of FLAT){const dx=Math.max(f.x0-x,0,x-f.x1),dz=Math.max(f.z0-z,0,z-f.z1),d=Math.max(dx,dz);if(d<f.m){const w=1-d/f.m;if(w>bw){bw=w;best=f}}}return best?{f:best,w:bw}:null}
const hCache=new Map();
function heightAt(x,z){const k=x*100003+z;let v=hCache.get(k);if(v!==undefined)return v;let h=rawHeight(x,z);const fi=flatInfo(x,z);if(fi){const w=fi.w*fi.w*(3-2*fi.w);h=h*(1-w)+fi.f.h*w}
  v=Math.max(2,Math.min(WH-4,Math.floor(h)));if(hCache.size>400000)hCache.clear();hCache.set(k,v);return v}
function biomeAt(x,z){const t=fbm(x/400+50,z/400,SEED+31,2),m=fbm(x/300,z/300+80,SEED+33,2),h=heightAt(x,z);
  if(h>52)return 'snow';if(t>.62&&m<.45)return 'desert';if(m>.55)return 'forest';return 'plains'}

// ---------- генератор построек ----------
// постройки — набор блоков с рамкой (bbox). Для чанка вызываются только те, что его задевают.
function struct(x0,y0,z0,x1,y1,z1,gen,o){const s=Object.assign({x0,y0,z0,x1,y1,z1,gen},o||{});STRUCTS.push(s);return s}
function chest(x,y,z,tier,tag){CHESTS.push({x,y,z,tier,tag:tag||'',id:x+','+y+','+z})}
// здание: стены, этажи, окна, лестница, дверь, крыша, сундуки
function building(x0,z0,w,d,floors,o){o=o||{};if(o.kind==='building'&&hash2(x0,z0,78)<.35){o.bench=1;const dr=o.door||'s',b0=o.base!=null?o.base:heightAt(x0+w/2|0,z0+d/2|0),dx=x0+(w>>1),dz=z0+(d>>1);BENCHES.push({x:dr==='s'||dr==='n'?dx+2:dr==='e'?x0+w:x0-1,y:b0+1,z:dr==='s'?z0+d:dr==='n'?z0-1:dz+2})}const wall=o.wall||B.BRICK,floor=o.floor||B.PLANKS,base=o.base!=null?o.base:heightAt(x0+w/2|0,z0+d/2|0),fh=o.fh||4,H=floors*fh;
  const door=o.door||'s';const win=o.win!==false;const roof=o.roof||B.CONCRETE;
  const sx=x0+w-3,sz=z0+1; // лестничный пролёт в углу
  struct(x0-1,base,z0-1,x0+w,base+H+2,z0+d,(set)=>{
    for(let y=base;y<=base+H;y++)for(let x=x0;x<x0+w;x++)for(let z=z0;z<z0+d;z++){
      const edge=x===x0||x===x0+w-1||z===z0||z===z0+d-1,ly=y-base,fl=ly%fh===0;
      if(ly===0){set(x,y,z,edge?wall:floor);continue}
      if(fl){ // перекрытие этажа, дыра под лестницу
        const hole=ly<H&&x>=sx-1&&x<=sx&&z>=sz&&z<=sz+fh-1;set(x,y,z,y===base+H?roof:(hole?B.AIR:(edge?wall:floor)));continue}
      if(edge){const corner=(x===x0||x===x0+w-1)&&(z===z0||z===z0+d-1);
        const wy=ly%fh;let id=wall;
        if(win&&!corner&&wy>=2&&wy<=2&&((x+z)%3!==0))id=o.glassWall?B.GLASS:B.GLASS;
        if(o.glassWall&&!corner&&wy>=1&&wy<=fh-1)id=B.GLASS;
        set(x,y,z,id)}else set(x,y,z,B.AIR)}
    // дверь
    const dx=x0+(w>>1),dz=z0+(d>>1);
    for(let y=base+1;y<=base+2;y++){if(door==='s')set(dx,y,z0+d-1,B.AIR);if(door==='n')set(dx,y,z0,B.AIR);if(door==='e')set(x0+w-1,y,dz,B.AIR);if(door==='w')set(x0,y,dz,B.AIR);
      if(o.door2){set(dx+1,y,door==='s'?z0+d-1:z0,B.AIR)}}
    // лестница: ступени вдоль z в углу
    for(let f=0;f<floors-(o.roofAccess?0:1);f++){const by=base+f*fh;for(let i=0;i<fh;i++){set(sx,by+1+i,sz+i,B.PLANKS);set(sx-1,by+1+i,sz+i,B.PLANKS);for(let k=by+2+i;k<=by+fh&&k<=by+i+3;k++){if(k>by+1+i){set(sx,k,sz+i,k===by+fh&&f<floors-1?B.AIR:(k===by+fh?B.AIR:B.AIR));set(sx-1,k,sz+i,B.AIR)}}}}
    // парапет на крыше
    for(let x=x0;x<x0+w;x++)for(let z=z0;z<z0+d;z++)if(x===x0||x===x0+w-1||z===z0||z===z0+d-1)set(x,base+H+1,z,o.parapet||wall);
    if(o.bench){const bx=door==='s'||door==='n'?dx+2:door==='e'?x0+w:x0-1,bz=door==='s'?z0+d:door==='n'?z0-1:dz+2;set(bx,base+1,bz,B.BENCH)}
    // наружная вертикальная лестница на крышу — у домов от 3 этажей, с противоположной от двери стороны
    if(floors>=3&&!o.noLadder){const side={s:'n',n:'s',e:'w',w:'e'}[door];const lx=side==='w'?x0-1:side==='e'?x0+w:x0+2,lz=side==='n'?z0-1:side==='s'?z0+d:z0+2;
      for(let y=base+1;y<=base+H+1;y++)set(lx,y,lz,B.LADDER)}
    // свет и мебель
    for(let f=0;f<floors;f++){const by=base+f*fh;set(x0+2,by+fh-1,z0+(d>>1),B.LAMP);if(w>6&&d>6){set(x0+2,by+1,z0+d-3,B.CRATE)}}
    if(o.cross){for(let k=-1;k<=1;k++){set(x0+(w>>1)+k,base+H-1,z0+d-1,B.RED);set(x0+(w>>1),base+H-1+k,z0+d-1,B.RED)}}
  },{kind:o.kind||'building',name:o.name});
  const ct=o.tier||1;for(let f=0;f<floors;f++){if(f===0||hash2(x0+f,z0,7)<.5)chest(x0+1+((w-4)*hash2(x0,z0+f,3)|0),base+f*fh+1,z0+d-2,ct,o.kind)}
  return {x0,z0,w,d,base,H}}
// деревянный домик
function house(x0,z0,w,d,o){o=o||{};const base=o.base!=null?o.base:heightAt(x0+(w>>1),z0+(d>>1));
  const hasB=hash2(x0,z0,77)<.6,bx=x0+(w>>1)+2,bz=z0+d;if(hasB)BENCHES.push({x:bx,y:base+1,z:bz});
  struct(x0-1,base,z0-1,x0+w,base+5+(w>>1),z0+d,(set)=>{
    for(let y=base;y<=base+4;y++)for(let x=x0;x<x0+w;x++)for(let z=z0;z<z0+d;z++){const edge=x===x0||x===x0+w-1||z===z0||z===z0+d-1,ly=y-base;
      if(ly===0)set(x,y,z,edge?B.COBBLE:B.PLANKS);else if(edge){const corner=(x===x0||x===x0+w-1)&&(z===z0||z===z0+d-1);set(x,y,z,corner?B.LOG:(ly===2&&(x+z)%2===0?B.GLASS:B.PLANKS))}else set(x,y,z,B.AIR)}
    for(let i=0;i<=(w>>1)+1;i++)for(let z=z0-1;z<=z0+d;z++){set(x0-1+i,base+5+i,z,B.ROOF);set(x0+w-i,base+5+i,z,B.ROOF);for(let x=x0+i;x<=x0+w-1-i;x++)if(z===z0||z===z0+d-1)set(x,base+5+i,z,B.PLANKS)}
    for(let x=x0;x<x0+w;x++)for(let z=z0;z<z0+d;z++)set(x,base+5,z,B.PLANKS);
    for(let x=x0+1;x<x0+w-1;x++)for(let z=z0+1;z<z0+d-1;z++)set(x,base+5,z,B.AIR);
    set(x0+(w>>1),base+1,z0+d-1,B.AIR);set(x0+(w>>1),base+2,z0+d-1,B.AIR);set(x0+1,base+3,z0+1,B.LAMP);if(hasB)set(bx,base+1,bz,B.BENCH)
  },{kind:'house'});
  chest(x0+w-2,base+1,z0+1,o.tier||0,'house')}
// вышка: опоры, винтовая лестница, площадка
function tower(cx,cz,h,name){const base=heightAt(cx,cz),top=base+h;
  struct(cx-3,base,cz-3,cx+3,top+3,cz+3,(set)=>{
    for(let y=base;y<=top;y++){for(const [a,b] of [[-2,-2],[2,-2],[-2,2],[2,2]])set(cx+a,y,cz+b,B.METAL);set(cx,y,cz,B.METAL)}
    // спираль ступеней вокруг центральной колонны
    const ring=[[-1,-1],[0,-1],[1,-1],[1,0],[1,1],[0,1],[-1,1],[-1,0]];for(let y=base+1;y<top;y++){const [a,b]=ring[(y-base)%8];set(cx+a,y,cz+b,B.PLANKS)}
    for(let x=-3;x<=3;x++)for(let z=-3;z<=3;z++){set(cx+x,top,cz+z,B.PLANKS);if(Math.abs(x)===3||Math.abs(z)===3)set(cx+x,top+1,cz+z,B.METAL)}
    for(const [a,b] of ring)set(cx+a,top,cz+b,B.AIR);set(cx+1,top,cz+1,B.PLANKS);set(cx,top,cz,B.METAL);
    for(let k=1;k<=2;k++)set(cx,top+k,cz,B.METAL);set(cx,top+3,cz,B.LAMP)},{kind:'tower',name});
  chest(cx-2,top+1,cz+1,2,'tower');return top}

// ---------- раскладка мира ----------
const CITY={x0:100,z0:-90,x1:280,z1:90,h:24};
function layoutWorld(){
  // стартовое убежище
  addFlat(-14,-14,14,14,SEA+4,12);
  const sh=addPOI('shelter','Убежище «Старт»',0,0,{r:18,safe:true});
  struct(-12,SEA+4,-12,12,SEA+7,12,(set)=>{for(let x=-12;x<=12;x++)for(let z=-12;z<=12;z++){const e=Math.abs(x)===12||Math.abs(z)===12;if(e&&!(Math.abs(x)<=1&&z===12)){set(x,SEA+5,z,B.SANDBAG);set(x,SEA+6,z,(x+z)%2?B.SANDBAG:B.AIR)}}
    for(const [a,b] of [[-12,-12],[12,-12],[-12,12],[12,12]])for(let y=SEA+5;y<=SEA+9;y++)set(a,y,b,B.LOG);set(-12,SEA+10,-12,B.LAMP);set(12,SEA+10,12,B.LAMP)},{kind:'wall'});
  house(-6,-8,7,6,{base:SEA+4,tier:1});
  VEH_SPAWNS.push({t:'car',x:6,z:6,a:0});
  // город
  addFlat(CITY.x0,CITY.z0,CITY.x1,CITY.z1,CITY.h,14);
  addPOI('city','Мёртвый город',190,0,{r:90});
  let bi=0;
  for(let bx=CITY.x0+6;bx<CITY.x1-20;bx+=26)for(let bz=CITY.z0+6;bz<CITY.z1-20;bz+=26){bi++;
    const r=hash2(bx,bz,99),w=12+(r*6|0),d=12+(hash2(bz,bx,98)*6|0);
    if(bx===CITY.x0+6+26*3&&bz===CITY.z0+6+26*3){building(bx,bz,20,18,4,{wall:B.WHITE,kind:'hospital',name:'Больница',cross:true,base:CITY.h,tier:2,door2:true});addPOI('hospital','Больница',bx+10,bz+9,{r:16});LAIRS.queen={x:bx+10,y:CITY.h+1,z:bz+9};continue}
    if(bx===CITY.x0+6+26*4&&bz===CITY.z0+6+26*3){addPOI('lair','Арена Долговязого',bx+10,bz+10,{r:14});LAIRS.lanky={x:bx+10,y:CITY.h+1,z:bz+10};
      struct(bx-2,CITY.h,bz-2,bx+22,CITY.h+7,bz+22,(set)=>{for(let x=bx-2;x<=bx+22;x++)for(let z=bz-2;z<=bz+22;z++)set(x,CITY.h,z,hash2(x,z,5)<.25?B.GRAVEL||B.COBBLE:B.COBBLE);
        for(const [px,pz,h] of [[bx,bz,6],[bx+20,bz,4],[bx,bz+20,5],[bx+20,bz+20,7],[bx+10,bz-1,3],[bx-1,bz+10,2]])for(let y=1;y<=h;y++)set(px,CITY.h+y,pz,y===h&&h>5?B.LAMP:B.STONE);
        for(let i=0;i<14;i++){const rx=bx+1+(hash2(i,bz,7)*19|0),rz=bz+1+(hash2(bx,i,8)*19|0);if(Math.hypot(rx-bx-10,rz-bz-10)>5)set(rx,CITY.h+1,rz,B.COBBLE)}},{kind:'arena'});continue}
    if(bx===CITY.x0+6&&bz===CITY.z0+6+26*2){building(bx,bz,18,14,1,{wall:B.CONCRETE,glassWall:true,kind:'shop',name:'Супермаркет',base:CITY.h,tier:1,fh:5,door2:true});addPOI('shop','Супермаркет',bx+9,bz+7,{r:12});continue}
    if(bx===CITY.x0+6+26*2&&bz===CITY.z0+6+26){addPOI('plaza','Центральная площадь',bx+10,bz+10,{r:12});LAIRS.king={x:bx+10,y:CITY.h+1,z:bz+10};
      struct(bx,CITY.h,bz,bx+20,CITY.h+6,bz+20,(set)=>{for(let x=bx;x<=bx+20;x++)for(let z=bz;z<=bz+20;z++)set(x,CITY.h,z,B.COBBLE);for(let y=1;y<=5;y++)set(bx+10,CITY.h+y,bz+10,y===5?B.LAMP:B.STONE)},{kind:'plaza'});continue}
    const floors=2+(r*6|0),style=[B.BRICK,B.CONCRETE,B.WHITE,B.BRICK][bi%4];
    building(bx+((26-w)>>1)-2,bz+((26-d)>>1)-2,w,d,floors,{wall:style,base:CITY.h,tier:1+(floors>5?1:0),roofAccess:floors<=4,door:['s','n','e','w'][bi%4],kind:'building'})}
  VEH_SPAWNS.push({t:'suv',x:CITY.x0+3,z:0,a:0},{t:'truck',x:CITY.x0+29,z:CITY.z0+3,a:Math.PI/2},{t:'car',x:CITY.x1-30,z:30,a:0},{t:'moto',x:150,z:CITY.z1-3,a:0});
  // военные базы
  for(const [bx,bz,nm,boss] of [[-210,150,'Военная база «Север»','tank'],[300,330,'Военная база «Восток»','commander']]){
    addFlat(bx-30,bz-30,bx+30,bz+30,SEA+6,12);addPOI('base',nm,bx,bz,{r:32});LAIRS[boss]={x:bx,y:SEA+7,z:bz};const by=SEA+6;
    struct(bx-30,by,bz-30,bx+30,by+4,bz+30,(set)=>{for(let x=bx-30;x<=bx+30;x++)for(let z=bz-30;z<=bz+30;z++){const e=Math.abs(x-bx)===30||Math.abs(z-bz)===30;if(e&&!(Math.abs(x-bx)<=2&&z===bz+30)){for(let y=1;y<=3;y++)set(x,by+y,z,y===3?B.METAL:B.METAL)}
      if(!e)set(x,by,z,(Math.abs(x-bx)<4||Math.abs(z-bz)<4)?B.ASPHALT:B.GRAVEL)}
      for(let i=0;i<6;i++){const x=bx-20+i*7,z=bz-18;set(x,by+1,z,B.CRATE);set(x,by+2,z,B.CRATE);set(x+1,by+1,z,B.SANDBAG)}},{kind:'base'});
    building(bx-24,bz-24,14,8,1,{wall:B.CONCRETE,base:by,tier:2,kind:'barracks',fh:5});building(bx+10,bz-24,14,8,1,{wall:B.CONCRETE,base:by,tier:2,kind:'barracks',fh:5});
    building(bx+8,bz+6,18,16,1,{wall:B.METAL,base:by,tier:3,kind:'hangar',fh:8,door2:true,win:false});
    tower(bx-24,bz+22,14,'Вышка базы');
    VEH_SPAWNS.push({t:'jeep',x:bx-4,z:bz+10,a:0},{t:'armored',x:bx+4,z:bz-6,a:Math.PI/2})}
  // бункеры
  for(const [bx,bz,nm] of [[-150,320,'Бункер «Альфа»'],[460,-300,'Бункер «Омега»']]){addFlat(bx-10,bz-10,bx+10,bz+10,SEA+5,10);const by=SEA+5;addPOI('bunker',nm,bx,bz,{r:12});
    struct(bx-8,by-8,bz-8,bx+8,by+3,bz+8,(set)=>{for(let x=bx-8;x<=bx+8;x++)for(let z=bz-8;z<=bz+8;z++)for(let y=by-8;y<=by+2;y++){const e=Math.abs(x-bx)===8||Math.abs(z-bz)===8||y===by-8||y===by+2;set(x,y,z,e?B.BUNKER:B.AIR)}
      for(let i=0;i<9;i++){set(bx,by+1-i,bz+8-i,B.AIR);set(bx,by+2-i,bz+8-i,B.AIR);set(bx,by-i,bz+8-i,B.CONCRETE);set(bx+1,by+1-i,bz+8-i,B.AIR);set(bx+1,by+2-i,bz+8-i,B.AIR);set(bx+1,by-i,bz+8-i,B.CONCRETE)}
      set(bx,by-3,bz-6,B.LAMP);set(bx-6,by-3,bz,B.LAMP);set(bx+6,by-3,bz,B.LAMP)},{kind:'bunker'});chest(bx-6,by-7,bz-6,3,'bunker');chest(bx+6,by-7,bz-6,2,'bunker')}
  // завод и склады
  {const bx=150,bz=-270;addFlat(bx-40,bz-30,bx+40,bz+30,SEA+5,14);addPOI('factory','Завод',bx,bz,{r:36});LAIRS.mech={x:bx,y:SEA+6,z:bz};const by=SEA+5;
    building(bx-36,bz-26,34,24,1,{wall:B.METAL,base:by,fh:10,kind:'factory',tier:2,door2:true});building(bx+4,bz-26,30,20,1,{wall:B.BRICK,base:by,fh:8,kind:'warehouse',tier:2,door2:true});
    building(bx-30,bz+6,24,18,1,{wall:B.METAL,base:by,fh:7,kind:'warehouse',tier:2,door2:true});
    struct(bx+14,by,bz+8,bx+18,by+26,bz+12,(set)=>{for(let y=by;y<by+26;y++)for(let x=bx+14;x<=bx+18;x++)for(let z=bz+8;z<=bz+12;z++){const e=x===bx+14||x===bx+18||z===bz+8||z===bz+12;set(x,y,z,e?B.BRICK:B.AIR)}},{kind:'chimney'});
    VEH_SPAWNS.push({t:'truck',x:bx,z:bz+28,a:0})}
  // аэропорт
  {const bx=-260,bz=-260;addFlat(bx-110,bz-30,bx+110,bz+30,SEA+4,14);addPOI('airport','Аэропорт',bx,bz,{r:60});const by=SEA+4;
    struct(bx-105,by,bz-8,bx+105,by,bz+8,(set)=>{for(let x=bx-105;x<=bx+105;x++)for(let z=bz-8;z<=bz+8;z++)set(x,by,z,(z===bz&&(x%8<4))||Math.abs(z-bz)===7?B.LINE:B.ASPHALT)},{kind:'runway'});
    building(bx-30,bz+12,40,14,2,{wall:B.WHITE,glassWall:true,base:by,kind:'terminal',tier:2,door:'n',door2:true});tower(bx+30,bz+20,20,'Диспетчерская вышка');
    building(bx-90,bz+12,28,16,1,{wall:B.METAL,base:by,fh:9,kind:'hangar',tier:2,door:'n',door2:true,win:false});
    struct(bx+40,by+1,bz-5,bx+64,by+6,bz+5,(set)=>{const px=bx+40,pz=bz;for(let x=0;x<24;x++){for(let y=1;y<=3;y++)for(let z=-1;z<=1;z++)set(px+x,by+y,pz+z,B.WHITE);}
      for(let z=-10;z<=10;z++)for(let x=8;x<=12;x++)set(px+x,by+2,pz+z,B.WHITE);for(let y=4;y<=6;y++)set(px+22,by+y,pz,B.RED);for(let x=1;x<=3;x++)set(px+x,by+3,pz,B.GLASS)},{kind:'plane'});
    VEH_SPAWNS.push({t:'suv',x:bx-10,z:bz+30,a:0})}
  // заправки
  for(const [gx,gz] of [[60,130],[-120,-70],[330,-120],[-330,120]]){addFlat(gx-10,gz-8,gx+10,gz+8,heightAt(gx,gz),8);const by=Math.round(rawHeight(gx,gz));FLAT[FLAT.length-1].h=by;
    addPOI('gas','Заправка',gx,gz,{r:10});
    struct(gx-9,by,gz-7,gx+9,by+6,gz+7,(set)=>{for(let x=gx-9;x<=gx+9;x++)for(let z=gz-7;z<=gz+7;z++)set(x,by,z,B.ASPHALT);
      for(const [a,b] of [[-6,-4],[6,-4],[-6,4],[6,4]])for(let y=1;y<=4;y++)set(gx+a,by+y,gz+b,B.WHITE);for(let x=-7;x<=7;x++)for(let z=-5;z<=5;z++)set(gx+x,by+5,gz+z,(Math.abs(z)===5)?B.RED:B.WHITE);
      for(const a of [-2,2]){set(gx+a,by+1,gz,B.RED);set(gx+a,by+2,gz,B.RED)}},{kind:'gas'});
    building(gx-4,gz-14,9,6,1,{wall:B.WHITE,base:by,kind:'shop',tier:1,door:'s',glassWall:true});VEH_SPAWNS.push({t:'car',x:gx+3,z:gz+3,a:0})}
  // вышки
  for(const [tx,tz,n] of [[0,220,'Вышка «Сосна»'],[-320,0,'Вышка «Запад»'],[430,60,'Вышка «Восход»'],[100,-430,'Вышка «Юг»'],[-120,-420,'Вышка «Туман»']]){addFlat(tx-4,tz-4,tx+4,tz+4,Math.round(rawHeight(tx,tz)),6);const top=tower(tx,tz,24,n);addPOI('tower',n,tx,tz,{r:6,top})}
  // деревни
  const villages=[[-90,-190,'Деревня Липки'],[360,200,'Деревня Озёрная'],[-390,390,'Деревня Глухая'],[520,-80,'Деревня Камыши'],[-520,-120,'Деревня Сосновка'],[60,420,'Деревня Ручьи']];
  for(const [vx,vz,n] of villages){const vh=Math.max(SEA+2,Math.round(rawHeight(vx,vz)));addFlat(vx-22,vz-22,vx+22,vz+22,vh,12);addPOI('village',n,vx,vz,{r:24});
    for(let i=0;i<6;i++){const a=i/6*Math.PI*2+hash2(vx,i,4),r=12;house(vx+Math.round(Math.cos(a)*r)-3,vz+Math.round(Math.sin(a)*r)-3,6+(i%2),6,{base:vh,tier:0})}
    struct(vx-2,vh,vz-2,vx+2,vh+3,vz+2,(set)=>{for(let x=-2;x<=2;x++)for(let z=-2;z<=2;z++){const e=Math.abs(x)===2||Math.abs(z)===2;set(vx+x,vh,vz+z,e?B.COBBLE:B.WATER);if(e)set(vx+x,vh+1,vz+z,B.COBBLE)}},{kind:'well'});
    building(vx+6,vz-4,8,7,1,{wall:B.PLANKS,base:vh,kind:'shop',tier:1,door:'w'});
    VEH_SPAWNS.push({t:i2v(vx),x:vx-4,z:vz+5,a:0})}
  // шахты (в горах)
  for(const [mx,mz,n,deep] of [[-400,-150,'Заброшенная шахта',true],[260,480,'Старая шахта',false]]){const mh=Math.round(rawHeight(mx,mz));addPOI('mine',n,mx,mz,{r:14});
    const sy=Math.max(SEA+3,mh);const len=30;if(deep)LAIRS.ancient={x:mx+len+6,y:sy-12+1,z:mz};
    struct(mx-2,sy-14,mz-10,mx+len+14,sy+6,mz+10,(set)=>{for(let i=0;i<len;i++){const y=sy-Math.floor(i*12/len);for(let dy=0;dy<4;dy++)for(let dz=-2;dz<=2;dz++){set(mx+i,y+dy,mz+dz,B.AIR)}set(mx+i,y-1,mz-1,B.GRAVEL);set(mx+i,y-1,mz,B.GRAVEL);set(mx+i,y-1,mz+1,B.GRAVEL);
        if(i%5===0){for(let dy=0;dy<4;dy++){set(mx+i,y+dy,mz-2,B.LOG);set(mx+i,y+dy,mz+2,B.LOG)}for(let dz=-2;dz<=2;dz++)set(mx+i,y+4,mz+dz,B.PLANKS);set(mx+i,y+3,mz,B.LAMP)}}
      const cy=sy-12,cx=mx+len+6;for(let x=-8;x<=8;x++)for(let z=-8;z<=8;z++)for(let y=0;y<8;y++){if(x*x+z*z+(y-3)*(y-3)*2<70)set(cx+x,cy+y,mz+z,B.AIR)}
      for(let x=-8;x<=8;x++)for(let z=-8;z<=8;z++){if(x*x+z*z<60)set(cx+x,cy-1,mz+z,(x+z)%5===0?B.ORE:B.STONE)}set(cx,cy+6,mz,B.LAMP);set(cx-5,cy+2,mz+5,B.LAMP);set(cx+5,cy+2,mz-5,B.LAMP);
      for(let x=-3;x<=3;x++)set(cx+x,cy-1,mz+7,B.LAVA)},{kind:'mine',carve:true});
    chest(mx+len+12,sy-12,mz+2,3,'mine')}
  // подземные лаборатории
  for(const [lx,lz,n,boss] of [[250,-470,'Лаборатория «Гидра»','mutant'],[-470,-420,'Лаборатория «Сфера»','fire']]){const lh=Math.round(rawHeight(lx,lz));addFlat(lx-6,lz-6,lx+6,lz+6,lh,6);
    addPOI('lab',n,lx,lz,{r:10});const fy=lh-12;LAIRS[boss]={x:lx+12,y:fy+1,z:lz};
    struct(lx-4,fy-1,lz-12,lx+26,lh+5,lz+12,(set)=>{ // будка на поверхности
      for(let x=-3;x<=3;x++)for(let z=-3;z<=3;z++)for(let y=0;y<=4;y++){const e=Math.abs(x)===3||Math.abs(z)===3;set(lx+x,lh+y,lz+z,y===0||y===4||e?B.METAL:B.AIR)}set(lx,lh+1,lz+3,B.AIR);set(lx,lh+2,lz+3,B.AIR);
      // коридор и залы
      for(let x=lx-3;x<=lx+26;x++)for(let z=lz-11;z<=lz+11;z++)for(let y=fy-1;y<=fy+5;y++){
        const hall=Math.abs(z-lz)<=2||(x>=lx+6&&x<=lx+18&&Math.abs(z-lz)<=10)||(x>=lx+20&&Math.abs(z-lz)<=6);
        const near=Math.abs(z-lz)<=3||(x>=lx+5&&x<=lx+19&&Math.abs(z-lz)<=11)||(x>=lx+19&&Math.abs(z-lz)<=7);
        if(!near)continue;if(y===fy-1)set(x,y,z,B.DARK);else if(y===fy+5)set(x,y,z,(x+z)%6===0?B.LAMP:B.METAL);else set(x,y,z,hall&&x>=lx-2&&x<=lx+25?B.AIR:B.METAL)}
      // шахта со спиральной лестницей вокруг колонны
      {const ring=[[-1,-1],[0,-1],[1,-1],[1,0],[1,1],[0,1],[-1,1],[-1,0]];
       for(let y=fy;y<=lh+3;y++){for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++){const e=Math.abs(a)===2||Math.abs(b)===2;if(y<=lh)set(lx+a,y,lz+b,e?B.METAL:B.AIR)}set(lx,y,lz,B.METAL)}
       for(let y=fy;y<=lh;y++){const [a,b]=ring[(lh-y)%8];set(lx+a,y,lz+b,B.METAL)}
       for(let y=fy;y<=fy+3;y++)for(let b=-1;b<=1;b++)set(lx+2,y,lz+b,B.AIR);
       set(lx,lh+4,lz,B.LAMP)}
      for(let k=0;k<4;k++){set(lx+8+k*3,fy,lz-8,B.GLASS);set(lx+8+k*3,fy+1,lz-8,B.GLASS);set(lx+8+k*3,fy,lz+8,B.GLASS)}
    },{kind:'lab',carve:true});
    chest(lx+24,fy,lz+4,4,'lab');chest(lx+24,fy,lz-4,3,'lab')}
  // лаборатория под больницей не делаем — королева мутантов уже в больнице
  // ещё убежища
  for(const [sx,sz,n] of [[520,20,'Убежище «Маяк»'],[-500,-380,'Убежище «Кедр»'],[-60,330,'Убежище «Ручей»']]){const shh=Math.max(SEA+2,Math.round(rawHeight(sx,sz)));addFlat(sx-12,sz-12,sx+12,sz+12,shh,10);addPOI('shelter',n,sx,sz,{r:14,safe:true});
    struct(sx-10,shh,sz-10,sx+10,shh+3,sz+10,(set)=>{for(let x=-10;x<=10;x++)for(let z=-10;z<=10;z++)if((Math.abs(x)===10||Math.abs(z)===10)&&!(Math.abs(x)<=1&&z===10)){set(sx+x,shh+1,sz+z,B.SANDBAG);set(sx+x,shh+2,sz+z,B.SANDBAG)}},{kind:'wall'});
    house(sx-4,sz-4,8,7,{base:shh,tier:1})}
  // логово ледяного босса и титана, гигантского мутанта
  LAIRS.ice={x:-380,y:0,z:-620};addPOI('lair','Ледяной пик',-380,-620,{r:20});
  LAIRS.giant={x:620,y:0,z:300};addPOI('lair','Кратер мутанта',620,300,{r:20});addFlat(600,280,640,320,SEA+3,16);
  LAIRS.titan={x:0,y:0,z:-760};addPOI('lair','Цитадель Титана',0,-760,{r:30});addFlat(-30,-790,30,-730,SEA+8,16);
  struct(-30,SEA+8,-790,30,SEA+16,-730,(set)=>{const by=SEA+8;for(let x=-30;x<=30;x++)for(let z=-790;z<=-730;z++){set(x,by,z,B.DARK);const e=Math.abs(x)===30||z===-790||z===-730;if(e&&!(Math.abs(x)<=3&&z===-730))for(let y=1;y<=7;y++)set(x,by+y,z,(y+x)%3===0?B.LAVA:B.BUNKER)}
    for(const [a,b] of [[-20,-780],[20,-780],[-20,-740],[20,-740]])for(let y=1;y<=12;y++)set(a,by+y,b,y===12?B.LAMP:B.DARK)},{kind:'citadel'});
  hCache.clear();for(const k in LAIRS){const L=LAIRS[k];if(!L.y)L.y=heightAt(L.x,L.z)+1}
  // ящики снабжения по всей карте — видны на карте
  {let n=0;for(let i=0;i<400&&n<56;i++){const a=hash2(i,7,31)*6.283,r=60+hash2(i,9,32)*700,x=Math.round(Math.cos(a)*r),z=Math.round(Math.sin(a)*r);
    if(x>CITY.x0-6&&x<CITY.x1+6&&z>CITY.z0-6&&z<CITY.z1+6)continue;if(POI.some(p=>Math.hypot(p.x-x,p.z-z)<(p.r||20)+6))continue;if(STRUCTS.some(s=>x>=s.x0-2&&x<=s.x1+2&&z>=s.z0-2&&z<=s.z1+2))continue;
    const h=heightAt(x,z);if(h<=SEA+1||h>WH-4)continue;chest(x,h+1,z,Math.min(4,1+(r/180|0)),'supply');n++}}
  // индекс построек по чанкам
  for(const s of STRUCTS){for(let cx=Math.floor(s.x0/CH);cx<=Math.floor(s.x1/CH);cx++)for(let cz=Math.floor(s.z0/CH);cz<=Math.floor(s.z1/CH);cz++){const k=cx+','+cz;(SIDX[k]||(SIDX[k]=[])).push(s)}}
  for(const c of CHESTS)CHEST_AT[c.id]=c;
}
const i2v=x=>['car','suv','moto','jeep'][Math.abs(x)%4];
const SIDX={},CHEST_AT={};
function inCityRoad(x,z){if(x<CITY.x0||x>CITY.x1||z<CITY.z0||z>CITY.z1)return 0;const rx=((x-CITY.x0)%26+26)%26,rz=((z-CITY.z0)%26+26)%26;if(rx<4||rz<4){return (rx===2&&z%6<3)||(rz===2&&x%6<3)?2:1}return 0}
function inSafe(x,z){for(const p of POI)if(p.safe&&Math.abs(x-p.x)<p.r+4&&Math.abs(z-p.z)<p.r+4)return p;return null}

// ---------- генерация чанка ----------
const chunks=new Map();const EDITS=new Map(); // правки мира: "x,y,z" -> id
const idx=(x,y,z)=>(y*CH+z)*CH+x;
function genChunk(cx,cz){
  const d=new Uint8Array(CH*CH*WH),X0=cx*CH,Z0=cz*CH;
  for(let lx=0;lx<CH;lx++)for(let lz=0;lz<CH;lz++){const x=X0+lx,z=Z0+lz,h=heightAt(x,z),bio=biomeAt(x,z),road=inCityRoad(x,z);
    const fi=flatInfo(x,z);const flat=fi&&fi.w>.98;
    for(let y=0;y<WH;y++){let id=B.AIR;
      if(y===0)id=B.BEDROCK;else if(y<h-3)id=B.STONE;else if(y<h)id=bio==='desert'||h<=SEA+1?B.SAND:B.DIRT;
      else if(y===h){id=bio==='desert'||h<=SEA+1?B.SAND:(bio==='snow'?B.SNOW:B.GRASS);if(h>58)id=B.SNOW;if(road)id=road===2?B.LINE:B.ASPHALT;if(h<SEA)id=B.SAND}
      else if(y<=SEA)id=(y===SEA&&bio==='snow')?B.ICE:B.WATER;
      // пещеры
      if(id===B.STONE&&y>2&&y<h-5&&!flat){const n=vnoise3(x/14,y/9,z/14,SEED+77);if(n>.72)id=B.AIR;else if(n>.66&&hash3(x,y,z,5)<.08)id=B.ORE}
      d[idx(lx,y,lz)]=id}}
  // деревья (с учётом соседних колонок, чтобы крона не обрезалась)
  for(let x=X0-3;x<X0+CH+3;x++)for(let z=Z0-3;z<Z0+CH+3;z++){const bio=biomeAt(x,z),r=hash2(x,z,SEED+3),dens=bio==='forest'?.035:bio==='plains'?.006:bio==='snow'?.01:0;
    if(r>dens)continue;if(flatInfo(x,z)||inCityRoad(x,z))continue;const h=heightAt(x,z);if(h<=SEA+1||h>56)continue;const th=4+(hash2(z,x,4)*3|0),pine=bio==='snow';
    const put=(px,py,pz,id)=>{const lx=px-X0,lz=pz-Z0;if(lx<0||lx>=CH||lz<0||lz>=CH||py<0||py>=WH)return;const i=idx(lx,py,lz);if(d[i]===B.AIR||(id===B.LOG))d[i]=id};
    for(let y=1;y<=th;y++)put(x,h+y,z,B.LOG);
    if(pine){for(let y=2;y<=th+2;y++){const rr=Math.max(0,2-((y-2)>>1));for(let a=-rr;a<=rr;a++)for(let b=-rr;b<=rr;b++)if(a||b||y>th)put(x+a,h+y,z+b,B.LEAVES)}}
    else for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++)for(let y=th-1;y<=th+2;y++){const rr=y>th?1:2;if(Math.abs(a)<=rr&&Math.abs(b)<=rr&&!(Math.abs(a)===2&&Math.abs(b)===2&&hash2(x+a,z+b,y)<.5))put(x+a,h+y,z+b,B.LEAVES)}}
  // постройки
  const list=SIDX[cx+','+cz];if(list){const set=(x,y,z,id)=>{const lx=x-X0,lz=z-Z0;if(lx<0||lx>=CH||lz<0||lz>=CH||y<1||y>=WH)return;d[idx(lx,y,lz)]=id};
    for(const s of list){s.gen(set);
      // фундамент под зданием — заполняем землю под полом до рельефа
    }}
  // сундуки
  for(const c of CHESTS){const lx=c.x-X0,lz=c.z-Z0;if(lx>=0&&lx<CH&&lz>=0&&lz<CH)d[idx(lx,c.y,lz)]=OPENED.has(c.id)?B.AIR:B.CHEST}
  // правки игрока/взрывов
  const ek=EDITS_BY_CHUNK.get(cx+','+cz);if(ek)for(const [k,id] of ek){const [x,y,z]=k.split(',').map(Number);d[idx(x-X0,y,z-Z0)]=id}
  return d}
const OPENED=new Set();const EDITS_BY_CHUNK=new Map();
function getBlock(x,y,z){if(y<0)return B.BEDROCK;if(y>=WH)return B.AIR;const cx=Math.floor(x/CH),cz=Math.floor(z/CH),c=chunks.get(cx+','+cz);if(!c||!c.data)return B.STONE;return c.data[idx(x-cx*CH,y,z-cz*CH)]}
function setBlock(x,y,z,id,save){if(y<1||y>=WH)return;const cx=Math.floor(x/CH),cz=Math.floor(z/CH),k=cx+','+cz,c=chunks.get(k);
  if(save!==false){let m=EDITS_BY_CHUNK.get(k);if(!m){m=new Map();EDITS_BY_CHUNK.set(k,m)}m.set(x+','+y+','+z,id)}
  if(!c||!c.data)return;c.data[idx(x-cx*CH,y,z-cz*CH)]=id;c.dirty=true;
  const lx=x-cx*CH,lz=z-cz*CH;const mark=(a,b)=>{const n=chunks.get(a+','+b);if(n)n.dirty=true};if(lx===0)mark(cx-1,cz);if(lx===CH-1)mark(cx+1,cz);if(lz===0)mark(cx,cz-1);if(lz===CH-1)mark(cx,cz+1)}
// самый верхний твёрдый блок в колонке (для появления зомби и машин)
function surfaceY(x,z,fromY){for(let y=Math.min(WH-1,fromY||WH-1);y>0;y--){const b=getBlock(x,y,z);if(isSolid(b)||b===B.WATER)return y}return 0}
