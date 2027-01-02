import {GOLF_DIFFICULTIES} from "./mini-golf-physics.js";
import {selectGolfBearings} from "./mini-golf-aim.js";
import {createVariedGolfCourses} from "./mini-golf-varied.js";
const rect=(x,y,w,h,extra={})=>({x,y,w,h,...extra}),point=(x,y)=>({x,y});
const course=(id,name,theme,start,hole,par,extra={})=>({id,name,theme,start:point(...start),hole:point(...hole),par,walls:[],water:[],bumpers:[],ramps:[],tunnels:[],spinners:[],slingshots:[],...extra});
// Separate, explicitly selectable prototype. Sample a smooth S-centerline
// and its rounded ends once; the same points define physics and visible rails.
const doglegControl=[[150,440],[400,495],[575,100],[850,160]],doglegRadius=95;
function curvedBoundary(control,radius){
 const count=18,cap=8,points=[],rounded=(x,y)=>point(Math.round(x*100)/100,Math.round(y*100)/100);
 for(let i=0;i<=count;i++){
  const t=i/count,u=1-t,[a,b,c,d]=control;
  const x=u*u*u*a[0]+3*u*u*t*b[0]+3*u*t*t*c[0]+t*t*t*d[0],y=u*u*u*a[1]+3*u*u*t*b[1]+3*u*t*t*c[1]+t*t*t*d[1];
  const vx=3*u*u*(b[0]-a[0])+6*u*t*(c[0]-b[0])+3*t*t*(d[0]-c[0]),vy=3*u*u*(b[1]-a[1])+6*u*t*(c[1]-b[1])+3*t*t*(d[1]-c[1]),n=Math.hypot(vx,vy);
  points.push({x,y,tx:vx/n,ty:vy/n,nx:-vy/n,ny:vx/n});
 }
 const side=(p,sign)=>rounded(p.x+sign*radius*p.nx,p.y+sign*radius*p.ny);
 const end=(p,sign)=>Array.from({length:cap-1},(_,i)=>{const a=(i+1)*Math.PI/cap;return rounded(p.x+sign*radius*(p.nx*Math.cos(a)+p.tx*Math.sin(a)),p.y+sign*radius*(p.ny*Math.cos(a)+p.ty*Math.sin(a)));});
 return Object.freeze([...points.map(p=>side(p,1)),...end(points.at(-1),1),...points.slice().reverse().map(p=>side(p,-1)),...end(points[0],-1)].map(Object.freeze));
}
const curvedCourse=(id,name,theme,control,radius,extra={})=>Object.freeze(course(id,name,theme,control[0],control.at(-1),4,{boundary:curvedBoundary(control,radius),...extra}));
export const GOLF_DOGLEG_PROTOTYPE=curvedCourse("emerald-dogleg","Emerald Peaks - Bergkurve","alpine",doglegControl,doglegRadius);
export const GOLF_SCENIC_COURSES=Object.freeze([
 GOLF_DOGLEG_PROTOTYPE,
 curvedCourse("scenic-tropical-lagoon","Tropical Bay - Lagunenbogen","tropical",[[135,160],[390,95],[605,475],[865,410]],98,{water:[rect(475,285,45,65)]}),
 curvedCourse("scenic-canyon-turn","Canyon Trails - Felskurve","canyon",[[125,450],[360,520],[550,80],[875,155]],92,{walls:[rect(440,320,40,70)]}),
 curvedCourse("scenic-clockwork-ramp","Clockwork Gardens - Gartenbogen","clockwork",[[150,155],[390,100],[600,505],[850,440]],100,{ramps:[rect(460,260,90,60,{ax:30,ay:25})]}),
 curvedCourse("scenic-neon-pinball","Neon Finale - Kurvenflipper","neon",[[150,440],[385,430],[610,150],[850,180]],115,{bumpers:[{x:400,y:345,r:22,boost:28},{x:620,y:260,r:25,boost:25}],spinners:[{x:740,y:200,r:20,angle:.28}],slingshots:[rect(500,320,25,60,{vx:42,vy:0})]})
]);
const normal=[
 course("emerald-straight","Emerald Peaks · Auftakt","alpine",[120,300],[790,300],3),
 course("emerald-corner","Emerald Peaks · Felsbogen","alpine",[130,115],[820,470],4,{walls:[rect(445,40,44,260)]}),
 course("bay-bridge","Tropical Bay · Inselbrücke","tropical",[115,300],[860,300],3,{water:[rect(380,28,150,206),rect(380,366,150,206)]}),
 course("canyon-bend","Canyon Trails · Felsentor","canyon",[130,420],[845,180],4,{walls:[rect(355,30,42,255),rect(625,325,42,245)]}),
 course("emerald-lake","Emerald Peaks · Bergsee","alpine",[120,120],[790,450],4,{water:[rect(355,240,200,170)],walls:[rect(620,40,40,220)]}),
 course("bay-cove","Tropical Bay · Lagune","tropical",[850,100],[150,500],4,{water:[rect(415,240,170,170)]}),
 course("canyon-wall","Canyon Trails · Rückprall","canyon",[115,500],[860,120],4,{walls:[rect(400,270,45,300),rect(650,28,45,145)]}),
 course("clockwork-gate","Clockwork Gardens · Gartenbogen","clockwork",[120,300],[830,300],4,{walls:[rect(365,28,42,200),rect(365,375,42,195),rect(630,28,42,200),rect(630,375,42,195)]}),
 course("emerald-pass","Emerald Peaks · Höhenpass","alpine",[150,500],[840,140],4,{walls:[rect(420,165,90,110)],ramps:[rect(580,250,100,75,{ax:30,ay:-20})]}),
 course("bay-pier","Tropical Bay · Steg","tropical",[115,130],[855,445],4,{water:[rect(460,28,155,190),rect(460,375,155,195)]}),
 course("canyon-serpent","Canyon Trails · Serpentine","canyon",[110,285],[880,285],4,{walls:[rect(340,28,35,180),rect(530,380,35,190),rect(740,28,35,180)]}),
 course("clockwork-tunnel","Clockwork Gardens · Röhrentor","clockwork",[130,460],[850,160],4,{tunnels:[{x:390,y:300,r:25,exit:point(660,235)}],walls:[rect(520,28,42,170)]}),
 course("emerald-falls","Emerald Peaks · Wasserfall","alpine",[120,480],[840,120],4,{water:[rect(398,28,100,210),rect(565,395,110,175)]}),
 course("bay-lighthouse","Tropical Bay · Leuchtturm","tropical",[115,290],[875,290],4,{walls:[rect(440,230,60,120)],water:[rect(355,28,100,100),rect(540,480,130,90)]}),
 course("canyon-mesa","Canyon Trails · Tafelberg","canyon",[840,480],[130,120],4,{walls:[rect(605,360,120,115),rect(300,75,120,100)]}),
 course("clockwork-ramp","Clockwork Gardens · Schwungrampe","clockwork",[135,390],[870,140],4,{ramps:[rect(400,220,170,150,{ax:40,ay:-25})],walls:[rect(680,365,38,205)]}),
 course("emerald-summit","Emerald Peaks · Gipfelrunde","alpine",[140,95],[860,505],4,{walls:[rect(325,150,45,240),rect(660,100,45,200)]}),
 course("bay-island","Tropical Bay · Eiland","tropical",[120,300],[850,300],4,{water:[rect(370,230,120,140),rect(560,28,105,155)]}),
 course("canyon-circuit","Canyon Trails · Roter Ring","canyon",[125,490],[855,100],4,{walls:[rect(365,220,100,120),rect(600,150,42,180)],ramps:[rect(715,325,100,120,{ax:15,ay:-25})]})
];
const finals=[
 course("neon-bumper","Neon Finale · Bumper","neon",[115,300],[875,300],4,{bumpers:[{x:365,y:220,r:28,boost:28},{x:535,y:375,r:32,boost:25},{x:675,y:225,r:27,boost:32}],slingshots:[rect(450,90,28,95,{vx:42,vy:0})],spinners:[{x:610,y:300,r:23,angle:.28}]}),
 course("neon-orbit","Neon Finale · Orbit","neon",[115,460],[880,140],4,{bumpers:[{x:370,y:320,r:30,boost:26},{x:575,y:250,r:29,boost:30},{x:720,y:390,r:27,boost:22}],ramps:[rect(435,130,100,90,{ax:25,ay:-15})],spinners:[{x:620,y:340,r:25,angle:-.27}]}),
 course("neon-sling","Neon Finale · Sling","neon",[110,140],[880,460],4,{bumpers:[{x:340,y:230,r:29,boost:25},{x:530,y:350,r:30,boost:25},{x:700,y:240,r:28,boost:30}],slingshots:[rect(425,405,28,100,{vx:30,vy:-15})],spinners:[{x:610,y:450,r:25,angle:.22}],tunnels:[{x:255,y:450,r:20,exit:point(480,380)}]})
];
export const GOLF_NORMAL_COURSES=Object.freeze(normal),GOLF_FINAL_COURSES=Object.freeze(finals);
// New courses have distinct, authored geometry. The legacy Classic/Scenic
// catalogues remain stable; these are available exclusively in varied rounds.
export const GOLF_EXTRA_NORMAL_COURSES=Object.freeze([
 course("emerald-switchback","Emerald Peaks – Serpentinenpass","alpine",[130,490],[860,130],4,
  {walls:[rect(315,285,70,250),rect(630,65,58,250)],ramps:[rect(440,230,130,95,{ax:28,ay:-12})]}),
 course("bay-twin-pools","Tropical Bay – Zwillingslagunen","tropical",[115,300],[865,300],4,
  {water:[rect(300,78,155,190),rect(570,332,150,190)],walls:[rect(485,250,42,100)]}),
 course("canyon-crossing","Canyon Trails – Felskreuzung","canyon",[130,125],[860,485],4,
  {walls:[rect(300,215,155,40),rect(510,145,55,200),rect(650,350,165,42)]}),
 course("clockwork-shortcut","Clockwork Gardens – Abkürzung","clockwork",[135,390],[860,140],4,
  {tunnels:[{x:350,y:390,r:27,exit:point(700,300)}],ramps:[rect(430,110,125,90,{ax:28,ay:12})],walls:[rect(530,325,42,190)]})
]);
export const GOLF_EXTRA_FINAL_COURSES=Object.freeze([
 course("neon-carousel","Neon Finale – Karussell","neon",[115,115],[880,480],4,
  {bumpers:[{x:350,y:230,r:26,boost:32},{x:575,y:330,r:29,boost:26},{x:730,y:215,r:23,boost:28}],spinners:[{x:490,y:430,r:23,angle:-.27}],slingshots:[rect(420,85,32,120,{vx:26,vy:16})],ramps:[rect(620,395,95,85,{ax:22,ay:14})]})
]);

export const GOLF_ROUND_LENGTHS=Object.freeze([5,10,15,20]);
export function golfCourseVariant(original,difficulty){
 const level=GOLF_DIFFICULTIES[difficulty];if(!level)throw new RangeError("Invalid golf difficulty");
 // Same authored layout; obstacle footprints and cup capture differ visibly by difficulty.
 const mediumOrHard=difficulty==="medium"?1:1.1;
 // New authored challenges use a visibly wider difficulty spread without
 // touching the legacy certified geometries.
 const authoredChallenge=[...GOLF_EXTRA_NORMAL_COURSES,...GOLF_EXTRA_FINAL_COURSES].some(c=>c.id===original.id);
 let scale;
 if(authoredChallenge){
  const hardScale=original.id==="bay-twin-pools"?1.22:1.28;
  scale=({easy:.72,medium:1,hard:hardScale})[difficulty];
 }else{
  scale=difficulty==="easy"?.86:mediumOrHard;
 }
 const wall=b=>({...b,x:b.x+b.w*(1-scale)/2,y:b.y+b.h*(1-scale)/2,w:b.w*scale,h:b.h*scale});
 return {...original,difficulty,hole:{...original.hole,r:level.cup},walls:original.walls.map(wall),water:original.water.map(wall),bumpers:original.bumpers.map(b=>({...b,r:b.r*scale}))};
}
export function createGolfCourses(length=5,difficulty="easy",seed=0,{firstLayout="standard",compatibility=false}={}){
 if(!GOLF_ROUND_LENGTHS.includes(length)||!Number.isInteger(seed)||!["standard","dogleg","scenic","varied"].includes(firstLayout))throw new RangeError("Invalid golf round");
 if(typeof compatibility!=="boolean")throw new RangeError("Invalid golf bed model");
 if(firstLayout==="varied"){
  try{return selectGolfBearings(createVariedGolfCourses(length,difficulty,seed,compatibility,{normal:[...normal,...GOLF_EXTRA_NORMAL_COURSES],finals:[...finals,...GOLF_EXTRA_FINAL_COURSES],scenic:GOLF_SCENIC_COURSES,variant:golfCourseVariant}),difficulty,compatibility,seed);}
  catch(error){
   // A future incomplete catalogue must not strand a match. Only expected
   // qualification/exhaustion failures trigger the known safe standard round.
   if(!(error instanceof RangeError)||!/^(Insufficient varied golf courses|No solver-qualified camera view|Invalid camera route|Invalid camera round)$/.test(error.message))throw error;
   return createGolfCourses(length,difficulty,seed,{firstLayout:"standard",compatibility}).map(c=>({...c,variationFallback:true}));
  }
 }
 const final=finals[((seed%finals.length)+finals.length)%finals.length];
 const chosen=firstLayout==="scenic"?[...GOLF_SCENIC_COURSES.slice(0,-1),...normal.slice(4,length-1),GOLF_SCENIC_COURSES.at(-1)]:[...(firstLayout==="dogleg"?[GOLF_DOGLEG_PROTOTYPE,...normal.slice(1,length-1)]:normal.slice(0,length-1)),final];
 return selectGolfBearings(chosen.map(c=>golfCourseVariant(c,difficulty)),difficulty,compatibility,seed);
}
