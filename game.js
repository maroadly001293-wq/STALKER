// STALKER - The House (prototype). Pablo is built from separate body parts in assets/ and animated here.
const BUILD='items v2';
// problems are shown on the screen (red box, tap to close) so they can be read without a console
function showErr(t){let d=document.getElementById('err');if(!d){d=document.createElement('div');d.id='err';d.style.cssText='position:fixed;left:8px;right:8px;top:8px;z-index:99;background:rgba(120,0,0,.93);color:#fff;font:15px/1.45 system-ui,sans-serif;padding:12px 14px;border-radius:10px;white-space:pre-wrap;direction:ltr;text-align:left;max-height:80vh;overflow:auto';d.onclick=()=>d.remove();document.body.appendChild(d)}d.textContent+=t+'\n'}
if(!document.getElementById('panel'))showErr('index.html is the OLD version. Upload the new index.html in the main folder of the repository (not inside assets).');
addEventListener('error',e=>showErr('Error: '+e.message));addEventListener('unhandledrejection',e=>showErr('Error: '+((e.reason&&e.reason.message)||e.reason)));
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
// a file that is missing no longer freezes the game: it is replaced by an empty picture and listed on the screen
const missing=[],blank=document.createElement('canvas');blank.width=blank.height=8;
const load=s=>new Promise(r=>{const i=new Image();i.onload=()=>r(i);i.onerror=()=>{missing.push(s);r(blank)};i.src=s});
function darken(i,a=.42){const c=document.createElement('canvas');c.width=i.width;c.height=i.height;const x=c.getContext('2d');x.drawImage(i,0,0);x.globalCompositeOperation='source-atop';x.fillStyle='rgba(0,0,0,'+a+')';x.fillRect(0,0,c.width,c.height);return c}
// input: hold buttons (left, right, crouch) and a one-shot jump
const hold={l:0,r:0,c:0,s:0};let jumpReq=false,interactReq=false,useReq=false;
// double-tap a walk button quickly = light jog (kept while that direction stays held); the shift button = frantic sprint
let jogDir=0;const lastTap={'-1':-1e9,'1':-1e9};
function tapDir(d){const n=performance.now();if(n-lastTap[d]<350)jogDir=d;lastTap[d]=n}
// sprint is a toggle (button or Shift key); it uses stamina. Empty stamina = sprint cancels and Pablo is exhausted until he recovers.
let stamina=1,exh=0,sprintOn=0;const sbEl=document.getElementById('sb'),sbi=sbEl.firstElementChild,bsEl=document.getElementById('bs');
function toggleSprint(){if(exh){toast('Too exhausted 😮‍💨');return}if(sprintOn){sprintOn=0;return}if(stamina>.12)sprintOn=1}
bsEl.addEventListener('pointerdown',e=>{e.preventDefault();toggleSprint()});bsEl.addEventListener('contextmenu',e=>e.preventDefault());
function bind(id,on,off){const b=document.getElementById(id);
  const d=e=>{e.preventDefault();on();b.classList.add('on')},u=e=>{e.preventDefault();if(off)off();b.classList.remove('on')};
  b.addEventListener('pointerdown',d);['pointerup','pointercancel','pointerleave'].forEach(n=>b.addEventListener(n,u));
  b.addEventListener('contextmenu',e=>e.preventDefault())}
bind('bl',()=>{hold.l=1;tapDir(-1)},()=>{hold.l=0});bind('br',()=>{hold.r=1;tapDir(1)},()=>{hold.r=0});
bind('bc',()=>{hold.c=1},()=>{hold.c=0});bind('bj',()=>{jumpReq=true});bind('bi',()=>{interactReq=true});bind('bu',()=>{useReq=true});
addEventListener('pointerdown',()=>{try{document.documentElement.requestFullscreen().then(()=>screen.orientation.lock('landscape')).catch(()=>{})}catch(e){}},{once:true});
const keys={};
addEventListener('keydown',e=>{if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault();
  if(!e.repeat&&(e.code==='Space'||e.code==='ArrowUp'||e.code==='KeyW'))jumpReq=true;if(!e.repeat&&(e.code==='KeyE'||e.code==='Enter'))interactReq=true;if(!e.repeat&&e.code==='KeyF')useReq=true;
  if(!e.repeat){if(e.code==='ArrowRight'||e.code==='KeyD')tapDir(1);if(e.code==='ArrowLeft'||e.code==='KeyA')tapDir(-1)}if(!e.repeat&&(e.code==='ShiftLeft'||e.code==='ShiftRight'))toggleSprint();keys[e.code]=1});
addEventListener('keyup',e=>{keys[e.code]=0});
addEventListener('blur',()=>{for(const k in keys)keys[k]=0;hold.l=hold.r=hold.c=0;jogDir=0;sprintOn=0});
// ---- items. cm = real size of the icon's longest side. tip = angle of the item's main axis in its icon (deg clockwise from up).
// want = angle it points at while carried (negative = forward). pose = hand pose (1 relaxed, 2 fist, 3 grip, 4 open palm, 5 point, 6 pinch).
// dir = a tool with a forward end (mirrored with the body), txt = has writing (never mirrored), long = lies flat when dropped,
// over = rests on top of the open hand, grip = where the hand holds it (0..1 in the icon)
const ITEMS={
 bag:{name:'Bag',cm:42,pose:3,txt:1},
 spoons:{name:'Spoons',cm:17,tip:25,want:-30,pose:3,long:1,dir:1,grip:[.38,.62]},
 knife:{name:'Knife',cm:24,tip:47,want:-35,pose:3,long:1,dir:1,grip:[.26,.74]},
 hammer:{name:'Hammer',cm:26,tip:49,want:-15,pose:3,long:1,dir:1,grip:[.32,.7]},
 wrench:{name:'Wrench',cm:20,tip:46,want:-25,pose:3,long:1,dir:1,grip:[.42,.6]},
 key:{name:'Key',cm:7,tip:-143,want:-60,pose:6,long:1,dir:1,grip:[.72,.25]},
 apple:{name:'Apple',cm:8,pose:4,over:1},
 sandwich:{name:'Sandwich',cm:13,pose:4,over:1},
 flashlight:{name:'Flashlight',cm:18,tip:-124,want:-80,pose:3,long:1,dir:1},
 can:{name:'Tin can',cm:11,pose:3,txt:1},
 matchbox:{name:'Matchbox',cm:6.5,pose:6,txt:1},
 watch:{name:'Watch',cm:13,pose:6,txt:1,grip:[.5,.3]},
 batteries:{name:'Batteries',cm:8,pose:4,over:1},
 tape:{name:'Duct tape',cm:11,pose:3},
 newspaper:{name:'Newspaper',cm:28,pose:3,txt:1},
 pickles:{name:'Pickle jar',cm:17,pose:3,txt:1},
 cassette:{name:'Cassette',cm:11,pose:6,txt:1},
 padlock:{name:'Padlock',cm:8,pose:3},
 mug:{name:'Coffee mug',cm:11,pose:3,grip:[.83,.5]},
 lighter:{name:'Lighter',cm:6,pose:6,txt:1},
 rope:{name:'Rope',cm:24,pose:3},
 notebook:{name:'Notebook',cm:22,pose:3,txt:1},
 radio:{name:'Radio',cm:24,pose:3},
 bottle:{name:'Water bottle',cm:22,pose:3}};
Object.assign(ITEMS.knife,{atk:{t:'stab',d:3,reach:125,imp:1.6}});Object.assign(ITEMS.hammer,{atk:{t:'swing',d:6,reach:135,imp:4}});Object.assign(ITEMS.wrench,{atk:{t:'swing',d:4,reach:130,imp:3}});
for(const [k,v] of Object.entries({apple:.15,sandwich:.3,pickles:.1,bottle:.1}))ITEMS[k].food=v;
const HM={"far_1": {"w": 53, "h": 94, "px": 25.2, "py": 21.6, "cx": -0.1, "cy": 24.5}, "far_2": {"w": 48, "h": 77, "px": 23.9, "py": 19.4, "cx": -0.7, "cy": 20.1}, "far_3": {"w": 50, "h": 82, "px": 24.3, "py": 17.6, "cx": -0.7, "cy": 23.7}, "far_4": {"w": 62, "h": 99, "px": 33.8, "py": 13.1, "cx": -0.5, "cy": 33.2}, "far_5": {"w": 45, "h": 98, "px": 22.1, "py": 13.1, "cx": -0.5, "cy": 26.7}, "far_6": {"w": 48, "h": 99, "px": 20.2, "py": 13.5, "cx": -0.6, "cy": 32.8}, "near_1": {"w": 45, "h": 95, "px": 22.9, "py": 21.2, "cx": -0.5, "cy": 24.9}, "near_2": {"w": 49, "h": 78, "px": 24.8, "py": 17.6, "cx": -0.5, "cy": 22.0}, "near_3": {"w": 49, "h": 83, "px": 23.4, "py": 15.8, "cx": -0.4, "cy": 26.6}, "near_4": {"w": 63, "h": 99, "px": 29.7, "py": 13.1, "cx": -0.6, "cy": 33.7}, "near_5": {"w": 47, "h": 99, "px": 24.3, "py": 14.4, "cx": -0.4, "cy": 27.4}, "near_6": {"w": 48, "h": 97, "px": 21.6, "py": 14.8, "cx": -0.6, "cy": 28.5}};   // hand sprites (sheet cut-outs): wrist pivot px,py and palm centre cx,cy
const IU=3.476*1.4,BAGSIZE=15;   // sprite units per cm (Pablo = 185 cm) x1.4 so things stay readable on screen, bag slots
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),rad=a=>a*Math.PI/180,mix=(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*k);
(async()=>{
const I={},D={};
await Promise.all(Object.keys(IMG).map(async n=>{I[n]=await load(IMG[n]);D[n]=darken(I[n])}));
for(const k in MAPS){MAPS[k].im=await load('assets/'+MAPS[k].img+'.jpg');MAPS[k].key=k}
const HI={},HD={},II={},IW={},IWD={};
await Promise.all([...Object.keys(HM).map(async k=>{HI[k]=await load('assets/hand_'+k+'.png');HD[k]=darken(HI[k])}),
  ...Object.keys(ITEMS).map(async k=>{II[k]=await load('assets/item_'+k+'.png');IW[k]=darken(II[k],.3);IWD[k]=darken(II[k],.52)})]);
if(missing.length)showErr('These files are missing. Upload them inside the assets folder (names must match exactly):\n'+[...new Set(missing)].join('\n'));
toast('STALKER build: '+BUILD);
const handImg=await load('assets/ui-hand.png'),DUM=await load('assets/dummy.png');
let fl=0,lt=0,dumA=0,dumW=0,hits=0,HP=null,FR=0;const DX=1450;
// move into a part's frame (origin at its pivot), coming from its parent's frame
function frame(n,a){const [p,at]=RIG[n],pp=p?RIG[p][2]:[0,0];ctx.translate(at[0]-pp[0],at[1]-pp[1]);ctx.rotate(rad(a))}
function spr(n,dk){const pv=RIG[n][2];ctx.drawImage(dk?D[n]:I[n],-pv[0],-pv[1])}
function leg(a,dk){ctx.save();frame('thigh',a[0]);spr('thigh',dk);frame('shin',a[1]);
  ctx.save();frame('shoe',a[2]);spr('shoe',dk);ctx.restore();spr('shin',dk);ctx.restore()}
// the near arm shows the back of the hand, the far arm shows the palm. pose = hand pose 1..6, hid = item held in that hand
let curLean=0,lastHipY=0;
function arm(a,dk,pose,hid){ctx.save();frame('uparm',a[0]);spr('uparm',dk);frame('forearm',a[1]);spr('forearm',dk);frame('hand',a[2]);
  drawHand(dk?'far':'near',pose,dk,hid,-curLean+a[0]+a[1]+a[2]);ctx.restore()}
const HF={};let dtg=.016;
function drawHand(set,pose,dk,hid,acc){const k=set+'_'+pose,m=HM[k],f=HF[set]||(HF[set]={k,p:k,t:0});if(f.k!==k){f.p=f.k;f.k=k;f.t=1}f.t=Math.max(0,f.t-dtg*8);
  if(hid&&!ITEMS[hid].over)drawHeld(hid,m,dk,acc);
  ctx.drawImage(dk?HD[k]:HI[k],-m.px,-m.py);if(f.t>0&&f.p!==k&&HM[f.p]){const q=HM[f.p];ctx.globalAlpha=f.t;ctx.drawImage(dk?HD[f.p]:HI[f.p],-q.px,-q.py);ctx.globalAlpha=1}
  if(hid&&ITEMS[hid].over)drawHeld(hid,m,dk,acc)}
// an item in the hand keeps its own direction in the world while the arm moves, and is mirrored with the body (writing is never mirrored)
function drawHeld(id,m,dk,acc){const d=ITEMS[id],im=(dk?IWD:IW)[id],u=d.cm*IU/Math.max(im.width,im.height),dw=im.width*u,dh=im.height*u,
  g=d.grip||[.5,.5],sx=d.dir?-1:(facing>0?-1:1),tipE=sx<0?-(d.tip||0):(d.tip||0),rot=(d.want||0)-tipE-acc;
  ctx.save();ctx.translate(m.cx,m.cy+(d.over?-6:0));{const M=ctx.getTransform();HP={x:M.e,y:M.f,id,fr:FR}}ctx.rotate(rad(rot));ctx.scale(sx,1);ctx.drawImage(im,-g[0]*dw,-g[1]*dh,dw,dh);ctx.restore()}
// lowest sole point of a leg (sprite units, below the hip): keeps the feet on the floor
function sole(a){const rot=(t,x,y)=>[x*Math.cos(t)-y*Math.sin(t),x*Math.sin(t)+y*Math.cos(t)];
  const t1=rad(a[0]),t2=t1+rad(a[1]),t3=t2+rad(a[2]);
  const k=[RIG.shin[1][0]-RIG.thigh[2][0],RIG.shin[1][1]-RIG.thigh[2][1]],an=[RIG.shoe[1][0]-RIG.shin[2][0],RIG.shoe[1][1]-RIG.shin[2][1]];
  const pv=RIG.shoe[2],w=I.shoe.width,h=I.shoe.height;let m=-1e9;
  for(const sx of [6,w-6])m=Math.max(m,rot(t1,...k)[1]+rot(t2,...an)[1]+rot(t3,sx-pv[0],h-pv[1])[1]);return m}
const HS=sole([0,0,0]);
// ======== things in the house, hands and the bag ========
const WORLD={};for(const k in MAPS)WORLD[k]={items:[],boxes:[]};
const $=id=>document.getElementById(id);
const HOME={},HT={};function put(map,id,x,base,o){HOME[id]={map,x,base,o:o||{}};WORLD[map].items.push(Object.assign({id,x,base,rot:restRot(id),air:false,vx:0,vy:0,vr:0},o||{}))}
function restRot(id){const d=ITEMS[id];if(!d.long)return 0;const t=d.tip||0,n=a=>((a+540)%360)-180,a=n(90-t),b=n(-90-t);return Math.abs(a)<Math.abs(b)?a:b}
// where everything is (x = along the map, base = the surface it stands on, cy = centre of a hanging thing)
put('room','notebook',945,580);
WORLD.room.boxes.push({name:'Desk drawer',x:810,r:70,hy:515,items:['cassette','watch']},{name:'Under the pillow',x:1105,r:70,hy:545,items:['key']},{name:'Box on the shelf',x:592,r:55,hy:300,items:['radio']});
WORLD.f1.boxes.push({name:'Sideboard drawers',x:488,r:85,hy:515,items:['flashlight','newspaper']},{name:'Coat pocket',x:1395,r:65,hy:330,items:['lighter']});
put('kitchen','mug',873,567);put('kitchen','pickles',931,568);
WORLD.kitchen.boxes.push({name:'Fridge',x:345,r:75,hy:330,items:['apple','sandwich','bottle']},{name:'Kitchen drawer',x:640,r:70,hy:515,items:['knife','spoons']},{name:'Lower cabinet',x:1190,r:75,hy:520,items:['can','matchbox']});
put('basement','hammer',917,0,{hang:1,cy:438,rot:-49});put('basement','wrench',842,0,{hang:1,cy:440,rot:-46});put('basement','rope',1072,0,{hang:1,cy:428});put('basement','bag',386,0,{hang:1,cy:430});
WORLD.basement.boxes.push({name:'Workbench drawers',x:1060,r:75,hy:515,items:['tape','batteries','padlock']});
let hand=null,hasBag=false,uiMode=null,openBox=null,act=null;const bagItems=Array(BAGSIZE).fill(null);
const panel=$('panel'),pgrid=$('pgrid'),bagBtn=$('bag'),acts=$('acts');
function dims(it){const d=ITEMS[it.id],im=II[it.id],u=d.cm*IU*S/Math.max(im.width,im.height),dw=im.width*u,dh=im.height*u,c=Math.abs(Math.cos(rad(it.rot))),s=Math.abs(Math.sin(rad(it.rot)));return{dw,dh,ex:(dw*c+dh*s)/2,ey:(dw*s+dh*c)/2}}
function settle(it){it.air=false;it.rot=restRot(it.id);it.vx=it.vy=it.vr=0;it.base=cur.gy+5;it.cy=it.base-dims(it).ey}
function syncUI(){const n=bagItems.filter(Boolean).length;$('held').textContent=hand?ITEMS[hand].name:'';acts.style.display=hand?'flex':'none';$('aStash').disabled=!hasBag;
  bagBtn.style.display=hasBag?'block':'none';bagBtn.textContent='BAG '+n+'/'+BAGSIZE}
function slotEl(id,fn){const d=document.createElement('div');d.className='slot'+(id?' full':'');if(id)d.innerHTML='<img src="assets/item_'+id+'.png" alt=""><span>'+ITEMS[id].name+'</span>';d.onclick=fn;return d}
function renderPanel(){pgrid.innerHTML='';$('psub').textContent=hand?'In your hand: '+ITEMS[hand].name:'Your hand is empty';
  if(uiMode==='box'){$('pttl').textContent=openBox.name;if(!openBox.items.length)pgrid.innerHTML='<div class="empty">Empty</div>';
    openBox.items.forEach((id,i)=>pgrid.appendChild(slotEl(id,()=>{if(hand){toast('Your hand is full');return}hand=id;openBox.items.splice(i,1);renderPanel();syncUI()})));if(hand){const s=slotEl(hand,()=>{openBox.items.push(hand);hand=null;renderPanel();syncUI()});s.lastChild.textContent='Put back: '+ITEMS[hand].name;pgrid.insertBefore(s,pgrid.firstChild)}}
  else if(uiMode==='bag'){$('pttl').textContent='Bag  '+bagItems.filter(Boolean).length+'/'+BAGSIZE;
    bagItems.forEach((id,i)=>pgrid.appendChild(slotEl(id,()=>{if(id){if(hand){bagItems[i]=hand;hand=id}else{hand=id;bagItems[i]=null}}else if(hand){bagItems[i]=hand;hand=null}renderPanel();syncUI()})))}}
function openPanel(m,box){uiMode=m;openBox=box||null;panel.style.display='flex';renderPanel()}
function closePanel(){uiMode=null;openBox=null;panel.style.display='none'}
function toggleBag(){if(!hasBag){toast("You don't have a bag yet");return}if(uiMode==='bag')closePanel();else if(!uiMode)openPanel('bag')}
function doDrop(){if(!hand||act||uiMode)return;startAct('drop',()=>spawnHeld(false))}
function doThrow(){if(!hand||act||uiMode)return;startAct('throw',()=>spawnHeld(true))}
function doStash(){if(!hand||act||uiMode)return;if(!hasBag){toast('You need a bag first');return}if(bagItems.indexOf(null)<0){toast('The bag is full');return}
  startAct('stash',()=>{const j=bagItems.indexOf(null);if(hand&&j>=0){bagItems[j]=hand;hand=null;syncUI()}})}
function spawnHeld(thr){const r=S/BASE,id=hand;hand=null;syncUI();
  WORLD[cur.key].items.push({id,x:clamp(x+facing*30*r,MINX,MAXX),cy:lastHipY-(thr?110:45)*S,rot:0,air:true,vx:facing*(thr?1050:70)*r,vy:thr?-430*r:0,vr:facing*(thr?9:1.5),base:0})}
function startAct(type,fn){if(act)return false;act={type,t:0,dur:{reach:.5,drop:.4,throw:.62,stash:.5,stab:.4,swing:.6,punch:.34,eat:1.1}[type],done:false,fn};return true}
function useTarget(o){if(o.kind==='home'){startAct('reach',()=>{const h=HOME[hand];if(!h)return;put(h.map,hand,h.x,h.base,h.o);hand=null;syncUI()});return}
  if(o.kind==='door'){if(o.go)trans={a:0,ph:0,go:o.go};else toast('Locked 🔒');return}
  if(o.kind==='box'){startAct('reach',()=>openPanel('box',o));return}
  if(o.id!=='bag'&&hand){toast('Your hand is full');return}
  startAct('reach',()=>{const L=WORLD[cur.key].items,i=L.indexOf(o);if(i<0)return;
    if(o.id==='bag'){hasBag=true;toast('You took the bag. Inventory unlocked.')}else{if(hand)return;hand=o.id}
    L.splice(i,1);syncUI()})}
function updateItems(dt){const r=S/BASE,FL=cur.gy+5;
  for(const it of WORLD[cur.key].items){if(!it.air)continue;
    it.vy+=2000*r*dt;it.x+=it.vx*dt;it.cy+=it.vy*dt;it.rot+=it.vr*dt*57.3;
    if(it.x<MINX){it.x=MINX;it.vx=Math.abs(it.vx)*.4}if(it.x>MAXX){it.x=MAXX;it.vx=-Math.abs(it.vx)*.4}
    const ey=dims(it).ey;
    if(it.cy+ey>=FL){it.cy=FL-ey;
      if(Math.abs(it.vy)>180*r){it.vy*=-.3;it.vx*=.72;it.vr*=.5}
      else{it.vy=0;it.vx*=Math.pow(.015,dt);it.vr*=Math.pow(.01,dt);if(Math.abs(it.vx)<12)settle(it)}}}}
// right arm while he does something with his hand: [shoulder, elbow, wrist] and how strongly it overrides the walking swing
const CARRY=[30,78,8];
function actArm(p,type){const e=v=>Math.sin(Math.PI*clamp(v,0,1));
  if(type==='reach')return{a:[80,8,0],w:Math.pow(e(p),.7),hp:6};
  if(type==='drop')return{a:[26,30,0],w:e(p),hp:0};
  if(type==='stash')return{a:[-35,100,0],w:e(p),hp:0};
  if(type==='eat')return{a:[42,128,10],w:e(p),hp:0};const SW=[[0,CARRY],[.35,[-80,40,-10]],[.56,[110,6,0]],[1,[40,40,0]]],ST=[[0,CARRY],[.4,[20,110,0]],[.6,[88,4,0]],[1,[40,40,0]]],K=type==='swing'||type==='throw'?SW:ST;let i=0;while(i<K.length-2&&p>K[i+1][0])i++;
  const k=clamp((p-K[i][0])/(K[i+1][0]-K[i][0]),0,1);return{a:mix(K[i][1],K[i+1][1],k),w:Math.min(1,p/.12)*(1-clamp((p-.8)/.2,0,1)),hp:type==='throw'?(p>.56?4:0):type==='punch'?2:3}}
// buttons and keys for the bag
bagBtn.onclick=toggleBag;$('aStash').onclick=doStash;$('aDrop').onclick=doDrop;$('aThrow').onclick=doThrow;$('pclose').onclick=closePanel;panel.onclick=e=>{if(e.target===panel)closePanel()};
addEventListener('keydown',e=>{if(e.repeat)return;if(e.code==='KeyI'||e.code==='Tab'){e.preventDefault();toggleBag()}if(e.code==='KeyG')doDrop();if(e.code==='KeyT')doThrow();if(e.code==='KeyV')doStash();if(e.code==='Escape')closePanel()});
function hitDummy(a){if(cur.key!=='basement')return;const dd=(DX-x)*facing;if(dd<-40||dd>a.reach+50){toast('Missed');return}dumW+=facing*a.imp*.35;hits++;toast('Hit! -'+a.d+'  ('+hits+' hits)')}
function doUse(){if(act||uiMode||trans)return;const d=hand&&ITEMS[hand];
 if(!d){startAct('punch',()=>hitDummy({d:1,reach:100,imp:1}));return}
 if(d.atk){startAct(d.atk.t,()=>hitDummy(d.atk));return}
 if(d.food){startAct('eat',()=>{P.energy=Math.min(1,P.energy+d.food);stamina=1;toast('Used: '+d.name+'  (energy up)');hand=null;syncUI()});return}
 if(hand==='flashlight'){fl=!fl;toast(fl?'Flashlight on':'Flashlight off');return}
 if(hand==='lighter'){lt=!lt;toast(lt?'Lighter on':'Lighter off');return}
 toast('Nothing to do with this yet')}
syncUI();
let cur=MAPS.room,trans=null,snap=false,x=800,facing=1,ph=0,amp=0,cr=0,air=0,jh=0,jv=0,grounded=true,sq=0,land=0,prep=0,pending=false,t=0,camx=0,last=performance.now();
// Player state (0..1). Other game code can change window.player.energy / window.player.fear.
// Test it from the URL: ?energy=.3&fear=.8  (tired = slower, slouched, shorter steps; scared = hurried, tense, trembling)
const QS=new URLSearchParams(location.search),P=window.player={energy:clamp(+(QS.get('energy')??1),0,1),fear:clamp(+(QS.get('fear')??0),0,1)};
let ch=0,ant=0,tir=0,fer=0,gv=0,jg=0,spf=0,xh=0,bd=0,bp=0; // xh = exhaustion pose (0..1), bd = how hard he is breathing (0..1), bp = breathing phase // gait: gv 0 walk, 1 jog, 2 sprint (jg and spf are the jog and sprint parts)
// angles in degrees, forward = clockwise in the sprite frame. Torso lean is applied as -lean (forward lean is positive here).
function legPose(p){const A=amp*(1-.5*sq)*(1-.25*tir),th0=(22+12*jg+16*spf)*Math.sin(p)*A,kn0=-((30+35*jg+45*spf)*Math.max(0,Math.cos(p))+4+6*jg+8*spf)*A,
  toe=-16*A*clamp((-Math.sin(p)-.3)/.7,0,1),th=th0+62*sq+18*xh,kn=kn0-105*sq-30*xh;return[th,kn,.3*th0+toe-(th+kn)]}
function armPose(s){const w=amp*(1-.4*tir)*(1-.3*fer);
  const a=[-(18+22*jg+16*spf)*s*w+spf*w*5*Math.sin(t*37+s*3)+2*(1-amp)+30*sq+5*tir,(10+16*Math.max(0,-s)+55*jg+35*spf)*w+5*(1-w)+8*sq+10*fer+spf*w*6*Math.sin(t*41+s*2),5];
  if(xh<.01)return a;const tS=32+12*amp-9*s*amp+2*Math.sin(bp),tE=8+10*amp;return[a[0]+(tS-a[0])*xh,a[1]+(tE-a[1])*xh,5]}
function airLeg(u,n){const d=1-u,th=n?3+9*d:-3+6*d,kn=n?-3-6*d:-2-3*d;return[th,kn,-(38*u+18*d)-(th+kn)]} // straight legs, toes pointed
function enter(g){cur=MAPS[g[0]];S=cur.S;GROUND=cur.gy;MINX=cur.min;MAXX=cur.max;RHC=cur.cy;x=g[1];facing=g[2];jh=0;jv=0;grounded=true;pending=false;snap=true;for(const it of WORLD[cur.key].items)if(it.air)settle(it)}
function loop(now){
  const dt=Math.min(.05,(now-last)/1000);last=now;t+=dt;dtg=dt;FR++;if(hand!=='flashlight')fl=0;if(hand!=='lighter')lt=0;dumW+=(-14*dumA-1.2*dumW)*dt;dumA+=dumW*dt;tir=1-P.energy;fer=P.fear;const r=S/BASE;
  const dir=(trans||uiMode)?0:((hold.r||keys.ArrowRight||keys.KeyD)?1:0)-((hold.l||keys.ArrowLeft||keys.KeyA)?1:0);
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
  if(uiMode)jumpReq=false;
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
  const WL=WORLD[cur.key],T=[];
  for(const o of cur.obj){o.kind='door';T.push(o)}
  for(const o of WL.boxes){o.kind='box';T.push(o)}
  if(hand&&HOME[hand]&&HOME[hand].map===cur.key){const h=HOME[hand];T.push(HT[hand]||(HT[hand]={kind:'home',x:h.x,r:75,hy:h.o.hang?h.o.cy-110:h.base-130,name:'Put back '+ITEMS[hand].name}))}
  for(const it of WL.items){const dm=dims(it);if(!it.hang&&!it.air)it.cy=it.base-dm.ey;if(it.air)continue;it.kind='item';it.r=Math.max(55*r,dm.ex+35);it.hy=it.cy-dm.ey-46;it.name=ITEMS[it.id].name;T.push(it)}
  let nearObj=null,nd=1;if(!trans&&grounded&&!uiMode)for(const o of T){const d=Math.abs(x-o.x)/o.r;if(d<nd){nd=d;nearObj=o}}
  const nv=nearObj?'1':'0';if(bi.dataset.v!==nv){bi.dataset.v=nv;bi.style.display=nearObj?'flex':'none'}
  if(interactReq){interactReq=false;if(nearObj&&!act&&!uiMode)useTarget(nearObj)}if(useReq){useReq=false;doUse()}
  updateItems(dt);
  let actP=0;if(act){act.t+=dt;actP=act.t/act.dur;const tr={reach:.5,drop:.3,throw:.56,stash:.45,stab:.55,swing:.56,punch:.55,eat:.5}[act.type];if(!act.done&&actP>=tr){act.done=true;act.fn()}if(actP>=1)act=null}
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
  // the item is always in his RIGHT hand: facing right the right arm is the near one, facing left it is the far one (behind the body)
  curLean=lean;lastHipY=hipY;
  ch+=((hand?1:0)-ch)*Math.min(1,dt*8);
  const rn=facing>0;let aR=rn?aN:aF;
  aR=mix(aR,CARRY,ch*.9);let pr=hand?ITEMS[hand].pose:(spf>.4?2:1);
  if(act){const q=actArm(clamp(actP,0,1),act.type);aR=mix(aR,q.a,q.w);if(q.hp&&(act.type==='reach'?!hand:true))pr=q.hp;else if(!hand&&q.hp===0&&act.type!=='reach')pr=1}
  if(rn)aN=aR;else aF=aR;
  const pl=spf>.4?2:1,pN=rn?pr:pl,pF=rn?pl:pr,hN=rn?hand:null,hF=rn?null:hand;
  const z=H/690,vw=W/z;
  const target=vw>=RW?(RW-vw)/2:clamp(x-vw/2,0,RW-vw);if(snap){camx=target;snap=false}else camx+=(target-camx)*Math.min(1,dt*(6+3*spf));
  ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle='#000';ctx.fillRect(0,0,cv.width,cv.height);
  const sh=spf*amp;ctx.setTransform(dpr*z,0,0,dpr*z,-camx*dpr*z+sh*2.5*Math.sin(t*57)*dpr,(H/2-RHC*z)*dpr+sh*2*Math.cos(t*49)*dpr);
  ctx.drawImage(cur.im,0,0);if(cur.key==='basement'){const h=175*3.476*S,w=h*DUM.width/DUM.height,tp=GROUND-12-h;ctx.save();ctx.translate(DX,40);ctx.rotate(dumA);ctx.fillStyle='#1a1a1a';ctx.fillRect(-2,0,4,tp-40);ctx.drawImage(DUM,-w/2,tp-40,w,h);ctx.restore()}
  for(const it of WL.items){const d=ITEMS[it.id],im=IW[it.id],u=d.cm*IU*S/Math.max(im.width,im.height),dw=im.width*u,dh=im.height*u;
    if(!it.hang&&!it.air){ctx.fillStyle='rgba(0,0,0,.35)';ctx.beginPath();ctx.ellipse(it.x,it.base,dims(it).ex*.9,3,0,0,6.2832);ctx.fill()}
    ctx.save();ctx.translate(it.x,it.cy);ctx.rotate(rad(it.rot));ctx.drawImage(im,-dw/2,-dh/2,dw,dh);ctx.restore()}
  ctx.save();ctx.translate(x,hipY);ctx.scale(facing>0?-S:S,S);
  frame('waist',0);
  ctx.save();frame('chest',-lean);ctx.translate(0,-bo);arm(aF,true,pF,hF);ctx.restore();
  leg(far,true);leg(near,false);spr('waist',false);
  ctx.save();frame('chest',-lean);ctx.translate(0,-bo);ctx.save();ctx.scale(1,1+(.012+.035*bd)*b);spr('chest',false);ctx.restore();
  ctx.save();frame('head',headA);spr('head',false);frame('cap',0);spr('cap',false);ctx.restore();
  arm(aN,false,pN,hN);ctx.restore();
  ctx.restore();
  if(HP&&HP.fr===FR){ctx.save();const k=z*dpr,fx=Math.sin(t*31)*.04+Math.sin(t*13)*.03;ctx.setTransform(1,0,0,1,0,0);ctx.globalCompositeOperation='lighter';
    if(HP.id==='flashlight'&&fl){const dx=facing>0?1:-1,L=620*k,g=ctx.createLinearGradient(HP.x,0,HP.x+dx*L,0);g.addColorStop(0,'rgba(255,245,200,.55)');g.addColorStop(1,'rgba(255,245,200,0)');ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(HP.x,HP.y);ctx.lineTo(HP.x+dx*L,HP.y-L*.3);ctx.lineTo(HP.x+dx*L,HP.y+L*.36);ctx.fill()}
    if(HP.id==='lighter'&&lt){const R=(150+fx*300)*k,g=ctx.createRadialGradient(HP.x,HP.y,0,HP.x,HP.y,R);g.addColorStop(0,'rgba(255,190,90,.6)');g.addColorStop(1,'rgba(255,120,30,0)');ctx.fillStyle=g;ctx.fillRect(HP.x-R,HP.y-R,2*R,2*R)}
    ctx.restore()}
  for(const o of T){o.a=(o.a||0)+((o===nearObj?1:0)-(o.a||0))*Math.min(1,dt*10);   // the hand floats above what he can use
    if(o.a>.02){const h=80*r,w=h*handImg.width/handImg.height;ctx.globalAlpha=o.a;ctx.drawImage(handImg,o.x-w/2,o.hy+6*Math.sin(t*4)-h/2,w,h);
      if(o.name){ctx.font='600 17px system-ui,sans-serif';ctx.textAlign='center';ctx.lineWidth=4;ctx.strokeStyle='rgba(0,0,0,.8)';ctx.fillStyle='#e6e6e6';const ty=o.hy+h/2+20;ctx.strokeText(o.name,o.x,ty);ctx.fillText(o.name,o.x,ty)}
      ctx.globalAlpha=1}}
  if(trans){ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle='rgba(0,0,0,'+trans.a+')';ctx.fillRect(0,0,cv.width,cv.height)}
  requestAnimationFrame(loop)}
requestAnimationFrame(loop);
})();
