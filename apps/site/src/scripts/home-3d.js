import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const canvas=document.getElementById('c');
const panels=[...document.querySelectorAll('#home .pn')], bars=[...document.querySelectorAll('#prog i')], hint=document.getElementById('hint'), stage=document.getElementById('stage');
const NCH=panels.length;
const snaps=document.getElementById('snaps');
for(let k=0;k<NCH;k++) snaps.appendChild(document.createElement('i'));
function placeSnaps(){const span=stage.offsetHeight-innerHeight;[...snaps.children].forEach((e,k)=>e.style.top=(span*k/(NCH-1))+'px');}
placeSnaps();addEventListener('resize',placeSnaps);
let chapter=0;
const isHome=()=>document.documentElement.classList.contains('v-home');
const progress=()=>{const r=stage.getBoundingClientRect();const span=stage.offsetHeight-innerHeight;return Math.min(1,Math.max(0,-r.top/span));};
function setChapter(c){ if(c===chapter) return; if(!isHome()) return; chapter=c; panels.forEach((p,i)=>p.classList.toggle('on',i===c)); bars.forEach((b,i)=>b.classList.toggle('on',i===c)); hint.style.opacity=c===0?1:.85; }

let renderer;
try{ renderer=new THREE.WebGLRenderer({canvas,antialias:true}); }catch(e){ document.getElementById('fb').style.display='flex'; addEventListener('scroll',()=>setChapter(Math.round(progress()*(NCH-1))),{passive:true}); }

if(renderer){
const small=innerWidth<760;
renderer.setPixelRatio(Math.min(devicePixelRatio,small?1.5:2));
renderer.setClearColor(small?0x0B0D0F:0x020304,1);
const scene=new THREE.Scene();
scene.fog=new THREE.FogExp2(small?0x0B0D0F:0x020304,.03);
const cam=new THREE.PerspectiveCamera(36,1,.1,200);
const world=new THREE.Group();scene.add(world);
const INK=new THREE.Color(0xE9EBEC), MID=new THREE.Color(0x9AA1A5), DIM=new THREE.Color(0x3F464A), AMB=new THREE.Color(0xE0A86A);
const rnd=(()=>{let s=7;return()=>(s=(s*16807)%2147483647)/2147483647;})();

const Y={paul:7,chief:3.6,lead:0,gate:-3.4};
const glowTex=(c)=>{const cv=document.createElement('canvas');cv.width=cv.height=128;const x=cv.getContext('2d');const g=x.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,c);g.addColorStop(.3,c.replace(/[\d.]+\)$/,'0.3)'));g.addColorStop(1,c.replace(/[\d.]+\)$/,'0)'));x.fillStyle=g;x.fillRect(0,0,128,128);return new THREE.CanvasTexture(cv);};
const amberGlow=glowTex('rgba(224,168,106,1)'), whiteGlow=glowTex('rgba(233,235,236,1)');

// 바닥 원판들
const disc=(y,r,op)=>{const m=new THREE.Mesh(new THREE.RingGeometry(r*.2,r,96,1),new THREE.MeshBasicMaterial({color:0xE9EBEC,transparent:true,opacity:op,side:THREE.DoubleSide,depthWrite:false}));m.rotation.x=-Math.PI/2;m.position.y=y;world.add(m);
  const ring=new THREE.Mesh(new THREE.RingGeometry(r-.02,r,128),new THREE.MeshBasicMaterial({color:0x9AA1A5,transparent:true,opacity:.25,side:THREE.DoubleSide}));ring.rotation.x=-Math.PI/2;ring.position.y=y;world.add(ring);return [m.material,ring.material];};
const floors={chief:disc(Y.chief,6,.02),lead:disc(Y.lead,11,.018),gate:disc(Y.gate,15,.015)};

// 사람
const paulPos=new THREE.Vector3(0,Y.paul,0);
const paul=new THREE.Mesh(new THREE.SphereGeometry(.26,32,32),new THREE.MeshBasicMaterial({color:AMB.clone().multiplyScalar(1.3),fog:false}));paul.position.copy(paulPos);world.add(paul);
const paulGlow=new THREE.Sprite(new THREE.SpriteMaterial({map:amberGlow,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,fog:false}));paulGlow.scale.set(4.4,4.4,1);paulGlow.position.copy(paulPos);world.add(paulGlow);
const paulCore=new THREE.Sprite(new THREE.SpriteMaterial({map:amberGlow,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,fog:false}));paulCore.scale.set(1.3,1.3,1);paulCore.position.copy(paulPos);world.add(paulCore);

// Chief 셋
const chiefNames=['Snacks','곁에','외주'];
// 서비스마다의 포인트 색 — 채도를 빼고 밝기를 맞춰 Paul(호박)보다 눈에 덜 띄게 둔다
const CHIEF_HEX=[0xF97316,0xE7A58E,0x3B52EA];
const soft=(hex)=>{const c=new THREE.Color(hex),h={};c.getHSL(h);return new THREE.Color().setHSL(h.h,h.s*.5,.66);};
const chiefTone=CHIEF_HEX.map(soft);
const chiefGlowTex=chiefTone.map(c=>glowTex(`rgba(${Math.round(c.r*255)},${Math.round(c.g*255)},${Math.round(c.b*255)},1)`));
const chiefs=chiefNames.map((n,i)=>{const a=Math.PI/2+i*2*Math.PI/3;const p=new THREE.Vector3(Math.cos(a)*4.2,Y.chief,Math.sin(a)*4.2);
  const geo=[new THREE.IcosahedronGeometry(.46,0),new THREE.TorusGeometry(.34,.12,14,44),new THREE.BoxGeometry(.6,.6,.6)][i];
  const m=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({color:INK,transparent:true}));m.position.copy(p);world.add(m);
  const shell=new THREE.LineSegments(new THREE.EdgesGeometry([new THREE.IcosahedronGeometry(.78,0),new THREE.TorusGeometry(.62,.02,4,24),new THREE.BoxGeometry(1,1,1)][i]),new THREE.LineBasicMaterial({color:0x9AA1A5,transparent:true,opacity:.4}));shell.position.copy(p);world.add(shell);m.userData.shell=shell;
  const g=new THREE.Sprite(new THREE.SpriteMaterial({map:chiefGlowTex[i],transparent:true,opacity:.25,depthWrite:false,blending:THREE.AdditiveBlending,fog:false}));g.scale.set(2.6,2.6,1);g.position.copy(p);world.add(g);
  return {n,a,p,m,g};});

// Lead 36 · 관문 288
const PER=12, NL=chiefs.length*PER;
const leads=[];
chiefs.forEach((c,ci)=>{for(let k=0;k<PER;k++){const a=c.a+(k-(PER-1)/2)*.075+(rnd()-.5)*.02;const r=(k%2?8.6:7.2)+(rnd()-.5)*.4;
  const p=new THREE.Vector3(Math.cos(a)*r,Y.lead+(rnd()-.5)*.5,Math.sin(a)*r);leads.push({ci,a,r,p});}});
const leadMesh=new THREE.InstancedMesh(new THREE.OctahedronGeometry(.17),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true}),NL);
const dmy=new THREE.Object3D();
leads.forEach((l,i)=>{dmy.position.copy(l.p);dmy.rotation.set(0,l.a,0);dmy.scale.setScalar(1);dmy.updateMatrix();leadMesh.setMatrixAt(i,dmy.matrix);leadMesh.setColorAt(i,MID);});
world.add(leadMesh);

// 길: Lead 아래에서 바깥으로 뻗는 짧은 곡선, 관문 여덟
const G=8, gateNames=['계획 리뷰','시험 작성','빨간 확인','구현','시험 관문','범위 검사','작업 리뷰','통합'];
const gateT=[...Array(G)].map((_,i)=>.08+i*(.84/(G-1)));
const lanes=leads.map((l,i)=>{const a=l.a, r0=l.r*.95, r1=r0+3.4, bend=(i%2?1:-1)*.12;
  const pts=[0,.33,.66,1].map(t=>{const r=r0+(r1-r0)*t;const aa=a+bend*Math.sin(t*Math.PI);return new THREE.Vector3(Math.cos(aa)*r,Y.gate,Math.sin(aa)*r);});
  return new THREE.CatmullRomCurve3(pts);});
const laneLines=new THREE.Group();
const laneMat=new THREE.LineDashedMaterial({color:0x9AA1A5,dashSize:.14,gapSize:.1,transparent:true,opacity:.35});
lanes.forEach(cv=>{const l=new THREE.Line(new THREE.BufferGeometry().setFromPoints(cv.getPoints(40)),laneMat);l.computeLineDistances();laneLines.add(l);});
world.add(laneLines);
const ringMesh=new THREE.InstancedMesh(new THREE.TorusGeometry(.13,.012,6,28),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true}),NL*G);
const ringBase=[];
lanes.forEach((cv,li)=>gateT.forEach((t,gi)=>{const p=cv.getPointAt(t),tan=cv.getTangentAt(t);dmy.position.copy(p);dmy.lookAt(p.clone().add(tan));dmy.scale.setScalar(1);dmy.updateMatrix();ringMesh.setMatrixAt(li*G+gi,dmy.matrix);ringMesh.setColorAt(li*G+gi,DIM);ringBase.push({p:p.clone(),q:dmy.quaternion.clone(),v:0,st:0,pop:0,green:0});}));
world.add(ringMesh);

// 실: 사람→Chief, Chief→Lead, Lead→길
const lineSeg=(pairs,color,op)=>{const g=new THREE.BufferGeometry();const arr=[];pairs.forEach(([a,b])=>arr.push(a.x,a.y,a.z,b.x,b.y,b.z));g.setAttribute('position',new THREE.Float32BufferAttribute(arr,3));const m=new THREE.LineBasicMaterial({color,transparent:true,opacity:op});const s=new THREE.LineSegments(g,m);world.add(s);return m;};
const mPC=lineSeg(chiefs.map(c=>[paulPos,c.p]),0xE9EBEC,.3);
const mCL=lineSeg(leads.map(l=>[chiefs[l.ci].p,l.p]),0x9AA1A5,.12);
const mLG=lineSeg(leads.map((l,i)=>[l.p,lanes[i].getPointAt(0)]),0x9AA1A5,.1);

// 가운데 저장소: 하드디스크 — 축에 꿰인 원판들이 돌고, 헤드 팔이 트랙을 오가며, 기록이 닿은 자리에 섹터가 새겨진다
const DB={y0:-3.0,n:5,gap:.62,r:2.1};
const dbTop=DB.y0+(DB.n-1)*DB.gap+.35;
const circle=(r,y,op)=>{const pts=[];for(let k=0;k<=96;k++){const a=k/96*Math.PI*2;pts.push(new THREE.Vector3(Math.cos(a)*r,y,Math.sin(a)*r));}const m=new THREE.LineBasicMaterial({color:0xE9EBEC,transparent:true,opacity:op});const l=new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),m);return {l,m};};
const TRACKS=[.42,.55,.68,.81,.94];
const dbLayers=[];
for(let k=0;k<DB.n;k++){
  const g=new THREE.Group();g.position.y=DB.y0+k*DB.gap;g.rotation.y=rnd()*Math.PI*2;world.add(g);
  const disc=new THREE.Mesh(new THREE.CylinderGeometry(DB.r,DB.r,.035,96),new THREE.MeshBasicMaterial({color:0xE9EBEC,transparent:true,opacity:.05,depthWrite:false}));g.add(disc);
  const rim=circle(DB.r,.02,.5),hub=circle(.36,.02,.4);g.add(rim.l,hub.l);
  const tracks=TRACKS.map(t=>{const c=circle(DB.r*t,.02,.12);g.add(c.l);return c.m;});
  // 트랙마다 섹터 묶음 하나 — 처음부터 채워 두고, 묶음마다 다른 속도로 돈다
  const rings=TRACKS.map((t,ti)=>{const tg=new THREE.Group();tg.rotation.y=rnd()*Math.PI*2;g.add(tg);
    const w=DB.r*(.05+rnd()*.035), rr=DB.r*t, n=2+Math.floor(rnd()*4), secs=[];
    for(let j=0;j<n;j++){const len=.25+rnd()*.9, st=j/n*Math.PI*2+rnd()*.6;
      const m=new THREE.MeshBasicMaterial({color:0xC9CED1,transparent:true,opacity:0,side:THREE.DoubleSide,depthWrite:false});
      const mesh=new THREE.Mesh(new THREE.RingGeometry(rr-w/2,rr+w/2,Math.max(8,Math.round(len*24)),1,st,len),m);mesh.rotation.x=-Math.PI/2;mesh.position.y=.03;tg.add(mesh);
      secs.push({m,base:.16+rnd()*.3,pulse:0});}
    return {tg,secs,rr,sp:(.15+rnd()*.9)*(rnd()<.25?-1:1)};});
  dbLayers.push({g,disc:disc.material,rim:rim.m,hub:hub.m,tracks,rings,next:0,spin:.5+rnd()*.6});
}
// 축
const coreCol=new THREE.Mesh(new THREE.CylinderGeometry(.16,.16,dbTop-DB.y0+.3,24,1,true),new THREE.MeshBasicMaterial({color:0xE9EBEC,transparent:true,opacity:.35,depthWrite:false,blending:THREE.AdditiveBlending}));coreCol.position.y=(dbTop+DB.y0)/2;world.add(coreCol);
const coreGlow=new THREE.Sprite(new THREE.SpriteMaterial({map:whiteGlow,transparent:true,opacity:.4,depthWrite:false,blending:THREE.AdditiveBlending}));coreGlow.scale.set(3.2,3.2,1);coreGlow.position.y=dbTop+.2;world.add(coreGlow);
// 실린더: 모든 원판의 같은 반지름 트랙을 꿰는 원통. 기록은 지금 실린더가 선 트랙에 새겨지고, 실린더는 트랙 사이를 옮겨 다닌다
const CYL_H=(DB.n-1)*DB.gap+.2;
const cylMesh=new THREE.Mesh(new THREE.CylinderGeometry(1,1,CYL_H,96,1,true),new THREE.MeshBasicMaterial({color:0xE9EBEC,transparent:true,opacity:.06,side:THREE.DoubleSide,depthWrite:false,blending:THREE.AdditiveBlending}));
cylMesh.position.y=DB.y0+CYL_H/2-.1;world.add(cylMesh);
const cylRims=[circle(1,DB.y0-.1,.3),circle(1,DB.y0+CYL_H-.1,.3)];cylRims.forEach(c=>world.add(c.l));
let cylT=2, cylRho=DB.r*TRACKS[2], cylNext=0;
function placeCylinder(now){
  if(!reduce&&now>cylNext){cylNext=now+1800+rnd()*1400;cylT=Math.floor(rnd()*TRACKS.length);}
  const want=DB.r*TRACKS[cylT];cylRho+=(want-cylRho)*(reduce?1:.06);
  cylMesh.scale.set(cylRho,1,cylRho);cylRims.forEach(c=>c.l.scale.set(cylRho,1,cylRho));
}
// 기록이 닿으면 그 원판의 그 자리에 섹터를 새긴다(원판과 함께 돈다)
function writeSector(k,phi,now){const d=dbLayers[k];if(now<d.next)return;d.next=now+260+rnd()*500;
  let best=d.rings[0];d.rings.forEach(r=>{if(Math.abs(r.rr-cylRho)<Math.abs(best.rr-cylRho))best=r;});
  best.secs[Math.floor(rnd()*best.secs.length)].pulse=1;}
const recTarget=(s,o)=>o.set(Math.cos(s.phi)*cylRho,DB.y0+s.p*DB.gap+.05,Math.sin(s.phi)*cylRho);
const dbTopPt=new THREE.Vector3(0,dbTop,0);

// 흐르는 점들: (1) Chief↔Lead 신호 (2) 길 위의 작업 (3) 저장소로 모이는 기록 · 올라가는 맥락
const N1=small?120:220, N2=NL, N3=small?260:560;
const mkPoints=(n,size)=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(new Float32Array(n*3),3));g.setAttribute('color',new THREE.Float32BufferAttribute(new Float32Array(n*3),3));
  const m=new THREE.PointsMaterial({size,map:whiteGlow,vertexColors:true,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,sizeAttenuation:true});const p=new THREE.Points(g,m);world.add(p);return {g,m};};
const P1=mkPoints(N1,.32), P2=mkPoints(N2,.26), P3=mkPoints(N3,.2);
const sig=[...Array(N1)].map(()=>({l:Math.floor(rnd()*NL),t:rnd(),up:rnd()<.5,sp:.25+rnd()*.35}));
// 길마다 작업 하나. 지나간 관문은 흰색으로 차오르고, 돌려보내지면 거꾸로 돌아가며 다시 꺼진다
const work=[...Array(N2)].map((_,i)=>({l:i,u:rnd()*.9,next:0,back:false,sp:.05+rnd()*.04}));
work.forEach(w=>{w.next=gateT.findIndex(t=>t>w.u);if(w.next<0)w.next=G;});
const newRec=s=>{s.read=rnd()<.3;s.l=Math.floor(rnd()*NL);s.c=Math.floor(rnd()*3);s.a=rnd()*Math.PI*2;s.p=Math.floor(rnd()*DB.n);s.phi=rnd()*Math.PI*2;s.t=0;s.sp=.22+rnd()*.3;return s;};
const ses=[...Array(N3)].map(()=>{const s=newRec({});s.t=rnd();return s;});
const endPt=lanes.map(cv=>cv.getPointAt(1)), dbIn=new THREE.Vector3();
const bez=(a,b,c,t,o)=>{const u=1-t;o.set(u*u*a.x+2*u*t*b.x+t*t*c.x,u*u*a.y+2*u*t*b.y+t*t*c.y,u*u*a.z+2*u*t*b.z+t*t*c.z);return o;};

const FOCUS_LEAD=5;
// 관문 색: 회색 → 지나가면 흰색으로 차오름. 돌려보낸 관문은 빨강으로 남고, 한 단계 앞으로 물러났다가 다시 통과하면 파랑.
// 여덟 개를 다 채우면 길 전체가 초록으로 빛나고 비운다
const RED=new THREE.Color(0xE5534B), BLUE=new THREE.Color(0x4C8DF0), GREEN=new THREE.Color(0x46C37B);
// 장면: 카메라 · 층 강조[사람,Chief,Lead,관문,저장소]
const laneLocal=lanes[FOCUS_LEAD].getPointAt(.5);
const shots=[
  {p:[15,23,17],l:[0,-1,0],f:[1,1,1,1,1]},
  {p:[4,11,8],l:[0,6.6,0],f:[1,.35,.15,.1,.15]},
  {p:[13,10,13],l:[0,1.6,0],f:[.4,1,1,.2,.25]},
  {p:[0,0,0],l:[0,0,0],f:[.15,.2,.35,1,.3]},
  {p:[6.4,2.2,7.6],l:[0,-1.7,0],f:[.2,.45,.4,.25,1]},
  {p:[0,36,.01],l:[0,0,0],f:[1,1,1,1,1]},
].map(s=>({p:new THREE.Vector3(...s.p),l:new THREE.Vector3(...s.l),f:s.f}));
const lw=new THREE.Vector3(),dirv=new THREE.Vector3();
// 후처리: 은은한 번짐
let composer=null;
if(!small){ composer=new EffectComposer(renderer); composer.addPass(new RenderPass(scene,cam)); const bloom=new UnrealBloomPass(new THREE.Vector2(1,1),.55,.45,.6); composer.addPass(bloom); composer.addPass(new OutputPass()); }

function resize(){const w=canvas.clientWidth,h=canvas.clientHeight;renderer.setSize(w,h,false);composer&&composer.setSize(w,h);cam.aspect=w/h;cam.fov=w<760?40:36;cam.setViewOffset(w,h,w<760?-w*.42:-w*.17,w<760?h*.04:0,w,h);cam.updateProjectionMatrix();}
addEventListener('resize',resize);resize();
window.__gateEnter=()=>{placeSnaps();resize();window.scrollTo(0,0);};
window.__gateEnter();

const tP=new THREE.Vector3(),tL=new THREE.Vector3(),v=new THREE.Vector3(),o=new THREE.Vector3(),mid=new THREE.Vector3(),col=new THREE.Color();
const ease=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;
let sm=0,last=performance.now(),orbit=0;

function frame(now){
  const dt=Math.min(.05,(now-last)/1000);last=now;
  if(!isHome()){requestAnimationFrame(frame);return;}
  const target=Math.round(progress()*(NCH-1));setChapter(target);
  sm+=reduce?(target-sm):(target-sm)*Math.min(1,dt*2.6);
  if(Math.abs(target-sm)<.0005) sm=target;
  const i=Math.min(NCH-2,Math.floor(sm)),f=ease(Math.min(1,sm-i)),ch=target;
  if(!reduce) world.rotation.y+=dt*(ch===3?.012:.045);
  world.updateMatrixWorld();
  lw.copy(laneLocal);world.localToWorld(lw);dirv.set(lw.x,0,lw.z).normalize();
  shots[3].l.copy(lw);shots[3].p.copy(lw).addScaledVector(dirv,5.5);shots[3].p.y+=5.2;
  tP.lerpVectors(shots[i].p,shots[i+1].p,f);tL.lerpVectors(shots[i].l,shots[i+1].l,f);
  if(innerWidth<760) tP.lerp(tL,.18);
  cam.position.copy(tP);cam.lookAt(tL);
  const F=shots[i].f.map((a,k)=>a+(shots[i+1].f[k]-a)*f);
  const pulse=reduce?1:.8+.2*Math.sin(now/650);

  // 층 밝기
  paul.material.opacity=1;paulGlow.material.opacity=(.5+.45*F[0])*pulse;paulCore.material.opacity=.95;
  floors.chief.forEach((m,k)=>m.opacity=k?.05+.22*F[1]:0);
  floors.lead.forEach((m,k)=>m.opacity=k?.04+.18*F[2]:0);
  floors.gate.forEach((m,k)=>m.opacity=k?.03+.16*F[3]:0);
  mPC.opacity=.08+.4*Math.max(F[0],F[1]);mCL.opacity=.03+.18*Math.max(F[1],F[2]);mLG.opacity=.02+.14*F[2];
  laneMat.opacity=.04+.22*F[3]; if(!reduce) laneMat.dashOffset-=dt*.25;
  chiefs.forEach((c,k)=>{const hot=false;c.m.material.opacity=.2+.8*F[1];c.m.material.color.copy(chiefTone[k]).lerp(INK,.15+F[1]*.25);c.m.rotation.y=reduce?0:now/2600+k;c.m.rotation.x=reduce?0:now/3400+k;c.m.userData.shell.rotation.y=reduce?0:-now/4200;c.m.userData.shell.material.opacity=.1+.4*F[1];const s=hot?1.2:1;c.m.scale.setScalar(s);c.g.material.opacity=(.16+.26*F[1])*pulse;});
  leadMesh.material.opacity=.15+.85*F[2];
  leads.forEach((l,k)=>{const hot=ch===3&&k===FOCUS_LEAD;dmy.position.copy(l.p);dmy.rotation.set(0,l.a+(reduce?0:now/3000),0);dmy.scale.setScalar(hot?1.9:1);dmy.updateMatrix();leadMesh.setMatrixAt(k,dmy.matrix);leadMesh.setColorAt(k,hot?INK:MID);});
  leadMesh.instanceMatrix.needsUpdate=true;leadMesh.instanceColor.needsUpdate=true;
  ringMesh.material.opacity=.06+.5*F[3];
  ringBase.forEach((r,k)=>{const li=Math.floor(k/G),gi=k%G;
    r.v+=((gi<work[li].next?1:0)-r.v)*Math.min(1,dt*(reduce?60:7));r.pop=Math.max(0,r.pop-dt*1.6);r.green=Math.max(0,r.green-dt*1.1);
    dmy.position.copy(r.p);dmy.quaternion.copy(r.q);dmy.scale.setScalar(1+r.pop*.35+r.green*.25);dmy.updateMatrix();ringMesh.setMatrixAt(k,dmy.matrix);
    col.copy(DIM).lerp(INK,r.v);if(r.st==='red')col.copy(RED);else if(r.st==='blue')col.copy(DIM).lerp(BLUE,r.v);if(r.green)col.lerp(GREEN,Math.min(1,r.green*1.3));ringMesh.setColorAt(k,col);});
  ringMesh.instanceMatrix.needsUpdate=true;ringMesh.instanceColor.needsUpdate=true;
  placeCylinder(now);
  dbLayers.forEach(d=>{if(!reduce)d.g.rotation.y+=dt*d.spin;d.disc.opacity=.02+.07*F[4];d.rim.opacity=.12+.55*F[4];d.hub.opacity=.1+.4*F[4];d.tracks.forEach(m=>m.opacity=.03+.16*F[4]);
    d.rings.forEach(r=>{if(!reduce)r.tg.rotation.y+=dt*r.sp;r.secs.forEach(c=>{c.pulse=Math.max(0,c.pulse-dt*1.2);c.m.opacity=Math.min(.75,c.base*(.3+.7*F[4])+c.pulse*.4);});});});
  cylMesh.material.opacity=(.015+.08*F[4])*pulse;cylRims.forEach(c=>c.m.opacity=.05+.4*F[4]);
  coreCol.material.opacity=(.06+.24*F[4])*pulse;coreGlow.material.opacity=(.06+.28*F[4])*pulse;

  // (1) Chief↔Lead 신호
  {const pa=P1.g.attributes.position.array,ca=P1.g.attributes.color.array;sig.forEach((s,k)=>{if(!reduce){s.t+=dt*s.sp;if(s.t>1){s.t=0;s.l=Math.floor(rnd()*NL);s.up=rnd()<.5;}}
    const l=leads[s.l],c=chiefs[l.ci].p;const t=s.up?1-s.t:s.t;mid.lerpVectors(c,l.p,.5);mid.y+=.9;bez(c,mid,l.p,t,o);pa[k*3]=o.x;pa[k*3+1]=o.y;pa[k*3+2]=o.z;
    const b=(.2+.8*Math.max(F[1],F[2]))*Math.sin(Math.PI*s.t);ca[k*3]=ca[k*3+1]=ca[k*3+2]=b;});
    P1.g.attributes.position.needsUpdate=P1.g.attributes.color.needsUpdate=true;}
  // (2) 길 위의 작업
  {const pa=P2.g.attributes.position.array,ca=P2.g.attributes.color.array;work.forEach((w,k)=>{
    if(!reduce){w.u+=dt*(w.back?-w.sp*2.2:w.sp);
      if(!w.back&&w.next<G&&w.u>=gateT[w.next]){const r=ringBase[w.l*G+w.next];
        if(r.st==='red'){r.st='blue';r.pop=1;w.next++;}                                   // 고쳐서 다시 통과 — 파랑
        else if((w.next===4||w.next===6)&&rnd()<.25){r.st='red';r.pop=1;w.back=true;w.stop=gateT[w.next-1]-.03;} // 돌려보냄 — 빨강, 한 단계 앞으로
        else w.next++;}
      if(w.back){while(w.next>0&&w.u<gateT[w.next-1])w.next--; if(w.u<=w.stop)w.back=false;} // 거꾸로 지나간 관문은 다시 꺼진다
      if(w.u>=1){for(let gi=0;gi<G;gi++)Object.assign(ringBase[w.l*G+gi],{green:1,st:0});w.u=0;w.next=0;}} // 다 채웠다 — 초록으로 빛나고 비운다
    lanes[w.l].getPointAt(Math.min(1,Math.max(0,w.u)),o);pa[k*3]=o.x;pa[k*3+1]=o.y+.06;pa[k*3+2]=o.z;
    let b=(.12+.88*F[3])*(w.back?.35:1)*(w.u>.95?(1-w.u)/.05:1);b=Math.min(1,b);if(w.back){const rb=Math.min(1,b*2.4);ca[k*3]=rb;ca[k*3+1]=rb*.34;ca[k*3+2]=rb*.3;}else ca[k*3]=ca[k*3+1]=ca[k*3+2]=b;});
    P2.g.attributes.position.needsUpdate=P2.g.attributes.color.needsUpdate=true;}
  // (3) 저장소로 모이는 기록 · 올라가는 맥락
  {const pa=P3.g.attributes.position.array,ca=P3.g.attributes.color.array;ses.forEach((s,k)=>{if(!reduce){s.t+=dt*s.sp;if(s.t>1){if(!s.read)writeSector(s.p,s.phi,now);newRec(s);}}
    let a,b;if(s.read){a=dbTopPt;b=chiefs[s.c].p;}else{a=endPt[s.l];b=recTarget(s,dbIn);}
    mid.lerpVectors(a,b,.5);mid.y+=s.read?.6:2.2;bez(a,mid,b,s.t,o);pa[k*3]=o.x;pa[k*3+1]=o.y;pa[k*3+2]=o.z;
    const bb=(.06+.94*F[4])*(s.read?.9:.7)*Math.sin(Math.PI*s.t);ca[k*3]=ca[k*3+1]=ca[k*3+2]=bb;});
    P3.g.attributes.position.needsUpdate=P3.g.attributes.color.needsUpdate=true;}

  composer?composer.render():renderer.render(scene,cam);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
}
