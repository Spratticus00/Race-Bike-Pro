// ===== SCREENS, CONTROLS AND SCENERY =====
(()=>{
const $=i=>document.getElementById(i),cv=$('c'),x=cv.getContext('2d'),lim=(v,a,b)=>Math.max(a,Math.min(b,v)),rnd=i=>{const s=Math.sin(i*127.1+3)*43758.5;return s-Math.floor(s)};
let save={bike:0,best:{},star:{},ghost:{},mute:false,tilt:true,zero:0,tune:{}};const TUNE={tilt:1,grav:1,chase:1,flip:1};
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
if(!save.v11){save.v11=1;save.tune.flip=1;try{const m=JSON.parse(localStorage.getItem('newt2')||'{}'),t=m.tune;if(t){if(t.tilt)save.tune.tilt=t.tilt;if(t.chase)save.tune.chase=t.chase;if(t.flip)save.tune.flip=Math.max(.6,Math.min(1,t.flip*35/25))}if(m.zero)save.zero=m.zero}catch(e){}}
const store=()=>{try{localStorage.setItem('race-bike-pro',JSON.stringify(save))}catch(e){}};
let W=1,Hh=1,dpr=1,sc=1,mode='garage',li=0,Lv=build(LEVELS[0].t),ride=newRide(Lv,BIKES[save.bike]),going=false,acc=0,last=0,rec=[],parts=[],fling=null,msgT=0,deadT=0,wob=0;
let live=false,sgn=1,seen=0,roll=0,raw=0,asked=null,perms=null,rate=0,prevT=0,vis=0;const P0={x:0,y:0,a:0},R0={x:0,y:0,a:0};
let side=.235;const cam={x:0,y:0,z:1},inp={gas:0,brake:0,lean:0,tilt:0,ang:0},held={};

// Raise this with every release, together with version.json and the cache name in sw.js.
const VERSION='1.11';
const fresh=()=>{const r=newRide(Lv,BIKES[save.bike]);r.c.grav*=save.tune.grav;return r};
// ---- the stage is always landscape; an upright phone gets the game drawn sideways ----
// Landscape only. When the phone has turned its screen, the game is drawn straight. Only if the phone keeps its screen upright
// (rotation locked) is the game laid along the long side. The screen's own orientation decides, never a page height, which phones report late.
let was='',seenSize='';const portrait=()=>matchMedia('(orientation:portrait)').matches;
function fit(){const app=matchMedia('(display-mode:standalone),(display-mode:fullscreen)').matches||navigator.standalone,pt=portrait(),up=pt&&matchMedia('(pointer:coarse)').matches,s=$('stage'),lo=Math.min(screen.width,screen.height),hi=Math.max(screen.width,screen.height);
 let w=innerWidth,h=innerHeight;if(pt!=h>w&&up){const q=w;w=h;h=q} // sizes still from before the turn
 if(app){h=Math.max(h,Math.min($('vh').offsetHeight,h+110));if(navigator.standalone){const W2=pt?lo:hi,H2=pt?hi:lo;if(Math.abs(W2-w)<=110)w=Math.max(w,W2);if(Math.abs(H2-h)<=110)h=Math.max(h,H2)}} // installed iPhone apps under-report their size at first
 if(up){if(was!='up')s.classList.toggle('other',was=='wide'&&live&&sgn<0);s.classList.add('up');
  s.style.cssText=`width:${h}px;height:${w}px;transform:${s.classList.contains('other')?`translateY(${h}px) rotate(-90deg)`:`translateX(${w}px) rotate(90deg)`}`}
 else{s.className='';if(h>w){const q=Math.round(w*.52);s.style.cssText=`width:${w}px;height:${q}px;top:${(h-q)/2|0}px`}else s.style.cssText=`width:${w}px;height:${h}px`}
 was=up?'up':'wide';if(s.clientWidth==W&&s.clientHeight==Hh)return;
 W=s.clientWidth;Hh=s.clientHeight;dpr=Math.min(devicePixelRatio||1,2);cv.width=W*dpr;cv.height=Hh*dpr;sc=lim(Math.min(W/1278,Hh/590),.42,1.5)*1.04;bg.clear()}
const bg=new Map();addEventListener('resize',fit);addEventListener('orientationchange',()=>[60,300,800].forEach(t=>setTimeout(fit,t)));addEventListener('pageshow',fit);

// ---- scenery ----
const TH=[
 {sky:['#2f9fc9','#ffd99a'],far:'#d98b5f',mid:'#b85a3c',near:'#8a3b30',top:'#f0b35a',soil:['#c96f3b','#6b2d2c'],sun:'#fff3c4'},
 {sky:['#5aa7e0','#e3f3f2'],far:'#8fb3cc',mid:'#4f86a0',near:'#275a5e',top:'#8fc65a',soil:['#7d6048','#352b36'],sun:'#ffffff'},
 {sky:['#141a4a','#d1557e'],far:'#4a3a86',mid:'#2e2a68',near:'#191a45',top:'#62d6d0',soil:['#4a5678','#1c1d3c'],sun:'#ffe3b0'},
 {sky:['#3b1d3a','#ff8a3c'],far:'#7d3a45',mid:'#55283b',near:'#2f1a2e',top:'#ffb63d',soil:['#6c6472','#2a2230'],sun:'#fff0a0'}];
function strip(w,n){const k=w+'.'+n;if(bg.has(k))return bg.get(k);const c=document.createElement('canvas'),S=1400;c.width=S;c.height=500;const g=c.getContext('2d'),t=TH[w],col=[t.far,t.mid,t.near][n],G=(a,b,y0,y1)=>{const q=g.createLinearGradient(0,y0,0,y1);q.addColorStop(0,a);q.addColorStop(1,b);return q};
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
// boulders and blocks sit behind the road's edge, decks and rock roofs in front of it
const path=p=>{x.beginPath();p.forEach(q=>x.lineTo(q[0],q[1]));x.closePath()};
function props(w,x0,x1){const t=TH[w];for(const s of Lv.solids){if(s.x1<x0||s.x0>x1)continue;
  if(s.kind=='ball'){const g=x.createRadialGradient(s.cx-s.r*.35,s.cy-s.r*.6,s.r*.1,s.cx,s.cy,s.r*1.1),c=[ '#c98a5c','#8d97a3','#7f8fc0','#8a8090'][w];g.addColorStop(0,lt(c,.45));g.addColorStop(.45,c);g.addColorStop(1,dk(c,.5));x.beginPath();x.arc(s.cx,s.cy,s.r-1,0,TAU);x.strokeStyle=INK;x.lineWidth=7;x.stroke();x.fillStyle=g;x.fill();x.lineWidth=2.4;x.strokeStyle=INK+'99';x.lineCap='round';for(const[a,b,c2,d]of[[-.5,-.75,-.2,-.45],[-.2,-.45,-.38,-.2],[.3,-.8,.42,-.5],[.42,-.5,.66,-.42]]){x.beginPath();x.moveTo(s.cx+a*s.r,s.cy+b*s.r);x.lineTo(s.cx+c2*s.r,s.cy+d*s.r);x.stroke()}}
  if(s.kind=='block'){const y0=s.p[0][1],y1=s.p[3][1],wd=s.x1-s.x0,c=['#d99a56','#a8713f',['#d2574a','#2f93a0','#d9a23a'][Math.round(s.x0/50)%3],'#7f8794'][w],g=x.createLinearGradient(0,y0,0,y1);g.addColorStop(0,lt(c,.3));g.addColorStop(.35,c);g.addColorStop(1,dk(c,.4));path(s.p);x.strokeStyle=INK;x.lineWidth=7;x.stroke();x.fillStyle=g;x.fill();x.save();x.clip();x.strokeStyle=INK+'88';x.lineWidth=2.4;x.beginPath();for(let X=s.x0+wd/5;X<s.x1-2;X+=wd/5){x.moveTo(X,y0+5);x.lineTo(X,y1)}x.stroke();x.strokeStyle='#ffffff77';x.lineWidth=2.4;x.beginPath();x.moveTo(s.x0+8,y0+3);x.lineTo(s.x1-8,y0+3);x.stroke();x.restore()}}}
function rocks(w,x0,x1){const t=TH[w],top=cam.y-Hh/sc/cam.z*.6;for(const s of Lv.solids){if(s.x1<x0-20||s.x0>x1+20)continue;
  if(s.kind=='roof'){const y1=s.p[2][1];if(y1<top-20)continue;const y0=Math.max(s.p[0][1],top-60),X0=Math.max(s.x0,x0-60),X1=Math.min(s.x1,x1+60),g=x.createLinearGradient(0,y1-420,0,y1);g.addColorStop(0,t.soil[1]);g.addColorStop(1,t.soil[0]);x.fillStyle=g;x.strokeStyle=INK;x.lineWidth=7;x.beginPath();x.rect(X0,y0,X1-X0,y1-y0);x.stroke();x.fill();x.save();x.clip();
   for(let i=Math.floor(X0/46);i*46<X1;i++){const r=rnd(i+.7),X=i*46+r*30,Y=y1-34-rnd(i+.4)*420;x.fillStyle=(i%2?lt(t.soil[0],.12):dk(t.soil[0],.35))+'99';x.beginPath();if(w<2)x.ellipse(X,Y,8+r*16,5+r*8,r,0,TAU);else x.roundRect(X-20,Y,34,16,3);x.fill()}
   x.fillStyle=dk(t.soil[0],.45);x.fillRect(X0,y1-11,X1-X0,11);x.fillStyle=lt(t.soil[0],.3);x.fillRect(X0,y1-14,X1-X0,3);if(s.x0>x0-60){x.fillStyle=lt(t.soil[0],.22);x.fillRect(s.x0,y0,7,y1-y0)}x.restore()}
  if(s.kind=='slab'){const y0=Math.min(...s.p.map(q=>q[1])),y1=Math.max(...s.p.map(q=>q[1])),g=x.createLinearGradient(0,y1-260,0,y1);g.addColorStop(0,t.soil[0]);g.addColorStop(1,t.soil[1]);path(s.p);x.strokeStyle=INK;x.lineWidth=7;x.stroke();x.fillStyle=g;x.fill();x.save();x.clip();x.lineJoin='round';for(const[o,wd,c]of[[6,19,dk(t.top,.28)],[3,13,t.top],[3.5,3,lt(t.top,.55)]]){x.strokeStyle=c;x.lineWidth=wd;x.beginPath();x.moveTo(s.p[0][0],s.p[0][1]+o);x.lineTo(s.p[1][0],s.p[1][1]+o);x.stroke()}if(s.p.length>4){const a=s.p[1],q=s.p[3];x.fillStyle='#ffc629';for(let i=0;i<9;i++){const Y=a[1]-34-i*52;x.fillStyle=i%2?'#ffc629':INK;x.fillRect(a[0],Y,9,52)}}x.restore()}}
 for(const q of Lv.signs)if(q[0]>x0-60&&q[0]<x1+60){x.save();x.translate(q[0],q[1]);x.strokeStyle=INK;x.lineCap='round';x.lineWidth=8;x.beginPath();x.moveTo(0,0);x.lineTo(0,-58);x.stroke();x.strokeStyle='#b9c2ce';x.lineWidth=3.4;x.stroke();x.translate(0,-78);x.rotate(Math.PI/4);x.fillStyle='#ffc629';x.lineWidth=4.5;x.strokeStyle=INK;x.beginPath();x.roundRect(-20,-20,40,40,6);x.fill();x.stroke();x.rotate(-Math.PI/4);x.fillStyle=INK;x.beginPath();x.moveTo(-4,-15);x.lineTo(4,-15);x.lineTo(2.4,4);x.lineTo(-2.4,4);x.fill();x.beginPath();x.arc(0,11,3.4,0,TAU);x.fill();x.restore()}}
let spin=0;function saws(x0,x1){spin+=.16;for(const w of Lv.saws){if(w.x+w.ax+w.r+30<x0||w.x-w.ax-w.r-30>x1)continue;const[X,Y]=sawAt(w,ride.t);if(!w.ax&&!w.ay){w.top??=Math.max(w.y-1200,...Lv.solids.filter(s=>s.kind=='roof'&&s.x0<w.x&&s.x1>w.x&&s.p[2][1]<w.y).map(s=>s.p[2][1]));for(const[c,l]of[[INK,9],['#8893a3',4]]){x.strokeStyle=c;x.lineWidth=l;x.lineCap='butt';x.beginPath();x.moveTo(X,w.top);x.lineTo(X,Y);x.stroke()}}if(w.ax||w.ay)for(const[c,l]of[[INK,9],['#8893a3',4]]){x.strokeStyle=c;x.lineWidth=l;x.lineCap='round';x.beginPath();x.moveTo(w.x-w.ax,w.y+w.ay);x.lineTo(w.x+w.ax,w.y-w.ay);x.stroke()}
  x.save();x.translate(X,Y);x.rotate(spin);const n=12;x.beginPath();for(let i=0;i<n;i++){const a=i/n*TAU;x.lineTo(Math.cos(a)*w.r*.8,Math.sin(a)*w.r*.8);x.lineTo(Math.cos(a+.34)*w.r*1.05,Math.sin(a+.34)*w.r*1.05)}x.closePath();x.strokeStyle=INK;x.lineWidth=6;x.lineJoin='round';x.stroke();const g=x.createLinearGradient(-w.r,-w.r,w.r,w.r);g.addColorStop(0,'#f3f6fa');g.addColorStop(.5,'#a9b4c2');g.addColorStop(1,'#5d6676');x.fillStyle=g;x.fill();x.lineWidth=2.4;x.strokeStyle=INK+'88';x.beginPath();x.arc(0,0,w.r*.6,0,TAU);x.stroke();for(let i=0;i<5;i++){x.fillStyle=INK+'66';x.beginPath();x.arc(Math.cos(i*TAU/5)*w.r*.46,Math.sin(i*TAU/5)*w.r*.46,w.r*.08,0,TAU);x.fill()}x.fillStyle='#e0301c';x.strokeStyle=INK;x.lineWidth=3.5;x.beginPath();x.arc(0,0,w.r*.24,0,TAU);x.fill();x.stroke();x.restore()}}
function ground(w){const t=TH[w],x0=cam.x-W/sc/cam.z*.6,x1=cam.x+W/sc/cam.z*.6;x.lineJoin='round';props(w,x0,x1);
 for(const l of Lv.lines){let p=l.p;if(p[p.length-1][0]<x0||p[0][0]>x1)continue;{let i=0,j=p.length-1;while(i<j&&p[i+1][0]<x0-60)i++;while(j>i&&p[j-1][0]>x1+60)j--;p=p.slice(i,j+1)}const a=p[0],b=p[p.length-1];const lo=l.thin?24:1500;
  x.beginPath();p.forEach(q=>x.lineTo(q[0],q[1]));const top=l.top??(l.top=Math.min(...l.p.map(q=>q[1]))),base=l.thin?a[1]+lo:Math.max(...p.map(q=>q[1]))+lo;x.lineTo(b[0],base);x.lineTo(a[0],base);x.closePath();
  const g=x.createLinearGradient(0,top,0,top+(l.thin?30:420));g.addColorStop(0,t.soil[0]);g.addColorStop(1,t.soil[1]);x.fillStyle=g;x.strokeStyle=INK;x.lineWidth=7;x.stroke();x.fill();
  x.save();x.clip();if(!l.thin)for(let i=Math.floor(Math.max(x0,a[0])/46);i*46<Math.min(x1,b[0]);i++){const r=rnd(i),X=i*46+r*30,Y=top+70+rnd(i+.3)*520;x.fillStyle=(i%2?lt(t.soil[0],.12):dk(t.soil[0],.35))+'99';x.beginPath();if(w<2)x.ellipse(X,Y,8+r*16,5+r*8,r,0,TAU);else x.roundRect(X-20,Y,34,16,3);x.fill()}
  const q=(o,wd,c)=>{x.strokeStyle=c;x.lineWidth=wd;x.beginPath();p.forEach(k=>x.lineTo(k[0],k[1]+o));x.stroke()};q(17,5,INK+'88');q(6,19,dk(t.top,.28));q(3,13,t.top);q(3.5,3,lt(t.top,.55));x.restore();
  x.strokeStyle=INK;x.lineWidth=3.6;x.lineCap='round';x.beginPath();p.forEach(k=>x.lineTo(k[0],k[1]));x.stroke()}
 rocks(w,x0,x1);
 for(const l of Lv.loops){if(l.x+l.R+30<x0||l.x-l.R-30>x1)continue;const c=(r,wd,s)=>{x.lineWidth=wd;x.strokeStyle=s;x.beginPath();x.arc(l.x,l.y,r,0,TAU);x.stroke()};c(l.R+8,20,INK);c(l.R+8,13,dk(t.top,.25));c(l.R+6.5,7,t.top);c(l.R+5,2,lt(t.top,.7));for(let i=0;i<20;i++){const a=i/20*TAU;x.fillStyle=INK;x.beginPath();x.arc(l.x+Math.cos(a)*(l.R+11),l.y+Math.sin(a)*(l.R+11),1.7,0,TAU);x.fill()}}
 for(const s of Lv.spikes)if(s.x>x0-120&&s.x<x1)for(let i=0;i<Math.floor(s.w/14);i++){const X=s.x+i*14,g=x.createLinearGradient(X,0,X+14,0);g.addColorStop(0,'#eef2f6');g.addColorStop(.5,'#a9b4c2');g.addColorStop(1,'#4d5566');x.beginPath();x.moveTo(X,s.y);x.lineTo(X+7,s.y-27);x.lineTo(X+14,s.y);x.closePath();x.fillStyle=g;x.strokeStyle=INK;x.lineWidth=2.6;x.stroke();x.fill()}
 saws(x0,x1);const fx=Lv.finish,fy=Lv.finishY;if(fx<x1){x.strokeStyle=INK;x.lineWidth=9;x.beginPath();x.moveTo(fx,fy);x.lineTo(fx,fy-122);x.stroke();x.strokeStyle='#eef2f6';x.lineWidth=4;x.stroke();x.fillStyle=INK;x.fillRect(fx-3,fy-125,70,46);for(let i=0;i<5;i++)for(let j=0;j<3;j++){x.fillStyle=(i+j)%2?'#fff':'#2b2935';x.fillRect(fx+i*12.8,fy-122+j*13.3,12.8,13.3)}}}
function veils(now){const gh=ride.c.ghost;for(const p of Lv.veils){const top=Math.min(...p.map(q=>q[1])),b=p[0][1];x.beginPath();p.forEach(q=>x.lineTo(q[0],q[1]));x.closePath();const g=x.createLinearGradient(0,top,0,b);g.addColorStop(0,gh?'#a36bff66':'#9d62ffee');g.addColorStop(1,gh?'#5a2fc433':'#5a2fc4dd');x.fillStyle=g;x.fill();x.save();x.clip();x.strokeStyle=gh?'#e6ccff44':'#e6ccff88';x.lineWidth=3;for(let i=0;i<9;i++){x.beginPath();for(let X=p[0][0];X<=p.at(-1)[0];X+=12)x.lineTo(X,top+20+i*30+Math.sin(X*.03+now/500+i*2)*7);x.stroke()}x.restore();x.setLineDash(gh?[12,10]:[]);x.strokeStyle=INK;x.lineWidth=8;x.beginPath();p.forEach(q=>x.lineTo(q[0],q[1]));if(!gh)x.stroke();x.strokeStyle='#d9b8ff';x.lineWidth=4;x.stroke();x.setLineDash([])}}
function bikeAt(b,X,Y,a,o,z){x.save();x.translate(X,Y);x.rotate(a);x.translate(0,HC);x.scale(.5,.5);drawBike(x,b,z,o);x.restore()}

// ---- one frame ----
// The best run on this track, replayed on the bike that set it. Points are stored HZ times a second and joined by a smooth curve
// at the exact moment being drawn, so it moves as evenly as the player's own bike.
const HZ=30;let shade=null;
function loadShade(){const g=save.ghost[li];shade=null;if(!g||!g.p||g.p.length<4)return;const s=[0];for(let i=1;i<g.p.length;i++)s.push(s[i-1]+Math.hypot(g.p[i][0]-g.p[i-1][0],g.p[i][1]-g.p[i-1][1])/WR);shade={b:byName(g.n),p:g.p,hz:g.hz||20,s}}
function shadeAt(t){const{p,hz,s}=shade,N=p.length-1,f=Math.max(0,t*hz),i=Math.min(N-1,Math.floor(f)),u=Math.min(1,f-i),over=(f-N)/hz;if(over>.4)return null;
 const A=p[Math.max(0,i-1)],B=p[i],C=p[i+1],D=p[Math.min(N,i+2)],far=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])>4500/hz;
 if(far(B,C))return[...(u<.5?B:C).slice(0,2),(u<.5?B:C)[2]/100,s[i],1]; // an extra chance moved the bike: jump, do not glide
 const c=k=>{const b0=B[k],c0=C[k],m0=far(A,B)?c0-b0:(c0-A[k])/2,m1=far(C,D)?c0-b0:(D[k]-b0)/2;return b0+u*(m0+u*(3*(c0-b0)-2*m0-m1+u*(2*(b0-c0)+m0+m1)))};
 return[c(0),c(1),c(2)/100,s[i]+(s[i+1]-s[i])*u,1-Math.max(0,over)/.4]}
function paintRide(now,dt){const w=LEVELS[li].w,sp=Math.hypot(ride.vx,ride.vy),k=1-Math.exp(-dt*2.6);
 // Camera as measured from the reference clip: close when slow, wide when fast; the bike drifts from a quarter to a third of the way
 // across; and the view only climbs or drops once the bike nears the edge of its band, so jumps look high and landings low.
 const Z=[[0,1.12],[400,.94],[850,.87],[1200,.82],[1500,.77],[2300,.68]];let i=1;while(i<Z.length-1&&sp>Z[i][0])i++;const tz=Z[i-1][1]+(Z[i][1]-Z[i-1][1])*lim((sp-Z[i-1][0])/(Z[i][0]-Z[i-1][0]),0,1);
 cam.z+=(tz-cam.z)*(1-Math.exp(-dt*(tz>cam.z?1.4:2.6)));side+=(lim(.235+Math.max(0,ride.vx)*.0001,.2,.37)-side)*k;vis+=(ride.lean-vis)*(1-Math.exp(-dt*9));
 const z=sc*cam.z,VH=Hh/z;cam.x=R0.x+(.5-side)*W/z;
 // lowest ground a little ahead, so a drop is seen before it arrives
 let low=-1e9;for(let u=0;u<=900;u+=150)for(const g of Lv.grid.get(Math.floor((ride.x+u)/120))||[])if(g.ny<-.4&&g.loop==null)low=Math.max(low,Math.min(g.y1,g.y2));if(low<-1e8)low=R0.y+30;low=Math.min(low,R0.y+VH*.5);
 let ty=cam.y;const f=(R0.y-cam.y)/VH+.5;if(f<.42)ty=R0.y+.08*VH;ty=Math.max(ty,Math.min(low+.14*VH-.5*VH,R0.y+.08*VH));if(f>.8||ty<cam.y&&f>.42&&low+.14*VH-.5*VH<cam.y)ty=Math.min(R0.y+.08*VH,low+.14*VH-.5*VH);
 const gap=ty-cam.y;cam.y+=gap*(1-Math.exp(-dt*(2.2+Math.min(9,Math.abs(gap)/45))));
 x.setTransform(dpr,0,0,dpr,0,0);sky(w,cam.x,cam.y);x.save();x.translate(W/2,Hh/2);x.scale(z,z);x.translate(-cam.x,-cam.y);ground(w);
 const zz=Math.max(1,Math.round(sc*dpr*.6*4)/4);
 if(shade&&going&&(mode=='ride'||mode=='pause')){const q=shadeAt(ride.t-H+acc);if(q){const d=Math.hypot(q[0]-R0.x,q[1]-R0.y);bikeAt(shade.b,q[0],q[1],q[2],{alpha:(.16+.22*lim(d/150,0,1))*q[4],r:[q[3],q[3]]},zz)}}
 if(Lv.veils.length&&!ride.c.ghost)veils(now);
 const o={lean:vis,r:[ride.wh[0].r||0,ride.wh[1].r||0],noRider:!!fling};if(ride.safe>0)x.globalAlpha=.55+.4*Math.sin(ride.safe*32);bikeAt(ride.b,R0.x,R0.y,R0.a,o,zz);x.globalAlpha=1;
 if(fling){const s=art(ride.b,zz),i=s.pose(0);fling.vy+=G*ride.c.grav*dt;fling.x+=fling.vx*dt;fling.y+=fling.vy*dt;fling.a+=fling.w*dt;const h=touch({L:Lv,c:ride.c,ph:ride.ph},fling.x,fling.y,20)[0];if(h){fling.x+=h.nx*h.d;fling.y+=h.ny*h.d;const v=fling.vx*h.nx+fling.vy*h.ny;if(v<0){fling.vx-=1.4*v*h.nx;fling.vy-=1.4*v*h.ny;fling.vx*=.86;fling.w*=.8}}x.save();x.translate(fling.x,fling.y);x.rotate(fling.a);x.scale(.5,.5);x.translate(8,72);x.drawImage(s.far[i],-OX,-OY,BW,BH);x.drawImage(s.near[i],-OX,-OY,BW,BH);x.restore()}
 if(Lv.veils.length&&ride.c.ghost)veils(now);
 for(const p of parts){p.t-=dt;p.vy+=p.g*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;x.globalAlpha=lim(p.t*2.4,0,1);x.fillStyle=p.c;x.beginPath();x.arc(p.x,p.y,p.r*(p.grow?1.6-p.t:1),0,TAU);x.fill()}x.globalAlpha=1;parts=parts.filter(p=>p.t>0);x.restore()}
function paintGarage(now,dt){x.setTransform(dpr,0,0,dpr,0,0);const fl=Hh*.665,g=x.createLinearGradient(0,0,0,fl);g.addColorStop(0,'#0f5a5e');g.addColorStop(1,'#2a9a94');x.fillStyle=g;x.fillRect(0,0,W,Hh);
 x.fillStyle='#ffc629';x.fillRect(0,fl*.62,W,fl*.05);x.fillStyle='#f0452f';x.fillRect(0,fl*.69,W,fl*.1);x.strokeStyle='#0d484b';x.lineWidth=2;for(let X=W*.03;X<W;X+=W*.11){x.beginPath();x.moveTo(X,0);x.lineTo(X,fl);x.stroke()}
 const cx=W*.35,q=x.createRadialGradient(cx,fl*.5,10,cx,fl*.5,W*.34);q.addColorStop(0,'#fff6d6aa');q.addColorStop(1,'#fff6d600');x.fillStyle=q;x.fillRect(0,0,W,fl);
 x.fillStyle='#2a2f3d';x.fillRect(0,fl,W,Hh-fl);for(let r=0;r<4;r++){const y0=fl+(Hh-fl)*(r/4)**1.4,y1=fl+(Hh-fl)*((r+1)/4)**1.4,s0=1+r*.42,s1=1.42+r*.42;for(let i=-12;i<12;i++)if((i+r)&1){const u=W*.07;x.fillStyle='#e9e1cc';x.beginPath();x.moveTo(cx+i*u*s0,y0);x.lineTo(cx+(i+1)*u*s0,y0);x.lineTo(cx+(i+1)*u*s1,y1);x.lineTo(cx+i*u*s1,y1);x.fill()}}x.fillStyle=INK;x.fillRect(0,fl-3,W,6);
 const s=Math.min((Hh*.62-34)/178,W*.58/270),by=fl-Hh*.005,b=BIKES[save.bike];x.fillStyle='#17131f88';x.beginPath();x.ellipse(cx,by+31*s,(has(b,'HOG')?142:112)*s,10*s,0,0,TAU);x.fill();wob*=Math.exp(-dt*6);x.save();x.translate(cx,by);x.scale(s,s);x.rotate(-Math.sin(wob*9)*wob*.1);drawBike(x,b,Math.round(s*dpr*4)/4||1,{});x.restore()}
let fc=0;function frame(now){const dt=Math.min(.05,(now-last)/1000||0);last=now;
 if(mode=='garage')paintGarage(now,dt);
 else if(mode!='tracks'){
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
 if(fc%20==0){const k=innerWidth+'x'+innerHeight+portrait();if(k!=seenSize){seenSize=k;fit()}} // catches a turn even if the phone never announces it
 fc++;requestAnimationFrame(frame)}
const puff=(X,Y,n,c)=>{for(let i=0;i<n;i++)parts.push({x:X,y:Y,vx:(Math.random()-.5)*220,vy:-Math.random()*150,g:300,r:2+Math.random()*4,t:.5,c})};
const say=(t,s=1.3)=>{$('msg').textContent=t;msgT=t?s:0};

// ---- flow ----
const WHY={head:'Rider hit head first',spikes:'Spiked',fall:'Fell off the track',saw:'Caught by the saw'};
function start(i){li=i;Lv=build(LEVELS[i].t);ride=fresh();loadShade();going=false;acc=0;rec=[];parts=[];fling=null;deadT=0;mode='ride';side=.235;vis=0;for(const q of[P0,R0]){q.x=ride.x;q.y=ride.y;q.a=ride.a}cam.z=1.12;cam.x=ride.x+.265*W/(sc*1.12);cam.y=ride.y+28-.36*Hh/(sc*1.12);for(const s of['garage','tracks','over'])$(s).hidden=true;$('hud').hidden=false;say('Hold gas to start',99);sync()}
function crash(){mode='dead';deadT=0;hush();tone(110,.45);puff(ride.x,ride.y,16,'#ffb63d');const p=place(ride,-6,-36);if(ride.dead!='fall'&&!(ride.c.helmet&&ride.dead=='frame'))fling={x:ride.x+p[0],y:ride.y+p[1],vx:ride.vx*.8+40,vy:Math.min(ride.vy*.4,0)-170,w:7,a:ride.a};say(WHY[ride.dead]+'. Tap to retry',99)}
function finish(){mode='end';hush();tone(520,.15);setTimeout(()=>tone(780,.3),130);const t=ride.t,n=stars(li,t,ride.flips),old=save.best[li],nb=!old||t<old;save.star[li]=Math.max(save.star[li]||0,n);if(nb){save.best[li]=t;save.ghost[li]={n:ride.b.n,hz:HZ,p:rec}}store();say('');$('ot').textContent=nb&&old?'New best':'Finished';$('os').textContent='★'.repeat(n)+'☆'.repeat(3-n);
 const need=n==3?'':LEVELS[li].flip&&!ride.flips&&t<=PAR[li]*1.06?'Land a flip for the third star.':`Three stars: ${(PAR[li]*1.06).toFixed(2)}${LEVELS[li].flip?' and a flip':''}`;$('op').textContent=`${t.toFixed(2)} seconds${ride.flips?', '+ride.flips+(ride.flips>1?' flips':' flip'):''}${nb?'':', best '+old.toFixed(2)}\n${need}`;$('or').textContent='Retry';$('on').hidden=li==LEVELS.length-1;$('on').textContent='Next';setTimeout(()=>{if(mode=='end')$('over').hidden=false},650)}
function pause(){if(mode!='ride')return;mode='pause';hush();$('ot').textContent='Paused';$('os').textContent='';$('op').textContent=LEVELS[li].n+' on the '+ride.b.n+' bike';$('on').hidden=false;$('on').textContent='Resume';$('over').hidden=false}
function show(m){mode=m;hush();$('hud').hidden=$('over').hidden=true;$('garage').hidden=m!='garage';$('tracks').hidden=m!='tracks';if(m=='tracks')cards();if(m=='garage')pick(save.bike,true)}
function cards(){$('note').textContent=`${Object.values(save.star).reduce((a,b)=>a+b,0)} of ${LEVELS.length*3} stars, riding ${BIKES[save.bike].n}`;const at=$('cards').scrollLeft;$('cards').innerHTML=LEVELS.map((l,i)=>`<button data-i="${i}"><b><span>${l.n}</span><span class="st">${'★'.repeat(save.star[i]||0)+'☆'.repeat(3-(save.star[i]||0))}</span></b><canvas width="440" height="110"></canvas><small><span>${save.best[i]?save.best[i].toFixed(2)+(save.ghost[i]?.n?' on '+save.ghost[i].n:''):(l.sprint?'Sprint, ':'')+WORLDS[l.w]+(l.flip?', needs a flip':'')}</span></small></button>`).join('');$('cards').scrollLeft=at;
 [...$('cards').querySelectorAll('canvas')].forEach((c,i)=>{const g=c.getContext('2d'),L=build(LEVELS[i].t),k=430/(L.finish+400),t=TH[LEVELS[i].w],mid=(L.minY+L.maxY)/2,kk=Math.min(k*1.6,80/Math.max(120,L.maxY-L.minY+200));g.fillStyle=lt(t.sky[1],.25);g.beginPath();g.roundRect(0,4,440,102,10);g.fill();g.save();g.clip();const X=v=>5+v*k,Y=v=>62+(v-mid)*kk;g.lineJoin='round';
  for(const l of L.lines){g.beginPath();l.p.forEach(p=>g.lineTo(X(p[0]),Y(p[1])));if(!l.thin){g.lineTo(X(l.p.at(-1)[0]),130);g.lineTo(X(l.p[0][0]),130);g.closePath();g.fillStyle=t.soil[0];g.fill()}g.strokeStyle=INK;g.lineWidth=4;g.beginPath();l.p.forEach(p=>g.lineTo(X(p[0]),Y(p[1])));g.stroke()}
  for(const s of L.solids){g.beginPath();s.p.forEach(p=>g.lineTo(X(p[0]),Y(p[1])));g.closePath();g.fillStyle=s.kind=='roof'?t.soil[1]:t.soil[0];g.fill();g.strokeStyle=INK;g.lineWidth=2.4;g.stroke()}g.fillStyle='#e0301c';for(const w of L.saws){g.beginPath();g.arc(X(w.x),Y(w.y),4.5,0,TAU);g.fill()}
  for(const l of L.loops){g.lineWidth=4;g.strokeStyle=INK;g.beginPath();g.ellipse(X(l.x),Y(l.y),l.R*k*1.1,l.R*kk,0,0,TAU);g.stroke()}g.strokeStyle='#8b4dff';for(const v of L.veils){g.beginPath();v.forEach(p=>g.lineTo(X(p[0]),Y(p[1])));g.stroke()}g.strokeStyle='#e0301c';for(const s of L.spikes){g.beginPath();g.moveTo(X(s.x+42)-4,Y(s.y)+2);g.lineTo(X(s.x+42),Y(s.y)-9);g.lineTo(X(s.x+42)+4,Y(s.y)+2);g.stroke()}g.restore()})}
const tiles=[];const COL={ACRO:'#4f7d0c',GHOST:'#2f7f9f',AWD:'#2f6fb8',EXTRA:'#c42350',TUNED:'#a04a12',HOG:'#525b6b',INDESTRUCTIBLE:'#7a5233',SUPER_HELMET:'#0b7698',LOW_GRAVITY:'#c2571a',SUPER:'#c42338',ULTRA:'#5b2be0',REVERSE:'#8c6300'};
function pick(i,snap){save.bike=i;save.bn=BIKES[i].n;store();wob=1;const b=BIKES[i],c=config(b),spin=c.spin/c.damp/c.inertia*900*.95;$('bn').textContent=b.n;$('bg').textContent=b.grp;$('bd').textContent=b.d;
 $('bars').innerHTML=[['Speed',b.speed/350,b.speed],['Spin',spin/1.9,Math.round(spin*100/.95)],['Length',c.hw/47,Math.round(c.hw/32*100)]].map(([n,v,t])=>`<div class="bar"><span>${n}</span><i><b style="width:${Math.min(100,v*100)}%"></b></i><span>${t}</span></div>`).join('');
 $('traits').innerHTML=b.ab.map(a=>`<span style="background:${COL[a]}" title="${ABILITY[a].txt}">${ABILITY[a].name}</span>`).join('')||'<span>No special ability</span>';
 tiles.forEach((e,j)=>e.setAttribute('aria-pressed',j==i));const e=tiles[i];$('rail').scrollTo({left:e.offsetLeft-$('rail').clientWidth/2+46,behavior:snap?'auto':'smooth'})}
$('rail').innerHTML=BIKES.map((b,i)=>(b.grp!=BIKES[i-1]?.grp?`<span class="grp">${b.grp}</span>`:'')+`<button data-i="${b.i}" aria-label="${b.n}"><canvas width="215" height="150"></canvas></button>`).join('');
tiles.push(...$('rail').querySelectorAll('button'));$('rail').onclick=e=>{const b=e.target.closest('button');if(b){pick(+b.dataset.i);tone(300,.06)}};$('cards').onclick=e=>{const b=e.target.closest('button');if(b){wake();if(save.tilt&&!live)tiltOn();start(+b.dataset.i)}};
const todo=new Set(BIKES.map(b=>b.i));
function thumbs(){if(!todo.size)return;if(mode=='ride')return setTimeout(thumbs,900);const c=$('rail').scrollLeft+$('rail').clientWidth/2;let j=-1,d=1e9;for(const i of todo){const q=Math.abs(tiles[i].offsetLeft-$('rail').offsetLeft+46-c);if(q<d){d=q;j=i}}todo.delete(j); // the tiles in view come first
 const g=tiles[j].firstChild.getContext('2d');g.setTransform(.7,0,0,.7,107,120);drawBike(g,BIKES[j],.8,{});ART.delete(j+'@0.80');setTimeout(thumbs,16)}
$('go').onclick=()=>show('tracks');$('back').onclick=()=>show('garage');$('retry').onclick=()=>start(li);$('pause').onclick=pause;$('oq').onclick=()=>show('tracks');$('or').onclick=()=>start(li);$('on').onclick=()=>{if(mode=='pause'){mode='ride';$('over').hidden=true}else start(li+1)};
$('stage').addEventListener('pointerdown',e=>{if(mode=='dead'&&deadT>.45&&!e.target.closest('#top')){start(li)}},true);

// ---- controls ----
function sync(){inp.gas=held.gas?1:0;inp.brake=held.brk?1:0;if(live&&!held.lb&&!held.lf)return;inp.tilt=0;inp.lean=(held.lf?1:0)-(held.lb?1:0)}
for(const id of['gas','brk','lb','lf']){const e=$(id),set=v=>{held[id]=v;e.classList.toggle('on',!!v);sync()};e.onpointerdown=v=>{v.preventDefault();try{e.setPointerCapture(v.pointerId)}catch(q){}wake();set(1)};e.onpointerup=e.onpointercancel=e.onlostpointercapture=()=>set(0)}
$('hud').addEventListener('touchstart',e=>{if(!e.target.closest('#top button'))e.preventDefault()},{passive:false});cv.addEventListener('touchstart',e=>e.preventDefault(),{passive:false});for(const n of['contextmenu','selectstart','gesturestart','dblclick'])document.addEventListener(n,e=>e.preventDefault(),{passive:false});
const KEY={ArrowUp:'gas',w:'gas',ArrowDown:'brk',s:'brk',ArrowLeft:'lb',a:'lb',ArrowRight:'lf',d:'lf'};
addEventListener('keydown',e=>{if(mode=='garage'&&/Arrow(Left|Right)/.test(e.key))return pick((save.bike+(e.key=='ArrowLeft'?-1:1)+BIKES.length)%BIKES.length);if($('hud').hidden)return;if(KEY[e.key]){if(mode=='dead'&&deadT>.6&&!e.repeat)start(li);held[KEY[e.key]]=1;wake();sync();e.preventDefault()}if(e.key=='r')start(li);if(e.key=='Escape')mode=='pause'?$('on').click():pause()});
addEventListener('keyup',e=>{if(KEY[e.key]){held[KEY[e.key]]=0;sync()}});addEventListener('blur',()=>{for(const k in held)held[k]=0;sync()});document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
// ---- motion, the same as Moto Race: roll the phone like a steering wheel and the bike takes that angle ----
Promise.resolve(window.claude&&claude.use?claude.use('permissions'):null).then(p=>perms=p,()=>{});
addEventListener('devicemotion',e=>{const a=e.accelerationIncludingGravity;if(!save.tilt||!a||a.x==null)return;
 if(!live){live=true;$('hud').classList.add('tilt');ctl()}
 const run=mode=='ride'&&going,now=performance.now();if(!run&&Math.abs(a.x)>1.5)sgn=Math.sign(a.x);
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

if(!BIKES[save.bike])save.bike=0;fit();pick(save.bike,true);thumbs();requestAnimationFrame(frame);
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
window.KIN={get cam(){return cam},shadeAt,get shade(){return shade},cards,start,show,pick,get ride(){return ride},inp,held,get mode(){return mode}}; // for testing
})();
