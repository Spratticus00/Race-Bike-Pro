// ===== SCREENS, CONTROLS AND SCENERY =====
(()=>{
const $=i=>document.getElementById(i),cv=$('c'),x=cv.getContext('2d'),lim=(v,a,b)=>Math.max(a,Math.min(b,v)),rnd=i=>{const s=Math.sin(i*127.1+3)*43758.5;return s-Math.floor(s)};
let save={times:{},side:0,bike:0,best:{},star:{},ghost:{},mute:false,tilt:true,zero:0,tune:{}};const TUNE={tilt:1,grav:1,chase:1,flip:1};
try{save={...save,...JSON.parse(localStorage.getItem('race-bike-pro')||'{}')}}catch(e){}save.tune={...TUNE,...save.tune};
// first run of 1.1: bring over the player's own tilt settings from Moto Race, which lives at the same web address
// 1.9 put the garage in a new order, so the chosen bike and the ghosts are kept by name
const byName=n=>BIKES.find(b=>b.n==n)||BIKES[0];
if(!save.v19){save.v19=1;const old='Classic,Girl,Retro,Acrobatic,Bronze,Ninja,High Tech,Police,Silver,Zombie,Hog,Ghost,Army,Gold,Easy,Super,Ultra,Acro Girl,Acro Ninja,Acro Ghost,Ghost Ninja,Acro Hog,Acro Hog Ghost,Hog Ghost,Ninja Acro Ghost,Ninja Acro Hog Ghost,Super Acro,Super Ghost,Super Acro Ghost,Super Ninja Acro Hog,Super Acro Ninja,Kids Acro,Kids Acro Hog,Kids Acro Hog Ninja,All Bikes,Agile Soul,Thunder Phantom'.split(',');save.bn=old[save.bike]||'Classic';for(const i in save.ghost){const q=save.ghost[i];if(q&&q.b!==undefined){q.n=old[q.b]||'Classic';delete q.b}}}
save.bike=byName(save.bn).i;
if(!save.v161){save.v161=1;delete save.best[10];delete save.ghost[10]} // Smelter gained a stunt ramp
if(!save.v15){save.v15=1;save.tune.tilt=save.tune.chase=save.tune.flip=1} // 1.5: tilt sets turning speed, so settings made for the old tilt no longer fit
if(!save.v14){save.v14=1;save.best={};save.ghost={}} // 1.4 has new speeds and larger tracks, so old times no longer compare; stars are kept
if(!save.v13){save.v13=1;for(const i of[3,5,8]){delete save.best[i];delete save.ghost[i]}} // these tracks gained a stunt ramp in 1.3, so old times no longer compare; stars are kept
// 1.11 added 24 tracks in front of the first twelve, so their stars, times and ghosts move along with them
if(!save.v111){save.v111=1;for(const k of['best','star','ghost']){const o={};for(const i in save[k])o[+i+24]=save[k][i];save[k]=o}}
// 1.12 replaced every track, so results for the old ones are cleared
if(!save.v112){save.v112=1;save.best={};save.star={};save.ghost={}}
// 1.13 rebuilt every loop, so times on tracks with loops start again
if(!save.v113){save.v113=1;for(const k of['best','star','ghost'])LEVELS.forEach((l,i)=>{if(/\bO\d/.test(l.t))delete save[k][i]})}
// 1.14 has new tracks and no self-steering, so every result starts again
if(!save.v114){save.v114=1;save.best={};save.star={};save.ghost={}}
// 1.15 has new engine, gravity, bounce and brakes, so times start again
if(!save.v115){save.v115=1;save.best={};save.star={};save.ghost={}}
// 1.16 took out hidden speed boosts, so old times can no longer be matched; from here on each bike keeps its own time per level
if(!save.v116){save.v116=1;save.best={};save.star={};save.ghost={};save.times={}}
if(!save.v11){save.v11=1;save.tune.flip=1;try{const m=JSON.parse(localStorage.getItem('newt2')||'{}'),t=m.tune;if(t){if(t.tilt)save.tune.tilt=t.tilt;if(t.chase)save.tune.chase=t.chase;if(t.flip)save.tune.flip=Math.max(.6,Math.min(1,t.flip*35/25))}if(m.zero)save.zero=m.zero}catch(e){}}
const store=()=>{try{localStorage.setItem('race-bike-pro',JSON.stringify(save))}catch(e){}};
let W=1,Hh=1,dpr=1,sc=1,mode='home',li=0,wi=0,Lv=build(LEVELS[0].t),ride=newRide(Lv,BIKES[save.bike]),going=false,acc=0,last=0,rec=[],parts=[],fling=null,msgT=0,deadT=0,wob=0;
let flip=0,live=false,sgn=1,seen=0,roll=0,raw=0,asked=null,perms=null,rate=0,prevT=0,vis=0;const P0={x:0,y:0,a:0},R0={x:0,y:0,a:0};
const cam={x:0,y:0,z:1},inp={gas:0,brake:0,lean:0,tilt:0,ang:0},held={};

// Raise this with every release, together with version.json and the cache name in sw.js.
const VERSION='1.17';
const fresh=()=>{const r=newRide(Lv,BIKES[save.bike]);r.c.grav*=save.tune.grav;return r};
// ---- the stage is always landscape; an upright phone gets the game drawn sideways ----
// Landscape only. When the phone has turned its screen, the game is drawn straight. Only if the phone keeps its screen upright
// (rotation locked) is the game laid along the long side. The screen's own orientation decides, never a page height, which phones report late.
// An iPhone turns web pages upright as the phone is tilted, and nothing in a page can stop it. So whenever the page is upright the game is
// laid along the phone's long side, on the same side it was last held, and it stays put relative to the phone.
const APPLE=/iPhone|iPad|iPod/.test(navigator.userAgent)||/Mac/.test(navigator.platform||'')&&navigator.maxTouchPoints>1;
const turned=()=>{const a=typeof orientation=='number'?orientation:screen.orientation?screen.orientation.angle:0;return a==-90||a==270?1:a==90?0:null}; // 0: the phone's top points left, 1: right
let was='',seenSize='';const portrait=()=>matchMedia('(orientation:portrait)').matches;
const w0=(h,w,app,hi)=>app?Math.max(h,hi):h; // the page is made as tall as the whole screen, or the phone leaves a strip of it unpainted
function fit(){const app=matchMedia('(display-mode:standalone),(display-mode:fullscreen)').matches||navigator.standalone,pt=portrait(),up=pt&&matchMedia('(pointer:coarse)').matches,s=$('stage'),lo=Math.min(screen.width,screen.height),hi=Math.max(screen.width,screen.height);
 let w=innerWidth,h=innerHeight;if(pt!=h>w&&up){const q=w;w=h;h=q} // sizes still from before the turn
 if(app){h=Math.max(h,Math.min($('vh').offsetHeight,h+110));if(navigator.standalone){const W2=pt?lo:hi,H2=pt?hi:lo;if(Math.abs(W2-w)<=110)w=Math.max(w,W2);if(Math.abs(H2-h)<=110)h=Math.max(h,H2)}} // installed iPhone apps under-report their size at first
 if(!up&&!pt){const k=turned();if(k!=null&&k!=save.side){save.side=k;store()}}
 if(up){s.classList.toggle('other',!!save.side);s.classList.add('up');
  s.style.cssText=`width:${h}px;height:${w}px;transform:${s.classList.contains('other')?`translateY(${h}px) rotate(-90deg)`:`translateX(${w}px) rotate(90deg)`}`}
 else{s.className='';if(h>w){const q=Math.round(w*.52);s.style.cssText=`width:${w}px;height:${q}px;top:${(h-q)/2|0}px`}else s.style.cssText=`width:${w}px;height:${h}px`}
 document.documentElement.style.height=document.body.style.height=(up?w0(h,w,app,hi):h)+'px';was=up?'up':'wide';if(s.clientWidth==W&&s.clientHeight==Hh)return;
 W=s.clientWidth;Hh=s.clientHeight;dpr=Math.min(devicePixelRatio||1,2);cv.width=W*dpr;cv.height=Hh*dpr;sc=lim(Math.min(W/1278,Hh/590),.42,1.5)*1.04;bg.clear()}
const bg=new Map();addEventListener('resize',fit);addEventListener('orientationchange',()=>[60,300,800].forEach(t=>setTimeout(fit,t)));addEventListener('pageshow',fit);

// ---- scenery ----
const TH=[
 {sky:['#2f9fc9','#ffd99a'],far:'#d98b5f',mid:'#b85a3c',near:'#8a3b30',top:'#f0b35a',soil:['#c96f3b','#6b2d2c'],sun:'#fff3c4'},
 {sky:['#5aa7e0','#e3f3f2'],far:'#8fb3cc',mid:'#4f86a0',near:'#275a5e',top:'#8fc65a',soil:['#7d6048','#352b36'],sun:'#ffffff'},
 {sky:['#141a4a','#d1557e'],far:'#4a3a86',mid:'#2e2a68',near:'#191a45',top:'#62d6d0',soil:['#4a5678','#1c1d3c'],sun:'#ffe3b0'},
 {sky:['#3b1d3a','#ff8a3c'],far:'#7d3a45',mid:'#55283b',near:'#2f1a2e',top:'#ffb63d',soil:['#6c6472','#2a2230'],sun:'#fff0a0'}];
const TEST=4;TH[TEST]=TH[0]; // the test world borrows the first world's scenery
function strip(w,n){if(w==TEST)w=0;const k=w+'.'+n;if(bg.has(k))return bg.get(k);const c=document.createElement('canvas'),S=1400;c.width=S;c.height=500;const g=c.getContext('2d'),t=TH[w],col=[t.far,t.mid,t.near][n],G=(a,b,y0,y1)=>{const q=g.createLinearGradient(0,y0,0,y1);q.addColorStop(0,a);q.addColorStop(1,b);return q};
 g.lineJoin='round';const shape=(p,f,line)=>{for(const o of[-S,0,S]){g.beginPath();p.forEach(([X,Y],i)=>g.lineTo(X+o,Y));g.closePath();g.fillStyle=f;g.fill();if(line){g.strokeStyle=INK+line;g.lineWidth=3;g.stroke()}}};
 const hills=(y,a,sd)=>{const p=[[-10,500]];for(let X=-10;X<=S+10;X+=14){const u=X/S*TAU;p.push([X,y-a*(Math.sin(u*2+sd)+.5*Math.sin(u*5+sd*2)+.22*Math.sin(u*13+sd))])}p.push([S+10,500]);g.beginPath();p.forEach(q=>g.lineTo(...q));g.fillStyle=G(lt(col,.12),dk(col,.2),y-a*1.6,480);g.fill()};
 const N=[6,7,8][n];
 for(let i=0;i<N;i++){const X=(i+.2+rnd(i+n*9+w*31)*.6)*S/N,r=rnd(i*3+n+w*7),b=[330,380,430][n],h=[150,170,130][n]*(.6+r*.7),q=[70,64,46][n]*(.7+rnd(i+77)*.7);
  if(w==0){const e=[[X-q*1.5,500],[X-q*1.1,b-h*.35],[X-q*.8,b-h*.45],[X-q*.72,b-h*.96],[X-q*.3,b-h],[X+q*.55,b-h*.97],[X+q*.7,b-h*.5],[X+q*1.1,b-h*.38],[X+q*1.6,500]];shape(e,G(lt(col,.2),dk(col,.25),b-h,b),n?'55':0);for(const f of[.8,.62])shape([[X-q*.72,b-h*f],[X+q*.62,b-h*f],[X+q*.64,b-h*f+7],[X-q*.74,b-h*f+7]],lt(col,.26));shape([[X+q*.2,b-h*.98],[X+q*.55,b-h*.97],[X+q*.7,b-h*.5],[X+q*1.1,b-h*.38],[X+q*1.6,500],[X+q*.4,500]],dk(col,.3)+'88')}
  if(w==1){if(!n){shape([[X-q*2.2,500],[X-q*.4,b-h*1.1],[X,b-h*1.5],[X+q*.5,b-h],[X+q*2.4,500]],G(lt(col,.15),dk(col,.1),b-h*1.5,b));shape([[X-q*.72,b-h*.86],[X-q*.4,b-h*1.1],[X,b-h*1.5],[X+q*.5,b-h],[X+q*.8,b-h*.84],[X+q*.3,b-h*.98],[X,b-h*.8],[X-q*.3,b-h]],'#f7fdff')}
   else for(let j=0;j<3;j++){const T=X+(j-1)*q*1.3,H=h*(.8+rnd(i*5+j)*.5);for(let k=0;k<4;k++){const y=b-H*(.16+k*.22),z=q*(.62-k*.13);shape([[T-z,y],[T,y-H*.34],[T+z,y],[T+z*.4,y+5],[T,y],[T-z*.4,y+5]],G(lt(col,.2),dk(col,.2),y-H*.3,y),n>1?'66':0)}}}
  if(w==2){if(n<2){shape([[X-q*.7,500],[X-q*.7,b-h*1.2],[X-q*.2,b-h*1.2],[X-q*.2,b-h*1.4],[X+q*.3,b-h*1.4],[X+q*.3,b-h],[X+q*.8,b-h],[X+q*.8,500]],G(col,lt(col,.12),b-h*1.4,b));for(let j=0;j<16;j++)if(rnd(j+i*20)>.4){g.fillStyle=['#ffd36b','#7ff0ea','#ff8fc4'][j%3]+(n?'':'99');g.fillRect(X-q*.55+(j%4)*q*.2,b-h*1.1+(j>>2)*17,5,8)}}
   else{const c1=lt(col,.14);for(const[a,b2,w2]of[[[X,470],[X,b-h*1.8],9],[[X-60,b-h*1.65],[X+130,b-h*1.65],8],[[X,b-h*1.95],[X+120,b-h*1.65],3],[[X+100,b-h*1.65],[X+100,b-h*1.1],2]]){g.strokeStyle=c1;g.lineWidth=w2;g.beginPath();g.moveTo(...a);g.lineTo(...b2);g.stroke()}for(let j=0;j<3;j++)shape([[X-70+j*36,430],[X-38+j*36,430],[X-38+j*36,406],[X-70+j*36,406]],['#a83d5c','#2f7f8a','#b07a34'][j],'99')}}
  if(w==3){shape([[X-q,500],[X-q,b-h*.6],[X-q*.5,b-h*.85],[X-q*.5,b-h*.6],[X,b-h*.85],[X,b-h*.6],[X+q*.5,b-h*.85],[X+q*.5,b-h*.6],[X+q,b-h*.6],[X+q,500]],G(lt(col,.1),dk(col,.2),b-h,b),n?'66':0);shape([[X+q*.9,500],[X+q*1.05,b-h*1.5],[X+q*1.35,b-h*1.5],[X+q*1.5,500]],G(lt(col,.16),col,b-h*1.5,b),n?'66':0);shape([[X+q*1.03,b-h*1.36],[X+q*1.37,b-h*1.36],[X+q*1.36,b-h*1.26],[X+q*1.04,b-h*1.26]],'#ffb63d');for(let j=0;j<4;j++){g.fillStyle='#ff9d3c';g.fillRect(X-q*.8+j*q*.42,b-h*.4,q*.2,9)}}}
 hills([400,425,452][n],[12,10,8][n],w+n*2);bg.set(k,c);return c}
const still=(k,W2,H2,f)=>{if(bg.has(k))return bg.get(k);const c=document.createElement('canvas');c.width=Math.ceil(W2);c.height=Math.ceil(H2);f(c.getContext('2d'));bg.set(k,c);return c};
let bgW=-1;function sky(w,ox,oy){const t=TH[w];if(bgW!=w){bg.clear();bgW=w}
 x.drawImage(still('sky',W*dpr,Hh*dpr,q0=>{q0.scale(dpr,dpr);const g=q0.createLinearGradient(0,0,0,Hh*.9);g.addColorStop(0,t.sky[0]);g.addColorStop(1,t.sky[1]);q0.fillStyle=g;q0.fillRect(0,0,W,Hh);const X=W*.72,Y=Hh*.3,r=34*Hh/400,q=q0.createRadialGradient(X,Y,r*.6,X,Y,r*4);q.addColorStop(0,t.sun+'99');q.addColorStop(1,t.sun+'00');q0.fillStyle=q;q0.fillRect(X-r*4,Y-r*4,r*8,r*8);q0.fillStyle=t.sun;q0.beginPath();q0.arc(X,Y,r,0,TAU);q0.fill()}),0,0,W,Hh);
 const z=Hh/400*1.02,SW=Math.round(1400*z),SH=500*z;for(let n=0;n<3;n++){const c=still('z'+n,SW*Math.min(dpr,1.5),SH*Math.min(dpr,1.5),g=>g.drawImage(strip(w,n),0,0,SW*Math.min(dpr,1.5),SH*Math.min(dpr,1.5))),k=[.06,.14,.28][n],o=-(((ox*k*sc)%SW)+SW)%SW,y=Hh-470*z-oy*k*.35*sc;for(let X=o;X<W;X+=SW)x.drawImage(c,X,y,SW,SH);if(y+SH<Hh){x.fillStyle=dk([t.far,t.mid,t.near][n],.2);x.fillRect(0,y+SH-1,W,Hh)}}}
// every road is a ribbon that hangs below the line the wheels run on
function under(l){if(l.o)return l.o;const p=l.p,n=p.length,o=[];for(let i=0;i<n;i++){const a=p[Math.max(0,i-1)],b=p[Math.min(n-1,i+1)],dx=b[0]-a[0],dy=b[1]-a[1],q=Math.hypot(dx,dy)||1;o.push([-dy/q,dx/q])}l.x0=Math.min(...p.map(q=>q[0]));l.x1=Math.max(...p.map(q=>q[0]));return l.o=o}
function ground(w){const t=TH[w],x0=cam.x-W/sc/cam.z*.6,x1=cam.x+W/sc/cam.z*.6;x.lineJoin='round';
 for(const l of Lv.lines){const o=under(l);if(l.x1<x0-30||l.x0>x1+30)continue;let i=0,j=l.p.length-1;if(l.x0<x0-200||l.x1>x1+200){while(i<j&&l.p[i+1][0]<x0-60&&l.p[i][0]<x0-60)i++;while(j>i&&l.p[j-1][0]>x1+60&&l.p[j][0]>x1+60)j--}
  const line=(d,wd,s,cap='round')=>{x.lineWidth=wd;x.strokeStyle=s;x.lineCap=cap;x.beginPath();for(let k=i;k<=j;k++)x.lineTo(l.p[k][0]+o[k][0]*d,l.p[k][1]+o[k][1]*d);x.stroke()};
  line(9,24,INK);line(12,12,t.soil[0],'butt');line(15,5,dk(t.soil[0],.35),'butt');line(5,8,dk(t.top,.25),'butt');line(3.4,5,t.top,'butt');line(2.4,1.8,lt(t.top,.65),'butt')}
 for(const l of Lv.loops){if(l.x+l.R+30<x0||l.x-l.R-30>x1)continue;const c=(r,wd,s,e=0)=>{x.lineWidth=wd;x.strokeStyle=s;x.lineCap='round';x.beginPath();x.arc(l.x,l.y,r,Math.PI/2+l.open+e,Math.PI/2-l.open-e+TAU);x.stroke()};c(l.R+8,20,INK);c(l.R+8,13,dk(t.top,.25));c(l.R+5.5,7,t.top);c(l.R+3.6,1.8,lt(t.top,.65),.02);x.lineCap='butt'}
const fx=Lv.finish,fy=Lv.finishY;if(fx<x1){x.strokeStyle=INK;x.lineWidth=9;x.beginPath();x.moveTo(fx,fy);x.lineTo(fx,fy-122);x.stroke();x.strokeStyle='#eef2f6';x.lineWidth=4;x.stroke();x.fillStyle=INK;x.fillRect(fx-3,fy-125,70,46);for(let i=0;i<5;i++)for(let j=0;j<3;j++){x.fillStyle=(i+j)%2?'#fff':'#2b2935';x.fillRect(fx+i*12.8,fy-122+j*13.3,12.8,13.3)}}}
function bikeAt(b,X,Y,a,o,z){x.save();x.translate(X,Y);x.rotate(a);x.translate(0,HC);x.scale(.5,.5);drawBike(x,b,z,o);x.restore()}

// ---- one frame ----
// Every bike keeps its own best time on every level; the level's best overall is the lowest of them. Up to two ghosts ride along: the best
// run of all and the best run on the bike being ridden, each on the bike that set it. Points are stored HZ times a second and joined by a
// smooth curve at the exact moment being drawn, so a ghost moves as evenly as the player's own bike.
const HZ=30;let shades=[],shadeFor=0;
const bikeBest=(i,n)=>save.times[i]?.[n],topRun=i=>{let k=null;for(const n in save.times[i]||{})if(!k||save.times[i][n]<k.t)k={n,t:save.times[i][n]};return k};
// the runs themselves are too big for localStorage (86 bikes on 32 levels), so they go to the phone's database, with a copy in memory
const runs=new Map(),base=new Promise(ok=>{try{const q=indexedDB.open('race-bike-pro',1);q.onupgradeneeded=()=>q.result.createObjectStore('runs');q.onsuccess=()=>ok(q.result);q.onerror=q.onblocked=()=>ok(null)}catch(e){ok(null)}});
async function putRun(k,v){runs.set(k,v);const d=await base;if(d)try{d.transaction('runs','readwrite').objectStore('runs').put(v,k)}catch(e){}}
async function getRun(k){if(runs.has(k))return runs.get(k);const d=await base;if(!d)return null;return new Promise(ok=>{try{const q=d.transaction('runs').objectStore('runs').get(k);q.onsuccess=()=>{if(q.result)runs.set(k,q.result);ok(q.result||null)};q.onerror=()=>ok(null)}catch(e){ok(null)}})}
function asShade(n,g,tag){if(!g||!g.p||g.p.length<4)return null;const s=[0];for(let i=1;i<g.p.length;i++)s.push(s[i-1]+Math.hypot(g.p[i][0]-g.p[i-1][0],g.p[i][1]-g.p[i-1][1])/WR);return{b:byName(n),p:g.p,hz:g.hz||HZ,s,tag}}
async function loadShade(){const me=++shadeFor,i=li,n=ride.b.n,top=topRun(i);shades=[];if(!top)return;const own=bikeBest(i,n)!=null&&top.n!=n,[a,b]=await Promise.all([getRun(i+'|'+top.n),own?getRun(i+'|'+n):null]);
 if(me==shadeFor)shades=[asShade(top.n,a||save.ghost[i],'Best'),own&&asShade(n,b,'Your '+n)].filter(Boolean)}
function shadeAt(shade,t){const{p,hz,s}=shade,N=p.length-1,f=Math.max(0,t*hz),i=Math.min(N-1,Math.floor(f)),u=Math.min(1,f-i),over=(f-N)/hz;if(over>.4)return null;
 const A=p[Math.max(0,i-1)],B=p[i],C=p[i+1],D=p[Math.min(N,i+2)],far=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])>4500/hz;
 if(far(B,C))return[...(u<.5?B:C).slice(0,2),(u<.5?B:C)[2]/100,s[i],1]; // an extra chance moved the bike: jump, do not glide
 const c=k=>{const b0=B[k],c0=C[k],m0=far(A,B)?c0-b0:(c0-A[k])/2,m1=far(C,D)?c0-b0:(D[k]-b0)/2;return b0+u*(m0+u*(3*(c0-b0)-2*m0-m1+u*(2*(b0-c0)+m0+m1)))};
 return[c(0),c(1),c(2)/100,s[i]+(s[i+1]-s[i])*u,1-Math.max(0,over)/.4]}
// ---- camera ----
// Close when slow, wide when fast, the bike a quarter to a third of the way across. Every part follows on a damped spring that keeps its own
// speed, so a landing, a crash or a change of direction bends the camera's path but never jerks it.
const spring=(o,k,to,T,dt)=>{const w=2/T,e=Math.exp(-w*dt),d=o[k]-to,q=(o[k+'v']+w*d)*dt;o[k+'v']=(o[k+'v']-w*q)*e;o[k]=to+(d+q)*e};
function camReset(){Object.assign(cam,{z:1.12,zv:0,s:.235,sv:0,vx:0,vxv:0,vy:0,vyv:0,low:0,lowv:0});const V=Hh/(sc*1.12);cam.y=ride.y-.1*V;cam.yv=0;cam.x=ride.x+.265*W/(sc*1.12)}
function look(dt){if(dt<=0)return;const m=mode=='pause'?0:1,vx=ride.vx*m,vy=ride.vy*m;spring(cam,'vx',vx,.28,dt);spring(cam,'vy',vy,.2,dt);
 const sp=Math.hypot(cam.vx,cam.vy),Z=[[0,1.12],[400,.94],[850,.87],[1200,.82],[1500,.77],[2300,.68]];let i=1;while(i<Z.length-1&&sp>Z[i][0])i++;
 spring(cam,'z',Z[i-1][1]+(Z[i][1]-Z[i-1][1])*lim((sp-Z[i-1][0])/(Z[i][0]-Z[i-1][0]),0,1),.75,dt);
 spring(cam,'s',cam.vx<0?.235+Math.min(.38,-cam.vx*.0006):.235+Math.min(.135,cam.vx*.0001),.7,dt);
 const V=Hh/(sc*cam.z);cam.x=R0.x+(.5-cam.s)*W/(sc*cam.z);
 // how far the ground ahead lies below the bike: the view sinks a little toward it, so a drop is seen before it arrives
 let low=0;for(let u=0;u<=900;u+=150){let y=-1e9;for(const q of Lv.grid.get(Math.floor((ride.x+u)/CELL))||[])if(q.ny<-.4&&q.loop==null&&Math.min(q.y1,q.y2)>R0.y-40)y=Math.max(y,Math.min(q.y1,q.y2));if(y>-1e8)low=Math.max(low,Math.min(V*.6,y-R0.y)*(1-u/1400))}
 spring(cam,'low',low,.5,dt);
 const T=.3,to=R0.y-.1*V+cam.low*.42+cam.vy*T*.8;spring(cam,'y',to,T,dt);
 // the bike always stays inside the picture: the closer it gets to the edge, the more firmly the view goes along
 const f=(R0.y-cam.y)/V,over=f>.3?f-.3:f<-.3?f+.3:0;if(over){const p=over/(1+Math.abs(over)*9);cam.y+=(over-p)*V}}
function paintRide(now,dt){const w=LEVELS[li].w;
 look(dt);const z=sc*cam.z;
 x.setTransform(dpr,0,0,dpr,0,0);sky(w,cam.x,cam.y);x.save();x.translate(W/2,Hh/2);x.scale(z,z);x.translate(-cam.x,-cam.y);ground(w);
 const zz=Math.max(1,Math.round(sc*dpr*.6*4)/4);
 if(going&&(mode=='ride'||mode=='pause'))for(const h of shades){const q=shadeAt(h,ride.t-H+acc);if(!q)continue;const d=Math.hypot(q[0]-R0.x,q[1]-R0.y),al=(.16+.22*lim(d/150,0,1))*q[4];bikeAt(h.b,q[0],q[1],q[2],{alpha:al,r:[q[3],q[3]]},zz);
  // with two ghosts on the track, a small name says which is which
  if(shades.length>1&&d>90){x.globalAlpha=Math.min(1,al*2.4);x.font='700 '+15/z*sc+'px "Barlow Condensed",sans-serif';x.textAlign='center';x.lineWidth=4/z*sc;x.lineJoin='round';x.strokeStyle=INK;x.fillStyle=h.tag=='Best'?'#ffc629':'#fff';x.strokeText(h.tag,q[0],q[1]-62);x.fillText(h.tag,q[0],q[1]-62);x.globalAlpha=1}}
 const o={lean:vis,r:[ride.wh[0].r||0,ride.wh[1].r||0],noRider:!!fling};if(ride.safe>0)x.globalAlpha=.55+.4*Math.sin(ride.safe*32);bikeAt(ride.b,R0.x,R0.y,R0.a,o,zz);x.globalAlpha=1;
 if(fling){const s=art(ride.b,zz),i=s.pose(0);fling.vy+=G*ride.c.grav*dt;fling.x+=fling.vx*dt;fling.y+=fling.vy*dt;fling.a+=fling.w*dt;const h=touch({L:Lv,c:ride.c,ph:ride.ph},fling.x,fling.y,20)[0];if(h){fling.x+=h.nx*h.d;fling.y+=h.ny*h.d;const v=fling.vx*h.nx+fling.vy*h.ny;if(v<0){fling.vx-=1.4*v*h.nx;fling.vy-=1.4*v*h.ny;fling.vx*=.86;fling.w*=.8}}x.save();x.translate(fling.x,fling.y);x.rotate(fling.a);x.scale(.5,.5);x.translate(8,72);x.drawImage(s.far[i],-OX,-OY,BW,BH);x.drawImage(s.near[i],-OX,-OY,BW,BH);x.restore()}
 for(const p of parts){p.t-=dt;p.vy+=p.g*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;x.globalAlpha=lim(p.t*2.4,0,1);x.fillStyle=p.c;x.beginPath();x.arc(p.x,p.y,p.r*(p.grow?1.6-p.t:1),0,TAU);x.fill()}x.globalAlpha=1;parts=parts.filter(p=>p.t>0);x.restore();if(w==TEST)readout()}
// test world only: the exact inputs and motion, so a screen recording can be compared with the original frame by frame
function readout(){const c=[['Tilt',inp.tilt?(inp.ang*57.296).toFixed(1):inp.lean?inp.lean>0?'front':'back':'0.0'],['Gas',inp.gas?'ON':'-'],['Brake',inp.brake?'ON':'-'],['Speed',Math.hypot(ride.vx,ride.vy).toFixed(0)],['Bike',(-ride.a*57.296).toFixed(1)],['Wheels',(ride.wh[0].on?'B':'-')+(ride.wh[1].on?'F':'-')],['X',ride.x.toFixed(0)],['Y',(-ride.y).toFixed(0)]],w=52,X=(W-w*c.length)/2,Y=Hh-44;
 x.fillStyle='#17131fd9';x.fillRect(X-6,Y,w*c.length+12,38);x.textAlign='center';c.forEach(([k,v],i)=>{x.fillStyle='#cfc8dc';x.font='600 12px "Barlow Condensed",sans-serif';x.fillText(k,X+w*(i+.5),Y+13);x.fillStyle='#fff';x.font='700 18px "Barlow Condensed",sans-serif';x.fillText(v,X+w*(i+.5),Y+31)})}
function paintGarage(){x.setTransform(dpr,0,0,dpr,0,0);const fl=Hh*.665,g=x.createLinearGradient(0,0,0,fl);g.addColorStop(0,'#0f5a5e');g.addColorStop(1,'#2a9a94');x.fillStyle=g;x.fillRect(0,0,W,Hh);
 x.fillStyle='#ffc629';x.fillRect(0,fl*.62,W,fl*.05);x.fillStyle='#f0452f';x.fillRect(0,fl*.69,W,fl*.1);x.strokeStyle='#0d484b';x.lineWidth=2;for(let X=W*.03;X<W;X+=W*.11){x.beginPath();x.moveTo(X,0);x.lineTo(X,fl);x.stroke()}
 const cx=W*.5,q=x.createRadialGradient(cx,fl*.5,10,cx,fl*.5,W*.34);q.addColorStop(0,'#fff6d6aa');q.addColorStop(1,'#fff6d600');x.fillStyle=q;x.fillRect(0,0,W,fl);
 x.fillStyle='#2a2f3d';x.fillRect(0,fl,W,Hh-fl);for(let r=0;r<4;r++){const y0=fl+(Hh-fl)*(r/4)**1.4,y1=fl+(Hh-fl)*((r+1)/4)**1.4,s0=1+r*.42,s1=1.42+r*.42;for(let i=-12;i<12;i++)if((i+r)&1){const u=W*.07;x.fillStyle='#e9e1cc';x.beginPath();x.moveTo(cx+i*u*s0,y0);x.lineTo(cx+(i+1)*u*s0,y0);x.lineTo(cx+(i+1)*u*s1,y1);x.lineTo(cx+i*u*s1,y1);x.fill()}}x.fillStyle=INK;x.fillRect(0,fl-3,W,6);}
function paintMenu(now){x.setTransform(dpr,0,0,dpr,0,0);sky(wi,now*.02,0);x.fillStyle='#17131f55';x.fillRect(0,0,W,Hh)}
// home: the chosen bike leaves a ramp in the world last played
function paintHome(now,dt){x.setTransform(dpr,0,0,dpr,0,0);sky(wi,now*.05,60);const t=TH[wi],s=Math.min(Hh*.6/178,W*.46/270),b=BIKES[save.bike],cx=W*.57,cy=Hh*.53+Math.sin(now/900)*Hh*.012;
 const road=(d,w,c)=>{x.lineWidth=w;x.strokeStyle=c;x.lineCap='round';x.lineJoin='round';x.beginPath();x.moveTo(-40,Hh*.79+d);x.lineTo(W*.12,Hh*.79+d);x.quadraticCurveTo(W*.32,Hh*.79+d,W*.42,Hh*.6+d);x.stroke()};road(9,24,INK);road(12,13,t.soil[0]);road(4,7,t.top);road(2.4,2,lt(t.top,.65));
 wob*=Math.exp(-dt*6);x.save();x.translate(cx,cy);x.rotate(-.24-Math.sin(now/1300)*.025-Math.sin(wob*9)*wob*.1);x.scale(s,s);drawBike(x,b,Math.round(s*dpr*4)/4||1,{r:[now/90,now/90]});x.restore()}
let fc=0;function frame(now){const dt=Math.min(.05,(now-last)/1000||0);last=now;
 if(mode=='home')paintHome(now,dt);else if(mode=='garage')paintGarage();else if(mode=='worlds'||mode=='tracks')paintMenu(now);
 else{
  if(mode=='ride'){if(!going&&(inp.gas||ride.c.reverse&&inp.brake)){going=true;say('')}
   acc+=dt;while(acc>=H){acc-=H;const t0=ride.t,f0=ride.flips;P0.x=ride.x;P0.y=ride.y;P0.a=ride.a;step(ride,going?inp:{...inp,gas:0,brake:ride.c.reverse?0:1});if(!going)ride.t=0;else if(Math.floor(t0*HZ)!=Math.floor(ride.t*HZ)||!rec.length)rec.push([Math.round(ride.x*10)/10,Math.round(ride.y*10)/10,Math.round(ride.a*100)]);
    if(ride.saved){ride.saved=0;P0.x=ride.x;P0.y=ride.y;P0.a=ride.a;say('Extra chance!');tone(880,.25)}
    if(ride.flips>f0){say(ride.flipped+'!');tone(700,.2)}
    if(ride.dead||ride.done)break}
   if(inp.gas&&ride.wh[0].on&&fc%3==0){const p=place(ride,-ride.c.hw,HC+WR);parts.push({x:ride.x+p[0],y:ride.y+p[1],vx:ride.vx*.2-40,vy:-30-Math.random()*60,g:160,r:2+Math.random()*3,t:.45,c:TH[LEVELS[li].w].top,grow:1})}
   if(has(ride.b,'SUPER')||has(ride.b,'ULTRA'))if(inp.gas&&fc%2==0){const p=place(ride,-ride.c.hw-26,-6);parts.push({x:ride.x+p[0],y:ride.y+p[1],vx:ride.vx*.4,vy:ride.vy*.4,g:0,r:4+Math.random()*3,t:.3,c:fc%4?'#ff8a1f':'#ffe27a'})}
   sound();if(ride.dead)crash();else if(ride.done)finish()}
  else if(mode=='dead'){deadT+=dt;ride.vy+=G*ride.c.grav*dt;ride.vx*=1-dt;const h=ride.dead=='fall'?0:touch(ride,ride.x+ride.vx*dt,ride.y+ride.vy*dt,24)[0];ride.x+=ride.vx*dt;ride.y+=ride.vy*dt;ride.a+=ride.w*dt;if(h){ride.x+=h.nx*h.d;ride.y+=h.ny*h.d;const v=ride.vx*h.nx+ride.vy*h.ny;if(v<0){ride.vx-=1.3*v*h.nx;ride.vy-=1.3*v*h.ny}ride.vx*=.95;ride.w*=.93}}
  // draw between two physics steps, so the picture moves evenly at any screen rate
  {const u=mode=='ride'?acc/H:1;R0.x=P0.x+(ride.x-P0.x)*u;R0.y=P0.y+(ride.y-P0.y)*u;R0.a=P0.a+(ride.a-P0.a)*u}
  if(mode!='pause'&&mode!='end')paintRide(now,dt);else if(mode=='end')paintRide(now,dt*.6);
  $('time').textContent=ride.t.toFixed(2);if(fc%6==0)$('prog').firstChild.style.width=lim(ride.x/Lv.finish*100,0,100)+'%';if(msgT>0&&(msgT-=dt)<=0)$('msg').textContent=''}
 if(fc%20==0){const k=innerWidth+'x'+innerHeight+portrait()+turned();if(k!=seenSize){seenSize=k;fit()}} // catches a turn even if the phone never announces it
 fc++;requestAnimationFrame(frame)}
const puff=(X,Y,n,c)=>{for(let i=0;i<n;i++)parts.push({x:X,y:Y,vx:(Math.random()-.5)*220,vy:-Math.random()*150,g:300,r:2+Math.random()*4,t:.5,c})};
const say=(t,s=1.3)=>{$('msg').textContent=t;msgT=t?s:0};

// ---- flow ----
const WHY={head:'Rider hit head first',body:'The track hit the frame',fall:'Fell off the track'};
function start(i){li=i;Lv=build(LEVELS[i].t);ride=fresh();loadShade();going=false;acc=0;rec=[];parts=[];fling=null;deadT=0;mode='ride';vis=0;for(const q of[P0,R0]){q.x=ride.x;q.y=ride.y;q.a=ride.a}camReset();wi=LEVELS[i].w;for(const s of['home','garage','worlds','tracks','over'])$(s).hidden=true;$('hud').hidden=false;{const t=topRun(i),m=bikeBest(i,ride.b.n);say('Hold gas to start'+(t?`\nBest ${t.t.toFixed(2)} on ${t.n}`+(t.n==ride.b.n?'':m?`\n${ride.b.n} best ${m.toFixed(2)}`:`\nNo time on ${ride.b.n} yet`):''),99)}sync()}
function crash(){mode='dead';deadT=0;hush();tone(110,.45);puff(ride.x,ride.y,16,'#ffb63d');const p=place(ride,-6,-36);if(ride.dead!='fall'&&!(ride.c.helmet&&ride.dead=='frame'))fling={x:ride.x+p[0],y:ride.y+p[1],vx:ride.vx*.8+40,vy:Math.min(ride.vy*.4,0)-170,w:7,a:ride.a};say(WHY[ride.dead]+'. Tap to retry',99)}
function finish(){mode='end';hush();tone(520,.15);setTimeout(()=>tone(780,.3),130);const t=ride.t,bn=ride.b.n,n=stars(li,t,ride.flips),old=save.best[li],nb=!old||t<old,mine=bikeBest(li,bn),nm=!mine||t<mine;save.star[li]=Math.max(save.star[li]||0,n);if(nm){(save.times[li]||={})[bn]=t;putRun(li+'|'+bn,{hz:HZ,p:rec})}if(nb){save.best[li]=t;save.ghost[li]={n:bn,hz:HZ,p:rec}}store();say('');$('ot').innerHTML=`<em>${LEVELS[li].n}</em> ${nb&&old?'new best!':nm&&mine?'bike best!':'cleared!'}`;$('os').innerHTML=[0,1,2].map(k=>`<i class="${k<n?'y':''}" style="animation-delay:${.15+k*.22}s">★</i>`).join('');$('os').setAttribute('aria-label',n+' of 3 stars');
 $('tm').innerHTML=`<div><small>Your time</small>${t.toFixed(2)}</div><div><small>${bn} best</small>${bikeBest(li,bn).toFixed(2)}</div><div><small>Best overall</small>${save.best[li].toFixed(2)}</div>`;
 const goal=n==3?0:PAR[li]*(n==2?1.06:1.3);$('op').textContent=(ride.flips?ride.flips+(ride.flips>1?' flips. ':' flip. '):'')+(goal?`${n==2?'Three':'Two'} stars: ${goal.toFixed(2)}`:'');$('or').textContent='Retry';$('on').hidden=LEVELS[li+1]?.w==null||LEVELS[li+1].w==TEST&&LEVELS[li].w!=TEST;$('on').textContent='Next level';setTimeout(()=>{if(mode=='end')$('over').hidden=false},650)}
function pause(){if(mode!='ride')return;mode='pause';hush();$('ot').innerHTML='Paused';$('os').textContent=$('tm').textContent='';$('op').textContent=LEVELS[li].n+' on the '+ride.b.n+' bike';$('on').hidden=false;$('on').textContent='Resume';$('over').hidden=false}
const SCR=['home','garage','worlds','tracks'];let from='home';
function show(m){if(m=='garage'&&mode!='garage')from=SCR.includes(mode)?mode:'tracks';mode=m;hush();$('hud').hidden=$('over').hidden=true;for(const s of SCR)$(s).hidden=s!=m;if(m=='tracks')cards();if(m=='worlds')worlds();if(m=='garage')pick(save.bike,true);$('hb').textContent=BIKES[save.bike].n;wob=1}
const won=w=>LEVELS.reduce((a,l,i)=>a+(l.w==w?save.star[i]||0:0),0);
function worlds(){$('wcards').innerHTML=[TEST,0,1,2,3].map(w=>[WORLDS[w],w]).map(([n,w])=>`<button data-w="${w}"><canvas width="380" height="330"></canvas><b>${n}</b><small>★ ${won(w)} of 24</small></button>`).join('');
 [...$('wcards').querySelectorAll('canvas')].forEach((c,at)=>{const w=at?at-1:TEST,q=c.getContext('2d'),t=TH[w],s=q.createLinearGradient(0,0,0,300);s.addColorStop(0,t.sky[0]);s.addColorStop(1,t.sky[1]);q.fillStyle=s;q.fillRect(0,0,380,330);q.fillStyle=t.sun;q.beginPath();q.arc(290,84,32,0,TAU);q.fill();for(let n=0;n<3;n++)q.drawImage(strip(w,n),260+n*210,60,560,440,0,-30,380,380);
  // one ring over its ramp, the mark of every world
  const line=(f,wd,cl)=>{q.lineWidth=wd;q.strokeStyle=cl;q.lineCap=q.lineJoin='round';q.beginPath();f();q.stroke()},ring=()=>q.arc(196,138,56,Math.PI/2+.72,Math.PI/2-.72+TAU),road=()=>{q.moveTo(-20,266);q.lineTo(80,266);q.quadraticCurveTo(140,266,190,218);q.quadraticCurveTo(240,266,300,266);q.lineTo(400,266)};for(const f of[ring,road]){line(f,18,INK);line(f,9,t.top)}})}
function cards(){$('wn').textContent=WORLDS[wi];$('note').textContent=`★ ${won(wi)} of 24, riding ${BIKES[save.bike].n}`;const ids=LEVELS.map((l,i)=>i).filter(i=>LEVELS[i].w==wi);$('cards').innerHTML=ids.map((i,k)=>`<button data-i="${i}" aria-label="Level ${k+1}, ${LEVELS[i].n}"><b>${k+1}</b><em>${LEVELS[i].n}</em><canvas width="440" height="130"></canvas><small><span class="st">${'★'.repeat(save.star[i]||0)+'☆'.repeat(3-(save.star[i]||0))}</span><span>${save.best[i]?(bikeBest(i,BIKES[save.bike].n)&&topRun(i).n!=BIKES[save.bike].n?'<u>'+bikeBest(i,BIKES[save.bike].n).toFixed(2)+'</u> ':'')+'Best '+save.best[i].toFixed(2):'3★ '+(PAR[i]*1.06).toFixed(2)}</span></small></button>`).join('');
 [...$('cards').querySelectorAll('canvas')].forEach((c,n)=>{const i=ids[n],g=c.getContext('2d'),L=LEVELS[i].L||=build(LEVELS[i].t),x1=Math.max(L.finish+260,...L.lines.slice(0,-1).flatMap(l=>l.p.map(p=>p[0]))),y0=Math.min(L.minY,...L.loops.map(l=>l.y-l.R)),k=Math.min(424/(x1+300),112/(L.maxY-y0+60)),X=v=>220+(v-(x1-180)/2)*k,Y=v=>66+(v-(y0+L.maxY)/2)*k;g.lineJoin=g.lineCap='round';g.strokeStyle=INK;g.lineWidth=4.4;
  for(const l of L.lines){g.beginPath();l.p.forEach(p=>g.lineTo(X(Math.min(p[0],x1)),Y(p[1])));g.stroke()}
  for(const l of L.loops){g.beginPath();g.arc(X(l.x),Y(l.y),l.R*k,Math.PI/2+l.open,Math.PI/2-l.open+TAU);g.stroke()}g.fillStyle='#e0301c';g.beginPath();g.moveTo(X(L.finish),Y(L.finishY)-2);g.lineTo(X(L.finish),Y(L.finishY)-28);g.lineTo(X(L.finish)+16,Y(L.finishY)-21);g.lineTo(X(L.finish),Y(L.finishY)-14);g.fill()})}
const tiles=[];const COL={ACRO:'#4f7d0c',GHOST:'#2f7f9f',AWD:'#2f6fb8',EXTRA:'#c42350',TUNED:'#a04a12',HOG:'#525b6b',INDESTRUCTIBLE:'#7a5233',SUPER_HELMET:'#0b7698',LOW_GRAVITY:'#c2571a',SUPER:'#c42338',ULTRA:'#5b2be0',REVERSE:'#8c6300'};
// the garage: bikes as cards, the chosen one in front. Swipe, tap a card or tap the row below.
const SETS=[['All',()=>1],['Shop',b=>b.grp==G1],['Tournament',b=>/tournament/.test(b.grp)],['World Tour',b=>b.grp==WT],['More',b=>b.grp==MORE]],pics=new Map();let set=0,list=BIKES.map(b=>b.i);
function pic(i){let c=pics.get(i);if(!c){c=document.createElement('canvas');c.width=500;c.height=320;const q=c.getContext('2d');q.setTransform(1.62,0,0,1.62,250,262);drawBike(q,BIKES[i],1.75,{});ART.delete(i+'@1.75');if(pics.size>14)pics.delete(pics.keys().next().value);pics.set(i,c)}return c}
function pick(i,snap){if(!list.includes(i)){set=0;list=BIKES.map(b=>b.i);filt()}save.bike=i;save.bn=BIKES[i].n;store();wob=1;const at=list.indexOf(i),D=$('deck'),keep=new Map([...D.children].map(e=>[+e.dataset.i,e]));
 for(let o=-2;o<=2;o++){const j=list[at+o];if(j==null)continue;let e=keep.get(j);keep.delete(j);if(!e){const b=BIKES[j];e=document.createElement('div');e.className='bk';e.dataset.i=j;e.innerHTML=`<h3>${b.n}</h3><div class="sp"><span>Speed</span><i><b style="width:${b.speed/3.5}%"></b></i><span>${b.speed}</span></div><canvas width="500" height="320"></canvas><div><div class="ab">${b.ab.map(a=>`<span style="background:${COL[a]}">${ABILITY[a].name}</span>`).join('')}</div><p>${b.d}</p></div>`;D.append(e);e.querySelector('canvas').getContext('2d').drawImage(pic(j),0,0)}
  e.style.zIndex=5-Math.abs(o);e.style.opacity=Math.abs(o)==2?.8:1;e.style.transform=`translate(${o*200+Math.sign(o)*26}px,-50%) scale(${o?.7:1})`}
 for(const e of keep.values())e.remove();
 tiles.forEach((e,j)=>e.setAttribute('aria-pressed',j==i));const e=tiles[i];$('rail').scrollTo({left:e.offsetLeft-$('rail').offsetLeft-$('rail').clientWidth/2+34,behavior:snap?'auto':'smooth'})}
const turn=d=>{const j=list[list.indexOf(save.bike)+d];if(j!=null){pick(j);tone(300,.06)}};
function filt(){$('filt').innerHTML=SETS.map((s,k)=>`<button data-k="${k}" aria-pressed="${k==set}">${s[0]}</button>`).join('');tiles.forEach((e,i)=>e.hidden=!list.includes(i))}
$('filt').onclick=e=>{const k=e.target.dataset.k;if(k==null)return;set=+k;list=BIKES.filter(SETS[set][1]).map(b=>b.i);filt();$('deck').innerHTML='';pick(list.includes(save.bike)?save.bike:list[0],true)};
{let x0=null,moved=0;const D=$('deck');D.onpointerdown=e=>{x0=pos(e);moved=0;D.setPointerCapture(e.pointerId)};D.onpointermove=e=>{if(x0==null)return;const d=pos(e)-x0;if(Math.abs(d)>70){turn(d>0?-1:1);x0=pos(e);moved=1}};D.onpointerup=e=>{if(x0!=null&&!moved){const c=document.elementsFromPoint(e.clientX,e.clientY).find(q=>q.classList.contains('bk'));if(c&&+c.dataset.i!=save.bike){pick(+c.dataset.i);tone(300,.06)}}x0=null};D.onpointercancel=()=>x0=null}
// distance along the screen's long side, also while the page is turned to landscape by itself
function pos(e){return $('stage').classList.contains('up')?($('stage').classList.contains('other')?-e.clientY:e.clientY):e.clientX}
$('rail').innerHTML=BIKES.map(b=>`<button data-i="${b.i}" aria-label="${b.n}"><canvas width="215" height="150"></canvas></button>`).join('');
tiles.push(...$('rail').querySelectorAll('button'));filt();$('rail').onclick=e=>{const b=e.target.closest('button');if(b){pick(+b.dataset.i);tone(300,.06)}};$('cards').onclick=e=>{const b=e.target.closest('button');if(b){wake();if(save.tilt&&!live)tiltOn();start(+b.dataset.i)}};
$('wcards').onclick=e=>{const b=e.target.closest('button');if(b){wi=+b.dataset.w;show('tracks')}};
const todo=new Set(BIKES.map(b=>b.i));
function thumbs(){if(!todo.size)return;if(mode=='ride')return setTimeout(thumbs,900);const c=$('rail').scrollLeft+$('rail').clientWidth/2;let j=-1,d=1e9;for(const i of todo){const q=Math.abs(tiles[i].offsetLeft-$('rail').offsetLeft+34-c);if(q<d){d=q;j=i}}todo.delete(j); // the tiles in view come first
 const g=tiles[j].firstChild.getContext('2d');g.setTransform(.7,0,0,.7,107,120);drawBike(g,BIKES[j],.8,{});ART.delete(j+'@0.80');setTimeout(thumbs,16)}
$('go').onclick=()=>show('worlds');$('toG').onclick=$('wg').onclick=$('og').onclick=()=>show('garage');$('gb').onclick=()=>show(from);$('wb').onclick=()=>show('home');$('back').onclick=()=>show('worlds');$('retry').onclick=()=>start(li);$('pause').onclick=pause;$('oq').onclick=()=>show('tracks');$('or').onclick=()=>start(li);$('on').onclick=()=>{if(mode=='pause'){mode='ride';$('over').hidden=true}else start(li+1)};
$('stage').addEventListener('pointerdown',e=>{if(mode=='dead'&&deadT>.45&&!e.target.closest('#top')){start(li)}},true);

// ---- controls ----
function sync(){inp.gas=held.gas?1:0;inp.brake=held.brk?1:0;if(live&&!held.lb&&!held.lf)return;inp.tilt=0;inp.lean=(held.lf?1:0)-(held.lb?1:0)}
for(const id of['gas','brk','lb','lf']){const e=$(id),set=v=>{held[id]=v;e.classList.toggle('on',!!v);sync()};e.onpointerdown=v=>{v.preventDefault();try{e.setPointerCapture(v.pointerId)}catch(q){}wake();set(1)};e.onpointerup=e.onpointercancel=e.onlostpointercapture=()=>set(0)}
$('hud').addEventListener('touchstart',e=>{if(!e.target.closest('#top button'))e.preventDefault()},{passive:false});cv.addEventListener('touchstart',e=>e.preventDefault(),{passive:false});for(const n of['contextmenu','selectstart','gesturestart','dblclick'])document.addEventListener(n,e=>e.preventDefault(),{passive:false});
const KEY={ArrowUp:'gas',w:'gas',ArrowDown:'brk',s:'brk',ArrowLeft:'lb',a:'lb',ArrowRight:'lf',d:'lf'};
addEventListener('keydown',e=>{if(mode=='garage'&&/Arrow(Left|Right)/.test(e.key))return turn(e.key=='ArrowLeft'?-1:1);if($('hud').hidden)return;if(KEY[e.key]){if(mode=='dead'&&deadT>.6&&!e.repeat)start(li);held[KEY[e.key]]=1;wake();sync();e.preventDefault()}if(e.key=='r')start(li);if(e.key=='Escape')mode=='pause'?$('on').click():pause()});
addEventListener('keyup',e=>{if(KEY[e.key]){held[KEY[e.key]]=0;sync()}});addEventListener('blur',()=>{for(const k in held)held[k]=0;sync()});document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
// ---- motion, the same as Moto Race: roll the phone like a steering wheel and the bike takes that angle ----
Promise.resolve(window.claude&&claude.use?claude.use('permissions'):null).then(p=>perms=p,()=>{});
addEventListener('devicemotion',e=>{const a=e.accelerationIncludingGravity;if(!save.tilt||!a||a.x==null)return;
 if(!live){live=true;$('hud').classList.add('tilt');ctl()}
 const run=mode=='ride'&&going,now=performance.now();if(!run&&Math.abs(a.x)>1.5)sgn=Math.sign(a.x);
 // upright page with the phone held sideways: gravity tells which way up it is. Never during a ride.
 if(!run&&was=='up'&&Math.abs(a.x)>6.5){const k=(APPLE?-a.x:a.x)>0?0:1;if(k==save.side)flip=0;else if(++flip>40){flip=0;save.side=k;store();seenSize='';fit()}}
 if(Math.hypot(a.x,a.y)>2.5){const t=Math.atan2(a.y*sgn,a.x*sgn);raw=run?raw+Math.atan2(Math.sin(t-raw),Math.cos(t-raw)):t} // keeps counting past upside down
 const t=raw-save.zero;if(!run&&Math.abs(t-roll)>3)roll=t;const ms=Math.min(100,now-seen);seen=now;rate+=((t-prevT)/Math.max(ms,4)*1000-rate)*(1-Math.exp(-ms/90));prevT=t;roll+=(t-roll)*(1-Math.exp(-ms/(26+70/(1+Math.abs(rate)*1.6))));
 if(held.lb||held.lf)return;inp.tilt=1;inp.ang=roll*save.tune.tilt;inp.full=.26*save.tune.flip;inp.chase=save.tune.chase;inp.lean=lim(roll/.6,-1,1)});
// phones that need a yes for motion are asked at most once per launch, from a tap
function tiltOn(){save.tilt=true;store();return live?Promise.resolve():asked||(asked=ask())}
async function ask(){try{if(perms&&!save.okd){await perms.request(['motion']);save.okd=1;store()}if(window.DeviceMotionEvent&&DeviceMotionEvent.requestPermission&&await DeviceMotionEvent.requestPermission()!='granted')throw 0}catch(e){return ctl('Motion access was not given, so the lean buttons are on. To be asked again, close the game fully and reopen it.')}
 setTimeout(()=>{if(!live){asked=null;ctl('No motion is arriving here, so the lean buttons are on. Motion works in your phone’s browser and in the installed app.')}},2000)}
const ROWS=[['tilt','Tilt sensitivity',.5,2],['chase','Tilt quickness',.5,2],['flip','Full spin at',.5,2.5],['grav','Gravity',.6,1.3]];
function ctl(m){$('tilt').textContent=save.tilt&&live?'Motion: on':'Motion: off';$('tn').textContent=m||(live?'Roll the phone like a steering wheel. A soft tilt turns the bike slowly, more tilt turns it faster, and level stops the turn. Small tilts count, so hold the phone how you like to play and tap Set level.':'Turn motion on to lean by rolling the phone. Until then, use the lean buttons.');
 $('rows').innerHTML=ROWS.map(([k,n])=>`<div><span>${n}</span><button data-k="${k}" data-d="-.05" aria-label="Less ${n}">−</button><output>${k=='flip'?Math.round(save.tune.flip*15)+'°':Math.round(save.tune[k]*100)+'%'}</output><button data-k="${k}" data-d=".05" aria-label="More ${n}">+</button></div>`).join('');$('level').disabled=!live}
$('rows').onclick=e=>{const d=e.target.dataset;if(!d.k)return;const r=ROWS.find(q=>q[0]==d.k);save.tune[d.k]=Math.round(lim(save.tune[d.k]+ +d.d,r[2],r[3])*100)/100;store();ctl()};
$('set').onclick=()=>{ctl();$('level').textContent='Set level';$('ctl').hidden=false};$('done').onclick=()=>$('ctl').hidden=true;$('reset').onclick=()=>{save.tune={...TUNE};save.zero=0;store();ctl()};
$('level').onclick=()=>{save.zero=lim(raw,-.6,.6);store();$('level').textContent='Level set'};
$('tilt').onclick=()=>{if(save.tilt&&live){save.tilt=live=false;asked=null;inp.tilt=inp.lean=0;$('hud').classList.remove('tilt');store();ctl()}else{asked=null;tiltOn()}};

// ---- sound ----
let ac,o1,o2,gn,lp;function wake(){if(save.mute)return;try{if(!ac){ac=new(window.AudioContext||webkitAudioContext)();lp=ac.createBiquadFilter();lp.type='lowpass';lp.frequency.value=500;gn=ac.createGain();gn.gain.value=0;for(const t of['sawtooth','square']){const o=ac.createOscillator();o.type=t;o.connect(lp);o.start();t[1]=='a'?o1=o:o2=o}lp.connect(gn).connect(ac.destination)}ac.resume()}catch(e){}}
function sound(){if(!ac||save.mute)return;const v=Math.abs(ride.wh[0].s)*WR,t=ac.currentTime,j=ride.c.power>1,gear=j?0:(v%210)/210,f=j?70+v*.16:44+gear*60+v*.05;o1.frequency.setTargetAtTime(f,t,.04);o2.frequency.setTargetAtTime(f*(j?2.01:.5),t,.04);lp.frequency.setTargetAtTime(inp.gas?900:380,t,.06);gn.gain.setTargetAtTime(inp.gas?.075:.03,t,.06)}
function hush(){if(gn)gn.gain.setTargetAtTime(0,ac.currentTime,.05)}
function tone(f,d){if(!ac||save.mute)return;const o=ac.createOscillator(),v=ac.createGain();o.type='triangle';o.frequency.value=f;v.gain.setValueAtTime(.16,ac.currentTime);v.gain.exponentialRampToValueAtTime(.001,ac.currentTime+d);o.connect(v).connect(ac.destination);o.start();o.stop(ac.currentTime+d)}
const st=()=>$('snd').textContent=save.mute?'Sound: off':'Sound: on';st();$('snd').onclick=()=>{save.mute=!save.mute;store();st();save.mute?hush():wake()};

if(!BIKES[save.bike])save.bike=0;fit();for(const i in save.star)if(LEVELS[i])wi=LEVELS[i].w;show('home');thumbs();requestAnimationFrame(frame);
// bikes that have picture files take them on as soon as they are loaded
loadSprites().then(n=>{if(n){pics.clear();$('deck').innerHTML='';for(const i of BIKES.keys())if(FILES_OF.has(BIKES[i].n))todo.add(i);thumbs();if(mode=='garage')pick(save.bike,true)}});
$('ver').textContent=$('hv').textContent='Version '+VERSION;
// ---- installed app: landscape lock where the phone allows it, offline copy, and an Update button ----
const wide=()=>{try{const q=screen.orientation&&screen.orientation.lock&&screen.orientation.lock('landscape');if(q&&q.catch)q.catch(()=>{})}catch(e){}};wide();addEventListener('pointerdown',wide,{once:true});
if(!window.claude&&location.protocol.startsWith('http')){if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
 const check=async()=>{try{const v=(await(await fetch('version.json?t='+Date.now(),{cache:'no-store'})).json()).version;if(typeof v=='string'&&v!=VERSION){$('upd').textContent='Update to '+v.slice(0,12);$('upd').hidden=false}}catch(e){}};check();document.addEventListener('visibilitychange',()=>{if(!document.hidden)check()});$('upd').onclick=()=>location.reload()}
// ---- full screen: automatic on the first tap where the phone allows it, plus a button ----
{const d=document,el=d.documentElement,req=el.requestFullscreen||el.webkitRequestFullscreen,isApp=()=>matchMedia('(display-mode:standalone),(display-mode:fullscreen)').matches||navigator.standalone,cur=()=>d.fullscreenElement||d.webkitFullscreenElement,can=!!req&&(d.fullscreenEnabled||d.webkitFullscreenEnabled);
 const enter=async()=>{if(!can||cur())return;try{await req.call(el,{navigationUI:'hide'});wide()}catch(e){}},upd=()=>{$('full').hidden=!can||isApp()&&!cur();$('full').textContent=cur()?'Exit full screen':'Full screen';[0,120,400,900].forEach(t=>setTimeout(fit,t))};
 $('full').onclick=()=>{if(cur()){save.full=false;store();(d.exitFullscreen||d.webkitExitFullscreen).call(d)}else{save.full=true;store();enter()}};
 for(const n of['fullscreenchange','webkitfullscreenchange'])d.addEventListener(n,upd);upd();
 if(!can&&!isApp()&&/iPhone|iPod/.test(navigator.userAgent)){$('ios').hidden=false}
 // tapping into the track list or a track goes full screen, unless the player has turned it off
 const auto=()=>{if(save.full!==false&&!isApp()&&matchMedia('(pointer:coarse)').matches)enter()};$('go').addEventListener('click',auto);$('cards').addEventListener('click',auto)}
if(window.visualViewport)visualViewport.addEventListener('resize',fit);[100,500,1500].forEach(t=>setTimeout(fit,t));
window.KIN={get cam(){return cam},shadeAt,get shades(){return shades},topRun,getRun,look,frame,cards,start,show,pick,get ride(){return ride},inp,held,get mode(){return mode}}; // for testing
})();
