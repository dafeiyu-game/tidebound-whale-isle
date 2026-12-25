"use strict";
/* ============ Tidebound — The Whale Isle ============ */
const cv=document.getElementById('game'),ctx=cv.getContext('2d');
const mm=document.getElementById('minimap'),mmx=mm.getContext('2d');
let W=0,H=0,DPR=1;
function resize(){DPR=Math.min(window.devicePixelRatio||1,2);W=window.innerWidth;H=window.innerHeight;cv.width=W*DPR;cv.height=H*DPR;cv.style.width=W+'px';cv.style.height=H+'px';}
window.addEventListener('resize',resize);resize();
if('ontouchstart' in window)document.body.classList.add('touch');

/* seeded random for a stable hand-made-feeling world */
let seed=20261225;
function rnd(){seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;}
const clamp=(v,a,b)=>v<a?a:v>b?b:v, lerp=(a,b,t)=>a+(b-a)*t;
const dist=(x1,y1,x2,y2)=>Math.hypot(x2-x1,y2-y1);

/* ---------- world layout ---------- */
const WORLD={w:3400,h:2500};
const ZONES=[
 {id:'village',name:'Harbor Village',x:760,y:1560,r:520,ground:'#8fd07a',sand:'#f2ddab'},
 {id:'coral', name:'Coral Shallows',x:620,y:640, r:500,ground:'#a8dd9a',sand:'#f7e7bd'},
 {id:'pine',  name:'Pine Highlands',x:1760,y:560,r:560,ground:'#6fb56b',sand:'#e8d9ae'},
 {id:'ruins', name:'Sunken Ruins',  x:2620,y:900,r:540,ground:'#7fae8e',sand:'#d9cfa8'},
 {id:'heart', name:"The Whale's Heart",x:2380,y:1900,r:520,ground:'#94c98b',sand:'#f2ddab'},
];
const ISLE={x:1700,y:1250,rx:1580,ry:1120};
function onLand(x,y){const dx=(x-ISLE.x)/ISLE.rx,dy=(y-ISLE.y)/ISLE.ry;return dx*dx+dy*dy<1;}
function zoneAt(x,y){let best=null,bd=1e9;for(const z of ZONES){const d=dist(x,y,z.x,z.y)-z.r;if(d<bd){bd=d;best=z;}}return bd<160?best:null;}

/* scenery */
const trees=[],rocks=[],flowers=[],houses=[],lamps=[];
for(let i=0;i<340;i++){const x=200+rnd()*3000,y=180+rnd()*2140;if(!onLand(x,y))continue;
  const z=zoneAt(x,y);if(z&&z.id==='village'&&dist(x,y,760,1560)<330)continue;
  trees.push({x,y,s:.75+rnd()*.7,hue:rnd()});}
for(let i=0;i<120;i++){const x=200+rnd()*3000,y=180+rnd()*2140;if(onLand(x,y))rocks.push({x,y,r:14+rnd()*26});}
for(let i=0;i<420;i++){const x=200+rnd()*3000,y=180+rnd()*2140;if(onLand(x,y))flowers.push({x,y,c:['#ff9ecb','#fff3a6','#c3b2ff','#ffffff'][i%4],p:rnd()*6.28});}
[[600,1460],[900,1440],[560,1680],[950,1700],[760,1330]].forEach(([x,y],i)=>houses.push({x,y,w:118,h:92,roof:['#e0655a','#e88f4a','#d95f7e','#5a9ee0','#e0655a'][i]}));
for(let i=0;i<26;i++){const a=i/26*6.283;lamps.push({x:760+Math.cos(a)*400,y:1560+Math.sin(a)*330});}
const lighthouse={x:430,y:1900};
const heartCrystal={x:2380,y:1900};
const gate={x:1960,y:1760,r:120}; /* barrier to heart zone until key */

/* ---------- entities ---------- */
const player={x:760,y:1720,vx:0,vy:0,r:20,dir:1,face:-Math.PI/2,hp:100,maxhp:100,lvl:1,xp:0,speed:235,dmg:14,atkCd:0,hurtCd:0,walk:0,pearls:0,gear:[]};
const npcs=[
 {id:'mara', name:'Elder Mara', x:760,y:1500,c:'#8a5fd6',hat:'#5b3ea8'},
 {id:'finn', name:'Finn the Fisher',x:470,y:1760,c:'#3f8fd2',hat:'#e8b13c'},
 {id:'wren', name:'Wren the Ranger',x:1760,y:640,c:'#3fae6a',hat:'#2c7a4b'},
 {id:'sable',name:'Sable the Diver', x:2620,y:1080,c:'#d65f8e',hat:'#8e2c55'},
 {id:'pip',  name:'Pip',             x:880,y:1620,c:'#e88f4a',hat:'#c25e2a'},
];
let shells=[],pearlsArr=[],fragments=[],enemies=[],particles=[],floaters=[];
function scatter(arr,n,cx,cy,rad,kind){for(let i=0;i<n;i++){let x,y,tries=0;do{const a=rnd()*6.283,d=Math.sqrt(rnd())*rad;x=cx+Math.cos(a)*d;y=cy+Math.sin(a)*d*.8;tries++;}while(!onLand(x,y)&&tries<40);arr.push({x,y,kind,taken:false,p:rnd()*6.28});}}
scatter(shells,8,620,760,380,'shell');
scatter(pearlsArr,26,1700,1250,1350,'pearl');
[[2450,760],[2780,980],[2580,1120]].forEach(([x,y])=>fragments.push({x,y,kind:'fragment',taken:false,p:rnd()*6.28}));
function spawnEnemy(x,y,kind){const base=kind==='guardian'?{hp:220,r:46,dmg:18,speed:78,xp:80}:{hp:42,r:24,dmg:9,speed:96,xp:16};
  enemies.push({x,y,hx:x,hy:y,kind,hp:base.hp,maxhp:base.hp,r:base.r,dmg:base.dmg,speed:base.speed,xp:base.xp,vx:0,vy:0,hurt:0,atkCd:0,wob:rnd()*6.28,dead:false});}
for(let i=0;i<7;i++)spawnEnemy(1500+rnd()*560,380+rnd()*420,'slime');
for(let i=0;i<5;i++)spawnEnemy(2380+rnd()*520,700+rnd()*420,'crab');
for(let i=0;i<4;i++)spawnEnemy(420+rnd()*460,420+rnd()*420,'slime');
spawnEnemy(2380,1720,'guardian');

/* ---------- quest chain ---------- */
const QUESTS=[
 {title:'Chapter 1 · A Drifting Isle',text:'Talk to Elder Mara in Harbor Village',target:()=>npcs[0]},
 {title:'Chapter 1 · A Drifting Isle',text:'Gather tide-shells in the Coral Shallows',prog:()=>Math.min(count.shells,5)+' / 5 shells',target:()=>nearest(shells)||npcs[0]},
 {title:'Chapter 2 · Slimes in the Pines',text:'Return the shells to Elder Mara',target:()=>npcs[0]},
 {title:'Chapter 2 · Slimes in the Pines',text:'Defeat slimes troubling the Pine Highlands',prog:()=>Math.min(count.slimes,4)+' / 4 slimes',target:()=>nearestEnemy('slime',1760,560)||npcs[2]},
 {title:'Chapter 3 · Starlight Below',text:'Report to Wren the Ranger',target:()=>npcs[2]},
 {title:'Chapter 3 · Starlight Below',text:'Recover star fragments in the Sunken Ruins',prog:()=>Math.min(count.fragments,3)+' / 3 fragments',target:()=>nearest(fragments)||npcs[3]},
 {title:'Chapter 4 · The Fisher’s Price',text:'Bring the fragments to Sable the Diver',target:()=>npcs[3]},
 {title:'Chapter 4 · The Fisher’s Price',text:'Collect pearls for Finn (anywhere on the isle)',prog:()=>Math.min(player.pearls,8)+' / 8 pearls',target:()=>nearest(pearlsArr)||npcs[1]},
 {title:'Chapter 5 · Wake the Whale',text:'Give the pearls to Finn the Fisher',target:()=>npcs[1]},
 {title:'Chapter 5 · Wake the Whale',text:'Enter The Whale’s Heart and defeat the Guardian',target:()=>enemies.find(e=>e.kind==='guardian'&&!e.dead)||heartCrystal},
 {title:'Chapter 5 · Wake the Whale',text:'Touch the Heart Crystal',target:()=>heartCrystal},
 {title:'Free Roam',text:'The Whale Isle sails on. Explore freely!',target:()=>null},
];
let qi=0;const count={shells:0,slimes:0,fragments:0};
let hasKey=false,guardianDown=false,won=false;
function nearest(arr){let b=null,bd=1e18;for(const o of arr){if(o.taken)continue;const d=dist(player.x,player.y,o.x,o.y);if(d<bd){bd=d;b=o;}}return b;}
function nearestEnemy(kind,cx,cy){let b=null,bd=1e18;for(const e of enemies){if(e.dead||e.kind!==kind)continue;const d=dist(cx,cy,e.x,e.y);if(d<bd){bd=d;b=e;}}return b;}

/* ---------- ui helpers ---------- */
const $=id=>document.getElementById(id);
let toastT=0,zoneT=0,curZone='';
function toast(msg){const t=$('toast');t.textContent=msg;t.style.opacity=1;toastT=3.2;}
function refreshHUD(){
  $('lvl').textContent=player.lvl;
  $('hpfill').style.width=clamp(player.hp/player.maxhp*100,0,100)+'%';
  const need=player.lvl*60;$('xpfill').style.width=clamp(player.xp/need*100,0,100)+'%';
  $('pearls').textContent=player.pearls;
  $('gear').textContent=player.gear.length?'⚙ '+player.gear.join(' · '):'';
  const q=QUESTS[qi];$('qtitle').textContent=q.title;$('qtext').textContent=q.text;
  $('qprog').textContent=q.prog?q.prog():'';
}
function gainXP(n){player.xp+=n;const need=player.lvl*60;
  if(player.xp>=need){player.xp-=need;player.lvl++;player.maxhp+=20;player.hp=player.maxhp;player.dmg+=4;
    toast('⭐ Level '+player.lvl+'! Health restored, damage up');burst(player.x,player.y,'#7af0ff',26);sfx(660,.16);setTimeout(()=>sfx(880,.2),110);}
  refreshHUD();}
function giveGear(name,msg){if(!player.gear.includes(name))player.gear.push(name);toast(msg);refreshHUD();}
function advance(){qi=Math.min(qi+1,QUESTS.length-1);refreshHUD();}

/* dialogue */
let dialogQueue=null;
function say(who,lines,onDone){dialogQueue={who,lines:lines.slice(),onDone};showDialog();}
function showDialog(){if(!dialogQueue||!dialogQueue.lines.length){$('dialog').style.opacity=0;const cb=dialogQueue&&dialogQueue.onDone;dialogQueue=null;if(cb)cb();return;}
  $('dwho').textContent=dialogQueue.who;$('dline').textContent=dialogQueue.lines[0];$('dialog').style.opacity=1;}
function nextDialog(){if(!dialogQueue)return false;dialogQueue.lines.shift();sfx(520,.05);showDialog();return true;}

/* tiny synth sfx */
let AC=null;
function sfx(f,d){try{if(!AC)AC=new(window.AudioContext||window.webkitAudioContext)();const o=AC.createOscillator(),g=AC.createGain();o.type='sine';o.frequency.value=f;g.gain.setValueAtTime(.12,AC.currentTime);g.gain.exponentialRampToValueAtTime(.001,AC.currentTime+d);o.connect(g).connect(AC.destination);o.start();o.stop(AC.currentTime+d);}catch(e){}}
function burst(x,y,c,n){for(let i=0;i<n;i++){const a=rnd()*6.283,s=40+rnd()*150;particles.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s-40,life:.7+rnd()*.5,c,r:2+rnd()*3.5});}}
function floater(x,y,txt,c){floaters.push({x,y,txt,c:c||'#fff',life:1.1});}

/* ---------- interaction ---------- */
function interact(){
  if(nextDialog())return;
  const near=npcs.find(n=>dist(player.x,player.y,n.x,n.y)<86);
  if(near)return talkTo(near);
  if(dist(player.x,player.y,heartCrystal.x,heartCrystal.y)<110){
    if(qi===10&&guardianDown){qi=11;won=true;refreshHUD();burst(heartCrystal.x,heartCrystal.y,'#ffd76e',70);sfx(523,.3);setTimeout(()=>sfx(659,.3),160);setTimeout(()=>sfx(784,.45),330);
      $('winText').textContent='The heart beats again. Tides return, lanterns light the harbor, and the Whale Isle sails on. You finished at Level '+player.lvl+' with '+player.pearls+' pearls — thanks for playing!';
      $('win').style.display='flex';}
    else say('The Heart Crystal',['A slow, deep heartbeat echoes through the stone…','It is not time yet. The Guardian still watches.']);
    return;
  }
  if(dist(player.x,player.y,lighthouse.x,lighthouse.y)<110)
    say('The Old Lighthouse',['Its lamp has been dark since the tide stopped.','Someone carved into the door: “Wake the whale, light the way.”']);
}
function talkTo(n){
  if(n.id==='mara'){
    if(qi===0)say('Elder Mara',["Ah, a new face — and just in time. Our island rides on a great whale, and she is falling asleep.","Without her heartbeat the tide dies, and so do we. I need tide-shells from the Coral Shallows, north-west of here.","Gather 5 shells. Follow the golden marker, and mind the slimes."],()=>{advance();if(count.shells>=5)advance();});
    else if(qi===2)say('Elder Mara',['Five perfect shells! Listen… the shore hums again.','Now the Pine Highlands: slimes are choking the old paths. Defeat 4 of them.','Take these Swift Boots — you will need the speed.'],()=>{player.speed+=45;giveGear('Swift Boots','🥾 Swift Boots! Move speed up');gainXP(30);advance();});
    else say('Elder Mara',['The whale dreams, child. Keep going — the whole isle believes in you.']);
  }else if(n.id==='wren'){
    if(qi===4)say('Wren the Ranger',['You cleared my pines? Not bad, tide-walker.','Next: the Sunken Ruins in the east. Three star fragments fell there long ago.','It is dark under those stones — take my Lantern. And watch for crabs.'],()=>{giveGear('Lantern','🏮 Lantern! The Ruins feel safer now');gainXP(30);advance();if(count.fragments>=3)advance();});
    else say('Wren the Ranger',['Pines, wind, and no slimes on my boots. A good day.']);
  }else if(n.id==='sable'){
    if(qi===6)say('Sable the Diver',['Star fragments! Still warm. You really went down there.','Finn at the harbor knows the way into the Whale’s Heart — but he never works for free.','Bring him 8 pearls. They wash up all over the isle; the marker will guide you.','And take my Tide Blade. The Guardian will not be gentle.'],()=>{player.dmg+=10;giveGear('Tide Blade','🗡 Tide Blade! Damage up');gainXP(40);advance();if(player.pearls>=8)advance();});
    else say('Sable the Diver',['The deep keeps its secrets. So do I. Mostly.']);
  }else if(n.id==='finn'){
    if(qi===8){if(player.pearls>=8)say('Finn the Fisher',['Eight pearls, shining like little moons. A deal is a deal.','Here — the Heart Key. The coral gate south-east will open for you now.','Beat the Guardian, touch the crystal, and bring our tide home.'],()=>{player.pearls-=8;hasKey=true;giveGear('Heart Key','🗝 Heart Key! The coral gate is open');gainXP(40);advance();if(guardianDown)advance();});
      else say('Finn the Fisher',['Eight pearls, friend. That is my price — no pearls, no key.']);}
    else if(qi<8)say('Finn the Fisher',['Fish stopped biting when the tide stopped. Wake the whale and I will owe you a boat.']);
    else say('Finn the Fisher',['Hear that? Gulls! The tide is coming back!']);
  }else{
    const tips=['I counted 26 pearls on this island once. Then I lost count.','Slimes hate being bonked. Space bar bonks. Just saying.','The golden marker always knows where to go!','Crabs in the Ruins pinch HARD. Keep moving!','When you level up, all your health comes back!'];
    say('Pip',[tips[Math.floor(rnd()*tips.length)]]);
  }
}

/* ---------- input ---------- */
const keys={};let started=false;
window.addEventListener('keydown',e=>{keys[e.key.toLowerCase()]=true;
  if([' ','arrowup','arrowdown','arrowleft','arrowright'].includes(e.key.toLowerCase()))e.preventDefault();
  if(!started)return;
  if(e.key.toLowerCase()==='e')interact();
  if(e.key===' '||e.key.toLowerCase()==='j')attack();});
window.addEventListener('keyup',e=>keys[e.key.toLowerCase()]=false);
let joy={x:0,y:0,id:null};
const stick=$('stick'),knob=$('knob');
function stickMove(t){const r=stick.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;
  let dx=(t.clientX-cx)/(r.width/2),dy=(t.clientY-cy)/(r.height/2);const m=Math.hypot(dx,dy);
  if(m>1){dx/=m;dy/=m;}joy.x=dx;joy.y=dy;knob.style.transform=`translate(calc(-50% + ${dx*36}px),calc(-50% + ${dy*36}px))`;}
stick.addEventListener('touchstart',e=>{e.preventDefault();joy.id=e.changedTouches[0].identifier;stickMove(e.changedTouches[0]);},{passive:false});
window.addEventListener('touchmove',e=>{for(const t of e.changedTouches)if(t.identifier===joy.id)stickMove(t);},{passive:true});
window.addEventListener('touchend',e=>{for(const t of e.changedTouches)if(t.identifier===joy.id){joy={x:0,y:0,id:null};knob.style.transform='translate(-50%,-50%)';}});
$('btnAtk').addEventListener('touchstart',e=>{e.preventDefault();if(started)attack();},{passive:false});
$('btnUse').addEventListener('touchstart',e=>{e.preventDefault();if(started)interact();},{passive:false});
$('playBtn').addEventListener('click',()=>{started=true;$('overlay').style.display='none';sfx(523,.15);setTimeout(()=>sfx(784,.2),120);
  say('Elder Mara is waiting',['Welcome to the Whale Isle. Walk with WASD or the left stick.','Follow the golden marker to Elder Mara in the village.']);});
$('winBtn').addEventListener('click',()=>{$('win').style.display='none';});

function attack(){
  if(player.atkCd>0||dialogQueue)return;player.atkCd=.34;sfx(300,.07);
  const reach=92;let hit=false;
  for(const e of enemies){if(e.dead)continue;
    const d=dist(player.x,player.y,e.x,e.y);
    const ang=Math.atan2(e.y-player.y,e.x-player.x);
    let da=Math.abs(ang-player.face);if(da>Math.PI)da=2*Math.PI-da;
    if(d<reach+e.r&&da<1.25){hit=true;e.hp-=player.dmg;e.hurt=.18;
      e.vx+=Math.cos(ang)*260;e.vy+=Math.sin(ang)*260;
      floater(e.x,e.y-e.r-8,'-'+player.dmg,'#ffe2a8');burst(e.x,e.y,'#b8f4ff',7);
      if(e.hp<=0)killEnemy(e);}}
  if(!hit)burst(player.x+Math.cos(player.face)*46,player.y+Math.sin(player.face)*46,'rgba(255,255,255,.8)',3);
}
function killEnemy(e){e.dead=true;burst(e.x,e.y,e.kind==='guardian'?'#ffd76e':'#9fe8a8',e.kind==='guardian'?60:20);sfx(190,.25);gainXP(e.xp);
  if(e.kind==='slime'&&qi===3){count.slimes++;refreshHUD();if(count.slimes>=4){toast('✅ Pines cleared! Report to Wren');advance();}}
  if(e.kind==='guardian'){guardianDown=true;toast('🏆 Guardian defeated! Touch the Heart Crystal');if(qi===9)advance();}
  if(rnd()<.45){pearlsArr.push({x:e.x+10,y:e.y,kind:'pearl',taken:false,p:0});}
  if(e.kind!=='guardian')setTimeout(()=>{if(!won)spawnEnemy(e.hx,e.hy,e.kind);},45000);
}

/* ---------- update ---------- */
let cam={x:player.x,y:player.y},time=0,last=performance.now();
function solidAt(x,y){
  if(!onLand(x,y))return true;
  for(const h of houses)if(Math.abs(x-h.x)<h.w/2+8&&Math.abs(y-(h.y+10))<h.h/2+6)return true;
  if(dist(x,y,lighthouse.x,lighthouse.y)<52)return true;
  if(dist(x,y,heartCrystal.x,heartCrystal.y)<44)return true;
  if(!hasKey&&dist(x,y,gate.x,gate.y)<gate.r&&player.x<gate.x+40)return true;
  if(!hasKey&&dist(x,y,heartCrystal.x,heartCrystal.y)<430)return true;
  return false;
}
function update(dt){
  time+=dt;
  if(toastT>0){toastT-=dt;if(toastT<=0)$('toast').style.opacity=0;}
  if(zoneT>0){zoneT-=dt;if(zoneT<=0)$('zone').style.opacity=0;}
  if(!started)return;
  let mx=0,my=0;
  if(keys['a']||keys['arrowleft'])mx-=1;if(keys['d']||keys['arrowright'])mx+=1;
  if(keys['w']||keys['arrowup'])my-=1;if(keys['s']||keys['arrowdown'])my+=1;
  mx+=joy.x;my+=joy.y;
  const m=Math.hypot(mx,my);
  if(m>.12&&!dialogQueue){mx/=Math.max(m,1);my/=Math.max(m,1);
    player.face=Math.atan2(my,mx);player.dir=mx<-0.1?-1:mx>0.1?1:player.dir;player.walk+=dt*11;
    const nx=player.x+mx*player.speed*dt,ny=player.y+my*player.speed*dt;
    if(!solidAt(nx,player.y))player.x=nx;
    if(!solidAt(player.x,ny))player.y=ny;
  }else player.walk=0;
  player.atkCd=Math.max(0,player.atkCd-dt);player.hurtCd=Math.max(0,player.hurtCd-dt);
  cam.x=lerp(cam.x,player.x,1-Math.pow(.0015,dt));cam.y=lerp(cam.y,player.y,1-Math.pow(.0015,dt));

  const z=zoneAt(player.x,player.y);
  if(z&&z.name!==curZone){curZone=z.name;const el=$('zone');el.textContent=z.name;el.style.opacity=1;zoneT=2.6;}

  /* pickups */
  const grab=(arr,fn)=>{for(const o of arr){if(!o.taken&&dist(player.x,player.y,o.x,o.y)<40){o.taken=true;fn(o);}}};
  grab(shells,()=>{count.shells++;sfx(740,.12);floater(player.x,player.y-34,'🐚 shell','#fff');burst(player.x,player.y,'#ffd9ec',8);
    if(qi===1){refreshHUD();if(count.shells>=5){toast('✅ 5 shells! Return to Elder Mara');advance();}}});
  grab(pearlsArr,()=>{player.pearls++;sfx(980,.1);floater(player.x,player.y-34,'◍ +1 pearl','#b8f4ff');gainXP(3);refreshHUD();
    if(qi===7&&player.pearls>=8){toast('✅ 8 pearls! Take them to Finn');advance();}});
  grab(fragments,()=>{count.fragments++;sfx(880,.18);floater(player.x,player.y-38,'✦ star fragment','#ffe2a8');burst(player.x,player.y,'#ffd76e',16);
    if(qi===5){refreshHUD();if(count.fragments>=3){toast('✅ All fragments! Find Sable');advance();}}});

  /* enemies */
  for(const e of enemies){if(e.dead)continue;e.hurt=Math.max(0,e.hurt-dt);e.atkCd=Math.max(0,e.atkCd-dt);e.wob+=dt*6;
    const d=dist(player.x,player.y,e.x,e.y),aggro=e.kind==='guardian'?430:300;
    let tx=0,ty=0;
    if(d<aggro&&d>e.r+player.r-4){tx=(player.x-e.x)/d;ty=(player.y-e.y)/d;}
    else if(d>=aggro){const hd=dist(e.hx,e.hy,e.x,e.y);if(hd>26){tx=(e.hx-e.x)/hd*.5;ty=(e.hy-e.y)/hd*.5;}}
    e.vx=lerp(e.vx,tx*e.speed,1-Math.pow(.01,dt));e.vy=lerp(e.vy,ty*e.speed,1-Math.pow(.01,dt));
    const nx=e.x+e.vx*dt,ny=e.y+e.vy*dt;
    if(onLand(nx,e.y))e.x=nx;if(onLand(e.x,ny))e.y=ny;
    if(d<e.r+player.r&&e.atkCd<=0&&player.hurtCd<=0){e.atkCd=.9;player.hurtCd=.7;player.hp-=e.dmg;sfx(140,.2);
      floater(player.x,player.y-40,'-'+e.dmg+' HP','#ff9a9a');burst(player.x,player.y,'#ff9a9a',8);refreshHUD();
      if(player.hp<=0){player.hp=player.maxhp;player.x=760;player.y=1720;cam.x=player.x;cam.y=player.y;
        toast('🌊 The tide washes you back to the village…');say('Elder Mara',['Easy now. The whale still dreams, and so should you — briefly. Health restored.']);}}
  }
  /* particles & floaters */
  particles=particles.filter(p=>(p.life-=dt)>0);for(const p of particles){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=130*dt;}
  floaters=floaters.filter(f=>(f.life-=dt)>0);for(const f of floaters)f.y-=42*dt;

  /* interact prompt */
  let prompt='';
  if(dialogQueue)prompt='';
  else if(npcs.some(n=>dist(player.x,player.y,n.x,n.y)<86))prompt='E / USE — Talk';
  else if(dist(player.x,player.y,heartCrystal.x,heartCrystal.y)<110)prompt='E / USE — Heart Crystal';
  else if(dist(player.x,player.y,lighthouse.x,lighthouse.y)<110)prompt='E / USE — Lighthouse';
  else if(!hasKey&&dist(player.x,player.y,gate.x,gate.y)<190)prompt='🔒 Coral Gate — needs the Heart Key';
  const pe=$('prompt');pe.textContent=prompt;pe.style.opacity=prompt?1:0;
}

/* ---------- drawing ---------- */
function ellipse(x,y,rx,ry,c){ctx.fillStyle=c;ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,6.283);ctx.fill();}
function draw(){
  ctx.setTransform(DPR,0,0,DPR,0,0);
  const g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,'#1b7fae');g.addColorStop(.55,'#146b99');g.addColorStop(1,'#0d4f78');
  ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
  const ox=W/2-cam.x,oy=H/2-cam.y;
  /* waves */
  ctx.strokeStyle='rgba(255,255,255,.16)';ctx.lineWidth=2;
  for(let i=0;i<46;i++){const wx=((i*397+time*22)%(WORLD.w+400))-200+ox,wy=((i*613)%(WORLD.h+200))-100+oy;
    if(wx<-80||wx>W+80||wy<-40||wy>H+40)continue;
    ctx.beginPath();ctx.arc(wx,wy,16+8*Math.sin(time+i),.15*Math.PI,.85*Math.PI);ctx.stroke();}
  ctx.save();ctx.translate(ox,oy);
  /* island: sand rim then grass */
  ellipse(ISLE.x,ISLE.y+16,ISLE.rx+38,ISLE.ry+34,'rgba(0,40,60,.35)');
  ellipse(ISLE.x,ISLE.y,ISLE.rx+30,ISLE.ry+26,'#f2ddab');
  ellipse(ISLE.x,ISLE.y,ISLE.rx,ISLE.ry,'#8fce7c');
  for(const z of ZONES)ellipse(z.x,z.y,z.r,z.r*.78,z.ground);
  /* whale tail silhouette at south shore — the isle is alive */
  ctx.save();ctx.translate(1700,2440);ctx.fillStyle='rgba(20,80,110,.55)';
  ctx.beginPath();ctx.moveTo(0,0);ctx.quadraticCurveTo(-260,-120,-420,-40);ctx.quadraticCurveTo(-240,30,-60,26);
  ctx.quadraticCurveTo(240,30,420,-40);ctx.quadraticCurveTo(260,-120,0,0);ctx.fill();ctx.restore();
  /* paths */
  ctx.strokeStyle='rgba(240,220,170,.75)';ctx.lineCap='round';
  const path=(pts,w)=>{ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(pts[0][0],pts[0][1]);
    for(let i=1;i<pts.length-1;i++){const xc=(pts[i][0]+pts[i+1][0])/2,yc=(pts[i][1]+pts[i+1][1])/2;ctx.quadraticCurveTo(pts[i][0],pts[i][1],xc,yc);}
    ctx.lineTo(pts[pts.length-1][0],pts[pts.length-1][1]);ctx.stroke();};
  path([[760,1720],[900,1300],[1200,1000],[1560,760],[1760,620]],34);
  path([[1760,620],[2150,700],[2450,830],[2620,1000]],30);
  path([[760,1560],[700,1100],[640,760]],30);
  path([[900,1700],[1400,1800],[1960,1780],[2280,1880]],32);
  path([[760,1700],[560,1820],[450,1890]],26);
  /* village plaza */
  ellipse(760,1560,215,150,'#eed9a8');ellipse(760,1560,150,102,'#e6cf96');
  /* flowers */
  for(const f of flowers){if(Math.abs(f.x-cam.x)>W/2+40||Math.abs(f.y-cam.y)>H/2+40)continue;
    ctx.fillStyle=f.c;ctx.beginPath();ctx.arc(f.x,f.y,3.2,0,6.283);ctx.fill();}
  /* ruins pillars */
  ctx.fillStyle='#9aa7a0';
  [[2380,720],[2520,660],[2700,700],[2840,860],[2420,1060],[2820,1080]].forEach(([x,y],i)=>{
    ctx.fillRect(x-16,y-64-(i%3)*16,32,80+(i%3)*16);ctx.fillStyle='#7e8d85';ctx.fillRect(x-22,y-76-(i%3)*16,44,14);ctx.fillStyle='#9aa7a0';});
  /* coral gate */
  if(!hasKey){for(let i=0;i<9;i++){const a=-1.2+i*.3,x=gate.x+Math.cos(a)*86,y=gate.y+Math.sin(a)*86;
    ctx.fillStyle=i%2?'#ff8fab':'#ff6b8a';ctx.beginPath();ctx.arc(x,y,20,0,6.283);ctx.fill();
    ctx.fillStyle='#ffc2d1';ctx.beginPath();ctx.arc(x-6,y-7,7,0,6.283);ctx.fill();}
    ctx.font='30px sans-serif';ctx.textAlign='center';ctx.fillText('🔒',gate.x,gate.y+10);}
  /* lamps */
  for(const l of lamps){ctx.fillStyle='#6b4a2f';ctx.fillRect(l.x-2,l.y-26,4,26);
    const lg=ctx.createRadialGradient(l.x,l.y-32,2,l.x,l.y-32,34);lg.addColorStop(0,'rgba(255,220,140,.9)');lg.addColorStop(1,'rgba(255,220,140,0)');
    ctx.fillStyle=lg;ctx.beginPath();ctx.arc(l.x,l.y-32,34,0,6.283);ctx.fill();
    ctx.fillStyle='#ffe2a8';ctx.beginPath();ctx.arc(l.x,l.y-32,5,0,6.283);ctx.fill();}
  /* houses */
  for(const h of houses){ctx.fillStyle='rgba(0,0,0,.16)';ctx.beginPath();ctx.ellipse(h.x,h.y+h.h/2+8,h.w/2,14,0,0,6.283);ctx.fill();
    ctx.fillStyle='#fff6e6';ctx.fillRect(h.x-h.w/2,h.y-h.h/2,h.w,h.h);
    ctx.fillStyle=h.roof;ctx.beginPath();ctx.moveTo(h.x-h.w/2-14,h.y-h.h/2+6);ctx.lineTo(h.x,h.y-h.h/2-46);ctx.lineTo(h.x+h.w/2+14,h.y-h.h/2+6);ctx.closePath();ctx.fill();
    ctx.fillStyle='#7a4a2b';ctx.fillRect(h.x-13,h.y+8,26,38);
    ctx.fillStyle='#ffe9a8';ctx.fillRect(h.x-h.w/2+14,h.y-14,20,20);ctx.fillRect(h.x+h.w/2-34,h.y-14,20,20);}
  /* lighthouse */
  ctx.fillStyle='rgba(0,0,0,.16)';ctx.beginPath();ctx.ellipse(lighthouse.x,lighthouse.y+46,54,14,0,0,6.283);ctx.fill();
  for(let i=0;i<4;i++){ctx.fillStyle=i%2?'#e8eef2':'#e0655a';ctx.fillRect(lighthouse.x-26+i*2,lighthouse.y-120+i*42,52-i*4,42);}
  ctx.fillStyle='#33424e';ctx.fillRect(lighthouse.x-20,lighthouse.y-146,40,28);
  const beam=ctx.createRadialGradient(lighthouse.x,lighthouse.y-132,4,lighthouse.x,lighthouse.y-132,won?230:70);
  beam.addColorStop(0,won?'rgba(255,236,170,.95)':'rgba(255,236,170,.35)');beam.addColorStop(1,'rgba(255,236,170,0)');
  ctx.fillStyle=beam;ctx.beginPath();ctx.arc(lighthouse.x,lighthouse.y-132,won?230:70,0,6.283);ctx.fill();
  /* heart crystal */
  const pulse=1+Math.sin(time*2.4)*.08;
  const hg=ctx.createRadialGradient(heartCrystal.x,heartCrystal.y,6,heartCrystal.x,heartCrystal.y,170*pulse);
  hg.addColorStop(0,'rgba(255,150,180,.75)');hg.addColorStop(1,'rgba(255,150,180,0)');
  ctx.fillStyle=hg;ctx.beginPath();ctx.arc(heartCrystal.x,heartCrystal.y,170*pulse,0,6.283);ctx.fill();
  ctx.save();ctx.translate(heartCrystal.x,heartCrystal.y);ctx.scale(pulse,pulse);
  ctx.fillStyle='#ff7d9c';ctx.beginPath();ctx.moveTo(0,-64);ctx.lineTo(36,-14);ctx.lineTo(20,52);ctx.lineTo(-20,52);ctx.lineTo(-36,-14);ctx.closePath();ctx.fill();
  ctx.fillStyle='rgba(255,255,255,.55)';ctx.beginPath();ctx.moveTo(0,-64);ctx.lineTo(16,-14);ctx.lineTo(0,40);ctx.lineTo(-16,-14);ctx.closePath();ctx.fill();ctx.restore();

  /* pickups */
  const drawPickup=(o,emoji,glow)=>{if(o.taken)return;const bob=Math.sin(time*3+o.p)*5;
    const gg=ctx.createRadialGradient(o.x,o.y+bob,2,o.x,o.y+bob,30);gg.addColorStop(0,glow);gg.addColorStop(1,'rgba(255,255,255,0)');
    ctx.fillStyle=gg;ctx.beginPath();ctx.arc(o.x,o.y+bob,30,0,6.283);ctx.fill();
    ctx.font='26px sans-serif';ctx.textAlign='center';ctx.fillText(emoji,o.x,o.y+bob+9);};
  shells.forEach(o=>drawPickup(o,'🐚','rgba(255,200,225,.65)'));
  pearlsArr.forEach(o=>drawPickup(o,'◍','rgba(160,240,255,.6)'));
  fragments.forEach(o=>drawPickup(o,'✦','rgba(255,215,110,.8)'));

  /* trees & rocks sorted-ish by y with actors below */
  const drawTree=t=>{ctx.fillStyle='rgba(0,0,0,.14)';ctx.beginPath();ctx.ellipse(t.x,t.y+6,26*t.s,8*t.s,0,0,6.283);ctx.fill();
    ctx.fillStyle='#7a4a2b';ctx.fillRect(t.x-4*t.s,t.y-16*t.s,8*t.s,20*t.s);
    const c1=t.hue>.82?'#ffb7d5':t.hue>.6?'#3f9e57':'#2f8a4e',c2=t.hue>.82?'#ff8fc0':'#57b96e';
    ctx.fillStyle=c1;ctx.beginPath();ctx.arc(t.x,t.y-38*t.s,27*t.s,0,6.283);ctx.fill();
    ctx.fillStyle=c2;ctx.beginPath();ctx.arc(t.x-15*t.s,t.y-26*t.s,18*t.s,0,6.283);ctx.arc(t.x+16*t.s,t.y-28*t.s,17*t.s,0,6.283);ctx.fill();};
  const drawRock=r=>{ctx.fillStyle='#8d9aa3';ctx.beginPath();ctx.ellipse(r.x,r.y,r.r,r.r*.72,0,0,6.283);ctx.fill();
    ctx.fillStyle='#aebac1';ctx.beginPath();ctx.ellipse(r.x-r.r*.25,r.y-r.r*.25,r.r*.55,r.r*.38,0,0,6.283);ctx.fill();};
  const visible=o=>Math.abs(o.x-cam.x)<W/2+90&&Math.abs(o.y-cam.y)<H/2+110;
  rocks.filter(visible).forEach(drawRock);

  /* actors sorted by y */
  const actors=[];
  trees.filter(visible).forEach(t=>actors.push({y:t.y,fn:()=>drawTree(t)}));
  npcs.forEach(n=>actors.push({y:n.y,fn:()=>drawPerson(n.x,n.y,n.c,n.hat,n.name,Math.sin(time*2+n.x)*2)}));
  enemies.filter(e=>!e.dead&&visible(e)).forEach(e=>actors.push({y:e.y,fn:()=>drawEnemy(e)}));
  actors.push({y:player.y,fn:drawPlayer});
  actors.sort((a,b)=>a.y-b.y).forEach(a=>a.fn());

  /* quest marker */
  const target=QUESTS[qi].target&&QUESTS[qi].target();
  if(target&&started){const bob=Math.sin(time*4)*7;
    ctx.fillStyle='#ffd76e';ctx.strokeStyle='rgba(120,70,0,.65)';ctx.lineWidth=2;
    ctx.beginPath();ctx.moveTo(target.x,target.y-92+bob);ctx.lineTo(target.x-15,target.y-122+bob);ctx.lineTo(target.x+15,target.y-122+bob);ctx.closePath();ctx.fill();ctx.stroke();
    ctx.font='bold 19px sans-serif';ctx.textAlign='center';ctx.fillStyle='#7a4a00';ctx.fillText('!',target.x,target.y-101+bob);}
  /* particles / floaters */
  for(const p of particles){ctx.globalAlpha=clamp(p.life,0,1);ctx.fillStyle=p.c;ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,6.283);ctx.fill();}
  ctx.globalAlpha=1;ctx.font='bold 16px sans-serif';ctx.textAlign='center';
  for(const f of floaters){ctx.globalAlpha=clamp(f.life,0,1);ctx.fillStyle=f.c;ctx.strokeStyle='rgba(0,0,0,.45)';ctx.lineWidth=3;
    ctx.strokeText(f.txt,f.x,f.y);ctx.fillText(f.txt,f.x,f.y);}
  ctx.globalAlpha=1;
  ctx.restore();
  /* warm vignette */
  const vg=ctx.createRadialGradient(W/2,H/2,Math.min(W,H)*.42,W/2,H/2,Math.max(W,H)*.78);
  vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,'rgba(3,24,40,.34)');
  ctx.fillStyle=vg;ctx.fillRect(0,0,W,H);
  drawMinimap(target);
}
function drawPerson(x,y,c,hat,name,bob){
  ctx.fillStyle='rgba(0,0,0,.18)';ctx.beginPath();ctx.ellipse(x,y+24,20,7,0,0,6.283);ctx.fill();
  ctx.fillStyle=c;ctx.beginPath();ctx.ellipse(x,y+4+bob*.4,17,21,0,0,6.283);ctx.fill();
  ctx.fillStyle='#ffd9b3';ctx.beginPath();ctx.arc(x,y-20+bob*.4,13,0,6.283);ctx.fill();
  ctx.fillStyle=hat;ctx.beginPath();ctx.ellipse(x,y-29+bob*.4,17,8,0,Math.PI,0);ctx.fill();ctx.fillRect(x-19,y-31+bob*.4,38,5);
  ctx.fillStyle='#26313a';ctx.beginPath();ctx.arc(x-4.5,y-19+bob*.4,1.9,0,6.283);ctx.arc(x+4.5,y-19+bob*.4,1.9,0,6.283);ctx.fill();
  ctx.font='bold 13px sans-serif';ctx.textAlign='center';ctx.fillStyle='rgba(255,255,255,.95)';
  ctx.strokeStyle='rgba(0,0,0,.45)';ctx.lineWidth=3;ctx.strokeText(name,x,y-46+bob*.4);ctx.fillText(name,x,y-46+bob*.4);
}
function drawPlayer(){
  const p=player,bob=p.walk?Math.abs(Math.sin(p.walk))*4:Math.sin(time*2.4)*1.6;
  if(p.hurtCd>.45)ctx.globalAlpha=.55;
  ctx.fillStyle='rgba(0,0,0,.2)';ctx.beginPath();ctx.ellipse(p.x,p.y+25,21,7.5,0,0,6.283);ctx.fill();
  /* attack arc */
  if(p.atkCd>.16){ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.face);
    ctx.fillStyle='rgba(190,245,255,.5)';ctx.beginPath();ctx.moveTo(18,0);ctx.arc(18,0,72,-1.05,1.05);ctx.closePath();ctx.fill();ctx.restore();}
  /* cloak */
  ctx.fillStyle='#1f7a8c';ctx.beginPath();ctx.ellipse(p.x,p.y+5-bob,18,22,0,0,6.283);ctx.fill();
  ctx.fillStyle='#2aa5b8';ctx.beginPath();ctx.ellipse(p.x,p.y+1-bob,14,17,0,0,6.283);ctx.fill();
  /* scarf */
  ctx.strokeStyle='#ffb35c';ctx.lineWidth=6;ctx.lineCap='round';ctx.beginPath();
  ctx.moveTo(p.x-p.dir*8,p.y-12-bob);ctx.quadraticCurveTo(p.x-p.dir*30,p.y-6-bob+Math.sin(time*6)*3,p.x-p.dir*40,p.y+4-bob);ctx.stroke();
  /* head + hair */
  ctx.fillStyle='#ffd9b3';ctx.beginPath();ctx.arc(p.x,p.y-21-bob,13.5,0,6.283);ctx.fill();
  ctx.fillStyle='#31556e';ctx.beginPath();ctx.ellipse(p.x,p.y-29-bob,15,9.5,0,Math.PI,0);ctx.fill();
  ctx.fillRect(p.x-15,p.y-30-bob,6,18);ctx.fillRect(p.x+9,p.y-30-bob,6,18);
  ctx.fillStyle='#26313a';ctx.beginPath();ctx.arc(p.x+p.dir*4-4,p.y-20-bob,2,0,6.283);ctx.arc(p.x+p.dir*4+5,p.y-20-bob,2,0,6.283);ctx.fill();
  /* blade */
  const bx=p.x+Math.cos(p.face)*24,by=p.y+Math.sin(p.face)*24-bob;
  ctx.strokeStyle=player.gear.includes('Tide Blade')?'#8fe8ff':'#d7e6ee';ctx.lineWidth=4.5;ctx.lineCap='round';
  ctx.beginPath();ctx.moveTo(bx,by);ctx.lineTo(bx+Math.cos(p.face)*30,by+Math.sin(p.face)*30);ctx.stroke();
  ctx.globalAlpha=1;
}
function drawEnemy(e){
  const sq=1+Math.sin(e.wob)*.09;
  ctx.fillStyle='rgba(0,0,0,.18)';ctx.beginPath();ctx.ellipse(e.x,e.y+e.r*.82,e.r*.9,e.r*.3,0,0,6.283);ctx.fill();
  ctx.save();ctx.translate(e.x,e.y);ctx.scale(sq,1/sq);
  if(e.kind==='guardian'){
    ctx.fillStyle=e.hurt>0?'#ffd9d9':'#5b7fa6';ctx.beginPath();ctx.ellipse(0,0,e.r,e.r*.92,0,0,6.283);ctx.fill();
    ctx.fillStyle='#7fa8cc';ctx.beginPath();ctx.ellipse(0,-e.r*.34,e.r*.72,e.r*.5,0,0,6.283);ctx.fill();
    ctx.fillStyle='#ffd76e';ctx.beginPath();ctx.moveTo(-30,-e.r*.86);ctx.lineTo(-14,-e.r*1.32);ctx.lineTo(0,-e.r*.92);ctx.lineTo(14,-e.r*1.32);ctx.lineTo(30,-e.r*.86);ctx.closePath();ctx.fill();
    ctx.fillStyle='#ff7d9c';ctx.beginPath();ctx.arc(0,2,11,0,6.283);ctx.fill();
  }else if(e.kind==='crab'){
    ctx.fillStyle=e.hurt>0?'#ffd9d9':'#e0655a';ctx.beginPath();ctx.ellipse(0,0,e.r,e.r*.74,0,0,6.283);ctx.fill();
    ctx.strokeStyle='#c24a42';ctx.lineWidth=5;ctx.lineCap='round';
    for(const s of[-1,1]){ctx.beginPath();ctx.moveTo(s*e.r*.8,4);ctx.lineTo(s*e.r*1.35,-8);ctx.stroke();
      ctx.fillStyle='#e0655a';ctx.beginPath();ctx.arc(s*e.r*1.42,-12,10,0,6.283);ctx.fill();}
  }else{
    ctx.fillStyle=e.hurt>0?'#eaffea':'rgba(110,230,160,.92)';ctx.beginPath();ctx.ellipse(0,0,e.r,e.r*.84,0,0,6.283);ctx.fill();
    ctx.fillStyle='rgba(255,255,255,.5)';ctx.beginPath();ctx.ellipse(-e.r*.34,-e.r*.4,e.r*.34,e.r*.2,-.5,0,6.283);ctx.fill();
  }
  ctx.fillStyle='#26313a';
  ctx.beginPath();ctx.arc(-e.r*.32,-e.r*.14,3.2,0,6.283);ctx.arc(e.r*.32,-e.r*.14,3.2,0,6.283);ctx.fill();
  ctx.restore();
  if(e.hp<e.maxhp){const w=e.r*1.7;ctx.fillStyle='rgba(0,0,0,.45)';ctx.fillRect(e.x-w/2,e.y-e.r-18,w,6);
    ctx.fillStyle='#ff8f8f';ctx.fillRect(e.x-w/2,e.y-e.r-18,w*clamp(e.hp/e.maxhp,0,1),6);}
  if(e.kind==='guardian'){ctx.font='bold 14px sans-serif';ctx.textAlign='center';ctx.fillStyle='#fff';
    ctx.strokeStyle='rgba(0,0,0,.5)';ctx.lineWidth=3;ctx.strokeText('Guardian of the Heart',e.x,e.y-e.r-28);ctx.fillText('Guardian of the Heart',e.x,e.y-e.r-28);}
}
function drawMinimap(target){
  const mw=300,mh=224,sx=mw/WORLD.w,sy=mh/WORLD.h;
  mmx.clearRect(0,0,mw,mh);
  mmx.fillStyle='#146b99';mmx.fillRect(0,0,mw,mh);
  mmx.fillStyle='#8fce7c';mmx.beginPath();mmx.ellipse(ISLE.x*sx,ISLE.y*sy,ISLE.rx*sx,ISLE.ry*sy,0,0,6.283);mmx.fill();
  for(const z of ZONES){mmx.fillStyle=z.ground;mmx.beginPath();mmx.ellipse(z.x*sx,z.y*sy,z.r*sx,z.r*sy*.8,0,0,6.283);mmx.fill();}
  if(target){mmx.fillStyle='#ffd76e';mmx.beginPath();mmx.arc(target.x*sx,target.y*sy,7+Math.sin(time*5)*2,0,6.283);mmx.fill();
    mmx.strokeStyle='#7a4a00';mmx.lineWidth=2;mmx.stroke();}
  mmx.fillStyle='#fff';mmx.strokeStyle='#08304a';mmx.lineWidth=2.5;
  mmx.beginPath();mmx.arc(player.x*sx,player.y*sy,6,0,6.283);mmx.fill();mmx.stroke();
}
function frame(now){
  const dt=Math.min((now-last)/1000,.05);last=now;
  update(dt);draw();
  requestAnimationFrame(frame);
}
refreshHUD();
requestAnimationFrame(frame);
/* expose tiny state for automated smoke tests */
window.__tidebound={player,QUESTS,advance:()=>qi,enemies};
/* Dev screenshot hook: ?shot=village|shallows|highlands|ruins|heart autostarts in that zone. */
(function(){const s=new URLSearchParams(location.search).get('shot');if(!s)return;
 const spots={village:[760,1650,0],shallows:[1250,2050,1],highlands:[1500,760,2],ruins:[2350,900,3],heart:[2250,1850,5]};
 const p=spots[s];if(!p)return;started=true;$('overlay').style.display='none';
 player.x=p[0];player.y=p[1];qi=p[2];cam.x=player.x;cam.y=player.y;refreshHUD();})();

