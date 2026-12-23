// ===== SIMULATION: no drawing in here. Units: 1 px. y points down. =====
// Every bike is one rigid body with two wheels fixed solidly to it: no suspension. All motion comes from forces.
const G=695, H=1/420, WR=15, HC=13; // gravity, time step, wheel radius, centre of mass above the axles
const GIVE=2.5, REST=.6; // the tyre's own tiny give, too small to see: it lets the solver measure how hard each wheel presses
// Measured from the reference clip, with the 64 px wheelbase as the ruler: gravity 684, and an engine of constant power that
// takes a standard bike to about 500 in half a second and 1040 in a second and a half.
const TOP=1650, POWER=430000, PUSH=1550; // top speed, engine power and strongest push of a standard bike. Every other bike is worked out from these

// ---- Abilities: independent and stackable. A bike is a look plus a list of these. ----
const NORMAL={power:1,force:1,brake:1,mass:1,hw:32,inertia:900,spin:1,damp:1,grip:3.2,grav:1,helmet:false,tough:false,ghost:false,reverse:false,awd:false,extra:false};
const ABILITY={
 ACRO:{name:'Acro handling',txt:'Spins almost twice as fast',f:c=>{c.spin*=1.8;c.damp*=.95}},
 GHOST:{name:'Ghost phasing',txt:'Rider passes through the track, so it can ride upside down; also rides through violet ground',f:c=>{c.ghost=true}},
 HOG:{name:'Hog geometry',txt:'Long wheelbase: steady, slow to turn over',f:c=>{c.hw=47;c.inertia*=1.55}},
 INDESTRUCTIBLE:{name:'Indestructible',txt:'Crashes never break bike or rider',f:c=>{c.tough=true}},
 SUPER_HELMET:{name:'Super helmet',txt:'Head hits do not end the run',f:c=>{c.helmet=true}},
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
// f len | s len,dy slope | h n,len,height hills | u len,depth half-pipe | j len,height ramp | c radius,angle curved ramp
// g len,dy gap | d dy vertical drop | l radius loop | i len floating island | x spike pit | v len,height spectral hill
const WORLDS=['Copper Canyon','Pine Summit','Harbor Night','Iron Foundry'];
const LEVELS=[
 {w:0,n:'Red Ridges',t:`# f700 r460,90 f260 r420,120 r420,120 f420 h3,250,46 f360 ! f260 [230 f200 r380,80 f220 r380,80 f260 h3,240,44 f200 ] f420 r520,170 f420 u420,130 f360 ! f240 [235 r360,80 r360,80 f240 k110,18 f260 ] s420,-150 f260 r460,150 f260 s400,180 f360 r520,180 f900`},
 {w:0,n:'Broken Mesa',t:`# f720 j220,56 g300,30 f420 ! f240 [230 k90,20 f200 k90,22 f200 j160,44 g240,20 f260 k90,22 f220 ] f380 r420,140 f460 ! f260 d190 f240 [235 f200 j150,40 g230,30 f200 j150,40 g230,30 f220 k70,22 k70,22 f200 ] f560 g250,60 f260 g250,60 f420 r440,150 f420 ! f240 [230 f180 j160,46 g250,0 f200 k100,24 f200 j160,46 g250,40 f240 ] f380 r440,150 f880`},
 {w:0,n:'Needle Pass',t:`# f700 ! f220 [240 f160 j140,44 g230,20 f190 j70,24 g220,10 f190 j70,24 g220,10 f190 j70,24 g230,20 f260 ] f480 r420,150 t150 f560 ! f240 [235 f200 j130,42 d42 t130 f260 h3,220,40 f160 j130,42 d42 t130 f260 ] f460 f200 ! f240 e230,540,60,280 f960 r440,150 r440,150 f420 ! f240 [240 g230,40 f200 g230,40 f200 j80,28 g220,10 f190 j80,28 g220,10 f260 ] d200 f420 r440,160 t190 f880`},
 {w:0,n:'Boulder Field',t:`# f700 b46,22 f420 ! f200 [230 b60,28 f220 b60,28 f220 b46,22 b46,22 f260 r360,70 f220 b64,30 f200 ] f420 j200,70 g340,20 f420 ! f260 [235 b56,30 f200 b56,30 f200 b70,36 f240 j150,42 g230,10 f200 b60,28 f260 ] d160 f380 r480,170 b80,44 f420 ! f240 [230 b56,30 f140 b56,30 f140 b56,30 f240 k100,24 f160 b64,32 f240 ] f420 ! f240 e230,540,60,260 f940 j220,80 g340,-20 f300 b70,33 f880`},
 {w:0,n:'Low Bridge',t:`# f620 r420,130 f420 ! f300 [104 f420 ] f260 [270 r340,70 f220 j150,42 g230,20 f260 ] f420 ! f260 k80,22 f220 [102 f520 ] f360 r440,160 f480 ! f240 [260 f180 j130,42 d42 t120 f260 h3,220,40 f200 ] [104 f300 ] f420 ! f200 e230,520,60,250 f900 r440,150 f420 ! f260 [104 f260 ] [270 j150,44 g240,10 f200 k90,24 f180 k90,24 f240 ] f880`},
 {w:0,n:'Vulture Gulch',t:`# f700 j220,70 g320,40 f280 b56,26 f260 g260,40 f420 ! f240 [280 r360,80 f200 j130,42 d42 t130 f240 k80,24 f160 k80,24 f240 ] d210 f900 l200 f460 ! f240 [330 j190,64 a130,178,34 g280,50 f340 j190,64 a130,178,34 g280,50 f300 ] f420 e230,540,60,260 f900 ! f220 [280 j80,28 g220,10 f190 j80,28 g220,10 f190 g230,60 f220 b60,28 f220 ] f420 r460,180 t200 f880`},

 {w:1,n:'Creek Crossing',t:`# f680 s500,-190 u520,170 f320 s360,150 f300 ! f220 [240 h3,240,46 f160 j120,40 g230,20 i210 g220,20 i230 g230,40 f260 u420,90 f220 ] f420 u600,220 f360 ! f260 d200 f260 [235 b60,28 f200 h4,220,42 f200 j140,42 g230,10 f220 b56,26 f220 ] f380 u420,150 u420,150 f420 ! f240 [240 g230,40 i220 g230,40 f240 k90,24 f200 h2,240,46 f220 ] s400,-170 f460 ! f220 e230,560,60,320 f960 u620,240 f880`},
 {w:1,n:'Log Ladder',t:`# f660 k90,22 f260 ! f200 [250 k90,24 f150 k90,26 f150 k90,28 f260 b46,22 f140 k90,26 f220 ] f380 s360,-150 f260 k110,28 g230,50 f300 ! f220 [270 k110,28 g220,40 f220 k110,28 g220,40 f220 b50,24 f150 b58,28 f150 b66,32 f260 ] u520,200 f420 ! f240 [260 k90,26 f130 k90,26 f130 k90,26 f220 j130,40 g220,10 f200 k90,28 f220 ] d200 f420 r420,150 f420 ! f200 [250 b50,26 f120 k90,26 f120 b50,26 f120 k90,26 f240 ] f880`},
 {w:1,n:'Hollow Hill',t:`# f600 s420,-220 f460 ! f220 e240,620,70,330 f940 [270 u420,90 f200 k90,24 f200 ] [104 f520 ] f360 s360,-160 f420 ! f220 [280 j150,42 g230,20 f220 b60,28 f220 ] e230,560,60,260 f900 [104 f360 ] f360 u460,160 f420 ! f240 [270 h3,220,42 f180 j130,40 g230,20 i220 g230,30 f260 ] e230,560,60,320 f940 r420,150 f880`},
 {w:1,n:'Ravine Run',t:`# f620 u700,300 f420 ! f220 [240 u420,100 f150 j90,26 g230,30 f200 u420,100 f150 g230,40 f240 b56,26 f220 ] f420 d260 f460 c230,64 f420 ! f240 [250 g240,50 f220 h3,240,46 f150 j120,38 g230,10 i220 g230,20 i220 g240,50 f260 ] f420 ! f220 e230,560,60,300 f960 u700,320 f420 ! f240 [235 b60,28 f180 u420,90 f160 b60,28 f180 j130,40 g230,20 f260 ] d240 f460 c240,64 f400 r420,150 f880`},
 {w:1,n:'Timber Wall',t:`# f820 c260,66 f460 ! f240 [270 b56,26 f200 k90,26 f200 b56,26 f240 ] d340 f620 c300,70 f420 ! f220 [280 g230,50 f220 k90,28 f200 g230,50 f240 ] d300 f360 ! f240 [104 f420 ] f520 c280,68 f460 ! f200 e230,540,60,420 f960 [270 u420,90 f180 k90,28 f220 ] f420 c260,66 f300 ! f220 [280 j130,40 g230,20 f190 j80,26 g230,40 f240 ] f880`},
 {w:1,n:'Widowmaker',t:`# f620 u620,260 f360 ! f220 [290 j120,40 g230,20 i210 j70,22 g220,10 i200 j70,22 g220,10 i200 g230,40 f220 b60,30 f220 j130,42 d42 t130 f260 ] d320 f320 ! f200 [250 k90,28 f130 k90,28 f130 b60,30 f240 ] f420 c260,68 f420 e230,560,70,360 f1200 l210 f460 ! f220 [330 j190,64 a130,178,36 g280,40 f280 h3,220,44 f160 j190,64 a130,178,36 g280,40 f260 ] f420 u560,220 f420 ! f200 [104 f300 ] [270 b64,32 f160 k90,28 f160 b64,32 f240 ] f880`},

 {w:2,n:'Crate Stacks',t:`# f680 k120,24 f420 ! f200 [250 k120,28 f160 k120,30 f220 j130,40 g220,10 i240 g220,20 i240 g220,30 f260 ] [104 f420 ] f420 j200,70 g300,20 f420 ! f240 [270 k120,28 k120,30 f200 g230,40 i230 g230,40 i230 g230,40 f240 k120,30 f220 ] f380 x f420 ! f240 [102 f360 ] [260 k100,26 f140 k100,28 f140 k100,30 f240 j130,42 g230,20 f240 ] f420 r420,150 f880`},
 {w:2,n:'Night Cranes',t:`# f700 j200,70 g280,20 i240 g230,20 i240 g240,60 f460 ! a430,92,44,0,84,2.4 f900 [104 f360 ] f300 ! a430,92,44,0,84,2 f860 [280 j130,40 g230,20 i220 b40,20 g230,20 i220 g230,40 f260 ] f360 e230,560,60,280 f960 ! a430,92,44,0,84,2.2 f820 x f420 ! f240 [330 j190,64 a130,178,34 g280,30 f280 k110,28 f220 ] a430,92,44,0,84,1.9 f900 r420,150 f880`},
 {w:2,n:'Container Maze',t:`# f620 k110,28 f420 ! f200 e230,620,60,250 f720 [104 f300 ] f420 ! f200 e230,620,60,250 f1000 [260 k110,28 f160 k110,30 f220 ] f300 c230,64 f420 ! f200 e230,620,60,300 f1000 [270 j130,40 g230,20 i220 g230,30 i220 g230,40 f240 k110,30 f220 ] [102 f420 ] f360 c240,66 f420 ! f200 e230,560,60,320 f1000 x f360 [260 k110,30 f130 k110,30 f240 ] f880`},
 {w:2,n:'Neon Drop',t:`# f720 l200 f640 ! f280 [310 g230,90 i230 g220,90 i230 g220,90 i230 g230,90 f260 ] f420 l220 f460 ! f220 [330 j190,64 a130,178,36 g280,30 f300 j130,42 d42 t140 f260 ] d300 f420 [250 k110,30 f180 k110,30 f220 ] [102 f420 ] f420 c240,66 f420 ! f240 [290 g230,60 i210 g230,60 i210 g230,60 f260 b60,30 f220 ] f380 x f420 e230,560,60,330 f1150 l200 f880`},
 {w:2,n:'Slack Water',t:`# f620 u560,210 f360 ! f220 [290 j100,34 g230,10 i200 j70,22 g220,10 i190 j70,22 g220,10 i190 j70,22 g220,10 i190 g230,50 f260 ] f420 ! f220 [260 b60,30 f140 b60,30 g230,40 i230 b46,22 g220,30 f260 ] f360 x f360 ! a430,92,44,0,84,2.3 f860 e230,560,60,320 f1000 c240,66 f420 ! f220 [290 g230,50 i210 g220,30 i200 g220,30 i200 g230,50 f240 k100,28 f220 ] u520,190 f420 ! a430,92,44,0,84,2 f1000 r420,150 f880`},
 {w:2,n:'Last Ferry',t:`# f680 j200,70 g300,20 f420 ! f220 [290 j100,34 g230,10 i190 j70,22 g220,10 i180 j70,22 g220,10 i180 j70,22 g230,30 f240 b60,30 f160 j130,42 d42 t140 f260 ] f380 e230,620,60,300 f1200 l210 f520 ! a430,92,44,0,84,1.8 f820 a430,92,44,0,84,2.2 f860 [102 f360 ] f340 c250,68 f420 ! f220 [290 k100,28 g230,70 i220 g220,70 i210 g220,70 i210 g230,70 f260 b64,32 f240 ] f360 x f360 [104 f480 ] f420 e230,560,60,300 f960 r420,150 f880`},

 {w:3,n:'Hot Metal',t:`# f700 k110,28 f420 ! f200 [250 k110,30 f140 k110,32 f240 ] f420 l200 f520 ! a430,92,44,0,84,2.2 f880 [290 j130,40 g230,20 i220 g230,30 i220 g230,40 f260 k110,28 f220 ] [102 f420 ] f360 c240,66 f460 ! f240 d320 f460 x f420 ! f220 [330 j190,64 a130,178,34 g280,30 f280 j130,42 d42 t150 f280 ] f420 l220 f460 r440,160 t180 f880`},
 {w:3,n:'The Chute',t:`# f700 ! f260 e230,700,60,620 f1100 c280,68 f420 ! f220 [280 g230,50 f220 b60,30 f200 k100,28 f240 ] f360 e230,640,60,560 f1060 [250 k100,30 f180 k100,30 f240 ] f460 c270,68 f460 ! a430,92,44,0,84,2.2 f880 e230,600,60,460 f1200 l220 f520 c270,68 f420 ! f220 [290 j120,40 g230,10 i200 g230,40 f240 ] f360 e230,600,60,420 f1000 r420,150 f880`},
 {w:3,n:'Grinder Row',t:`# f700 j200,70 a140,190,44 g320,20 f460 ! a430,92,44,0,84,2.1 f720 a430,92,44,0,84,1.8 f720 a430,92,44,0,84,2.4 f900 ! f260 [330 j190,64 a130,178,36 g280,30 f260 j190,64 a130,178,36 g280,30 f280 j130,42 d42 t140 f260 ] f420 [102 f520 ] f460 ! a430,100,44,60,74,2.2 f860 c250,68 f420 ! f220 [290 g230,60 i220 g220,50 i210 g220,50 i210 g230,50 f240 k110,30 f220 ] f380 a430,92,44,0,84,1.7 f900 r440,160 t180 f880`},
 {w:3,n:'Double Shift',t:`# f700 l210 f460 ! f200 [250 k110,30 f150 k110,30 f240 ] f440 l230 f520 ! f200 e230,640,60,420 f1060 c270,68 f420 ! f220 [280 b60,30 g230,40 f240 b60,30 f160 j130,42 d42 t140 f260 ] d360 f900 l210 f480 ! a430,92,44,0,84,1.9 f880 [290 j110,36 g230,10 i210 j70,22 g220,10 i200 g230,60 f260 ] [102 f520 ] f360 e230,600,60,420 f1250 l220 f520 r440,160 f880`},
 {w:3,n:'Meltdown',t:`# f680 j200,70 g300,20 f420 ! f220 [330 j120,40 g230,10 i200 j70,22 g220,10 i190 j190,64 a130,178,34 g280,40 f280 ] f560 ! f200 e230,640,60,460 f1060 [250 k100,30 f140 k100,32 f240 ] f420 c280,68 f420 ! f220 [280 b66,32 f160 j130,42 d42 t150 f280 k100,28 f220 ] f380 l220 f520 ! a430,100,44,60,74,2.1 f800 a430,100,44,60,74,1.9 f860 [300 g230,80 i220 g220,80 i210 g220,80 i210 g230,80 f260 ] f380 x f400 c260,68 f460 e230,600,60,420 f1000 [102 f420 ] f380 r440,170 t190 f880`},
 {w:3,n:'Iron Crown',t:`# f700 b60,28 f420 ! f200 [280 b66,32 f150 b66,32 g230,30 i220 b46,22 g230,30 f260 ] f420 l220 f500 ! f200 e230,680,60,560 f1100 [102 f420 ] f360 c280,68 f420 ! f220 [290 j100,34 g230,10 i190 j70,22 g220,10 i180 j70,22 g220,10 i180 g230,50 f240 ] f420 ! a430,92,44,0,84,1.8 f720 a430,92,44,0,84,2.1 f880 [250 k110,32 f130 k110,32 f130 k110,32 f240 ] f440 c260,68 f440 ! f200 e230,620,60,520 f1250 l210 f520 ! f220 [340 j190,64 a130,178,38 g290,40 f280 j190,64 a130,178,38 g290,40 f280 j130,42 d42 t160 f300 ] f420 r440,170 t190 f880`},
 // ---- sprints: the short, fast tracks from the first versions
 {w:0,sprint:1,n:'Dust Off',t:'f460 h3,320,34 f240 j150,40 g120,40 f360 s300,-80 f240 s300,120 f240 h2,360,48 f420'},
 {w:0,sprint:1,n:'Lizard Leap',t:'f420 j150,48 g170,50 f360 h3,260,34 j160,54 g200,64 f380 s280,-90 f180 d60 f380 j150,50 g180,60 f440'},
 {w:0,sprint:1,n:'First Loop',t:'f760 l92 f460 h3,280,38 f220 j160,52 g180,60 f560 l96 f460'},
 {w:0,sprint:1,n:'Mirage',t:'f420 v620,120 f360 j170,86 g300,60 f620 u420,90 f300 v560,140 f280 h3,260,36 f440',flip:1},
 {w:1,sprint:1,n:'Switchback',t:'f420 s300,-130 f220 d70 f360 s280,-100 f200 h4,230,34 s380,200 j170,60 g230,80 f460 h3,280,44 f420'},
 {w:1,sprint:1,n:'Log Hop',t:'f420 j130,42 g130,20 i240 g130,30 i240 g130,40 f360 h3,260,40 j170,86 g300,40 f620 j150,50 g170,30 i300 g140,70 f460',flip:1},
 {w:1,sprint:1,n:'Cold Pipe',t:'f420 u460,120 f260 u460,130 f300 s320,120 f220 l94 f420 v600,150 f260 j160,54 g210,80 f460'},
 {w:2,sprint:1,n:'Pier Pressure',t:'f420 x f380 j150,48 g180,50 f360 x f400 i260 g120,40 i240 g120,40 f420 h3,250,38 f340 x f420 j150,52 g190,60 f440'},
 {w:2,sprint:1,n:'Double Neon',t:'f760 l94 f520 l100 f420 v640,150 f300 j170,86 g300,80 f620 x f420 s340,130 f420',flip:1},
 {w:2,sprint:1,n:'Undertow',t:'f420 s360,150 u460,130 f240 c150,42 g170,40 f480 v700,170 f320 d80 f360 h4,240,38 f440'},
 {w:3,sprint:1,n:'Smelter',t:'f420 j170,86 g300,80 f620 x f400 s360,160 f120 l100 f420 j160,56 g220,70 i320 g150,60 f460 v620,160 f420',flip:1},
 {w:3,sprint:1,n:'Overdrive',t:'f760 l100 f460 j170,86 g300,80 f620 x f400 u480,130 f240 v640,160 f360 l104 f420 c150,42 g190,60 f460 h4,250,42 f460',flip:1}
];
// a near-perfect computer run on the Classic bike, plus a quarter (sprints: plus 5%); star times are measured from it
const PAR=[18.9, 16.9, 18.6, 20.1, 23.5, 21.1, 19.8, 20.4, 22.1, 23.2, 25.8, 24.1, 21.2, 21.4, 27.8, 24.0, 24.5, 29.2, 22.6, 33.9, 21.8, 36.1, 35.4, 39.4,
 10.4, 11.6, 8.1, 14.2, 12.9, 12.5, 11.8, 14.9, 11.1, 11.8, 14.2, 18.0];
const stars=(i,t,flips)=>t<=PAR[i]*1.06&&(!LEVELS[i].flip||flips)?3:t<=PAR[i]*1.3?2:1;
const SIZE=2.2; // the track language is written small; jumps grow with the square of speed, so everything is built this much larger
// Tracks that start with # are written at full size and can also use:
// r len,height sharp ridge | k len,height block to climb | b radius,height boulder | t len bed of spikes | n len,height,thickness tunnel
// o dx,height,len,thickness overhead slab | a dx,height,radius,sideways,updown,seconds saw blade (still or moving) | y dx,height,len hanging spikes
// [ height ... ] rock roof over everything in between: jump too fast in here and the rider hits it
// e hole,deck,rise,drop dead-end deck: brake and fall through the hole, the road goes on underneath | ! warning sign
function build(txt){const raw=txt[0]=='#';if(raw)txt=txt.slice(1).trim();const solids=[],saws=[],signs=[];
 let x=-400,y=0,cur=[[x,y]];const seg=[],lines=[],loops=[],spikes=[],veils=[];let thin=false,roof=null;
 const add=(x1,y1,x2,y2,k=0,o={})=>{const dx=x2-x1,dy=y2-y1,q=Math.hypot(dx,dy);if(q>.01)seg.push({x1,y1,x2,y2,nx:dy/q,ny:-dx/q,q,k,...o})};
 const to=(X,Y)=>{add(x,y,X,Y);x=X;y=Y;cur.push([x,y])};
 const cut=(X,Y,w=420)=>{add(x,y,x,y+w);lines.push({p:cur,thin});x=X;y=Y;cur=[[x,y]];thin=false};
 add(-400,-900,-400,0,0);seg[0].nx=1;seg[0].ny=0;to(0,0);
 const solid=(p,kind)=>{solids.push({p,kind,x0:Math.min(...p.map(q=>q[0])),x1:Math.max(...p.map(q=>q[0]))});p.forEach((q,i)=>add(...q,...p[(i+1)%p.length]))};
 const box=(x0,y0,w,h,kind)=>solid([[x0,y0],[x0+w,y0],[x0+w,y0+h],[x0,y0+h]],kind);
 const T=txt.split(/\s+/);
 T.forEach((tok,ti)=>{const k=tok[0],a=tok.slice(1).split(',').map(Number),X=x,Y=y;
  if(!raw){const z=SIZE;if('fishuj'.includes(k)&&k!='h')a[0]*=k=='f'?z*.85:z;if('sujd'.includes(k)&&a.length)a[a.length-1]*=z;if(k=='h'){a[1]*=z;a[2]*=z}if(k=='c')a[0]*=z;if(k=='g'||k=='v'){a[0]*=z;a[1]*=z}if(k=='l')a[0]*=1.6}
  if(k=='f'||k=='i'){if(k=='i')thin=true;to(x+a[0],y)}
  if(k=='s')for(let i=1;i<=70;i++){const u=i/70;to(X+a[0]*u,Y+a[1]*u*u*(3-2*u))}
  if(k=='h')for(let i=1;i<=a[0]*40;i++){const u=i/40;to(X+a[1]*u,Y-a[2]*(1-Math.cos(u*2*Math.PI))/2)}
  if(k=='u')for(let i=1;i<=90;i++){const u=i/90;to(X+a[0]*u,Y+a[1]*(1-Math.cos(u*2*Math.PI))/2)}
  if(k=='j')for(let i=1;i<=24;i++){const u=i/24;to(X+a[0]*u,Y-a[1]*u*u)}
  if(k=='c')for(let i=1;i<=24;i++){const u=a[1]*Math.PI/180*i/24;to(X+a[0]*Math.sin(u),Y-a[0]*(1-Math.cos(u)))}
  if(k=='g'){const w=thin?24:420,n=(T[ti+1]||'')[0]=='i'?24:420;cut(x+a[0],y+a[1],w);add(x,y+n,x,y)}
  if(k=='d')to(x,y+a[0]);
  if(k=='['){roof=[x,y-a[0]]}
  if(k==']'&&roof){box(roof[0],roof[1]-1500,x-roof[0],1500,'roof');roof=null}
  if(k=='!'){let i=cur.length-1;const X=Math.max(cur[0][0]+20,x-430);while(i>0&&cur[i-1][0]>X)i--;const A=cur[Math.max(0,i-1)],B=cur[i],u=B[0]>A[0]?(X-A[0])/(B[0]-A[0]):0;signs.push([X,A[1]+(B[1]-A[1])*Math.max(0,Math.min(1,u))])}
  if(k=='r'){to(x+a[0]*.5,y-a[1]);to(x+a[0]*.5,Y)}
  if(k=='k'){const w=a[0],q=Math.min(10,a[1]*.4);solid([[x+q,y-a[1]],[x+w-q,y-a[1]],[x+w,y-a[1]+q],[x+w,y+8],[x,y+8],[x,y-a[1]+q]],'block');to(x+w,y)}
  if(k=='b'){const r=a[0],h=a[1],n=Math.max(18,Math.round(r/3)),w=Math.sqrt(r*r-(r-h)**2),cx=x+w,cy=y+r-h,p=[];for(let i=0;i<n;i++){const u=i/n*2*Math.PI;p.push([cx+Math.sin(u)*r,cy-Math.cos(u)*r])}solid(p,'ball');Object.assign(solids.at(-1),{cx,cy,r});to(x+2*w,y)}
  if(k=='t'){spikes.push({x,y,w:a[0]});to(x+a[0],y)}
  if(k=='n'){box(x,y-a[1]-(a[2]||46),a[0],a[2]||46,'slab');to(x+a[0],y)}
  if(k=='o')box(x+a[0],y-a[1]-(a[3]||46),a[2],a[3]||46,'slab');
  if(k=='y')spikes.push({x:x+a[0],y:y-a[1],w:a[2],down:1});
  if(k=='a')saws.push({x:x+a[0],y:y-a[1],r:a[2],ax:a[3]||0,ay:a[4]||0,T:a[5]||2});
  if(k=='e'){const[hole,deck,rise,drop]=a;solid([[x+hole,y],[x+hole+deck,y-rise],[x+hole+deck,y-rise-1500],[x+hole+deck+60,y-rise-1500],[x+hole+deck+60,y+34],[x+hole,y+34]],'slab');add(x,y,x,y+drop);y+=drop;cur.push([x,y])}
  if(k=='x'){for(let i=1;i<=12;i++)to(X+130*i/12,Y-30*(i/12)**2);to(x,Y+44);spikes.push({x:x+12,y,w:154});to(x+178,y);to(x,Y);to(x+60,Y)}
  if(k=='l'){const R=a[0],cx=x+R*.2,cy=y-R,id=loops.length;loops.push({x:cx,y:cy,R});
   for(let i=0;i<96;i++){const p=i/96*2*Math.PI,q=(i+1)/96*2*Math.PI,f=t=>[cx+R*Math.sin(t),cy+R*Math.cos(t)];add(...f(p),...f(q),0,{loop:id,half:(i+.5)/96<.25?1:(i+.5)/96>.75?2:3})}
   to(x+R*1.4,y)}
  if(k=='v'){const p=[[X,Y]];for(let i=1;i<=60;i++){const u=i/60,Q=[X+a[0]*u,Y-a[1]*Math.pow((1-Math.cos(u*2*Math.PI))/2,.8)],o=p[p.length-1];add(...o,...Q,1);p.push(Q)}veils.push(p);to(X+a[0],Y)}
 });
 // only corners that stick out can be hit as points; inside corners belong to the two surfaces that meet there
 const starts=new Map();for(const s of seg)starts.set(s.k+':'+s.x1.toFixed(2)+','+s.y1.toFixed(2),s);
 for(const s of seg){const n=starts.get(s.k+':'+s.x2.toFixed(2)+','+s.y2.toFixed(2));const out=n?(n.x2-n.x1)*s.nx+(n.y2-n.y1)*s.ny<-1e-3*n.q:s.loop==null;s.p2=out;if(n&&!out)n.p1=false}
 const finish=x-420;to(x+1500,y);lines.push({p:cur,thin:false});add(x,y,x,y-900);
 const grid=new Map();for(const s of seg)for(let c=Math.floor((Math.min(s.x1,s.x2)-30)/120);c<=Math.floor((Math.max(s.x1,s.x2)+30)/120);c++){if(!grid.has(c))grid.set(c,[]);grid.get(c).push(s)}
 return{raw,solids,saws,signs,seg,grid,lines,loops,spikes,veils,finish,finishY:y,maxY:Math.max(...seg.map(s=>Math.max(s.y1,s.y2)).filter((v,i)=>seg[i].ny<-.3)),minY:Math.min(...lines.flatMap(l=>l.p.map(p=>p[1])))};
}
function newRide(L,b){const c=config(b);
 return{L,b,c,x:0,y:-WR-HC+REST,vx:0,vy:0,a:0,w:0,t:0,ph:L.loops.map(()=>0),wh:[{s:0,on:0,nx:0,ny:-1},{s:0,on:0,nx:0,ny:-1}],plant:true,aim:0,av:0,spin:0,flips:0,air:0,lean:0,dead:null,done:false,hits:[]}}
// contacts of a circle with the track: up to two, deepest first
function touch(r,x,y,rad){const S=r.L.grid.get(Math.floor(x/120));if(!S)return[];let a=null,b=null;const C=[];
 for(const s of S){if(s.k==1&&r.c.ghost)continue;
  if(s.loop!=null&&s.half!=3&&(r.ph[s.loop]?1:2)==s.half)continue;
  const dx=s.x2-s.x1,dy=s.y2-s.y1,ex=x-s.x1,ey=y-s.y1,u=(ex*dx+ey*dy)/(s.q*s.q),sd=ex*s.nx+ey*s.ny;
  if(sd>rad||sd<(s.loop!=null?-7:-16))continue;let d,nx,ny;
  if(u>=0&&u<=1){d=rad-sd;nx=s.nx;ny=s.ny}
  else{if(sd<0||(u<0?s.p1===false:!s.p2))continue;const px=u<0?s.x1:s.x2,py=u<0?s.y1:s.y2,qx=x-px,qy=y-py,q=Math.hypot(qx,qy);if(q>=rad||q<1e-6)continue;d=rad-q;nx=qx/q;ny=qy/q}
  C.push({d,nx,ny})}
 for(const c of C)if(!a||c.d>a.d)a=c;
 if(a)for(const c of C)if(c.nx*a.nx+c.ny*a.ny<.92&&(!b||c.d>b.d))b=c;
 return b?[a,b]:a?[a]:[]}
const place=(r,lx,ly)=>{const c=Math.cos(r.a),s=Math.sin(r.a);return[lx*c-ly*s,lx*s+ly*c]};
// push: change velocity by an impulse j along (nx,ny), applied at offset (rx,ry) from the centre of mass
function push(r,rx,ry,jx,jy,tw=1){r.vx+=jx;r.vy+=jy;r.w+=(rx*jy-ry*jx)/r.c.inertia*tw}
function bump(r,rx,ry,c,e,mu){const vx=r.vx-r.w*ry,vy=r.vy+r.w*rx,vn=vx*c.nx+vy*c.ny;if(vn>=0)return 0;
 const rn=rx*c.ny-ry*c.nx,j=-(1+e)*vn/(1+rn*rn/r.c.inertia);push(r,rx,ry,c.nx*j,c.ny*j);
 const tx=-c.ny,ty=c.nx,vt=vx*tx+vy*ty,rt=rx*ty-ry*tx,f=Math.max(-mu*j,Math.min(mu*j,-vt/(1+rt*rt/r.c.inertia)));push(r,rx,ry,tx*f,ty*f);return-vn}
// The loop the bike is in, or about to ride into (within LOOP.near seconds of its foot), and the angle of the track there.
const LOOP={near:.45,safe:.36,free:.62,lift:.24,pull:14,max:9,grip:700}; // seconds; tilt up to which the loop holds the bike; tilt at which it is fully on its own; highest wheelie while held (rad); how firmly it settles; fastest settling (rad/s); extra turning strength in a loop (rad/s2)
// below the loop's middle, before its foot or after leaving it, the bike is still on the level road that runs under the loop
const under=(r,l)=>{const i=r.L.loops.indexOf(l),dx=r.x-l.x;return r.y>l.y&&(r.ph[i]?dx>0:dx<0)};
function loopNear(r){for(const l of r.L.loops){const dx=r.x-l.x,dy=r.y-l.y,d=Math.hypot(dx,dy);if(d<l.R)return under(r,l)?{l,in:1,slope:0}:d>l.R-75?{l,in:1,slope:Math.atan2(-dx,dy)}:null;
 const way=-dx*Math.sign(r.vx);if(way>-10&&way<60+Math.abs(r.vx)*LOOP.near&&Math.abs(r.y-(l.y+l.R))<90)return{l,slope:0}}return null}
const sawAt=(w,t)=>{const u=t/w.T*2*Math.PI;return[w.x+Math.sin(u)*w.ax,w.y-Math.sin(u)*w.ay]};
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
const TURN={top:3.62,gain:55,ease:17,ride:24,dead:.017,full:.26,level:.48,ground:.82,weight:.8}; // fastest turn (rad/s); strongest push (rad/s2); how quickly the turn follows the tilt (per second); how tightly the bike keeps to it; tilt ignored as hand shake; tilt for full speed; how gently the nose falls in the air with the phone level; share of that speed on one wheel; pull of the bike's weight on one wheel (rad/s)
function follow(r,inp,on,scrape,pull){const c=r.c,sp=Math.sqrt(c.spin*900/c.inertia),ch=inp.chase||1,top=TURN.top*sp,A=TURN.gain*sp*ch,k0=TURN.ride,m=Math.abs(inp.ang),full=inp.full||TURN.full;
 const loop=r.L.loops.find(l=>Math.hypot(r.x-l.x,r.y-l.y)<l.R&&!under(r,l)),back=r.wh[0].on,front=r.wh[1].on;
 // r.over: riding upside down on both wheels, with the body below the surface (ghost bikes)
 if(on==2){let nx=0,ny=0;for(const q of r.wh){nx+=q.nx;ny+=q.ny}r.over=-ny*Math.cos(r.a)+nx*Math.sin(r.a)<0;r.slope=r.a}
 else if(on){const q=r.wh[back?0:1];r.slope=Math.atan2(q.nx,-q.ny)+(r.over?Math.PI:0)+(loop?(back?-1:1)*(r.over?-1:1)*Math.asin(Math.min(1,c.hw/(loop.R-WR))):0)}
 const dead=on&&loop?.2:TURN.dead; // small unsteady tilts do not cost a loop
 let want=Math.sign(inp.ang)*top*Math.max(0,Math.min(1,(m-dead)/(full-TURN.dead))),weight=0;if(!on)want+=TURN.level*Math.max(0,1-m/.045); // gone by about two and a half degrees of tilt
 // Riding into and around a loop, the bike settles onto the curve. An ordinary tilt raises the front wheel a little and no more; only a
 // hard, deliberate lean takes the bike out of the loop's hold.
 const near=!r.over&&loopNear(r),hold=near?Math.max(0,Math.min(1,(LOOP.free-m)/(LOOP.free-LOOP.safe))):0,E0=near?wrap(r.a-(on?r.slope:near.slope)):0,held=hold>0&&Math.abs(E0)<2;let settle=0;
 if(held)settle=Math.max(-LOOP.max,Math.min(LOOP.max,((inp.ang<0?-LOOP.lift*Math.max(0,Math.min(1,(m-.06)/(LOOP.safe-.06))):0)-E0)*LOOP.pull));
 if(held&&on)want=settle;
 if(held&&!on&&loop){const lx=r.x-loop.x,ly=r.y-loop.y;want+=(settle+(lx*r.vy-ly*r.vx)/(lx*lx+ly*ly)-want)*hold}
 if(on){const E=wrap(r.a-r.slope);
  if(on==2&&want>=0||Math.abs(E)<.03&&want>=0){r.aim=r.a;r.av=r.w;if(on==2)r.w*=1-H*.8;return} // both wheels down and not leaning back: the track decides
  // leaning forward never lifts the back wheel off the ground: it only counts after a landing on the front wheel
  if(on==2)r.plant=true;if(r.plant&&want>0&&E>-.03)want=0;
  // On one wheel the bike turns a little slower than in the air. With the phone level the wheel comes down gently, or the bike goes on
  // over once it is past standing on end.
  const arm=(c.hw*Math.cos(E)-(r.over?-HC:HC)*Math.sin(Math.abs(E)))/c.hw,side=Math.abs(E)>.02?Math.sign(E):Math.sign(want)||1;
  // The weight is only felt with the phone near level. Any real tilt turns the bike at one even speed through every angle, with no drag on the way over.
  const ask=Math.max(0,Math.min(1,(m-dead)/(full-TURN.dead))),own=Math.sign(inp.ang)*top*ask*TURN.ground-side*TURN.weight*sp*Math.cos(E)*Math.min(1,Math.abs(E)*8)*Math.max(0,1-ask/.25);
  want=held?settle*hold+own*(1-hold):own;
  const light=loop?0:Math.min(.9,r.w*r.w*(c.hw*Math.sin(Math.abs(E))+(r.over?-HC:HC)*Math.cos(E))/(G*c.grav)); // swinging up onto its wheel, the bike presses less on the ground
  weight=side*G*c.grav*(1-Math.max(0,light))*(loop?Math.max(0,Math.cos(r.slope)+(r.vx*r.vx+r.vy*r.vy)/(loop.R*G*c.grav)):1)*arm*c.hw/c.inertia*Math.min(1,Math.max(Math.abs(want)*.8,Math.abs(E)*20))-pull;
  if(on==2&&want>=0){r.aim=r.a;r.av=r.w;return}
  if(loop){const lx=r.x-loop.x,ly=r.y-loop.y;want+=(lx*r.vy-ly*r.vx)/(lx*lx+ly*ly)}} // on one wheel in a loop the bike still has to turn with the curve
 // a fast loop turns the bike several times quicker than the rider can, so while held it may be turned that hard
 const firm=held&&near.in?hold:0,A2=A+firm*LOOP.grip,cap=110+firm*LOOP.grip;
 r.av+=Math.max(-A2*H,Math.min(A2*H,(want-r.av)*(TURN.ease*ch+firm*60)*H));r.aim+=r.av*H;
 // a knock can push the bike away from r.aim; then r.aim starts again from the bike instead of yanking it back
 let off=wrap(r.aim-r.a);const lead=on&&!firm?.045:.25;if(Math.abs(off)>lead){r.aim=r.a+Math.sign(off)*lead;off=wrap(r.aim-r.a)}
 r.w+=(Math.max(-cap,Math.min(cap,off*k0*k0+(r.av-r.w)*2*k0))+weight)*H}
// inp: gas 0..1, brake 0..1, lean -1 (back) .. 1 (forward); or tilt with ang
// one crash per run is forgiven on bikes with an extra chance: the bike is set back on its wheels where it last rode safely
function step(r,inp){const c=r.c;step1(r,inp);
 if(r.wh[0].on&&r.wh[1].on&&!r.dead&&!r.over&&Math.abs(Math.atan2(Math.sin(r.a),Math.cos(r.a)))<.7&&!(r.t-(r.mark?r.mark[3]:-1)<.25)){r.spot=r.mark;r.mark=[r.x,r.y,r.a,r.t]}
 if(r.dead&&c.extra&&!r.used){const p=r.spot||r.mark||[0,-WR-HC+REST,0];r.used=true;r.saved=1;r.dead=null;r.x=p[0];r.y=p[1]-3;r.a=p[2];r.w=r.av=0;r.aim=r.a;r.vx=350;r.vy=0;r.safe=.9;r.head=null;r.pace=r.keep=r.spot=null;r.plant=true;r.over=false;r.spin=r.air=0}}
function step1(r,inp){if(r.dead||r.done)return;if(r.safe>0)r.safe-=H;
 // the brake builds up over about a third of a second
 r.br=inp.brake?Math.min(inp.brake,(r.br||0)+H*2.5):0;const c=r.c,L=r.L;r.t+=H;r.hits.length=0;
 L.loops.forEach((l,i)=>{const dx=r.x-l.x;if(r.y<l.y&&Math.hypot(dx,r.y-l.y)<l.R)r.ph[i]=dx<0?1:0;else if(dx<-l.R-90)r.ph[i]=0;else if(dx>l.R+90)r.ph[i]=1});
 r.vy+=G*c.grav*H;
 // rider's weight moves over about a tenth of a second
 r.lean+=(Math.max(-1,Math.min(1,inp.lean||0))-r.lean)*(1-Math.exp(-H*16));
 let on=0,scrape=false,wall=false;const vx0=r.vx,wx0=r.w;const ring=L.loops.find(l=>Math.hypot(r.x-l.x,r.y-l.y)<l.R),v0=Math.hypot(r.vx,r.vy),K=G/2/REST;let work=0,pull=0;
 for(let i=0;i<2;i++){const W=r.wh[i],[rx,ry]=place(r,i?c.hw:-c.hw,HC),cs=touch(r,r.x+rx,r.y+ry,WR),was=W.on;W.on=0;
  // a wheel that has just touched stays down instead of chattering; real take-offs are far quicker than this
  if(was&&!cs.length&&!ring&&(!i||!(inp.tilt?inp.ang<-.05:inp.lean<-.1))){const q=touch(r,r.x+rx,r.y+ry,WR+2.5)[0];if(q){const v=(r.vx-r.w*ry)*q.nx+(r.vy+r.w*rx)*q.ny;if(v>0&&v<90){const rn=rx*q.ny-ry*q.nx,j=-.9*v/(1+rn*rn/c.inertia);push(r,rx,ry,q.nx*j,q.ny*j)}}}let D=0;
  for(const q of cs){const vx=r.vx-r.w*ry,vy=r.vy+r.w*rx,vn=vx*q.nx+vy*q.ny,gN=c.grav;
   if(vn<-300)r.hits.push(-vn);if(q.nx*Math.sign(vx0)<-.8)wall=true;
   let N=Math.max(0,K*q.d*gN-30*vn); // fully damped: a landing is solid and never bounces
   if(q.d>GIVE){bump(r,rx,ry,q,0,0);r.x+=q.nx*(q.d-GIVE)*.5;r.y+=q.ny*(q.d-GIVE)*.5}
   N=Math.min(N,9000);push(r,rx,ry,q.nx*N*H,q.ny*N*H);
   const tx=-q.ny,ty=q.nx,vt=vx*tx+vy*ty,cap=1.5*c.grip*Math.max(N,0),cx=rx-q.nx*WR,cy=ry-q.ny*WR;let F=-.03*vt; // tyres roll freely, so touching down costs no speed
   if((!i||c.awd)&&inp.gas){const top=TOP*c.power**.27;F+=Math.min(PUSH*c.force,c.power*POWER/Math.max(60,vt))*Math.max(0,1-(Math.max(0,vt)/top)**8)*inp.gas*(c.awd&&r.down==2?.5:1)};
   if(r.br){if(c.reverse){if(!i||c.awd)F-=(c.awd&&r.down==2?.5:1)*Math.min(800,c.power*200000/Math.max(60,-vt))*r.br}else F-=Math.sign(vt)*Math.min(690*c.brake*r.br,Math.abs(vt)/H*.5)}
   F=Math.max(-cap,Math.min(cap,F));work+=F;push(r,cx,cy,tx*F*H,ty*F*H,.32);pull+=(cx*ty-cy*tx)*F/c.inertia*.32;
   if(q.d>D){D=q.d;W.nx=q.nx;W.ny=q.ny}W.on=1;W.s=vt/WR}
  on+=W.on;if(!W.on&&!i&&inp.gas)W.s+=(Math.max(W.s,55*Math.sqrt(c.power))-W.s)*H*6;W.r=(W.r||0)+W.s*H;
  const[wx,wy]=[r.x+rx,r.y+ry];for(const p of L.spikes)if(wx>p.x-8&&wx<p.x+p.w+8&&wy>p.y-(p.down?10:34)&&wy<p.y+(p.down?42:10)){if(c.tough||r.safe>0){r.vx*=1-1.5*H;if(!p.z){p.z=1;r.vy-=90}}else return void(r.dead='spikes')}}
 // saw blades and hanging spikes also catch the rider's head
 for(const w of L.saws)if(Math.abs(r.x-w.x)<w.r+Math.abs(w.ax)+90){const[X,Y]=sawAt(w,r.t);for(let i=0;i<3;i++){if(i==2&&c.ghost)break;const[px,py]=i<2?place(r,i?c.hw:-c.hw,HC):place(r,HEAD[0],HEAD[1]),dx=r.x+px-X,dy=r.y+py-Y,q=Math.hypot(dx,dy);if(q<w.r+(i<2?WR:HEAD[2])-3){if(c.tough||r.safe>0){if(!(w.hit>r.t-.4&&w.hit<=r.t)){w.hit=r.t;r.vx=r.vx*.5+dx/q*160;r.vy=r.vy*.5+dy/q*160}}else return void(r.dead='saw')}}}
 if(!c.ghost&&!(r.safe>0)&&!c.tough){const[px,py]=place(r,HEAD[0],HEAD[1]);for(const p of L.spikes)if(p.down&&r.x+px>p.x-2&&r.x+px<p.x+p.w+2&&r.y+py>p.y-8&&r.y+py<p.y+30)return void(r.dead='spikes')}
 // Only the wheels and the rider's head can touch anything. The frame and the rider's body pass straight through track and obstacles.
 // A ghost rider's head passes through as well, so a ghost bike can ride along upside down on its two wheels.
 if(!c.ghost&&!(r.safe>0)){const[hx,hy,rad]=HEAD,[rx,ry]=place(r,hx,hy);for(const q of touch(r,r.x+rx,r.y+ry,rad)){
   if(!c.tough&&!c.helmet)return void(finish(r)||(r.dead='head'));
   const v=bump(r,rx-q.nx*rad,ry-q.ny*rad,q,.18,.35);r.x+=q.nx*q.d*.35;r.y+=q.ny*q.d*.35;scrape=true;if(v>120)r.hits.push(v)}}
 // rotation: torque from the rider, more leverage while a wheel is on the ground
 // (sitting back must beat the weight on the front wheel; past the balance point the rider has to ease off)
 if(inp.tilt)follow(r,inp,on,scrape,pull);else{r.lift=null;
  const lift=G*c.grav*c.hw*(r.lean<0?1.06+.14*c.spin:on==2?.62:.9),tq=r.lean*(on?lift:scrape?26000:15000*c.spin);
  r.w+=tq/c.inertia*H;r.w*=1-H*(on==2?.8:4.6)*c.damp}
 // In a loop the bike also has to be turned head over heels. Left alone, that steals speed on the way in and hands it back in a
 // lump on the way out. Here speed in a loop changes only through the engine, the brakes and the climb, so it leaves as it entered.
 if(ring&&on&&!scrape){const v=Math.hypot(r.vx,r.vy);if(r.keep==null)r.keep=r.wasOn?v0:v;r.keep=Math.max(0,r.keep+(work+G*c.grav*r.vy/Math.max(v,1))*H);if(v>30){r.vx*=r.keep/v;r.vy*=r.keep/v}}else r.keep=null;
 // Landing never costs pace: the bike carries on along the track at least as fast as it was travelling forward in the air.
 // Hitting a wall, braking or landing on the frame still slows it.
 if(on&&!ring&&(r.pace||!r.wasOn&&r.air>.05)){let nx=0,ny=0;for(const q of r.wh)if(q.on){nx+=q.nx;ny+=q.ny}const m=Math.hypot(nx,ny)||1,tx=-ny/m,ty=nx/m,vt=r.vx*tx+r.vy*ty,p=r.pace||(r.pace={v:Math.min(v0,Math.max(Math.abs(vx0),Math.abs(vt))),s:Math.sign(vx0)||1,t:.3});
  if(wall||tx<.3)r.pace=null;else{p.v=Math.max(0,p.v+(work*p.s+G*c.grav*ty*p.s)*H);const add=p.v-vt*p.s;if(add>0){r.vx+=tx*add*p.s;r.vy+=ty*add*p.s}}}
 if(r.pace&&((r.pace.t-=H)<0||ring))r.pace=null;
 r.wasOn=r.down=on;
 const ad=1-H*.02;r.vx*=ad;r.vy*=ad;
 r.x+=r.vx*H;r.y+=r.vy*H;r.a+=r.w*H;
 // flips are counted from real rotation while airborne
 if(r.air>.12)r.plant=r.over=false;
 if(on||scrape){if(r.air>.15&&on)r.land=r.air;r.air=0;r.spin=0}else{r.air+=H;r.spin+=r.w*H;if(Math.abs(r.spin)>5.4){r.flips++;r.flipped=r.spin>0?'Frontflip':'Backflip';r.spin-=Math.sign(r.spin)*2*Math.PI}}
 if(r.y>L.maxY+700)r.dead='fall';
 finish(r);
}
if(typeof module!='undefined')module.exports={TOP,TURN,BIKES,LEVELS,ABILITY,build,newRide,step,config,H,G,WR,HC,touch,sawAt};
