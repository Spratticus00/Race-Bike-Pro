// ===== SIMULATION: no drawing in here. Units: 1 px. y points down. =====
// Every bike is one rigid body with two wheels fixed solidly to it: no suspension. All motion comes from forces.
const G=660, H=1/420, WR=15, HC=13; // gravity, time step, wheel radius, centre of mass above the axles
const GIVE=2.5, REST=.6; // the tyre's own tiny give, too small to see: it lets the solver measure how hard each wheel presses
// Measured from 60 fps recordings of the original, with the 64 px wheelbase as the ruler: gravity 630 to 660, and an engine that pushes
// about 650 at a speed of 370, 490 at 600 and 365 at 1200. Up a 45 degree ramp gravity takes 467 of that, so a fast bike loses speed on the way up.
const TOP=1650, POWER=155000, BASE=240, PUSH=1550; // top speed, engine power and strongest push of a standard bike. Every other bike is worked out from these

// ---- Abilities: independent and stackable. A bike is a look plus a list of these. ----
const NORMAL={power:1,force:1,brake:1,mass:1,hw:32,inertia:900,spin:1,damp:1,grip:3.2,grav:1,helmet:false,tough:false,ghost:false,reverse:false,awd:false,extra:false};
const ABILITY={
 ACRO:{name:'Acro handling',txt:'Spins almost twice as fast',f:c=>{c.spin*=1.8;c.damp*=.95}},
 GHOST:{name:'Ghost phasing',txt:'Rider passes through the track, so it can ride upside down',f:c=>{c.ghost=true}},
 HOG:{name:'Hog geometry',txt:'Long wheelbase: steady, slow to turn over',f:c=>{c.hw=47;c.inertia*=1.55}},
 INDESTRUCTIBLE:{name:'Indestructible',txt:'Crashes never break bike or rider',f:c=>{c.tough=true}},
 SUPER_HELMET:{name:'Super helmet',txt:'Hits to the head or body do not end the run',f:c=>{c.helmet=true}},
 LOW_GRAVITY:{name:'Low gravity',txt:'Longer, floatier jumps',f:c=>{c.grav*=.72}},
 SUPER:{name:'Super speed',txt:'Three times the engine power',f:c=>{c.power=3;c.force=1.5;c.grip*=1.25;c.brake*=1.5}},
 ULTRA:{name:'Ultra speed',txt:'Three and a half times the power',f:c=>{c.power=3.5;c.force=1.55;c.grip*=1.3;c.brake*=1.6}},
 AWD:{name:'All wheel drive',txt:'The front wheel drives too',f:c=>{c.awd=true}},
 EXTRA:{name:'Extra chance',txt:'Survives one crash per run',f:c=>{c.extra=true}},
 TUNED:{name:'Faster engine',txt:'More power than a standard bike',f:(c,b)=>{const p=b.speed/100;c.power=p;c.force=1+(p-1)*.25;c.grip*=1+(p-1)*.12;c.brake*=1+(p-1)*.25}},
 REVERSE:{name:'Reverse',txt:'Brake drives you backward instead',f:c=>{c.reverse=true}}
};
const A=(...a)=>a;
// name, body it is drawn from, abilities, speed (100 = standard), group, line for the garage. The order here is the order in the garage.
const G1='Shop',T1='1-star tournament',T2='2-star tournament',T3='3-star tournament',T4='4-star tournament',T5='5-star tournament',WT='World Tour',MORE='More bikes';
const BRAKE=2200; // strongest braking per wheel
const HOP={from:200,e:.24,max:210}; // landings softer than this do not bounce; share of the speed given back; fastest bounce
const BIKES=[
 ['Classic','normal',A(),100,G1,'The baseline every other bike is measured against.'],
 ['Girl','girl',A(),100,G1,'Standard handling with swooping pink bodywork.'],
 ['Ninja','ninja',A(),100,G1,'Blacked out from blade to boot.'],
 ['Bronze','bronze',A(),100,G1,'A riveted cafe racer in warm bronze.'],
 ['Gold','gold',A(),100,G1,'A full-dress show bike in polished gold.'],
 ['Army','army',A(),100,G1,'Girder fork, jerrycan, knobbly tires.'],
 ['Ghost','ghost',A('GHOST'),100,G1,'Barely here. Rides either way up.'],
 ['Acrobatic','acro',A('ACRO'),100,G1,'A stripped stunt bike built to flip.'],
 ['Zombie','zombie',A('INDESTRUCTIBLE'),100,G1,'Held together by rust, bone and spite.'],
 ['Hog','hog',A('HOG'),100,G1,'A raked chopper that needs its own postcode.'],
 ['Easy','kids',A('LOW_GRAVITY','SUPER_HELMET'),100,G1,'A tiny bike with a very large helmet.'],
 ['Super','super',A('SUPER','SUPER_HELMET'),300,G1,'Twin turbines. Watch the front wheel.'],
 ['Ultra','ultra',A('ULTRA','ACRO','INDESTRUCTIBLE'),350,G1,'Fastest, nimble and unbreakable.'],
 ['Rewinder','bronze',A(),100,T1,'Painted to go back. Only goes forward.'],
 ['Tanker','tanker',A(),100,T1,'More fuel than it will ever need.'],
 ['Scooter','scoot',A(),100,T1,'Step through, sit up, hold on.'],
 ['Kitty','girl',A(),100,T1,'Ears up, tail out, nine lives not included.'],
 ['Chopper Wannabe','retro',A(),100,T1,'All the handlebar, none of the length.'],
 ['Skull Rider','normal',A(),100,T1,'Bone on black.'],
 ['Lucky','normal',A(),100,T1,'Four leaves and a horseshoe.'],
 ['1WD','acro',A(),100,T1,'One driven wheel, proudly labeled.'],
 ['Wild Wings','ninja',A(),100,T1,'White, green flames and a pair of wings.'],
 ['Black Friday','super',A(),100,T1,'Everything must go. Fast.'],
 ['Kickass','bronze',A(),100,T2,'Red, black and spoiling for it.'],
 ['Walker','tech',A('SUPER_HELMET'),100,T2,'An armored machine with a hard head.'],
 ['XReverse','tech',A('REVERSE'),100,T2,'The brake is a second gas pedal.'],
 ['HedgeHog','hog',A('HOG'),100,T2,'Long, low and prickly.'],
 ['Acrobat','acro',A('ACRO'),100,T2,'The circus is in town.'],
 ['Amulet','gold',A('EXTRA'),100,T2,'The charm saves you once per run.'],
 ['Wraith','ghost',A('GHOST'),100,T2,'Cold smoke on two wheels.'],
 ['AWD','army',A('AWD'),100,T2,'Both wheels pull.'],
 ['Super Trooper','super',A('SUPER'),300,T2,'White armor, big engine, no safety net.'],
 ['Old School','retro',A(),100,T3,'Cream, brown and checkered.'],
 ['Bitter Behind','zombie',A('REVERSE','SUPER_HELMET'),100,T3,'Spikes where you would sit.'],
 ['Undead Acrobat','acro',A('ACRO','SUPER_HELMET'),100,T3,'Dead for years, still landing flips.'],
 ['AcrobatHog','acro',A('ACRO','HOG'),100,T3,'A stretched big-top stunt bike.'],
 ['Amulet Hog','gold',A('EXTRA','HOG'),100,T3,'A long bike with one spare life.'],
 ['Phantom','ghost',A('GHOST','REVERSE'),100,T3,'Comes and goes in both directions.'],
 ['Rebel AWD','hog',A('AWD','HOG'),100,T3,'A flamed chopper that pulls from both ends.'],
 ['Cheetah','ninja',A('SUPER','ACRO'),300,T3,'Spotted once, gone twice.'],
 ['Free Wheel','ultra',A('SUPER','AWD'),300,T3,'Super speed through both wheels.'],
 ['Doorbuster','normal',A('SUPER','SUPER_HELMET'),300,T3,'Opens doors the hard way.'],
 ['High Tech','tech',A(),100,T4,'Hubless wheels and lit seams.'],
 ['Ninja Zombie','ninja',A('SUPER_HELMET','REVERSE','ACRO'),100,T4,'Silent, agile and already dead.'],
 ['Agile Soul','ghost',A('GHOST','REVERSE','ACRO'),100,T4,'A spirit that can back out of trouble.'],
 ['Grim Reaper','hog',A('SUPER_HELMET','HOG','ACRO'),100,T4,'He rides long, and he is early.'],
 ['Blue Angel','ghost',A('REVERSE','GHOST','SUPER'),300,T4,'Wings, a halo and super speed.'],
 ['Pirate','hog',A('HOG','AWD','EXTRA'),100,T4,'Timber frame, black flag, one more chance.'],
 ['Thunder Phantom','ghost',A('SUPER','GHOST','REVERSE','ACRO'),300,T5,'A storm with handlebars.'],
 ['Bandida','hog',A('HOG','AWD','EXTRA','SUPER'),300,T5,'Long, fast, grippy and hard to catch.'],
 ['Maniac','zombie',A('ACRO','SUPER_HELMET','REVERSE','HOG'),100,T5,'Nobody at the wheel is well.'],
 ['Black Thunder','ultra',A('SUPER','AWD','ACRO','SUPER_HELMET'),300,T5,'Black paint, yellow bolts, no patience.'],
 ['USA','gold',A('TUNED'),300,WT,'Super Bike speed without the crash protection.'],
 ['England','gp',A('TUNED'),220,WT,'Saint George on two wheels. Nearly as fast as the Super.'],
 ['Italy','ninja',A('TUNED'),140,WT,'Green, white, red and quick.'],
 ['Brazil','gp',A('TUNED'),130,WT,'Green and gold with a head start.'],
 ['Australia','girl',A('TUNED'),120,WT,'The Southern Cross at full tilt.'],
 ['Netherlands','tech',A(),100,WT,'Red, white and blue in level bands.'],
 ['Belgium','tech',A(),100,WT,'Black, gold and red from tail to nose.'],
 ['France','gp',A(),100,WT,'The tricolor, end to end.'],
 ['Argentina','super',A(),100,WT,'Sky blue, white and the sun.'],
 ['Germany','ultra',A(),100,WT,'Black, red and gold in level bands.'],
 ['Mexico','super',A(),100,WT,'Green, white and red with the eagle in the middle.'],
 ['Spain','ninja',A(),100,WT,'Red and gold.'],
 ['Japan','gp',A(),100,WT,'White with the red sun.'],
 ['Retro','retro',A(),100,MORE,'Teardrop tank, deep fenders, wire wheels.'],
 ['Police','police',A(),100,MORE,'Windshield, saddlebags and beacons.'],
 ['Silver','silver',A(),100,MORE,'A chrome streamliner with covered wheels.'],
 ['Acro Girl','girl',A('ACRO'),100,MORE,'Pink bodywork over a stunt chassis.'],
 ['Acro Ninja','ninja',A('ACRO'),100,MORE,'Turns over as quickly as it vanishes.'],
 ['Acro Ghost','ghost',A('GHOST','ACRO'),100,MORE,'Phases low, flips high.'],
 ['Ghost Ninja','ninja',A('GHOST'),100,MORE,'A shadow that walks through walls.'],
 ['Acro Hog','acro',A('HOG','ACRO'),100,MORE,'A long frame that still rotates.'],
 ['Acro Hog Ghost','ghost',A('HOG','ACRO','GHOST'),100,MORE,'Long, agile and only partly here.'],
 ['Hog Ghost','ghost',A('HOG','GHOST'),100,MORE,'A stretched phantom cruiser.'],
 ['Ninja Acro Ghost','ninja',A('ACRO','GHOST'),100,MORE,'Quick hands and no footprints.'],
 ['Ninja Acro Hog Ghost','ninja',A('ACRO','HOG','GHOST'),100,MORE,'Three traits under one black shell.'],
 ['Super Acro','super',A('SUPER','SUPER_HELMET','ACRO'),300,MORE,'Turbine power you can actually steer.'],
 ['Super Ghost','ghost',A('SUPER','SUPER_HELMET','GHOST'),300,MORE,'Through the hill before you see it.'],
 ['Super Acro Ghost','ghost',A('SUPER','SUPER_HELMET','ACRO','GHOST'),300,MORE,'Fast, agile, protected and spectral.'],
 ['Super Ninja Acro Hog','ninja',A('SUPER','ACRO','HOG'),300,MORE,'A black missile with a long fuse. No helmet.'],
 ['Super Acro Ninja','ninja',A('SUPER','SUPER_HELMET','ACRO'),300,MORE,'Turbine thrust in ninja armor.'],
 ['Kids Acro','kids',A('LOW_GRAVITY','SUPER_HELMET','ACRO'),100,MORE,'Floats like a balloon, spins like a top.'],
 ['Kids Acro Hog','kids',A('LOW_GRAVITY','SUPER_HELMET','ACRO','HOG'),100,MORE,'A toy bike, stretched.'],
 ['Kids Acro Hog Ninja','ninja',A('LOW_GRAVITY','ACRO','HOG'),100,MORE,'A long shadow that hangs in the air.'],
 ['All Bikes','ninja',A('SUPER','SUPER_HELMET','LOW_GRAVITY','ACRO','HOG'),300,MORE,'Nearly every trait at once.']
].map(([n,look,ab,speed,grp,d],i)=>({i,n,look,ab,speed,grp,d}));
const has=(b,a)=>b.ab.includes(a);
function config(b){const c={...NORMAL};for(const a of b.ab)ABILITY[a].f(c,b);return c}

// ---- Tracks ----
// Tracks are drawn like a pen on paper: thin roads that curve, float, step and loop.
// f len straight | u radius,angle curve up | d radius,angle curve down | h angle sharp corner to that heading | S len,dy smooth rise or drop
// H radius,angle hill | V radius,angle dip | R angle take-off ramp | Q radius steep curved step, then level | W dead end (curls up to a wall)
// G gap,dy,angle,radius jump to a new road that slopes down by that angle, then levels along a curve of that radius (90 = a quarter pipe) | ( ... ) a side road; the pen goes back afterwards
// O radius,rise,drop broken loop: a ramp climbs by rise to a peak, a ring with an open foot hangs over the peak, the road falls by drop (0: the road ends at the peak) | X flag
const WORLDS=['Copper Canyon','Pine Summit','Harbor Night','Iron Foundry'];
const LEVELS=[
 {w:0,n:'Sunrise Run',t:`f560 H300,30 f200 H300,30 H300,30 f320 V320,30 H360,32 f380 X f1500`},
 {w:0,n:'First Loop',t:`f560 O150,110,110 f360 R28 G380,0,26 f320 H320,30 f380 X f1500`},
 {w:0,n:'Long Slide',t:`f480 Q240 f200 Q240 f160 S1500,620 f260 R30 G460,20,28 f420 X f1500`},
 {w:0,n:'Double Ring',t:`f560 R44 G250,-90,42 f220 O140,120,110 f260 O140,50,130 f220 R24 G340,-20,24 f440 X f1500`},
 {w:0,n:'Hanging Bowls',t:`f540 R30 G320,0,55,380 u380,45 G340,20,55,380 u380,45 G400,0,24 f420 X f1500`},
 {w:0,n:'Big Wheel',t:`f420 S760,360 f320 O220,120,110 f340 V340,44 f200 R30 G440,0,26 f420 X f1500`},
 {w:0,n:'Waterfall',t:`f460 Q230 f220 d240,68 f180 u480,68 f320 R26 G360,20,24 f260 H340,32 f380 X f1500`},
 {w:0,n:'Turnaround',t:`f480 S620,200 f420 ( G230,0,0 f320 W ) G-420,400,90,420 f420 O150,90,110 f320 R26 G360,0,24 f420 X f1500`},

 {w:1,n:'Rolling Green',t:`f520 V340,36 V340,38 H360,32 f220 V420,44 f240 R26 G340,30,26 f420 X f1500`},
 {w:1,n:'Half Pipe',t:`f480 V400,62 f220 V440,68 f240 R28 G400,20,60,420 f420 X f1500`},
 {w:1,n:'Swing Bridge',t:`f540 R34 G360,0,68,440 u440,54 G400,-40,68,440 u440,48 G420,0,60,420 f460 X f1500`},
 {w:1,n:'Ridge Line',t:`f520 Q240 f240 R24 G300,20,0 f220 R24 G300,60,24 f240 V380,52 f160 Q240 f240 S760,440 f260 R32 G500,20,30 f420 X f1500`},
 {w:1,n:'Deep Drop',t:`f500 S420,-160 f220 d260,80 f260 u540,80 f340 O180,110,120 f320 Q250 f240 d240,74 f200 u480,74 f440 X f1500`},
 {w:1,n:'Three Rings',t:`f540 O135,70,90 f300 O160,100,110 f340 O200,130,0 G90,170,62,460 f460 X f1500`},
 {w:1,n:'Switchback',t:`f560 ( G230,0,0 f320 u240,125 ) G-460,420,90,440 f820 ( G230,0,0 f320 u240,125 ) G-460,420,90,440 f480 R28 G420,0,26 f420 X f1500`},
 {w:1,n:'Summit Push',t:`f520 Q230 f220 Q230 f220 R26 G320,20,58,380 u380,48 G340,20,24 f320 O180,110,130 f320 Q260 f220 S800,480 f240 R34 G540,0,30 f420 X f1500`},

 {w:2,n:'Pier Hop',t:`f560 R24 G300,20,0 f210 G210,50,0 f210 G210,50,0 f210 R24 G320,20,24 f320 O150,90,110 f300 R26 G380,0,60,380 f420 X f1500`},
 {w:2,n:'Sky Steps',t:`f540 R40 G200,-60,0 f220 R40 G200,-60,0 f220 R40 G200,-60,0 f220 d280,80 f260 u560,80 f300 R34 G480,0,28 f420 X f1500`},
 {w:2,n:'Crossover',t:`f540 O150,90,110 f320 Q230 f240 ( G220,0,0 f340 u230,130 ) G-480,460,90,460 f500 R30 G420,0,56,420 u420,45 G380,20,24 f420 X f1500`},
 {w:2,n:'Freefall',t:`f460 S620,-240 f220 G170,480,72,540 f420 R34 G500,20,30 f240 V400,66 f200 Q240 f220 d260,82 f320 u560,82 f460 X f1500`},
 {w:2,n:'Tightrope',t:`f560 R22 G280,20,0 f180 R18 G240,20,0 f170 R18 G240,20,0 f160 R18 G250,60,26 f320 O150,90,120 f300 R22 G280,20,0 f170 R18 G240,20,0 f170 R24 G320,40,24 f420 X f1500`},
 {w:2,n:'Harbor Bowl',t:`f460 S560,220 f200 V420,72 f220 O165,110,110 f320 V440,74 f240 R30 G400,0,62,440 u440,48 G420,0,24 f420 X f1500`},
 {w:2,n:'Night Flight',t:`f420 S700,360 f260 O175,120,0 G90,170,62,460 f260 R38 G660,-40,30 f260 V380,58 f200 R36 G600,0,60,460 f460 X f1500`},
 {w:2,n:'Dockmaster',t:`f560 Q220 f220 R22 G280,20,0 f210 Q220 f220 ( G210,0,0 f300 u220,130 ) G-470,480,90,460 f420 O170,110,110 f320 V420,70 f180 R22 G280,20,0 f190 G200,160,0 f260 O190,120,0 G90,170,62,460 f460 X f1500`},

 {w:3,n:'Forge Start',t:`f540 O150,90,110 f280 Q230 f220 d240,78 f200 u520,78 f260 R30 G420,0,60,400 u400,46 G380,20,24 f420 X f1500`},
 {w:3,n:'The Ladder',t:`f540 Q220 f230 Q220 f230 Q220 f230 Q220 f220 S1200,860 f280 O210,130,0 G90,170,62,480 f260 R30 G460,0,26 f420 X f1500`},
 {w:3,n:'Zigzag',t:`f560 ( G220,0,0 f330 u230,130 ) G-480,480,90,460 f820 ( G220,0,0 f330 u230,130 ) G-480,480,90,460 f820 ( G220,0,0 f330 u230,130 ) G-480,480,90,460 f420 O170,110,110 f440 X f1500`},
 {w:3,n:'Molten Rings',t:`f560 O150,90,60 f240 O180,110,120 f320 Q250 f220 d260,80 f260 u560,80 f260 O210,130,0 G90,170,62,480 f240 O150,90,110 f440 X f1500`},
 {w:3,n:'Knife Edge',t:`f540 R22 G270,20,0 f160 R16 G230,10,0 f150 R16 G230,10,0 f150 R20 G260,50,26 f300 Q250 f200 G200,160,0 f190 G200,160,0 f190 G220,120,70,460 u460,50 G400,0,60,420 f240 R36 G560,-20,28 f440 X f1500`},
 {w:3,n:'Pressure Drop',t:`f460 S560,-300 f220 G180,620,76,580 f340 Q270 f220 ( G210,0,0 f320 u230,130 ) G-480,520,90,480 f360 O190,120,110 f320 Q250 f220 d280,84 f420 u600,84 f480 X f1500`},
 {w:3,n:'Overtime',t:`f540 V380,64 f180 Q240 f200 R22 G270,20,0 f200 Q240 f220 d280,82 f400 u600,82 f280 O200,130,0 G90,170,62,480 u480,46 G400,-20,60,440 f280 ( G210,0,0 f320 u230,130 ) G-480,480,90,480 f420 R36 G640,0,30 f440 X f1500`},
 {w:3,n:'Iron Crown',t:`f560 Q230 f200 Q230 f200 G200,160,0 f200 G200,160,0 f220 G220,120,72,460 u460,50 G400,0,60,420 f280 O180,110,120 f320 V430,74 f180 Q260 f200 ( G200,0,0 f310 u230,130 ) G-480,560,90,500 f420 O215,130,0 G90,170,62,480 f240 R22 G270,20,0 f160 R20 G250,40,24 f300 Q260 f210 d280,84 f420 u600,84 f300 R38 G680,-20,30 f440 X f1500`},
];
// Star times start from a near-perfect computer run on the Classic bike: three stars within about 1.4 times that, two within 1.7.
const PAR=[9.2, 7.5, 9.2, 9.6, 7.9, 10.6, 8.7, 7.3, 11.7, 12.8, 10.4, 14.7, 11.4, 9.8, 11.0, 16.8, 7.4, 9.5, 13.3, 10.2, 9.6, 20.2, 9.0, 16.8, 11.5, 16.1, 9.4, 17.6, 13.7, 12.0, 21.5, 23.4];
const stars=(i,t,flips)=>t<=PAR[i]*1.06&&(!LEVELS[i].flip||flips)?3:t<=PAR[i]*1.3?2:1;
const SIZE=2.2; // the track language is written small; jumps grow with the square of speed, so everything is built this much larger
// Loops are rings with an open foot, hung over the peak of a ramp. Measured from the original game: the peak lies 1.41 radii under the
// middle, so the 45 degree ramp points straight along the inside of the ring. The ring is solid: its outside can be ridden on too.
const RING={open:.72,high:1.41,off:.1,thick:16}; // half of the opening (rad); height of the middle above the peak and how far it lies beyond it (radii); thickness
const RAD=Math.PI/180,CELL=40; // width of the strips the road is sorted into for quick lookup
function build(txt){const seg=[],lines=[],loops=[],arcs=[];let x=-376,y=-60,h=-50,cur=null,fin=null;const stack=[];
 const add=(x1,y1,x2,y2,o={})=>{const dx=x2-x1,dy=y2-y1,q=Math.hypot(dx,dy);if(q>.01)seg.push({x1,y1,x2,y2,nx:dy/q,ny:-dx/q,q,k:0,...o})};
 const open=()=>{cur=[[x,y]];lines.push({p:cur})},to=(X,Y)=>{add(x,y,X,Y,{road:1});add(X,Y,x,y,{road:1,under:1});x=X;y=Y;cur.push([x,y])};
 const turn=(R,A)=>{const a0=h*RAD,s=Math.sign(A),cx=x-Math.sin(a0)*R*s,cy=y-Math.cos(a0)*R*s,n=Math.max(2,Math.ceil(Math.abs(A)*RAD*R/9));for(let i=1;i<=n;i++){const a=a0+A*RAD*i/n;to(cx+Math.sin(a)*R*s,cy+Math.cos(a)*R*s)}if(s>0&&A>=60)arcs.push({x:cx,y:cy,R,a0,a1:a0+A*RAD});h+=A};
 const T=txt.trim().split(/\s+/);open();turn(165,50);
 for(const tok of T){const k=tok[0],a=tok.slice(1).split(',').map(Number);
  if(k=='f'){const n=Math.max(1,Math.round(a[0]/90)),X=x,Y=y;for(let i=1;i<=n;i++)to(X+Math.cos(h*RAD)*a[0]*i/n,Y-Math.sin(h*RAD)*a[0]*i/n)}
  if(k=='u')turn(a[0],a[1]);if(k=='d')turn(a[0],-a[1]);if(k=='h')h=a[0];
  if(k=='S'){const X=x,Y=y;for(let i=1;i<=90;i++){const u=i/90;to(X+a[0]*u,Y+a[1]*u*u*(3-2*u))}}
  if(k=='H'){turn(a[0],a[1]);turn(a[0],-2*a[1]);turn(a[0],a[1])}
  if(k=='V'){turn(a[0]*.8,-a[1]);turn(a[0],2*a[1]);turn(a[0]*.8,-a[1])}
  if(k=='R')turn(260,a[0]);if(k=='Q'){turn(a[0],a[1]||72);h=0}if(k=='W'){turn(110,88);const X=x,Y=y;for(let i=1;i<=6;i++)to(X,Y-i*80)}
  if(k=='('){stack.push([x,y,h])}if(k==')'){[x,y,h]=stack.pop()}
  if(k=='G'){x+=a[0];y+=a[1];h=-(a[2]||0);open();if(a[2])turn(a[3]||260,a[2])}
  if(k=='O'){const R=a[0],up=(rise,s)=>{const r=Math.min(260,rise/.2929),l=(rise-r*.2929)/.7071,go=()=>{if(l>1){const n=Math.ceil(l/40),X=x,Y=y;for(let i=1;i<=n;i++)to(X+l*.7071*i/n,Y-s*l*.7071*i/n)}};if(s>0){turn(r,45);go()}else{go();turn(r,45)}};
   up(a[1]||R*.7,1);const cx=x+R*RING.off,cy=y-R*RING.high,id=loops.length,t0=RING.open,T=RING.thick;loops.push({x:cx,y:cy,R,open:t0,kx:x,ky:y});
   const P=(q,t)=>[cx+q*Math.sin(t),cy+q*Math.cos(t)],n=90,pts=[];for(let i=0;i<=n;i++)pts.push(P(R,t0+(2*Math.PI-2*t0)*i/n));
   const cap=(t,s)=>{const[ex,ey]=P(R+T/2,t),b=[Math.sin(t),Math.cos(t)],c=[Math.cos(t)*s,-Math.sin(t)*s];for(let i=1;i<6;i++){const q=i/6*Math.PI;pts.push([ex-s2*b[0]*Math.cos(q)*T/2+c[0]*Math.sin(q)*T/2,ey-s2*b[1]*Math.cos(q)*T/2+c[1]*Math.sin(q)*T/2])}};
   let s2=1;cap(2*Math.PI-t0,1);for(let i=n;i>=0;i--)pts.push(P(R+T,t0+(2*Math.PI-2*t0)*i/n));s2=-1;cap(t0,-1);pts.push(pts[0]);for(let i=1;i<pts.length;i++)add(...pts[i-1],...pts[i],{loop:id});
   if(a[2]!==0){h=-45;up(a[2]||a[1]||R*.7,-1);h=0}}
  if(k=='X')fin=[x,y]}
 if(!fin)fin=[x-420,y];
 // only corners that stick out can be hit as points; inside corners belong to the two surfaces that meet there
 const key=(s,X,Y)=>(s.under?'u':'')+(s.loop??'')+':'+X.toFixed(2)+','+Y.toFixed(2),starts=new Map();for(const s of seg)starts.set(key(s,s.x1,s.y1),s);
 for(const s of seg){const n=starts.get(key(s,s.x2,s.y2));const out=n?(n.x2-n.x1)*s.nx+(n.y2-n.y1)*s.ny<-1e-3*n.q:s.loop==null;s.p2=out;if(n&&!out)n.p1=false}
 for(const l of lines){const p=l.p,e=[p[0],p[p.length-1]];for(const s of seg)if(s.loop==null&&!s.under&&e.some(q=>Math.hypot((s.x1+s.x2)/2-q[0],(s.y1+s.y2)/2-q[1])<45))s.tip=true}
 const grid=new Map();for(const s of seg){s.t=Math.min(s.y1,s.y2);s.b=Math.max(s.y1,s.y2);for(let c=Math.floor((Math.min(s.x1,s.x2)-30)/CELL);c<=Math.floor((Math.max(s.x1,s.x2)+30)/CELL);c++){if(!grid.has(c))grid.set(c,[]);grid.get(c).push(s)}}
 const all=lines.flatMap(l=>l.p.map(p=>p[1]));return{seg,grid,lines,loops,arcs,finish:fin[0],finishY:fin[1],maxY:Math.max(...all),minY:Math.min(...all)}}
function newRide(L,b){const c=config(b);
 return{L,b,c,x:0,y:-WR-HC+REST,vx:0,vy:0,a:0,w:0,t:0,ph:L.loops.map(()=>0),wh:[{s:0,on:0,nx:0,ny:-1},{s:0,on:0,nx:0,ny:-1}],plant:true,aim:0,av:0,spin:0,flips:0,air:0,lean:0,dead:null,done:false,hits:[]}}
// contacts of a circle with the track: up to two, deepest first
function touch(r,x,y,rad){const S=r.L.grid.get(Math.floor(x/CELL));if(!S)return[];let a=null,b=null;const C=[];
 for(const s of S){
  if(y<s.t-rad||y>s.b+rad)continue;const dx=s.x2-s.x1,dy=s.y2-s.y1,ex=x-s.x1,ey=y-s.y1,u=(ex*dx+ey*dy)/(s.q*s.q),sd=ex*s.nx+ey*s.ny;
  if(sd>rad||sd<(s.loop!=null?-7:-rad*.45))continue;let d,nx,ny;
  if(u>=0&&u<=1){d=rad-sd;nx=s.nx;ny=s.ny}
  else{if(sd<0||(u<0?s.p1===false:!s.p2))continue;const px=u<0?s.x1:s.x2,py=u<0?s.y1:s.y2,qx=x-px,qy=y-py,q=Math.hypot(qx,qy);if(q>=rad||q<1e-6)continue;d=rad-q;nx=qx/q;ny=qy/q}
  C.push({d,nx,ny})}
 for(const c of C)if(!a||c.d>a.d)a=c;
 if(a)for(const c of C)if(c.nx*a.nx+c.ny*a.ny<.92&&(!b||c.d>b.d))b=c;
 return b?[a,b]:a?[a]:[]}
const place=(r,lx,ly)=>{const c=Math.cos(r.a),s=Math.sin(r.a);return[lx*c-ly*s,lx*s+ly*c]};
// push: change velocity by an impulse j along (nx,ny), applied at offset (rx,ry) from the centre of mass
function push(r,rx,ry,jx,jy,tw=1){r.vx+=jx;r.vy+=jy;r.w+=(rx*jy-ry*jx)/r.c.inertia*tw}
function bump(r,rx,ry,c,e,mu,tw=1){const vx=r.vx-r.w*ry,vy=r.vy+r.w*rx,vn=vx*c.nx+vy*c.ny;if(vn>=0)return 0;
 const rn=(rx*c.ny-ry*c.nx)*tw,j=-(1+e)*vn/(1+rn*rn/r.c.inertia);push(r,rx,ry,c.nx*j,c.ny*j,tw);
 const tx=-c.ny,ty=c.nx,vt=vx*tx+vy*ty,rt=(rx*ty-ry*tx)*tw,f=Math.max(-mu*j,Math.min(mu*j,-vt/(1+rt*rt/r.c.inertia)));push(r,rx,ry,tx*f,ty*f,tw);return-vn}
// is the bike riding (or just about to touch) the inside of this ring? The open foot does not count.
const inRing=(r,l)=>{const dx=r.x-l.x,dy=r.y-l.y,d=Math.hypot(dx,dy);return d<l.R&&d>l.R-75&&Math.abs(Math.atan2(dx,dy))>l.open-.12};
const ringOf=r=>r.L.loops.find(l=>inRing(r,l));
// a steep curved wall or bowl counts as part of a loop while the bike is against it
const wall=r=>{for(const l of r.L.arcs){const dx=r.x-l.x,dy=r.y-l.y,d=Math.hypot(dx,dy);if(d<l.R&&d>l.R-75){const p=Math.atan2(dx,dy);if(p>l.a0-.05&&p<l.a1+.05)return l}}return null};
// The body: a line from the head down to the bottom middle of the bike, between the wheels. It keeps a rail from passing between them.
// Ground that curves up between the wheels, like the peak of a ramp, may reach a little higher than the end of a rail before it counts.
const bodyHit=r=>{const c=r.c,[x1,y1]=place(r,HEAD[0],HEAD[1]),[x2,y2]=place(r,0,HC-2),ax=r.x+x1,ay=r.y+y1,bx=r.x+x2,by=r.y+y2,lim=(c.hw-WR*Math.SQRT2+2)/(HC-2-HEAD[1]);let best=null;
 for(let k=Math.floor(Math.min(ax,bx)/CELL);k<=Math.floor(Math.max(ax,bx)/CELL);k++)for(const s of r.L.grid.get(k)||[]){if(s.under||Math.max(ay,by)<s.t||Math.min(ay,by)>s.b)continue;
  const dx=bx-ax,dy=by-ay,ex=s.x2-s.x1,ey=s.y2-s.y1,D=dx*ey-dy*ex;if(Math.abs(D)<1e-9)continue;const px=s.x1-ax,py=s.y1-ay,u=(px*ey-py*ex)/D,v=(px*dy-py*dx)/D;
  if(u<0||u>1||v<0||v>1||!s.tip&&s.loop==null&&u>1-lim)continue;if(!best||u<best.u)best={u,s,x:ax+dx*u,y:ay+dy*u}}return best};
const HEAD=[3,-36,5]; // the rider's head: position from the centre of mass, and radius
// The finish is two endless lines from the foot of the flagpole: one straight up through the pole, one straight out to the right.
// The run ends the moment the rider's head crosses either of them, from any side.
function finish(r){const[hx,hy]=place(r,HEAD[0],HEAD[1]),x=r.x+hx,y=r.y+hy,p=r.head,{finish:fx,finishY:fy}=r.L;r.head=[x,y];if(!p)return false;
 const cut=(a,b,c)=>(a-c)*(b-c)<=0&&a!==b?(c-a)/(b-a):-1,u=cut(p[0],x,fx),v=cut(p[1],y,fy);
 return r.done=u>=0&&p[1]+(y-p[1])*u<=fy||v>=0&&p[0]+(x-p[0])*v>=fx||x>=fx&&Math.abs(y-fy)<=HEAD[2]+1} // landing on the head beyond the pole counts as crossing the ground line
// ---- motion control: how far the phone is tilted sets how FAST the bike turns, not the angle it turns to ----
// inp.ang is the phone's roll (minus back, plus forward, radians). A soft tilt gives a soft turn, a little more gives full speed,
// and a level phone stops the turn and leaves the bike at whatever angle it has reached. The same rule applies on the ground and in the air.
const wrap=v=>Math.atan2(Math.sin(v),Math.cos(v));
// Fitted to three runs off one ramp in the reference recording: phone level, fully back and fully forward.
const TURN={top:3.62,gain:55,ease:17,ride:24,dead:.017,full:.26,ground:.82,weight:.8}; // fastest turn (rad/s); strongest push (rad/s2); how quickly the turn follows the tilt (per second); how tightly the bike keeps to it; tilt ignored as hand shake; tilt for full speed; share of that speed on one wheel; pull of the bike's weight on one wheel (rad/s)
const PRESS=2; // pressed this hard, the rider can no longer lift a wheel off the track
function follow(r,inp,on,scrape,pull,solo){const c=r.c,sp=Math.sqrt(c.spin*900/c.inertia),ch=inp.chase||1,top=TURN.top*sp,A=TURN.gain*sp*ch,k0=TURN.ride,m=Math.abs(inp.ang),full=inp.full||TURN.full;
 const loop=ringOf(r)||wall(r),back=r.wh[0].on,front=r.wh[1].on;
 // r.over: riding upside down on both wheels, with the body below the surface (ghost bikes)
 if(on==2){let nx=0,ny=0;for(const q of r.wh){nx+=q.nx;ny+=q.ny}r.over=-ny*Math.cos(r.a)+nx*Math.sin(r.a)<0;r.slope=r.a}
 else if(on){const q=r.wh[back?0:1];r.slope=Math.atan2(q.nx,-q.ny)+(r.over?Math.PI:0)+(loop?(back?-1:1)*(r.over?-1:1)*Math.asin(Math.min(1,c.hw/(loop.R-WR))):0)}
 const dead=TURN.dead;
 let want=Math.sign(inp.ang)*top*Math.max(0,Math.min(1,(m-dead)/(full-TURN.dead))),weight=0;
 // Nothing here looks ahead. The bike never lines itself up with a ramp, a loop or a landing: in the air only the tilt turns it, and on
 // the ground only the tilt, its own weight and the track pushing on its wheels.
 if(on){const E=wrap(r.a-r.slope);
  if(on==2&&want>=0||Math.abs(E)<.03&&want>=0){r.aim=r.a;r.av=r.w;if(on==2)r.w*=1-H*.8;return} // both wheels down and not leaning back: the track decides
  // leaning forward never lifts the back wheel off the ground: it only counts after a landing on the front wheel
  if(on==2)r.plant=true;if(r.plant&&want>0&&E>-.03)want=0;
  // On one wheel the bike turns a little slower than in the air. With the phone level the wheel comes down gently, or the bike goes on
  // over once it is past standing on end.
  const arm=(c.hw*Math.cos(E)-(r.over?-HC:HC)*Math.sin(Math.abs(E)))/c.hw,side=Math.abs(E)>.02?Math.sign(E):Math.sign(want)||1;
  // The weight is only felt with the phone near level. Any real tilt turns the bike at one even speed through every angle, with no drag on the way over.
  const ask=Math.max(0,Math.min(1,(m-dead)/(full-TURN.dead))),load=loop?Math.max(0,Math.cos(r.slope)+(r.vx*r.vx+r.vy*r.vy)/(loop.R*G*c.grav)):1, // how hard the bike is pressed on the track: 1 on the level, 5 or more in a fast loop
   own=Math.sign(inp.ang)*top*ask*TURN.ground*(loop?Math.max(0,Math.min(1,(PRESS-load)/(PRESS-1))):1)-side*TURN.weight*Math.max(1,load)*(E<0&&r.slap?2.4:1)*sp*Math.cos(E)*Math.min(1,Math.abs(E)*8)*Math.max(0,1-ask/(.25*Math.max(1,load*load)));
  want=own;
  const light=loop?0:Math.min(.9,r.w*r.w*(c.hw*Math.sin(Math.abs(E))+(r.over?-HC:HC)*Math.cos(E))/(G*c.grav)); // swinging up onto its wheel, the bike presses less on the ground
  weight=side*G*c.grav*(1-Math.max(0,light))*load*arm*c.hw/c.inertia*Math.min(1,Math.max(Math.abs(want)*.8,Math.abs(E)*20))-pull;
  if(solo&&back)weight=0;
  if(on==2&&want>=0){r.aim=r.a;r.av=r.w;return}
  if(loop){const lx=r.x-loop.x,ly=r.y-loop.y;want+=(lx*r.vy-ly*r.vx)/(lx*lx+ly*ly)}}
 const cap=110;
 r.av+=Math.max(-A*H,Math.min(A*H,(want-r.av)*TURN.ease*ch*H));r.aim+=r.av*H;
 // a knock can push the bike away from r.aim; then r.aim starts again from the bike instead of yanking it back
 let off=wrap(r.aim-r.a);const lead=.045;if(Math.abs(off)>lead){r.aim=r.a+Math.sign(off)*lead;off=wrap(r.aim-r.a)}
 r.w+=(Math.max(-cap,Math.min(cap,off*k0*k0+(r.av-r.w)*2*k0))+weight)*H}
// inp: gas 0..1, brake 0..1, lean -1 (back) .. 1 (forward); or tilt with ang
// one crash per run is forgiven on bikes with an extra chance: the bike is set back on its wheels where it last rode safely
function step(r,inp){const c=r.c;step1(r,inp);
 if(r.wh[0].on&&r.wh[1].on&&!r.dead&&!r.over&&Math.abs(Math.atan2(Math.sin(r.a),Math.cos(r.a)))<.7&&!(r.t-(r.mark?r.mark[3]:-1)<.25)){r.spot=r.mark;r.mark=[r.x,r.y,r.a,r.t]}
 if(r.dead&&c.extra&&!r.used){const p=r.spot||r.mark||[0,-WR-HC+REST,0];r.used=true;r.saved=1;r.dead=null;r.x=p[0];r.y=p[1]-3;r.a=p[2];r.w=r.av=0;r.aim=r.a;r.vx=350;r.vy=0;r.safe=.9;r.head=null;r.pace=r.keep=r.spot=null;r.plant=true;r.over=false;r.spin=r.air=0}}
function step1(r,inp){if(r.dead||r.done)return;if(r.safe>0)r.safe-=H;
 // the brake builds up over about a twelfth of a second
 r.br=inp.brake?Math.min(inp.brake,(r.br||0)+H*12):0;const c=r.c,L=r.L;r.t+=H;r.hits.length=0;
 L.loops.forEach((l,i)=>{const dx=r.x-l.x,d=Math.hypot(dx,r.y-l.y);if(r.y<l.y&&d<l.R)r.ph[i]=dx<0?1:0;else if(d>l.R*2.2)r.ph[i]=0});
 r.vy+=G*c.grav*H;
 // rider's weight moves over about a tenth of a second
 r.lean+=(Math.max(-1,Math.min(1,inp.lean||0))-r.lean)*(1-Math.exp(-H*16));
 let on=0,scrape=false,stop=false;const vx0=r.vx,wx0=r.w;const ring=ringOf(r)||wall(r),v0=Math.hypot(r.vx,r.vy),K=G/2/REST;let work=0,pull=0;
 // On the back wheel alone the ground carries the bike but never turns it: only the tilt does. Otherwise every curve, edge or touchdown
 // would catch the wheel and throw the bike about in a wheelie.
 const solo=inp.tilt&&!r.wh[1].on;
 for(let i=0;i<2;i++){const tw=solo&&!i?0:1,W=r.wh[i],[rx,ry]=place(r,i?c.hw:-c.hw,HC),cs=touch(r,r.x+rx,r.y+ry,WR),was=W.on;W.on=0;
  let D=0;
  for(const q of cs){const vx=r.vx-r.w*ry,vy=r.vy+r.w*rx,vn=vx*q.nx+vy*q.ny,gN=c.grav;
   if(vn<-300)r.hits.push(-vn);
   // the bike is rigid, so a hard landing springs back a little: about a sixth of the speed it hit with, as in the original
   if(!was&&!ring&&vn<-HOP.from){bump(r,rx,ry,q,Math.min(HOP.max/-vn,HOP.e*Math.min(1,(-vn-HOP.from)/220)),0,tw);W.on=1;continue}if(q.nx*Math.sign(vx0)<-.8)stop=true;
   let N=Math.max(0,K*q.d*gN-30*vn); // fully damped: a landing is solid and never bounces
   if(q.d>GIVE){bump(r,rx,ry,q,0,0,tw);r.x+=q.nx*(q.d-GIVE)*.5;r.y+=q.ny*(q.d-GIVE)*.5}
   N=Math.min(N,9000);push(r,rx,ry,q.nx*N*H,q.ny*N*H,tw);
   const tx=-q.ny,ty=q.nx,vt=vx*tx+vy*ty,cap=(r.br?5:1.5)*c.grip*Math.max(N,0),cx=rx-q.nx*WR,cy=ry-q.ny*WR;let F=-.03*vt; // tyres roll freely, so touching down costs no speed
   if((!i||c.awd)&&inp.gas){const top=TOP*c.power**.27;F+=Math.min(PUSH*c.force,c.power*(BASE+POWER/Math.max(60,vt)))*Math.max(0,1-(Math.max(0,vt)/top)**8)*inp.gas*(c.awd&&r.down==2?.5:1)};
   if(r.br){if(c.reverse){if(!i||c.awd)F-=(c.awd&&r.down==2?.5:1)*Math.min(800,c.power*200000/Math.max(60,-vt))*r.br}else F-=Math.sign(vt)*Math.min(BRAKE*c.brake*r.br,Math.abs(vt)/H*.5)}
   F=Math.max(-cap,Math.min(cap,F));work+=F;push(r,cx,cy,tx*F*H,ty*F*H,.32*tw);pull+=(cx*ty-cy*tx)*F/c.inertia*.32*tw;
   if(q.d>D){D=q.d;W.nx=q.nx;W.ny=q.ny}W.on=1;W.s=vt/WR}
  on+=W.on;if(!W.on&&!i&&inp.gas)W.s+=(Math.max(W.s,55*Math.sqrt(c.power))-W.s)*H*6;W.r=(W.r||0)+W.s*H;
 }
 // The wheels, the rider's head and the line from the head to the bottom middle of the bike can touch the track. The rest passes through.
 // A ghost rider's head passes through as well, so a ghost bike can ride along upside down on its two wheels.
 if(!c.ghost&&!(r.safe>0)){const[hx,hy,rad]=HEAD,[rx,ry]=place(r,hx,hy);for(const q of touch(r,r.x+rx,r.y+ry,rad)){
   if(!c.tough&&!c.helmet)return void(finish(r)||(r.dead='head'));
   const v=bump(r,rx-q.nx*rad,ry-q.ny*rad,q,.18,.35);r.x+=q.nx*q.d*.35;r.y+=q.ny*q.d*.35;scrape=true;if(v>120)r.hits.push(v)}
  const b=bodyHit(r);if(b){if(!c.tough&&!c.helmet)return void(finish(r)||(r.dead='body'));
   // bikes that survive knocks are stopped by the rail instead: it pushes them back the way they came
   const rx=b.x-r.x,ry=b.y-r.y,vx=r.vx-r.w*ry,vy=r.vy+r.w*rx,ca=Math.cos(r.a),sa=Math.sin(r.a),down=vx*-sa+vy*ca,side=vx*ca+vy*sa,q=Math.abs(side)>Math.abs(down)?{nx:-Math.sign(side)*ca,ny:-Math.sign(side)*sa}:{nx:sa,ny:-ca};
   const v=bump(r,rx,ry,q,.1,.2);r.x+=q.nx*1.5;r.y+=q.ny*1.5;scrape=true;if(v>120)r.hits.push(v)}}
 // rotation: torque from the rider, more leverage while a wheel is on the ground
 // (sitting back must beat the weight on the front wheel; past the balance point the rider has to ease off)
 if(inp.tilt)follow(r,inp,on,scrape,pull,solo);else{r.lift=null;
  const lift=G*c.grav*c.hw*(r.lean<0?1.06+.14*c.spin:on==2?.62:.9),tq=r.lean*(on?lift:scrape?26000:15000*c.spin);
  r.w+=tq/c.inertia*H;r.w*=1-H*(on==2?.8:4.6)*c.damp}
 // In a loop the bike also has to be turned head over heels. Left alone, that steals speed on the way in and hands it back in a
 // lump on the way out. Here speed in a loop changes only through the engine, the brakes and the climb, so it leaves as it entered.
 const loop=ring&&ring.open!=null,v1=Math.hypot(r.vx,r.vy);
 if(loop&&on&&!scrape&&v1>80){const dir=r.wh[0].s+r.wh[1].s<0?-1:1; // engine power only adds speed when the bike rolls forward; rolling backward it slows the bike
  if(r.keep==null)r.keep=r.wasOn||v1>v0*.75?v0:v1;r.keep=Math.max(0,r.keep+(work*dir+G*c.grav*r.vy/v1)*H);r.vx*=r.keep/v1;r.vy*=r.keep/v1}else r.keep=null;
 // Landing never costs pace: the bike carries on along the track at least as fast as it was travelling forward in the air.
 // Hitting a wall, braking or landing on the frame still slows it.
 if(on&&!ring&&(r.pace||!r.wasOn&&r.air>.05)){let nx=0,ny=0;for(const q of r.wh)if(q.on){nx+=q.nx;ny+=q.ny}const m=Math.hypot(nx,ny)||1,tx=-ny/m,ty=nx/m,vt=r.vx*tx+r.vy*ty,p=r.pace||(r.pace={v:Math.min(v0,Math.max(Math.abs(vx0),Math.abs(vt))),s:Math.sign(vx0)||1,t:.3});
  if(stop||tx<.3)r.pace=null;else{p.v=Math.max(0,p.v+(work*p.s+G*c.grav*ty*p.s)*H);const add=p.v-vt*p.s;if(add>0){r.vx+=tx*add*p.s;r.vy+=ty*add*p.s}}}
 if(r.pace&&((r.pace.t-=H)<0||ring))r.pace=null;
 if(!r.wh[1].on){if(r.air>.12&&r.wh[0].on)r.slap=true}else r.slap=false; // after a jump the front wheel comes down briskly, not gently
 if(inp.tilt&&inp.ang<-.08)r.slap=false;
 r.wasOn=r.down=on;
 const ad=1-H*.02;r.vx*=ad;r.vy*=ad;
 r.x+=r.vx*H;r.y+=r.vy*H;r.a+=r.w*H;
 // flips are counted from real rotation while airborne
 if(r.air>.12)r.plant=r.over=false;
 if(on||scrape){if(r.air>.15&&on)r.land=r.air;r.air=0;r.spin=0}else{r.air+=H;r.spin+=r.w*H;if(Math.abs(r.spin)>5.4){r.flips++;r.flipped=r.spin>0?'Frontflip':'Backflip';r.spin-=Math.sign(r.spin)*2*Math.PI}}
 if(r.y>L.maxY+700)r.dead='fall';
 finish(r);
}
if(typeof module!='undefined')module.exports={bodyHit,TOP,TURN,BIKES,LEVELS,ABILITY,build,newRide,step,config,H,G,WR,HC,touch};
