import {GOLF_WIDTH,GOLF_HEIGHT,GOLF_BALL_RADIUS,golfBoundaryClearance,golfBoxClearance,solveGolfCourse} from "./mini-golf-physics.js";

// A bounded catalogue, not procedural obstacles: exact authored shapes may be
// mirrored, and selected central fixtures can move by one approved offset.
const SHIFTS=Object.freeze({
 "emerald-lake":["water",0,36,0],"bay-cove":["water",0,40,0],"canyon-mesa":["walls",0,32,0],"clockwork-ramp":["ramps",0,36,0],"neon-bumper":["bumpers",0,0,30],
 "scenic-tropical-lagoon":["water",0,20,0],"scenic-canyon-turn":["walls",0,18,0],"scenic-clockwork-ramp":["ramps",0,20,0],"scenic-neon-pinball":["bumpers",0,0,15]
});
const THEMES=["alpine","tropical","canyon","clockwork"],FIELDS=["walls","water","bumpers","ramps","tunnels","spinners","slingshots"],PAD=GOLF_BALL_RADIUS+2;
function seeded(seed){let n=seed>>>0;return ()=>{n=(n+0x6d2b79f5)>>>0;let t=n;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;};}
function shuffled(values,random){const a=[...values];for(let i=a.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
function flipPoint(p,mx,my){return {...p,x:mx?GOLF_WIDTH-p.x:p.x,y:my?GOLF_HEIGHT-p.y:p.y};}
export function mirrorGolfCourse(base,bits){
 const mx=Boolean(bits&1),my=Boolean(bits&2),point=p=>flipPoint(p,mx,my);
 function shape(o){
  const q=point(o);
  if(o.w!=null&&mx)q.x-=o.w;
  if(o.h!=null&&my)q.y-=o.h;
  for(const key of ["ax","vx"])if(o[key]!=null&&mx)q[key]=-o[key];
  for(const key of ["ay","vy"])if(o[key]!=null&&my)q[key]=-o[key];
  if(o.angle!=null&&mx!==my)q.angle=-o.angle;
  if(o.exit)q.exit=point(o.exit);
  return q;
 }
 return {...base,start:point(base.start),hole:point(base.hole),...(base.boundary?{boundary:base.boundary.map(point)}:{}),...(base.bounds?{bounds:shape(base.bounds)}:{}),...Object.fromEntries(FIELDS.map(k=>[k,(base[k]??[]).map(shape)]))};
}
const circle=o=>Number.isFinite(o.r),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
function clearPoint(p,o,r){return circle(o)?dist(p,o)>=o.r+r:golfBoxClearance(p,o,r);}
function disjoint(a,b){
 if(circle(a))return clearPoint(a,b,a.r+PAD);
 if(circle(b))return clearPoint(b,a,b.r+PAD);
 return a.x+a.w+PAD<=b.x||b.x+b.w+PAD<=a.x||a.y+a.h+PAD<=b.y||b.y+b.h+PAD<=a.y;
}
function inside(c,o){
 const bound=c.bounds??{x:28,y:28,w:944,h:544};
 if(circle(o))return c.boundary?golfBoundaryClearance(o,c.boundary,o.r):o.x-o.r>=bound.x&&o.y-o.r>=bound.y&&o.x+o.r<=bound.x+bound.w&&o.y+o.r<=bound.y+bound.h;
 const corners=[{x:o.x,y:o.y},{x:o.x+o.w,y:o.y},{x:o.x,y:o.y+o.h},{x:o.x+o.w,y:o.y+o.h}];
 return corners.every(p=>c.boundary?golfBoundaryClearance(p,c.boundary,0):p.x>=bound.x&&p.x<=bound.x+bound.w&&p.y>=bound.y&&p.y<=bound.y+bound.h);
}
export function golfVariationClear(c,field,index){
 const o=c[field]?.[index];if(!o||!inside(c,o)||!clearPoint(c.start,o,PAD)||!clearPoint(c.hole,o,(c.hole.r??23)+PAD))return false;
 for(const k of FIELDS)for(const [i,other] of (c[k]??[]).entries()){
  if(k===field&&i===index)continue;
  if(!disjoint(o,other)||other.exit&&!clearPoint(other.exit,o,other.r+PAD))return false;
 }
 return true;
}
export function shiftGolfCourse(base,direction){
 const spec=SHIFTS[base.id];if(!spec||![-1,1].includes(direction))return null;
 const [field,index,dx,dy]=spec,items=[...base[field]],o=items[index];items[index]={...o,x:o.x+dx*direction,y:o.y+dy*direction};
 return {course:{...base,[field]:items},field,index};
}
function vary(base,bits,direction,difficulty,compatibility,variant){
 const mirrored=variant(mirrorGolfCourse(base,bits),difficulty),shift=shiftGolfCourse(base,direction);
 if(!shift)return {...mirrored,variation:{mirror:bits,shift:0}};
 const candidate=variant(mirrorGolfCourse(shift.course,bits),difficulty);
 // No unchecked random positions: reject physical overlap and prove a route
 // using the exact same solver as gameplay, else use the symmetric baseline.
 if(!golfVariationClear(candidate,shift.field,shift.index)||!solveGolfCourse(candidate,{difficulty,compatibility}))return {...mirrored,variation:{mirror:bits,shift:0}};
 return {...candidate,variation:{mirror:bits,shift:direction}};
}
export function createVariedGolfCourses(length,difficulty,seed,compatibility,{normal,finals,scenic,variant}){
 const random=seeded(seed),pool=[...normal,...scenic.slice(0,-1)],themes=shuffled(THEMES,random),groups=new Map(themes.map(t=>[t,shuffled(pool.filter(c=>c.theme===t),random)])),chosen=[];
 for(let i=0;i<pool.length*themes.length;i++){if(chosen.length>=length-1){break;}const c=groups.get(themes[i%themes.length]).pop();if(c){chosen.push(c);}}
 if(chosen.length!==length-1){throw new RangeError("Insufficient varied golf courses");}
 chosen.push(shuffled([...finals,scenic.at(-1)],random)[0]);
 return chosen.map(c=>vary(c,Math.floor(random()*4),Math.floor(random()*3)-1,difficulty,compatibility,variant));
}
