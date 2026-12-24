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
const HOP={from:300,e:.12,max:110}; // landings softer than this do not bounce; share of the speed given back; fastest bounce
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
const WORLDS=['Copper Canyon','Pine Summit','Harbor Night','Iron Foundry','Test World'];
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
 {w:4,n:'Test 1',t:`@ M-193.8,-83.8 V-90.2,0.2,18.7 V937.9,-2.0,49.4 V1093.8,-121.5,8.6 V1349.9,-1.5,39.1 V1600.0,-1.5,50.6 V1774.8,-120.5,9.5 V1938.4,-9.3,77.1 V2115.3,-118.8,10.0 V2458.0,-1.0,52.0 V3110.2,-1.0,21.0 V3176.2,-17.4,31.0 V3224.6,-5.2,31.3 V3278.9,-18.7,30.4 V3332.5,-5.3,31.2 V3384.0,-20.3,31.0 V3436.4,-5.0,31.7 V3489.6,-21.4,31.4 V3539.6,-4.7,31.2 V3585.9,-20.0,31.1 V3635.8,-2.7,20.6 V4325.5,-2.7,49.7 V4479.7,-122.1,11.7 V4738.6,-0.8,38.1 V5058.7,-0.8,51.5 V5238.7,-118.3,10.6 V5403.4,-12.0,78.1 V5580.0,-118.0,8.5 V5919.5,-1.9,51.5 L6101.2,-1.9 L8390.2,-1.9 X6590.2,-1.9`},
 {w:4,n:'Test 2',t:`@ M-82.5,0.9 V190.2,-2.2,144.6 L242.5,-141.6 V289.8,38.7,141.1 V731.4,38.7,127.6 L925.0,-144.1 M1237.5,-139.1 V1603.8,39.0,137.4 V2984.7,39.0,114.4 L3192.5,-141.6 V3391.1,63.3,86.2 V5120.8,63.3,94.6 L5307.5,-114.1 M5992.5,-460.3 L6035.0,-460.3 L8145.0,-460.3 O3211.2,-319.1,135.0,0.625 X6345.0,-460.3`},
 {w:4,n:'Test 3',t:`@ M-93.9,0.1 V431.6,-0.3,176.0 L607.9,-168.4 C758.7,14.9,957.7,-147.1 C1243.6,-24.8,1578.4,-347.6 C1604.4,-364.6,1631.7,-347.6 C1938.2,30.6,2284.4,-166.3 C2614.0,-404.4,2956.3,68.3 V3636.7,68.5,87.3 L3815.9,-104.4 V4401.4,481.9,522.9 L4933.6,-57.5 M5063.7,-136.4 L5159.7,-137.5 L7211.4,-137.5 X5411.4,-137.5`},
 {w:4,n:'Test 4',t:`@ M-96.9,0.0 V120.6,0.0,0.0 V284.0,-152.6,24.0 V434.7,-152.6,28.1 V602.9,16.9,43.5 L1114.8,16.9 C1225.4,385.8,1982.0,469.5 M1170.4,-125.9 C1421.0,-197.8,1303.9,43.8 M4578.7,-518.8 C5067.9,-661.3,4837.8,-189.0 M3029.4,213.9 V3880.7,213.9,296.0 L4215.6,-461.9 V4339.4,-250.8,248.3 L4507.4,-250.8 C4552.7,7.7,4983.8,312.5 L6667.1,314.6 L7511.4,314.6 X5711.4,314.6`},
 {w:4,n:'Test 5',t:`@ M-71.9,0.0 V243.7,0.0,297.6 L363.8,-212.9 M530.9,-388.9 L687.9,-214.3 C1288.1,-569.1,1197.3,-709.9 M559.8,-1001.7 V582.7,-668.0,208.3 V912.9,-668.0,82.3 L952.3,-692.3 M1228.5,-710.1 V1589.7,-710.1,9.9 V1641.8,-725.5,13.6 V1694.6,-710.1,13.6 V1746.7,-725.5,13.6 V1799.5,-710.1,13.6 V1851.6,-725.5,13.6 V1904.4,-710.1,13.6 V1956.5,-725.5,13.6 V2009.3,-710.1,13.6 V2061.4,-725.5,13.6 V2114.2,-710.1,13.6 V2166.3,-725.5,13.6 V2219.1,-710.1,13.6 V2271.2,-725.5,13.6 V2324.0,-710.1,13.6 V2376.1,-725.5,13.6 V2428.9,-710.1,13.6 V2481.0,-725.5,13.6 V2533.8,-710.1,13.6 V2585.9,-725.5,13.6 V2638.0,-710.1,9.9 V2776.9,-710.1,45.3 V2926.5,-861.5,39.0 V3113.3,-861.5,28.1 V3274.5,-702.4,15.5 L4953.2,-702.4 L5596.9,-702.4 X3796.9,-702.4`},
 {w:4,n:'Test 6',t:`@ A2587.2,260.0,840.9,0.007,2.320 A2534.0,88.8,757.7,2.265,4.694 A2451.8,122.3,677.1,-1.641,-0.642 A2581.6,261.2,670.2,-0.925,1.587 A2534.9,265.2,717.0,1.591,2.281 A2534.6,87.4,588.4,2.285,4.690 A2455.4,149.7,514.6,-1.719,-0.430 A2589.0,282.5,483.1,-0.804,1.641 A2653.1,208.1,419.8,1.474,2.375 A2534.8,97.4,429.0,2.266,4.731 A2563.6,80.1,458.5,-1.516,-0.579 A2576.4,265.4,330.0,-0.925,1.704 A2668.4,200.3,236.0,1.481,2.458 A2516.2,46.5,213.1,2.046,6.577 M-79.8,0.0 V591.1,0.0,252.7 L693.3,-230.1 M1045.4,-380.1 L1057.7,-360.1 L1069.4,-341.1 L1080.8,-322.6 L1092.1,-304.2 L1103.4,-285.8 L1114.8,-267.3 L1126.2,-248.8 L1137.7,-230.1 L1149.2,-211.4 L1160.7,-192.7 L1172.2,-173.9 L1183.7,-155.2 L1195.3,-136.5 L1206.8,-117.7 L1218.3,-99.0 L1229.8,-80.2 L1241.4,-61.5 L1252.9,-42.8 L1264.4,-24.0 L1275.9,-5.3 L1287.5,13.5 L1299.0,32.2 L1310.5,50.9 L1322.0,69.7 L1333.6,88.4 L1345.1,107.2 L1356.6,125.9 L1368.1,144.6 L1379.7,163.4 L1391.2,182.1 L1402.7,200.9 L1414.2,219.6 L1425.8,238.3 L1437.3,257.1 L1448.8,275.8 L1460.3,294.6 L1471.9,313.3 L1483.4,332.0 L1494.9,350.8 L1506.4,369.5 L1518.0,388.3 L1529.5,407.0 L1541.0,425.7 L1552.5,444.5 L1564.1,463.2 L1575.6,482.0 L1587.1,500.7 L1598.6,519.4 L1610.2,538.2 L1621.7,556.9 L1633.2,575.7 L1644.7,594.4 L1656.3,613.1 L1667.8,631.9 L1679.3,650.6 L1690.8,669.4 L1702.4,688.1 L1713.9,706.8 L1725.4,725.6 L1737.0,744.3 L1748.6,762.9 L1760.3,781.6 L1772.1,800.1 L1784.1,818.5 L1796.4,836.7 L1809.1,854.6 L1822.1,872.2 L1835.7,889.3 L1849.9,906.0 L1864.6,922.2 L1879.9,937.8 L1895.7,952.8 L1912.2,967.1 L1929.2,980.8 L1946.7,993.8 L1964.7,1006.2 L1983.2,1017.8 L2002.2,1028.6 L2021.5,1038.7 L2041.3,1048.1 L2061.4,1056.6 L2081.8,1064.4 L2102.5,1071.3 L2123.4,1077.4 L2144.6,1082.8 L2166.0,1087.3 L2187.5,1091.0 L2209.2,1094.0 L2231.0,1096.3 L2252.8,1097.9 L2274.7,1099.1 L2296.7,1099.9 L2318.6,1100.4 L2340.6,1100.6 L2362.6,1100.8 L2384.6,1100.9 L2406.6,1100.9 L2428.6,1100.9 L2450.6,1100.9 L2472.6,1100.9 L2494.6,1100.8 L2516.6,1100.7 L2538.6,1100.5 L2560.6,1100.2 L2582.5,1099.7 L2604.5,1098.9 L2626.4,1097.7 L2648.3,1096.2 L2670.2,1094.2 L2692.0,1091.6 L2713.7,1088.6 L2735.3,1085.0 L2756.9,1080.8 L2778.3,1076.1 L2799.5,1070.8 L2820.7,1065.0 L2841.7,1058.6 L2862.5,1051.7 L2883.1,1044.2 L2903.5,1036.2 L2923.7,1027.6 L2943.6,1018.6 L2963.4,1009.0 L2982.8,998.9 L3002.0,988.3 L3020.9,977.2 L3039.5,965.6 L3057.8,953.5 L3075.8,941.0 L3093.5,928.0 L3110.8,914.5 L3127.7,900.6 L3144.3,886.2 L3160.5,871.4 L3176.3,856.2 L3191.7,840.6 L3206.6,824.6 L3221.2,808.2 L3235.3,791.4 L3249.0,774.3 L3262.2,756.8 L3275.0,739.0 L3287.3,720.8 L3299.1,702.4 L3310.4,683.6 L3321.3,664.5 L3331.6,645.2 L3341.4,625.6 L3350.7,605.7 L3359.5,585.6 L3367.8,565.3 L3375.5,544.8 L3382.7,524.1 L3389.3,503.2 L3395.4,482.1 L3400.9,460.9 L3405.9,439.6 L3410.3,418.1 L3414.2,396.5 L3417.4,374.8 L3420.2,353.1 L3422.3,331.2 L3423.9,309.4 L3424.9,287.5 L3425.3,265.5 L3425.2,243.6 L3424.5,221.7 L3423.2,199.8 L3421.3,178.0 L3418.9,156.2 L3415.9,134.5 L3412.3,112.8 L3408.2,91.3 L3403.5,69.9 L3398.2,48.6 L3392.4,27.4 L3386.1,6.5 L3379.2,-14.3 L3371.7,-35.0 L3363.7,-55.4 L3355.2,-75.6 L3346.3,-95.6 L3336.9,-115.5 L3327.1,-135.0 L3316.7,-154.4 L3305.8,-173.4 L3294.5,-192.1 L3282.8,-210.4 L3270.6,-228.3 L3258.1,-245.9 L3245.1,-263.1 L3231.4,-280.1 L3216.9,-297.2 L3203.2,-312.5 M3116.5,-395.8 L3101.2,-413.5 L3086.0,-429.9 L3070.7,-445.3 L3055.1,-460.2 L3039.1,-474.6 L3022.5,-488.6 L3005.5,-502.2 L2988.1,-515.4 L2970.2,-528.0 L2952.0,-540.2 L2933.5,-551.9 L2914.6,-563.0 L2895.4,-573.7 L2876.0,-583.9 L2856.4,-593.5 L2836.4,-602.6 L2816.2,-611.1 L2795.8,-619.0 L2775.1,-626.3 L2754.3,-633.0 L2733.2,-639.1 L2712.0,-644.5 L2690.7,-649.4 L2669.2,-653.6 L2647.6,-657.2 L2625.8,-660.2 L2604.1,-662.6 L2582.2,-664.3 L2560.3,-665.4 L2538.4,-665.8 L2516.5,-665.6 L2494.6,-664.8 L2472.8,-663.3 L2451.0,-661.2 L2429.2,-658.5 L2407.6,-655.2 L2386.0,-651.2 L2364.6,-646.6 L2343.3,-641.3 L2322.2,-635.5 L2301.3,-629.0 L2280.5,-622.0 L2260.0,-614.3 L2239.7,-606.1 L2219.7,-597.2 L2199.9,-587.8 L2180.4,-577.8 L2161.2,-567.3 L2142.3,-556.2 L2123.7,-544.5 L2105.5,-532.4 L2087.7,-519.7 L2070.2,-506.4 L2053.1,-492.7 L2036.4,-478.5 L2020.2,-463.8 L2004.4,-448.7 L1989.0,-433.1 L1974.1,-417.0 L1959.6,-400.6 L1945.6,-383.7 L1932.2,-366.4 L1919.2,-348.7 L1906.8,-330.7 L1894.9,-312.3 L1883.5,-293.6 L1872.7,-274.6 L1862.4,-255.2 L1852.7,-235.6 L1843.6,-215.6 L1835.0,-195.5 L1827.1,-175.1 L1819.7,-154.4 L1812.9,-133.6 L1806.8,-112.6 L1801.2,-91.4 L1796.3,-70.0 L1792.0,-48.5 L1788.3,-26.9 L1785.1,-5.2 L1782.5,16.5 L1780.5,38.4 L1779.0,60.3 L1778.1,82.2 L1777.6,104.1 L1777.8,126.0 L1778.5,147.9 L1779.8,169.8 L1781.8,191.6 L1784.4,213.4 L1787.8,235.0 L1791.8,256.5 L1796.5,277.9 L1801.9,299.1 L1808.0,320.1 L1814.7,340.9 L1822.2,361.5 L1830.3,381.8 L1839.0,401.9 L1848.4,421.7 L1858.5,441.1 L1869.2,460.2 L1880.4,479.0 L1892.3,497.3 L1904.8,515.3 L1917.9,532.9 L1931.5,550.0 L1945.6,566.8 L1960.1,583.1 L1975.1,599.1 L1990.4,614.8 L2005.9,630.4 L2021.5,645.8 L2037.0,661.2 L2052.6,676.7 L2068.1,692.2 L2083.6,707.7 L2099.2,723.1 L2115.0,738.2 L2131.2,753.0 L2147.6,767.4 L2164.6,781.4 L2181.9,794.7 L2199.6,807.6 L2217.7,819.8 L2236.3,831.5 L2255.2,842.5 L2274.4,852.9 L2294.0,862.6 L2313.9,871.8 L2334.1,880.2 L2354.6,888.0 L2375.3,895.1 L2396.2,901.5 L2417.3,907.3 L2438.6,912.3 L2460.0,916.7 L2481.6,920.3 L2503.3,923.2 L2525.1,925.4 L2546.9,926.9 L2568.8,927.7 L2590.7,927.8 L2612.5,927.1 L2634.4,925.7 L2656.2,923.7 L2677.9,920.8 L2699.5,917.3 L2720.9,913.1 L2742.2,908.2 L2763.4,902.6 L2784.4,896.3 L2805.1,889.3 L2825.6,881.6 L2845.8,873.2 L2865.8,864.2 L2885.4,854.6 L2904.7,844.3 L2923.7,833.4 L2942.3,821.8 L2960.5,809.7 L2978.3,797.0 L2995.6,783.7 L3012.6,769.8 L3029.0,755.4 L3045.0,740.4 L3060.5,724.9 L3075.5,709.0 L3089.9,692.5 L3103.8,675.6 L3117.1,658.2 L3129.8,640.5 L3142.0,622.3 L3153.5,603.7 L3164.5,584.7 L3174.8,565.4 L3184.4,545.8 L3193.5,525.8 L3201.8,505.6 L3209.5,485.1 L3216.5,464.4 L3222.9,443.4 L3228.5,422.3 L3233.4,401.0 L3237.7,379.5 L3241.2,357.9 L3244.0,336.2 L3246.1,314.4 L3247.5,292.6 L3248.2,270.7 L3248.1,248.8 L3247.4,227.0 L3245.9,205.1 L3243.8,183.3 L3241.0,161.6 L3237.5,140.0 L3233.3,118.5 L3228.5,97.1 L3223.0,75.9 L3216.9,54.9 L3210.1,34.1 L3203.0,13.4 L3195.2,-7.1 L3186.8,-27.3 L3177.8,-47.3 L3168.1,-66.9 L3158.0,-86.2 L3147.3,-105.1 L3136.1,-123.6 L3124.4,-141.7 L3112.1,-159.4 L3098.9,-177.1 L3084.6,-195.0 L3078.9,-201.9 M2979.1,-298.1 L2963.3,-315.3 L2947.6,-331.1 L2931.6,-345.9 L2915.3,-359.9 L2898.4,-373.2 L2880.9,-386.0 L2862.9,-398.2 L2844.4,-409.8 L2825.5,-420.8 L2806.1,-431.0 L2786.4,-440.5 L2766.4,-449.2 L2746.1,-457.4 L2725.6,-464.9 L2704.8,-471.6 L2683.8,-477.6 L2662.6,-482.8 L2641.2,-487.2 L2619.6,-490.8 L2597.9,-493.5 L2576.2,-495.5 L2554.4,-496.6 L2532.5,-497.0 L2510.7,-496.5 L2488.9,-495.2 L2467.1,-493.1 L2445.5,-490.1 L2423.9,-486.4 L2402.6,-481.8 L2381.4,-476.5 L2360.4,-470.4 L2339.7,-463.5 L2319.2,-455.8 L2299.1,-447.4 L2279.2,-438.2 L2259.8,-428.3 L2240.7,-417.6 L2222.0,-406.3 L2203.8,-394.3 L2186.0,-381.6 L2168.7,-368.2 L2151.9,-354.2 L2135.7,-339.6 L2120.0,-324.4 L2104.9,-308.6 L2090.4,-292.3 L2076.5,-275.4 L2063.3,-258.0 L2050.7,-240.1 L2038.8,-221.8 L2027.6,-203.1 L2017.1,-183.9 L2007.3,-164.4 L1998.2,-144.5 L1989.9,-124.3 L1982.4,-103.8 L1975.6,-83.0 L1969.6,-62.0 L1964.3,-40.7 L1959.8,-19.3 L1955.9,2.2 L1952.7,23.9 L1950.0,45.6 L1947.8,67.4 L1946.2,89.3 L1945.1,111.2 L1944.7,133.1 L1944.9,154.9 L1945.8,176.8 L1947.6,198.5 L1950.2,220.2 L1953.7,241.7 L1958.1,263.1 L1963.4,284.2 L1969.6,305.1 L1976.7,325.7 L1984.7,346.0 L1993.5,366.0 L2003.2,385.5 L2013.6,404.6 L2024.9,423.3 L2037.0,441.4 L2049.9,459.1 L2063.5,476.1 L2077.8,492.6 L2092.8,508.4 L2108.4,523.6 L2124.6,538.2 L2141.4,552.2 L2158.6,565.6 L2176.2,578.6 L2194.0,591.3 L2211.9,603.9 L2229.8,616.4 L2247.7,629.0 L2265.5,641.6 L2283.4,654.2 L2301.4,666.6 L2319.6,678.6 L2338.2,690.1 L2357.1,700.9 L2376.5,711.0 L2396.2,720.2 L2416.4,728.5 L2436.8,735.9 L2457.6,742.3 L2478.7,747.8 L2500.0,752.4 L2521.5,755.9 L2543.1,758.5 L2564.8,760.1 L2586.6,760.7 L2608.4,760.3 L2630.1,759.0 L2651.8,756.6 L2673.3,753.3 L2694.6,748.9 L2715.7,743.6 L2736.6,737.4 L2757.2,730.2 L2777.4,722.1 L2797.2,713.1 L2816.6,703.1 L2835.5,692.3 L2853.9,680.7 L2871.7,668.2 L2889.0,655.0 L2905.6,640.9 L2921.6,626.1 L2936.9,610.6 L2951.5,594.5 L2965.3,577.6 L2978.4,560.2 L2990.6,542.2 L3002.0,523.6 L3012.6,504.6 L3022.3,485.1 L3031.0,465.2 L3038.9,444.8 L3045.8,424.2 L3051.8,403.3 L3056.9,382.1 L3061.1,360.7 L3064.4,339.1 L3066.9,317.4 L3068.7,295.6 L3069.8,273.7 L3070.3,251.9 L3070.2,230.0 L3069.4,208.1 L3068.0,186.3 L3065.7,164.6 L3062.6,143.1 L3058.9,121.6 L3054.2,100.4 L3048.4,79.4 L3041.5,58.7 L3033.6,38.5 L3024.7,18.7 L3014.9,-0.6 L3004.1,-19.2 L2992.4,-37.3 L2979.6,-54.7 L2965.7,-71.7 L2950.1,-88.6 M2864.2,-177.4 L2848.5,-194.8 L2832.7,-210.5 L2816.4,-224.8 L2799.6,-238.2 L2782.1,-250.7 L2763.8,-262.3 L2745.0,-273.1 L2725.6,-282.9 L2705.7,-291.7 L2685.4,-299.6 L2664.7,-306.4 L2643.7,-312.1 L2622.6,-316.9 L2601.2,-320.9 L2579.7,-323.7 L2558.0,-325.5 L2536.3,-326.1 L2514.6,-325.6 L2493.0,-324.0 L2471.4,-321.3 L2450.0,-317.5 L2428.9,-312.6 L2408.0,-306.7 L2387.4,-299.6 L2367.3,-291.6 L2347.5,-282.5 L2328.3,-272.4 L2309.6,-261.3 L2291.5,-249.3 L2274.1,-236.4 L2257.3,-222.6 L2241.3,-207.9 L2226.0,-192.5 L2211.6,-176.3 L2198.0,-159.4 L2185.2,-141.8 L2173.4,-123.5 L2162.6,-104.7 L2152.7,-85.4 L2143.8,-65.6 L2136.0,-45.3 L2129.2,-24.7 L2123.5,-3.7 L2118.9,17.5 L2115.5,38.9 L2113.2,60.5 L2112.0,82.1 L2112.1,103.8 L2113.3,125.4 L2115.7,147.0 L2119.2,168.4 L2123.8,189.6 L2129.5,210.6 L2136.2,231.3 L2144.0,251.6 L2152.7,271.6 L2162.3,291.0 L2172.9,310.1 L2184.3,328.5 L2196.7,346.5 L2209.8,363.8 L2223.7,380.6 L2238.3,396.9 L2253.4,412.6 L2269.0,427.9 L2284.8,443.0 L2300.9,457.8 L2317.2,472.3 L2333.7,486.6 L2350.5,500.6 L2367.6,514.0 L2385.2,526.7 L2403.3,538.5 L2422.1,549.2 L2441.4,558.8 L2461.3,567.1 L2481.7,574.1 L2502.4,579.7 L2523.5,583.9 L2544.9,586.7 L2566.4,588.1 L2587.9,588.1 L2609.4,586.6 L2630.7,583.7 L2651.8,579.3 L2672.5,573.6 L2692.8,566.5 L2712.6,558.1 L2731.8,548.4 L2750.4,537.4 L2768.1,525.2 L2785.0,511.8 L2800.9,497.4 L2815.9,481.9 L2829.8,465.5 L2842.5,448.2 L2854.1,430.0 L2864.5,411.1 L2873.6,391.6 L2881.4,371.5 L2887.8,351.0 L2893.0,330.0 L2896.9,308.8 L2899.6,287.3 L2901.2,265.7 L2902.0,244.0 L2901.4,222.3 L2900.6,200.6 L2898.7,179.0 L2895.5,157.6 L2890.9,136.5 L2884.6,116.0 L2876.7,96.1 L2867.1,77.0 L2855.6,58.9 L2842.2,41.6 L2826.4,25.3 L2817.6,17.4 M2705.7,-50.9 L2693.5,-70.8 L2679.8,-88.3 L2664.7,-103.6 L2648.2,-117.1 L2630.3,-128.8 L2611.4,-138.6 L2591.6,-146.4 L2571.2,-152.3 L2550.3,-156.0 L2529.2,-157.6 L2508.1,-156.9 L2487.3,-154.2 L2466.9,-149.7 L2446.9,-143.6 L2427.7,-135.4 L2409.4,-125.4 L2392.3,-113.4 L2376.5,-99.8 L2362.1,-84.6 L2349.4,-68.1 L2338.5,-50.3 L2329.5,-31.5 L2322.4,-11.8 L2317.5,8.5 L2314.6,29.1 L2313.9,50.0 L2315.3,70.8 L2318.9,91.4 L2324.6,111.5 L2332.3,130.9 L2341.9,149.4 L2353.5,166.8 L2366.7,182.9 L2381.6,197.6 L2397.8,210.6 L2415.4,221.9 L2433.9,231.3 L2453.3,238.7 L2473.3,243.8 L2493.6,246.6 L2513.9,247.0 L2533.9,244.8 L2553.7,240.8 L2573.2,234.9 L2591.3,225.4 L2608.5,213.6 L2625.1,200.2 L2641.1,185.9 L2656.7,171.0 L2672.2,155.8 L2687.5,140.7 L2702.7,125.4 L2718.1,110.0 L2734.0,94.1 L2748.5,79.6 M3590.6,-429.8 L5460.8,-429.8 L6227.5,-429.8 X4427.5,-429.8`},
 {w:4,n:'Test 7',t:`@ M-92.0,0.0 V550.7,-2.7,194.3 L683.6,-216.2 M992.7,-389.1 V1365.0,-36.5,113.3 V1864.2,-36.5,144.1 L2072.2,-213.5 V2260.7,-11.0,64.4 V2776.9,-11.0,4.3 L2843.7,-48.5 V3022.0,152.3,43.6 V3393.8,152.3,51.0 L3455.5,127.1 M3853.8,111.4 V4179.0,110.7,52.7 V4388.7,144.4,52.1 L6444.9,145.4 L6547.2,145.4 O2102.3,-403.5,134.9,0.59 O2859.5,-241.0,134.9,0.59 X4747.2,145.4`},
 {w:4,n:'Test 8',t:`@ M-107.9,0.0 V434.1,0.0,124.0 V865.7,523.9,173.0 V1377.7,523.9,244.0 L1520.9,275.8 M2057.5,-175.3 V2451.0,-175.3,44.3 V2885.7,338.8,121.4 V3393.9,338.8,221.8 L3545.3,130.2 M4062.1,-332.2 V4571.9,-332.2,37.3 V5021.7,184.2,119.4 V5510.0,184.2,242.0 L5649.9,-61.7 M6107.4,-426.4 L7335.5,-426.4 L8231.9,-426.4 X6431.9,-426.4`}
];
// Star times start from a near-perfect computer run on the Classic bike: three stars within about 1.4 times that, two within 1.7.
const PAR=[10.4, 8.2, 9.5, 10.0, 9.0, 10.8, 9.4, 10.0, 11.7, 12.9, 11.2, 13.5, 12.3, 9.4, 16.1, 19.8, 10.6, 10.4, 16.4, 17.4, 12.5, 21.3, 14.9, 23.8, 12.0, 18.3, 11.2, 16.0, 17.4, 18.1, 35.8, 38.8, 12.9, 15.9, 17.8, 17.5, 20.8, 29.0, 13.0, 17.3];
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
 // a solid ring, open at the bottom
 const ring=(cx,cy,R,t0)=>{const id=loops.length,T=RING.thick;loops.push({x:cx,y:cy,R,open:t0,kx:x,ky:y});
   const P=(q,t)=>[cx+q*Math.sin(t),cy+q*Math.cos(t)],n=90,pts=[];for(let i=0;i<=n;i++)pts.push(P(R,t0+(2*Math.PI-2*t0)*i/n));
   const cap=(t,s)=>{const[ex,ey]=P(R+T/2,t),b=[Math.sin(t),Math.cos(t)],c=[Math.cos(t)*s,-Math.sin(t)*s];for(let i=1;i<6;i++){const q=i/6*Math.PI;pts.push([ex-s2*b[0]*Math.cos(q)*T/2+c[0]*Math.sin(q)*T/2,ey-s2*b[1]*Math.cos(q)*T/2+c[1]*Math.sin(q)*T/2])}};
   let s2=1;cap(2*Math.PI-t0,1);for(let i=n;i>=0;i--)pts.push(P(R+T,t0+(2*Math.PI-2*t0)*i/n));s2=-1;cap(t0,-1);pts.push(pts[0]);for(let i=1;i<pts.length;i++)add(...pts[i-1],...pts[i],{loop:id});};
 // Tracks that start with @ are drawn with exact points instead of the pen: M start a road, L straight to, V corner rounded by a radius,
 // C arc through a point to an end point, O ring x,y,radius,opening, A curved wall x,y,radius,from,to (no road of its own), X flag. The road under the starting bike is at 0,0.
 const draw=txt=>{const C=txt.slice(1).trim().split(/\s+/).map(q=>[q[0],...q.slice(1).split(',').map(Number)]),near=e=>[e[1],e[2]];
  const arc=(ox,oy,r,t0,dt)=>{const n=Math.max(2,Math.ceil(Math.abs(dt)*r/9));for(let i=1;i<=n;i++)to(ox+r*Math.cos(t0+dt*i/n),oy+r*Math.sin(t0+dt*i/n));if(Math.abs(dt)>=1.04){const p=Math.PI/2-t0;arcs.push({x:ox,y:oy,R:r,a0:Math.min(p,p-dt),a1:Math.max(p,p-dt)})}};
  const go=(X,Y)=>{const d=Math.hypot(X-x,Y-y),n=Math.max(1,Math.round(d/90)),a=x,b=y;if(d>.05)for(let i=1;i<=n;i++)to(a+(X-a)*i/n,b+(Y-b)*i/n)};
  C.forEach((e,i)=>{const k=e[0];if(k=='M'){x=e[1];y=e[2];open()}if(k=='L')go(e[1],e[2]);if(k=='X')fin=[e[1],e[2]];if(k=='O')ring(e[1],e[2],e[3],e[4]);if(k=='A')arcs.push({x:e[1],y:e[2],R:e[3],a0:e[4],a1:e[5]});
   if(k=='V'){const n=C[i+1],q=near(n),vx=e[1],vy=e[2],l1=Math.hypot(x-vx,y-vy),l2=Math.hypot(q[0]-vx,q[1]-vy),ax=(x-vx)/l1,ay=(y-vy)/l1,bx=(q[0]-vx)/l2,by=(q[1]-vy)/l2,th=Math.acos(Math.max(-1,Math.min(1,ax*bx+ay*by))),tn=Math.tan(th/2);
    if(!e[3]||th>3.13)return go(vx,vy);const t=Math.min(e[3]/tn,l1*.98,l2*(n[0]=='V'?.5:.98)),r=t*tn,mx=ax+bx,my=ay+by,ml=Math.hypot(mx,my),D=r/Math.sin(th/2),ox=vx+mx/ml*D,oy=vy+my/ml*D;go(vx+ax*t,vy+ay*t);
    const t0=Math.atan2(y-oy,x-ox),t1=Math.atan2(vy+by*t-oy,vx+bx*t-ox);arc(ox,oy,r,t0,Math.atan2(Math.sin(t1-t0),Math.cos(t1-t0)))}
   if(k=='C'){const[,mx,my,X,Y]=e,a=mx-x,b=my-y,c=X-x,d=Y-y,D=2*(a*d-b*c),ux=(d*(a*a+b*b)-b*(c*c+d*d))/D,uy=(a*(c*c+d*d)-c*(a*a+b*b))/D,ox=x+ux,oy=y+uy,r=Math.hypot(ux,uy),w=q=>((q%(2*Math.PI))+2*Math.PI)%(2*Math.PI),t0=Math.atan2(y-oy,x-ox),d1=w(Math.atan2(my-oy,mx-ox)-t0),d2=w(Math.atan2(Y-oy,X-ox)-t0);arc(ox,oy,r,t0,d1<=d2?d2:d2-2*Math.PI)}})};
 const pen=txt[0]!='@',T=pen?txt.trim().split(/\s+/):[];if(pen){open();turn(165,50)}else draw(txt);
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
   up(a[1]||R*.7,1);ring(x+R*RING.off,y-R*RING.high,R,RING.open);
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
const wall=r=>{for(const l of r.L.arcs){const dx=r.x-l.x,dy=r.y-l.y,d=Math.hypot(dx,dy);if(d<l.R&&d>l.R-75){const p=Math.atan2(dx,dy);for(const q of[p,p+2*Math.PI,p-2*Math.PI])if(q>l.a0-.05&&q<l.a1+.05)return l}}return null};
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
 if(r.dead&&c.extra&&!r.used){const p=r.spot||r.mark||[0,-WR-HC+REST,0];r.used=true;r.saved=1;r.dead=null;r.x=p[0];r.y=p[1]-3;r.a=p[2];r.w=r.av=0;r.aim=r.a;r.vx=350;r.vy=0;r.safe=.9;r.head=null;r.spot=null;r.plant=true;r.over=false;r.spin=r.air=0}}
function step1(r,inp){if(r.dead||r.done)return;if(r.safe>0)r.safe-=H;
 // the brake builds up over about a twelfth of a second
 r.br=inp.brake?Math.min(inp.brake,(r.br||0)+H*12):0;const c=r.c,L=r.L;r.t+=H;r.hits.length=0;
 L.loops.forEach((l,i)=>{const dx=r.x-l.x,d=Math.hypot(dx,r.y-l.y);if(r.y<l.y&&d<l.R)r.ph[i]=dx<0?1:0;else if(d>l.R*2.2)r.ph[i]=0});
 const vb=Math.hypot(r.vx,r.vy),vy0=r.vy;r.vy+=G*c.grav*H;
 // rider's weight moves over about a tenth of a second
 r.lean+=(Math.max(-1,Math.min(1,inp.lean||0))-r.lean)*(1-Math.exp(-H*16));
 let on=0,scrape=false;const vx0=r.vx;const ring=ringOf(r)||wall(r),v0=vb,K=G/2/REST;let work=0,pull=0;
 // On the back wheel alone the ground carries the bike but never turns it: only the tilt does. Otherwise every curve, edge or touchdown
 // would catch the wheel and throw the bike about in a wheelie.
 const solo=inp.tilt&&!r.wh[1].on;
 for(let i=0;i<2;i++){const tw=solo&&!i?0:1,W=r.wh[i],[rx,ry]=place(r,i?c.hw:-c.hw,HC),cs=touch(r,r.x+rx,r.y+ry,WR),was=W.on;W.on=0;
  let D=0;
  for(const q of cs){const vx=r.vx-r.w*ry,vy=r.vy+r.w*rx,vn=vx*q.nx+vy*q.ny,gN=c.grav;
   if(vn<-300)r.hits.push(-vn);
   // the bike is rigid, so a hard landing springs back a little: about a tenth of the speed it hit with
   if(!was&&!ring&&vn<-HOP.from){bump(r,rx,ry,q,Math.min(HOP.max/-vn,HOP.e*Math.min(1,(-vn-HOP.from)/220)),0,tw);W.on=1;continue}
   let N=Math.max(0,K*q.d*gN-30*vn); // fully damped: a landing is solid and never bounces
   if(q.d>GIVE){bump(r,rx,ry,q,0,0,tw);r.x+=q.nx*(q.d-GIVE)*.5;r.y+=q.ny*(q.d-GIVE)*.5}
   N=Math.min(N,9000);push(r,rx,ry,q.nx*N*H,q.ny*N*H,tw);
   const tx=-q.ny,ty=q.nx,vt=vx*tx+vy*ty,cap=(r.br||c.reverse&&inp.gas&&vt<0?5:1.5)*c.grip*Math.max(N,0),cx=rx-q.nx*WR,cy=ry-q.ny*WR;let F=-.03*vt; // tyres roll freely, so touching down costs no speed
   const share=c.awd&&r.down==2?.5:1,drive=v=>Math.min(PUSH*c.force,c.power*(BASE+POWER/Math.max(60,v)))*Math.max(0,1-(Math.max(0,v)/top)**8)*share,top=TOP*c.power**.27,halt=Math.min(BRAKE*1.5*c.brake,Math.abs(vt)/H*.5);
   if(inp.gas){if(!i||c.awd)F+=drive(vt)*inp.gas;if(c.reverse&&vt<-20)F+=halt*inp.gas}
   if(r.br){if(c.reverse){if(vt>20)F-=halt*r.br;if(!i||c.awd)F-=drive(-vt)*r.br}else F-=Math.sign(vt)*Math.min(BRAKE*c.brake*r.br,Math.abs(vt)/H*.5)}
   F=Math.max(-cap,Math.min(cap,F));work+=F;const lev=c.reverse&&(r.br||inp.gas&&vt<0)?0:.32*tw; // changing direction must not tip a reverse bike off its driven wheel
   push(r,cx,cy,tx*F*H,ty*F*H,lev);pull+=(cx*ty-cy*tx)*F/c.inertia*lev;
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
 // Contact with the track can turn the bike or slow it, never speed it up. Only the engine, reverse and gravity add speed. Without this, a
 // back wheel swung into the ground, or a bike set turning by a loop, would hand its spin over as a burst of speed.
 {const v=Math.hypot(r.vx,r.vy);if((on||scrape)&&v>260){const top=Math.sqrt(Math.max(0,v0*v0+2*G*c.grav*(vy0+r.vy)*.5*H+2*Math.abs(work)*v*H));if(v>top){r.vx*=top/v;r.vy*=top/v}}}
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
