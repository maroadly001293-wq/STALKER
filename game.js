// STALKER - The House (prototype). Pablo is built from separate body parts in assets/ and animated here.
const RIG={"waist": [null, [0, 0], [30.0, 78]], "thigh": ["waist", [30.0, 78], [30.400000000000002, 33]], "shin": ["thigh", [36.800000000000004, 175], [22.099999999999998, 11]], "shoe": ["shin", [34.0, 145], [89, 11]], "chest": ["waist", [32.0, 38], [29.14, 180]], "head": ["chest", [38.44, 18], [51.0, 126]], "cap": ["head", [-31.45, -11], [0.0, 0]], "uparm": ["chest", [61.38, 52], [25.5, 23]], "forearm": ["uparm", [41.65, 147], [24.3, 13]], "hand": ["forearm", [10.8, 106], [31, 8]]}; // part: [parent, attach point in parent, own pivot]
const IMG={};for(const n in RIG)IMG[n]='assets/'+n+'.png';
const BASE=.498,SPEED=230,CYC=190,RW=1672,GRAV=2400,JUMPV=640,PREP=.14;
let S=BASE,GROUND=742,MINX=100,MAXX=1572,RHC=425; // current map's character scale, floor line, walls, camera height
// maps: S = character scale (so Pablo stays about 185 cm next to the doors), gy = floor line, obj = things he can use (go:[map,x,facing] or lock)
const MAPS={
 room:{img:'room',S:.498,gy:742,cy:425,min:100,max:1572,obj:[{x:215,r:120,hy:275,go:['f2',185,1]}]},
 f2:{img:'floor2',S:.434,gy:668,cy:425,min:60,max:1625,obj:[{x:185,r:110,hy:235,go:['room',215,1]},
   {x:485,r:90,hy:240,lock:1},{x:966,r:90,hy:240,lock:1},{x:1206,r:90,hy:240,lock:1},{x:1490,r:95,hy:325,go:['f1',800,-1]}]},
 f1:{img:'floor1',S:.465,gy:722,cy:465,min:60,max:1600,obj:[{x:164,r:100,hy:255,go:['kitchen',165,1]},{x:800,r:100,hy:340,go:['f2',1490,-1]},{x:1070,r:110,hy:262,lock:1},{x:1592,r:90,hy:235,go:['basement',430,1]}]},
 kitchen:{img:'kitchen',S:.535,gy:738,cy:447,min:70,max:1590,obj:[{x:157,r:100,hy:225,go:['f1',164,1]}]},
 basement:{img:'basement',S:.5,gy:735,cy:450,min:330,max:1590,obj:[{x:420,r:120,hy:300,go:['f1',1592,-1]}]}};
const bi=document.getElementById('bi'),msgEl=document.getElementById('msg');let msgT=0;
function toast(m){msgEl.textContent=m;msgEl.classList.add('show');clearTimeout(msgT);msgT=setTimeout(()=>msgEl.classList.remove('show'),1300)}
const cv=document.getElementById('c'),ctx=cv.getContext('2d');
let W,H,dpr;
function fit(){dpr=Math.min(devicePixelRatio||1,2);W=innerWidth;H=innerHeight;cv.width=W*dpr;cv.height=H*dpr;cv.style.width=W+'px';cv.style.height=H+'px'}
addEventListener('resize',fit);fit();
const load=s=>new Promise(r=>{const i=new Image();i.onload=()=>r(i);i.src=s});
function darken(i){const c=document.createElement('canvas');c.width=i.width;c.height=i.height;const x=c.getContext('2d');x.drawImage(i,0,0);x.globalCompositeOperation='source-atop';x.fillStyle='rgba(0,0,0,.42)';x.fillRect(0,0,c.width,c.height);return c}
// input: hold buttons (left, right, crouch) and a one-shot jump
const hold={l:0,r:0,c:0,s:0};let jumpReq=false,interactReq=false;
// double-tap a walk button quickly = light jog (kept while that direction stays held); the shift button = frantic sprint
let jogDir=0;const lastTap={'-1':-1e9,'1':-1e9};
function tapDir(d){const n=performance.now();if(n-lastTap[d]<350)jogDir=d;lastTap[d]=n}
// sprint is a toggle (button or Shift key); it uses stamina. Empty stamina = sprint cancels and Pablo is exhausted until he recovers.
let stamina=1,exh=0,sprintOn=0;const sbEl=document.getElementById('sb'),sbi=sbEl.firstElementChild,bsEl=document.getElementById('bs');
function toggleSprint(){if(exh){toast('متعب جداً 😮‍💨');return}if(sprintOn){sprintOn=0;return}if(stamina>.12)sprintOn=1}
bsEl.addEventListener('pointerdown',e=>{e.preventDefault();toggleSprint()});bsEl.addEventListener('contextmenu',e=>e.preventDefault());
function bind(id,on,off){const b=document.getElementById(id);
  const d=e=>{e.preventDefault();on();b.classList.add('on')},u=e=>{e.preventDefault();if(off)off();b.classList.remove('on')};
  b.addEventListener('pointerdown',d);['pointerup','pointercancel','pointerleave'].forEach(n=>b.addEventListener(n,u));
  b.addEventListener('contextmenu',e=>e.preventDefault())}
bind('bl',()=>{hold.l=1;tapDir(-1)},()=>{hold.l=0});bind('br',()=>{hold.r=1;tapDir(1)},()=>{hold.r=0});
bind('bc',()=>{hold.c=1},()=>{hold.c=0});bind('bj',()=>{jumpReq=true});bind('bi',()=>{interactReq=true});
addEventListener('pointerdown',()=>{try{document.documentElement.requestFullscreen().then(()=>screen.orientation.lock('landscape')).catch(()=>{})}catch(e){}},{once:true});
const keys={};
addEventListener('keydown',e=>{if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault();
  if(!e.repeat&&(e.code==='Space'||e.code==='ArrowUp'||e.code==='KeyW'))jumpReq=true;if(!e.repeat&&(e.code==='KeyE'||e.code==='Enter'))interactReq=true;
  if(!e.repeat){if(e.code==='ArrowRight'||e.code==='KeyD')tapDir(1);if(e.code==='ArrowLeft'||e.code==='KeyA')tapDir(-1)}if(!e.repeat&&(e.code==='ShiftLeft'||e.code==='ShiftRight'))toggleSprint();keys[e.code]=1});
addEventListener('keyup',e=>{keys[e.code]=0});
addEventListener('blur',()=>{for(const k in keys)keys[k]=0;hold.l=hold.r=hold.c=0;jogDir=0;sprintOn=0});
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),rad=a=>a*Math.PI/180,mix=(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*k);
(async()=>{
const I={},D={};
await Promise.all(Object.keys(IMG).map(async n=>{I[n]=await load(IMG[n]);D[n]=darken(I[n])}));
for(const k in MAPS)MAPS[k].im=await load('assets/'+MAPS[k].img+'.jpg');
const handImg=await load('assets/ui-hand.png');
// move into a part's frame (origin at its pivot), coming from its parent's frame
function frame(n,a){const [p,at]=RIG[n],pp=p?RIG[p][2]:[0,0];ctx.translate(at[0]-pp[0],at[1]-pp[1]);ctx.rotate(rad(a))}
function spr(n,dk){const pv=RIG[n][2];ctx.drawImage(dk?D[n]:I[n],-pv[0],-pv[1])}
function leg(a,dk){ctx.save();frame('thigh',a[0]);spr('thigh',dk);frame('shin',a[1]);
  ctx.save();frame('shoe',a[2]);spr('shoe',dk);ctx.restore();spr('shin',dk);ctx.restore()}
function arm(a,dk){ctx.save();frame('uparm',a[0]);spr('uparm',dk);frame('forearm',a[1]);spr('forearm',dk);frame('hand',a[2]);spr('hand',dk);ctx.restore()}
// lowest sole point of a leg (sprite units, below the hip): keeps the feet on the floor
function sole(a){const rot=(t,x,y)=>[x*Math.cos(t)-y*Math.sin(t),x*Math.sin(t)+y*Math.cos(t)];
  const t1=rad(a[0]),t2=t1+rad(a[1]),t3=t2+rad(a[2]);
  const k=[RIG.shin[1][0]-RIG.thigh[2][0],RIG.shin[1][1]-RIG.thigh[2][1]],an=[RIG.shoe[1][0]-RIG.shin[2][0],RIG.shoe[1][1]-RIG.shin[2][1]];
  const pv=RIG.shoe[2],w=I.shoe.width,h=I.shoe.height;let m=-1e9;
  for(const sx of [6,w-6])m=Math.max(m,rot(t1,...k)[1]+rot(t2,...an)[1]+rot(t3,sx-pv[0],h-pv[1])[1]);return m}
const HS=sole([0,0,0]);
let cur=MAPS.room,trans=null,snap=false,x=800,facing=1,ph=0,amp=0,cr=0,air=0,jh=0,jv=0,grounded=true,sq=0,land=0,prep=0,pending=false,t=0,camx=0,last=performance.now();
// Player state (0..1). Other game code can change window.player.energy / window.player.fear.
// Test it from the URL: ?energy=.3&fear=.8  (tired = slower, slouched, shorter steps; scared = hurried, tense, trembling)
const QS=new URLSearchParams(location.search),P=window.player={energy:clamp(+(QS.get('energy')??1),0,1),fear:clamp(+(QS.get('fear')??0),0,1)};
let ant=0,tir=0,fer=0,gv=0,jg=0,spf=0,xh=0,bd=0,bp=0; // xh = exhaustion pose (0..1), bd = how hard he is breathing (0..1), bp = breathing phase // gait: gv 0 walk, 1 jog, 2 sprint (jg and spf are the jog and sprint parts)
// angles in degrees, forward = clockwise in the sprite frame. Torso lean is applied as -lean (forward lean is positive here).
function legPose(p){const A=amp*(1-.5*sq)*(1-.25*tir),th0=(22+12*jg+16*spf)*Math.sin(p)*A,kn0=-((30+35*jg+45*spf)*Math.max(0,Math.cos(p))+4+6*jg+8*spf)*A,
  toe=-16*A*clamp((-Math.sin(p)-.3)/.7,0,1),th=th0+62*sq+18*xh,kn=kn0-105*sq-30*xh;return[th,kn,.3*th0+toe-(th+kn)]}
function armPose(s){const w=amp*(1-.4*tir)*(1-.3*fer);
  const a=[-(18+22*jg+16*spf)*s*w+spf*w*5*Math.sin(t*37+s*3)+2*(1-amp)+30*sq+5*tir,(10+16*Math.max(0,-s)+55*jg+35*spf)*w+5*(1-w)+8*sq+10*fer+spf*w*6*Math.sin(t*41+s*2),5];
  if(xh<.01)return a;const tS=32+12*amp-9*s*amp+2*Math.sin(bp),tE=8+10*amp;return[a[0]+(tS-a[0])*xh,a[1]+(tE-a[1])*xh,5]}
function airLeg(u,n){const d=1-u,th=n?3+9*d:-3+6*d,kn=n?-3-6*d:-2-3*d;return[th,kn,-(38*u+18*d)-(th+kn)]} // straight legs, toes pointed
function enter(g){cur=MAPS[g[0]];S=cur.S;GROUND=cur.gy;MINX=cur.min;MAXX=cur.max;RHC=cur.cy;x=g[1];facing=g[2];jh=0;jv=0;grounded=true;pending=false;snap=true}
function loop(now){
  const dt=Math.min(.05,(now-last)/1000);last=now;t+=dt;tir=1-P.energy;fer=P.fear;const r=S/BASE;
  const dir=trans?0:((hold.r||keys.ArrowRight||keys.KeyD)?1:0)-((hold.l||keys.ArrowLeft||keys.KeyA)?1:0);
  const crouchOn=hold.c||keys.ArrowDown||keys.KeyS||keys.KeyC;
  cr+=((crouchOn?1:0)-cr)*Math.min(1,dt*10);
  if(dir!==jogDir)jogDir=0;
  const gT=(!dir||cr>.3||exh)?0:sprintOn?2:(jogDir?1:0);
  gv+=(gT-gv)*Math.min(1,dt*(gT>gv?5:9));jg=Math.min(gv,1);spf=Math.max(0,gv-1);
  const sprinting=gT===2&&spf>.15;
  if(sprinting)stamina=Math.max(0,stamina-dt*.16);
  else stamina=Math.min(1,stamina+dt*(exh?(dir?.05:.11):(dir?(gT===1?.04:.12):(cr>.3?.26:.22))));
  if(sprinting&&stamina<=0){sprintOn=0;exh=1}
  if(exh&&stamina>=.4)exh=0;
  xh+=((exh?1:0)-xh)*Math.min(1,dt*(exh?6:2.5));
  const bdT=Math.max(clamp((1-stamina)*1.2,0,1),exh?.9:0,(sprintOn&&dir)?.55:0,tir*.25);
  bd+=(bdT-bd)*Math.min(1,dt*(bdT>bd?4:1.2));
  bp+=dt*6.2832*(.24+.1*tir+1.45*bd);
  const b=Math.sin(bp)*(1-.55*amp)*(1-.3*sq),bo=(2.2+9*bd)*b;   // breathing: chest rises and falls, faster and deeper when out of breath
  sbi.style.width=(stamina*100)+'%';sbEl.classList.toggle('show',stamina<.995||!!sprintOn);sbEl.classList.toggle('low',!!exh||stamina<.25);bsEl.classList.toggle('on',!!sprintOn);
  if(jumpReq){if(grounded&&!pending&&!trans&&cr<.3){pending=true;prep=PREP}jumpReq=false}
  if(pending){prep-=dt;if(prep<=0){pending=false;jv=JUMPV*r*(1-.3*tir)*(1-.35*xh);grounded=false}}
  ant=pending?1-prep/PREP:0;
  if(!grounded){jh+=jv*dt;jv-=GRAV*r*dt;if(jh<=0){jh=0;jv=0;grounded=true;land=1}}
  land=Math.max(0,land-dt*4.5);
  sq+=(Math.max(cr,ant,land*.85)-sq)*Math.min(1,dt*(ant>0||land>0?20:10));
  air+=((grounded?0:1)-air)*Math.min(1,dt*16);
  if(dir)facing=dir;
  const spd=SPEED*r*(1-.55*cr)*(1-.35*tir)*(1+.15*fer)*(1+.7*jg+1.0*spf)*(1-.45*xh);
  const nx=clamp(x+dir*spd*dt,MINX,MAXX);ph+=Math.abs(nx-x)*6.2832/(CYC*r*(1-.35*cr)*(1-.2*tir)*(1-.1*fer)*(1+.35*jg+.45*spf));x=nx;
  amp+=((dir?1:0)-amp)*Math.min(1,dt*9);
  let nearObj=null;if(!trans&&grounded)for(const o of cur.obj)if(Math.abs(x-o.x)<o.r){nearObj=o;break}
  const nv=nearObj?'1':'0';if(bi.dataset.v!==nv){bi.dataset.v=nv;bi.style.display=nearObj?'flex':'none'}
  if(interactReq){interactReq=false;if(nearObj){if(nearObj.go)trans={a:0,ph:0,go:nearObj.go};else toast('مقفل 🔒')}}
  if(trans){if(trans.ph===0){trans.a+=dt*5;if(trans.a>=1){trans.a=1;trans.ph=1;enter(trans.go)}}else{trans.a-=dt*5;if(trans.a<=0)trans=null}}
  const sP=Math.sin(ph),k=clamp(jv/(JUMPV*r),-1,1),u=(k+1)/2;
  let near=legPose(ph),far=legPose(ph+Math.PI),aN=armPose(sP),aF=armPose(-sP);
  if(ant>0){aN=mix(aN,[-55,6,5],ant);aF=mix(aF,[-45,8,5],ant)}      // arms swing back before the jump
  if(land>0){aN=mix(aN,[35,15,5],land);aF=mix(aF,[28,15,5],land)}   // arms forward to balance the landing
  if(air>.01){near=mix(near,airLeg(u,1),air);far=mix(far,airLeg(u,0),air);
    aN=mix(aN,[60+105*u,6+8*(1-u),5],air);aF=mix(aF,[50+105*u,8+8*(1-u),5],air)} // arms up while rising, coming down while falling
  const lean=3*amp+(6*tir+5*fer)*(1-.5*sq)+(.5+2*tir)*Math.sin(t*(1.6+2.5*tir))*(1-amp)+.6*Math.sin(2*ph)*amp+(7*jg+13*spf)*amp+42*sq+xh*(46-14*amp)*(1-sq)-b*(.7+3.5*bd)+air*(4*(1-u)-3*u);
  const headA=lean*.9-(5*tir+3*fer)+.8*fer*Math.sin(t*23)*(1-amp)+.6*Math.sin(t*1.1)*(1-amp)+spf*amp*3.5*Math.sin(t*33)-jg*2*amp-10*xh+b*(.8+2.5*bd);
  const hh=Math.max(sole(near),sole(far))*(1-air)+HS*air,hipY=GROUND-hh*S-jh-(5*jg+10*spf)*r*Math.abs(Math.sin(ph))*amp*(1-air);
  const z=H/690,vw=W/z;
  const target=vw>=RW?(RW-vw)/2:clamp(x-vw/2,0,RW-vw);if(snap){camx=target;snap=false}else camx+=(target-camx)*Math.min(1,dt*(6+3*spf));
  ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle='#000';ctx.fillRect(0,0,cv.width,cv.height);
  const sh=spf*amp;ctx.setTransform(dpr*z,0,0,dpr*z,-camx*dpr*z+sh*2.5*Math.sin(t*57)*dpr,(H/2-RHC*z)*dpr+sh*2*Math.cos(t*49)*dpr);
  ctx.drawImage(cur.im,0,0);
  ctx.save();ctx.translate(x,hipY);ctx.scale(facing>0?-S:S,S);
  frame('waist',0);
  ctx.save();frame('chest',-lean);ctx.translate(0,-bo);arm(aF,true);ctx.restore();
  leg(far,true);leg(near,false);spr('waist',false);
  ctx.save();frame('chest',-lean);ctx.translate(0,-bo);ctx.save();ctx.scale(1,1+(.012+.035*bd)*b);spr('chest',false);ctx.restore();
  ctx.save();frame('head',headA);spr('head',false);frame('cap',0);spr('cap',false);ctx.restore();
  arm(aN,false);ctx.restore();
  ctx.restore();
  for(const o of cur.obj){o.a=(o.a||0)+((o===nearObj?1:0)-(o.a||0))*Math.min(1,dt*10);   // the hand floats above what he can use
    if(o.a>.02){const h=80*r,w=h*handImg.width/handImg.height;ctx.globalAlpha=o.a;ctx.drawImage(handImg,o.x-w/2,o.hy+6*Math.sin(t*4)-h/2,w,h);ctx.globalAlpha=1}}
  if(trans){ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle='rgba(0,0,0,'+trans.a+')';ctx.fillRect(0,0,cv.width,cv.height)}
  requestAnimationFrame(loop)}
requestAnimationFrame(loop);
})();
