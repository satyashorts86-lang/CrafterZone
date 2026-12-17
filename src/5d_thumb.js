// ---------- картинка текущего оружия в углу (маленький 3D-рендер с анимацией) ----------
const WT={r:null,sc:null,cam:null,m:null,id:null,t:0,flip:0,acc:0};
function wtInit(){if(WT.r)return true;try{const cv=document.createElement('canvas');cv.width=240;cv.height=110;
  WT.r=new THREE.WebGLRenderer({canvas:cv,antialias:true,alpha:true,preserveDrawingBuffer:true});WT.r.outputEncoding=THREE.sRGBEncoding;WT.r.setSize(240,110,false);
  WT.sc=new THREE.Scene();WT.sc.add(new THREE.HemisphereLight(0xffffff,0x556070,1.15));const d=new THREE.DirectionalLight(0xffffff,.7);d.position.set(1,2,3);WT.sc.add(d);
  WT.cam=new THREE.PerspectiveCamera(24,240/110,.05,50);WT.cam.position.set(0,0,3.2);return true}catch(e){WT.r=null;return false}}
function wtSet(){if(!wtInit())return;const w=curW();if(!w||WT.id===w.id)return;WT.id=w.id;if(WT.m)WT.sc.remove(WT.m);
  const g=weaponModel(w),holder=new THREE.Group();holder.add(g);const bb=new THREE.Box3().setFromObject(g),sz=new THREE.Vector3(),c=new THREE.Vector3();bb.getSize(sz);bb.getCenter(c);
  g.position.sub(c);holder.rotation.order='YXZ';const k=1.9/Math.max(sz.x,sz.z,sz.y*2.2,.01);holder.scale.setScalar(k);WT.m=holder;WT.sc.add(holder);WT.flip=1;WT.t=0;
  const b=$('hWepBox');if(b){b.classList.remove('pop');void b.offsetWidth;b.classList.add('pop')}}
// длинная сторона модели вдоль z — повернём боком к камере
function wtTick(dt){if(!WT.r||!WT.m)return;WT.t+=dt;WT.acc+=dt;const fast=WT.flip>0;if(!fast&&WT.acc<.066)return;WT.acc=0;
  if(WT.flip>0)WT.flip=Math.max(0,WT.flip-dt*1.6);const f=WT.flip,ease=f*f*(3-2*f);
  const rel=WS.reload>0,fireK=Math.max(0,WS.recoil||0);
  WT.m.rotation.y=-Math.PI/2+ease*Math.PI*2+Math.sin(WT.t*1.3)*.18;WT.m.rotation.x=Math.sin(WT.t*.9)*.06+(rel?Math.sin(WT.t*14)*.12+.35:0);WT.m.rotation.z=fireK*.25;
  WT.m.position.y=Math.sin(WT.t*2)*.03;WT.m.position.x=-fireK*.15;
  WT.r.render(WT.sc,WT.cam);const out=$('wepPic');if(out){const g=out.getContext('2d');g.clearRect(0,0,out.width,out.height);g.drawImage(WT.r.domElement,0,0,out.width,out.height)}}
