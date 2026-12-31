import {SEGMENT_ORDER} from "../shared/dartboard-geometry.js";
import {GOLF_AIM_PITCH,recommendGolfShot,solveGolfCourse} from "./mini-golf-physics.js";
import {GOLF_AIM_CATALOG,GOLF_AIM_CATALOG_ROWS,GOLF_AIM_CATALOG_PITCH,GOLF_AIM_CATALOG_VERSION} from "./mini-golf-aim-catalog.js";

// The fixed physical rose never rotates. A bearing is the inverse world yaw;
// the offline table maps a real, solver-qualified view to its actual tee aim.
const mod=n=>(n+40)%20,alphabet="0123456789abcdefghij",levels=["easy","medium","hard"],verified=new Map();
function mirrorIndex(i,bits){if(bits&1){i=mod(-i);}if(bits&2){i=mod(10-i);}return i;}
function mirrorBearing(i,bits){return bits===1||bits===2?mod(-i):i;}
function catalogChoices(c,difficulty,compatibility){
 if(GOLF_AIM_CATALOG_VERSION!==1||GOLF_AIM_CATALOG_PITCH!==GOLF_AIM_PITCH)return [];
 const shift=c.variation?.shift??0,bits=c.variation?.mirror??0,key=c.id+(shift?String(shift):""),record=GOLF_AIM_CATALOG[key];
 if(typeof record!=="string"||record.length!==12||!/^[0-9a-z]+$/.test(record))return [];
 const rowOffset=(levels.indexOf(difficulty)*2+Number(compatibility))*2,row=GOLF_AIM_CATALOG_ROWS[Number.parseInt(record.slice(rowOffset,rowOffset+2),36)],result=[];
 if(typeof row!=="string"||row.length!==20||!/^[0-9a-j-]+$/.test(row))return [];
 for(let orientation=0;orientation<20;orientation++){
  const index=alphabet.indexOf(row[mirrorBearing(orientation,bits)]);if(index>=0)result.push({orientation,index:mirrorIndex(index,bits)});
 }
 return result;
}
function verifyChoice(c,orientation,difficulty,compatibility){
 const course={...c,orientation},key=JSON.stringify(course)+":"+difficulty+":"+compatibility;if(verified.has(key))return verified.get(key);
 const opts={difficulty,compatibility,trace:false},rec=recommendGolfShot(course,course.start,opts),index=SEGMENT_ORDER.indexOf(rec?.shot.number);
 const route=rec&&!rec.out&&(rec.holed||solveGolfCourse({...course,start:rec.end},{...opts,maxShots:8}));
 const result=route&&index>=0?{orientation,index}:null;
 if(verified.size>=2048){verified.delete(verified.keys().next().value);}verified.set(key,result);return result;
}
function actualChoices(c,difficulty,compatibility){return Array.from({length:20},(_,orientation)=>verifyChoice(c,orientation,difficulty,compatibility)).filter(Boolean);}
function angularDistance(a,b){const d=Math.abs(a-b);return Math.min(d,20-d);}
function assignTargets(choices,desired,onlyDesired){
 const allowed=new Set(desired),owners=new Map(),assignments=new Array(choices.length),lists=choices.map((list,i)=>[...new Set(list.map(c=>c.index))].filter(n=>!onlyDesired||allowed.has(n)).sort((a,b)=>angularDistance(a,desired[i])-angularDistance(b,desired[i])||a-b));
 function visit(i,seen){for(const index of lists[i]){if(seen.has(index)){continue;}seen.add(index);const owner=owners.get(index);if(owner===undefined||visit(owner,seen)){owners.set(index,i);assignments[i]=index;return true;}}return false;}
 for(const i of lists.map((_,i)=>i).sort((a,b)=>lists[a].length-lists[b].length||a-b))visit(i,new Set());
 return assignments;
}
function chooseOrientations(choices,desired){
 let targets=assignTargets(choices,desired,true);if(targets.filter(n=>n!==undefined).length!==choices.length)targets=assignTargets(choices,desired,false);
 if(targets.filter(n=>n!==undefined).length!==choices.length){
  // In the unlikely event a future layout cannot fill every distinct sector,
  // retain only proven views and use least-used available numbers before play.
  const usage=new Map();for(const n of targets)if(n!==undefined)usage.set(n,(usage.get(n)??0)+1);
  for(let i=0;i<choices.length;i++)if(targets[i]===undefined){const n=choices[i].map(c=>c.index).sort((a,b)=>(usage.get(a)??0)-(usage.get(b)??0)||angularDistance(a,desired[i])-angularDistance(b,desired[i])||a-b)[0];targets[i]=n;usage.set(n,(usage.get(n)??0)+1);}
 }
 let previous=desired[0];return targets.map((n,i)=>{const picked=choices[i].filter(c=>c.index===n).sort((a,b)=>angularDistance(b.orientation,previous)-angularDistance(a.orientation,previous)||a.orientation-b.orientation)[0];previous=picked.orientation;return picked;});
}
export function selectGolfBearings(courses,difficulty,compatibility,seed){
 const desired=courses.map((_,i)=>((seed>>>0)+Math.floor((i*7%courses.length)*20/courses.length))%20),recomputed=new Set();
 const choices=courses.map((c,i)=>{const list=catalogChoices(c,difficulty,compatibility);if(list.length){return list;}recomputed.add(i);return actualChoices(c,difficulty,compatibility);});
 for(let attempt=0;attempt<=courses.length;attempt++){
  if(choices.some(list=>!list.length))throw new RangeError("No solver-qualified camera view");
  const picked=chooseOrientations(choices,desired),bad=[];
  for(const [i,p] of picked.entries()){const actual=verifyChoice(courses[i],p.orientation,difficulty,compatibility);if(actual?.index!==p.index)bad.push(i);}
  if(!bad.length)return picked.map((p,i)=>({...courses[i],orientation:p.orientation}));
  // Mirror symmetry is exact geometrically, but a tied recommendation or
  // floating-point boundary can differ. Recompute that real view set, once.
  for(const i of bad){if(recomputed.has(i)){throw new RangeError("Invalid camera route");}recomputed.add(i);choices[i]=actualChoices(courses[i],difficulty,compatibility);}
 }
 throw new RangeError("Invalid camera round");
}
