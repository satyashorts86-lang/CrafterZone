// ======================= ДАННЫЕ: оружие, враги, боссы, транспорт, магазин =======================
const RAR=[{n:'Обычное',c:'#b8bcc6'},{n:'Необычное',c:'#5fd35f'},{n:'Редкое',c:'#4aa3ff'},{n:'Эпическое',c:'#b46cff'},{n:'Легендарное',c:'#ffb02e'},{n:'Мифическое',c:'#ff4f8b'}];
const CATS={pistol:'Пистолеты',rifle:'Автоматы',sniper:'Снайперские',shotgun:'Дробовики',mg:'Пулемёты',scifi:'Фантастика',melee:'Холодное'};
// d урон, rpm выстр/мин, mag магазин, res макс. запас, rel перезарядка (с), spr разброс (°), pel дробинки, rng дальность, p тип, r редкость, $ цена, auto автомат
const W=[
 ['glock','Glock','pistol',{d:22,rpm:360,mag:17,res:170,rel:1.1,spr:1.6,rng:60,r:0,$:0,auto:0,col:0x2a2d33}],
 ['colt','Colt','pistol',{d:34,rpm:260,mag:7,res:84,rel:1.3,spr:1.2,rng:65,r:1,$:350,auto:0,col:0x8a8f99}],
 ['deagle','Desert Eagle','pistol',{d:58,rpm:180,mag:7,res:70,rel:1.5,spr:1,rng:75,r:2,$:900,auto:0,col:0xc8ccd4}],
 ['magnum','Magnum','pistol',{d:72,rpm:140,mag:6,res:60,rel:1.9,spr:.8,rng:80,r:3,$:1600,auto:0,col:0x6d5236}],
 ['autopistol','Автопистолет','pistol',{d:18,rpm:900,mag:24,res:240,rel:1.3,spr:3,rng:50,r:2,$:1200,auto:1,col:0x3b4a5e}],
 ['ak47','AK-47','rifle',{d:32,rpm:600,mag:30,res:300,rel:2.2,spr:2.2,rng:90,r:1,$:1500,auto:1,col:0x7a4a26}],
 ['m4a1','M4A1','rifle',{d:28,rpm:750,mag:30,res:300,rel:2,spr:1.6,rng:95,r:2,$:2200,auto:1,col:0x2f3236}],
 ['scar','SCAR','rifle',{d:36,rpm:620,mag:25,res:250,rel:2.2,spr:1.5,rng:100,r:3,$:3600,auto:1,col:0xc2a878}],
 ['aug','AUG','rifle',{d:30,rpm:700,mag:30,res:300,rel:2.3,spr:1.3,rng:100,r:2,$:2600,auto:1,col:0x4d5a3a}],
 ['famas','FAMAS','rifle',{d:27,rpm:950,mag:25,res:250,rel:2.1,spr:1.8,rng:90,r:2,$:2400,auto:1,col:0x2b3a4a}],
 ['p90','P90','rifle',{d:20,rpm:950,mag:50,res:400,rel:2.4,spr:2.4,rng:70,r:2,$:2000,auto:1,col:0x1f2124}],
 ['ump45','UMP45','rifle',{d:26,rpm:650,mag:25,res:250,rel:2,spr:2,rng:75,r:1,$:1300,auto:1,col:0x3a3a3a}],
 ['awp','AWP','sniper',{d:180,rpm:45,mag:5,res:40,rel:3.2,spr:.1,rng:220,r:3,$:4500,auto:0,scope:1,col:0x3d5a2a}],
 ['barrett','Barrett','sniper',{d:260,rpm:60,mag:10,res:50,rel:3.6,spr:.15,rng:260,r:4,$:8000,auto:0,scope:1,pierce:1,col:0x2a2a2a}],
 ['dragunov','Драгунов','sniper',{d:120,rpm:110,mag:10,res:60,rel:2.8,spr:.25,rng:200,r:2,$:3000,auto:0,scope:1,col:0x6b4a2a}],
 ['scoped','Винтовка с оптикой','sniper',{d:95,rpm:90,mag:8,res:64,rel:2.6,spr:.2,rng:180,r:1,$:1800,auto:0,scope:1,col:0x55503d}],
 ['pump','Помповый дробовик','shotgun',{d:16,pel:8,rpm:70,mag:6,res:48,rel:2.6,spr:7,rng:30,r:1,$:1100,auto:0,col:0x4a3420}],
 ['autoshot','Автодробовик','shotgun',{d:14,pel:7,rpm:240,mag:10,res:60,rel:2.8,spr:8,rng:28,r:3,$:4200,auto:1,col:0x232323}],
 ['double','Двустволка','shotgun',{d:22,pel:9,rpm:150,mag:2,res:40,rel:2,spr:9,rng:25,r:2,$:1600,auto:0,col:0x6b4a2a}],
 ['minigun','Миниган','mg',{d:22,rpm:1600,mag:200,res:1000,rel:4.5,spr:3.4,rng:90,r:4,$:9500,auto:1,spin:1,col:0x55585e}],
 ['hmg','Тяжёлый пулемёт','mg',{d:40,rpm:550,mag:100,res:500,rel:4,spr:2.6,rng:110,r:3,$:6000,auto:1,col:0x3b3f2c}],
 ['lasermg','Лазерный пулемёт','mg',{d:30,rpm:900,mag:150,res:750,rel:3.5,spr:1.2,rng:120,r:5,$:16000,auto:1,p:'laser',col:0xff3355}],
 ['plasma','Плазменная пушка','scifi',{d:120,rpm:150,mag:12,res:96,rel:2.5,spr:.6,rng:140,r:4,$:11000,auto:0,p:'plasma',boom:3,col:0x37e0ff}],
 ['laserrifle','Лазерная винтовка','scifi',{d:70,rpm:300,mag:20,res:160,rel:2.2,spr:.2,rng:200,r:4,$:9000,auto:1,p:'laser',pierce:1,col:0xff3b6b}],
 ['tesla','Электрическая пушка','scifi',{d:55,rpm:240,mag:16,res:128,rel:2.4,spr:0,rng:40,r:4,$:10000,auto:1,p:'elec',chain:4,col:0x9b7bff}],
 ['flamer','Огненный бластер','scifi',{d:12,rpm:900,mag:80,res:480,rel:3,spr:6,rng:18,r:3,$:7000,auto:1,p:'fire',col:0xff7a1a}],
 ['rpg','Ракетная установка','scifi',{d:260,rpm:40,mag:1,res:20,rel:2.8,spr:.5,rng:180,r:4,$:12000,auto:0,p:'rocket',boom:5,col:0x4d5a3a}],
 ['annihilator','Аннигилятор','scifi',{d:420,rpm:90,mag:6,res:48,rel:3,spr:.3,rng:220,r:5,$:30000,auto:0,p:'plasma',boom:6,col:0xff2fb0}],
 ['sword','Меч','melee',{d:60,rpm:150,rng:2.6,r:0,$:300,col:0xd6dbe3,mel:1}],
 ['katana','Катана','melee',{d:85,rpm:200,rng:2.9,r:2,$:2500,col:0xe8ecf2,mel:1}],
 ['axe','Топор','melee',{d:95,rpm:110,rng:2.5,r:1,$:900,col:0x8a8f99,mel:1}],
 ['hammer','Молот','melee',{d:160,rpm:70,rng:2.7,r:3,$:5000,col:0x6d717a,mel:1,stun:1}],
 ['daggers','Кинжалы','melee',{d:40,rpm:420,rng:2.2,r:2,$:1800,col:0xb8c0cc,mel:1}],
].map(([id,n,cat,o])=>Object.assign({id,n,cat,pel:1,p:'hit',mag:0,res:0,rel:0,spr:0},o));
const WBY={};for(const w of W)WBY[w.id]=w;

// враги: hp, скорость, урон, монеты, xp, цвета [кожа, одежда, штаны], размер
const ZT={
 slow:{n:'Медленный зомби',hp:60,spd:1.7,dmg:10,coin:5,col:[0x5f9a4a,0x3d6ea8,0x3b3466],sc:1},
 fast:{n:'Быстрый зомби',hp:45,spd:4.4,dmg:8,coin:10,col:[0x7cae5a,0xa83d3d,0x2f2f2f],sc:.95},
 big:{n:'Огромный зомби',hp:340,spd:1.5,dmg:26,coin:50,col:[0x4f7a3c,0x6b5a3a,0x3a2e22],sc:1.7},
 armored:{n:'Зомби в броне',hp:160,spd:1.9,dmg:14,coin:25,armor:.5,col:[0x5f9a4a,0x7d838c,0x555a62],sc:1.05,helmet:1},
 soldier:{n:'Зомби-солдат',hp:120,spd:2.2,dmg:12,coin:30,ranged:1,col:[0x6a9a52,0x4d5a3a,0x3b4430],sc:1,helmet:1},
 mutant:{n:'Зомби-мутант',hp:240,spd:3.2,dmg:22,coin:50,leap:1,col:[0x9a4a8a,0x5a2a4a,0x3a1a2a],sc:1.25},
 spider:{n:'Зомби-паук',hp:70,spd:4.6,dmg:9,coin:15,climb:1,spider:1,col:[0x2a2a2a,0x5a1a1a,0x1a1a1a],sc:1},
 fire:{n:'Огненный зомби',hp:100,spd:2.5,dmg:12,coin:20,burn:1,col:[0xd2602a,0x5a2010,0x3a1a10],sc:1,glow:0xff6a1a},
 poison:{n:'Ядовитый зомби',hp:95,spd:2.3,dmg:10,coin:20,poison:1,col:[0x8ad23a,0x3a5a1a,0x2a3a12],sc:1,glow:0x9bff3a},
 night:{n:'Ночной зомби',hp:85,spd:5,dmg:12,coin:15,nightOnly:1,col:[0x2e3550,0x161a2a,0x101420],sc:1,eyes:0xff2a2a},
};
// боссы: логово (из мира), hp, способности, награда
const BOSSES={
 king:{n:'Король зомби',hp:5000,spd:2.4,dmg:30,sc:2.6,col:[0x5f9a4a,0x7a1a9a,0x3a1a4a],crown:1,ab:['summon','slam','charge'],coin:1000,wep:'scar',item:'Корона короля'},
 giant:{n:'Гигантский мутант',hp:9000,spd:2.2,dmg:45,sc:4,col:[0x9a4a8a,0x4a1a3a,0x2a0a1a],ab:['slam','leap','throw'],coin:1500,wep:'hmg',item:'Сердце мутанта'},
 tank:{n:'Зомби-танк',hp:12000,spd:1.6,dmg:40,sc:3,col:[0x4d5a3a,0x3b4430,0x2a3020],tank:1,ab:['rockets','charge','shoot'],coin:2000,wep:'rpg',item:'Бронеплита'},
 mech:{n:'Механический разрушитель',hp:11000,spd:2,dmg:38,sc:3,col:[0x8a8f99,0x55585e,0x3a3d42],mech:1,ab:['laser','rockets','slam'],coin:2000,wep:'lasermg',item:'Ядро робота'},
 ice:{n:'Ледяной босс',hp:10000,spd:2.3,dmg:36,sc:3,col:[0xaee6ff,0x5aa8d8,0x2a6a9a],ice:1,ab:['ice','slam','shoot'],coin:2200,wep:'barrett',item:'Вечный лёд'},
 fire:{n:'Огненный демон',hp:13000,spd:2.8,dmg:42,sc:3.2,col:[0xd2401a,0x5a1008,0x2a0804],horns:1,glow:0xff5a1a,ab:['fire','charge','summon'],coin:2500,wep:'flamer',item:'Рог демона'},
 commander:{n:'Командир зомби',hp:9000,spd:2.6,dmg:32,sc:2.4,col:[0x6a9a52,0x2f3a24,0x1f2618],helmet:1,ab:['shoot','summon','grenade'],coin:2000,wep:'m4a1',item:'Жетон командира'},
 queen:{n:'Королева мутантов',hp:12000,spd:3,dmg:38,sc:2.8,col:[0xc04aa8,0x6a1a5a,0x3a0a2a],crown:1,ab:['poison','summon','leap'],coin:2500,wep:'tesla',item:'Корона королевы'},
 ancient:{n:'Древний подземный монстр',hp:16000,spd:2,dmg:50,sc:3.6,col:[0x5a4a3a,0x3a2e22,0x2a2018],spider:1,ab:['slam','summon','poison'],coin:3000,wep:'plasma',item:'Древний клык'},
 lanky:{n:'Долговязый',hp:60000,spd:2.9,dmg:55,sc:4.6,col:[0x5a3a32,0x3a241e,0x7a5446],lanky:1,ab:['scream','slam','leap','summon','charge'],coin:8000,wep:'hmg',item:'Череп Долговязого'},
 titan:{n:'Зомби-Титан',hp:40000,spd:2.6,dmg:70,sc:6,col:[0x3d6a32,0x2a1a3a,0x1a1022],crown:1,glow:0xff2a5a,ab:['slam','rockets','summon','charge','fire'],coin:10000,wep:'annihilator',item:'Сердце Титана',final:1},
};
// транспорт: скорость, прочность, размеры, цвет
const VT={car:{n:'Легковушка',spd:24,hp:300,w:1.9,l:3.8,h:1.3,col:0xd23a3a},suv:{n:'Внедорожник',spd:22,hp:450,w:2.1,l:4.2,h:1.7,col:0x2a5ad2},jeep:{n:'Военный джип',spd:26,hp:600,w:2,l:3.9,h:1.5,col:0x5a6a3a},
 moto:{n:'Мотоцикл',spd:32,hp:150,w:.8,l:2.1,h:1.1,col:0x1f1f22},truck:{n:'Грузовик',spd:18,hp:900,w:2.4,l:6,h:2.4,col:0xe0a020},armored:{n:'Бронемашина',spd:20,hp:2000,w:2.5,l:5,h:2.1,col:0x3f4a30,armor:.7}};
// магазин: прочие товары
const ITEMS={
 armor:[{id:'vest',n:'Лёгкий бронежилет',d:'+50 брони',$:300,fn:p=>{p.armor=Math.min(p.maxArmor,p.armor+50)}},{id:'heavy',n:'Тяжёлая броня',d:'+100 брони',$:700,fn:p=>{p.armor=Math.min(p.maxArmor,p.armor+100)}},{id:'juggernaut',n:'Броня «Джаггернаут»',d:'Полная броня +50 к максимуму',$:4000,once:1,fn:p=>{p.maxArmor+=50;p.armor=p.maxArmor}}],
 grenade:[{id:'gr1',n:'Граната',d:'+1 граната',$:120,fn:p=>{p.inv.grenade++}},{id:'gr5',n:'Ящик гранат',d:'+5 гранат',$:500,fn:p=>{p.inv.grenade+=5}}],
 med:[{id:'med1',n:'Аптечка',d:'+1 аптечка (лечит 60)',$:150,fn:p=>{p.inv.med++}},{id:'med5',n:'Медсумка',d:'+5 аптечек',$:650,fn:p=>{p.inv.med+=5}}],
 ammo:[{id:'ammoC',n:'Патроны к текущему',d:'Полный запас для оружия в руках',$:150,fn:p=>refillAmmo(p,true)},{id:'ammoA',n:'Ящик боеприпасов',d:'Полный запас для всего оружия',$:900,fn:p=>refillAmmo(p,false)}],
};
const UPG={dmg:{n:'Урон оружия',d:'+10% урона',base:400,max:15},rate:{n:'Скорость стрельбы',d:'+6% скорострельности',base:400,max:12},mag:{n:'Вместимость магазина',d:'+10% патронов в магазине',base:350,max:10},
 reload:{n:'Скорость перезарядки',d:'−7% времени перезарядки',base:350,max:10},hp:{n:'Максимальное здоровье',d:'+20 здоровья',base:300,max:15},speed:{n:'Скорость передвижения',d:'+5% скорости',base:300,max:10},
 armor:{n:'Броня',d:'+20 к максимуму брони',base:400,max:10},crit:{n:'Критический урон',d:'+15% крит. урона и +2% шанс',base:500,max:12}};
const upgPrice=(k,l)=>Math.round(UPG[k].base*Math.pow(1.55,l));
