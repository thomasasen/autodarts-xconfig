import process from "node:process";
import {readFile,writeFile} from "node:fs/promises";
import {createHash} from "node:crypto";
import {SEGMENT_ORDER} from "../src/shared/dartboard-geometry.js";
import {GOLF_AIM_PITCH,solveGolfCourse,recommendGolfShot,simulateGolfShot} from "../src/domain/mini-golf-physics.js";
import {GOLF_NORMAL_COURSES,GOLF_FINAL_COURSES,GOLF_SCENIC_COURSES,GOLF_EXTRA_NORMAL_COURSES,GOLF_EXTRA_FINAL_COURSES,golfCourseVariant} from "../src/domain/mini-golf-courses.js";
import * as previous from "../src/domain/mini-golf-aim-catalog.js";
const previousCatalog=previous.GOLF_AIM_CATALOG,previousRows=previous.GOLF_AIM_CATALOG_ROWS,previousPhysicsSha=previous.GOLF_AIM_CATALOG_PHYSICS_SHA,previousLegacySha=previous.GOLF_AIM_CATALOG_LEGACY_GEOMETRY_SHA??previous.GOLF_AIM_CATALOG_GEOMETRY_SHA;
import {mirrorGolfCourse,shiftGolfCourse,golfVariationClear} from "../src/domain/mini-golf-varied.js";
const legacy=[...GOLF_NORMAL_COURSES,...GOLF_FINAL_COURSES,...GOLF_SCENIC_COURSES],extras=[...GOLF_EXTRA_NORMAL_COURSES,...GOLF_EXTRA_FINAL_COURSES],all=[...legacy,...extras],append=process.argv.includes("--append-extras"),legacyIds=new Set(legacy.map(c=>c.id)),levels=["easy","medium","hard"],models=[false,true],alphabet="0123456789abcdefghij";
const mod=n=>(n+40)%20;
const mirroredShot=(shot,bits)=>{if(shot.number===25){return shot;}let i=SEGMENT_ORDER.indexOf(shot.number);if(bits&1){i=mod(-i);}if(bits&2){i=mod(10-i);}return {...shot,number:SEGMENT_ORDER[i]};};
const mirrorBearing=(bearing,bits)=>bits===1||bits===2?mod(-bearing):bearing;
const table={},failures=[],mirrorFailures=[],counts={qualified:0,unqualified:0,geometryRejected:0,mirrorReplays:0},firstSectors=new Set();
function replay(course,route,opts){let p=course.start,r;for(const shot of route){r=simulateGolfShot(course,p,shot,{...opts,trace:false});if(r.out){return false;}p=r.end;}return Boolean(r?.holed);}
const geometry=[],digest=x=>createHash("sha256").update(x).digest("hex"),physicsSha=digest((await readFile(new URL("../src/domain/mini-golf-physics.js",import.meta.url),"utf8")).replaceAll("\r\n","\n"));
if(append&&physicsSha!==previousPhysicsSha)throw new Error("Cannot reuse rows with changed physics");
let legacyGeometrySha=null;
for(const base of all)for(const shift of [0,-1,1]){
 const variant=shift?shiftGolfCourse(base,shift):{course:base};if(!variant)continue;
 const key=base.id+(shift?String(shift):""),rows=[];
 if(!legacyIds.has(base.id)&&legacyGeometrySha===null){
  legacyGeometrySha=digest(JSON.stringify(geometry));
  if(append&&legacyGeometrySha!==previousLegacySha)throw new Error("Cannot reuse rows with changed legacy geometry/catalog");
 }
 if(append&&legacyIds.has(base.id)){
  const record=previousCatalog[key];if(typeof record!=="string"||record.length!==12)throw new Error("Missing legacy row: "+key);
  for(const d of levels)geometry.push([key,d,golfCourseVariant(variant.course,d)]);
  table[key]=Array.from({length:6},(_,i)=>previousRows[Number.parseInt(record.slice(i*2,i*2+2),36)]).join("");
  if(!/^[0-9a-j-]{120}$/.test(table[key]))throw new Error("Invalid legacy row: "+key);
  continue;
 }
 for(const difficulty of levels){const c=golfCourseVariant(variant.course,difficulty);geometry.push([key,difficulty,c]);const valid=!shift||golfVariationClear(c,variant.field,variant.index);
  for(const compatibility of models){let row="";for(let orientation=0;orientation<20;orientation++){
   if(!valid){row+="-";counts.geometryRejected++;continue;}
   const course={...c,orientation},opts={difficulty,compatibility},route=solveGolfCourse(course,opts);
   if(!route||!replay(course,route,opts)){row+="-";counts.unqualified++;failures.push({key,difficulty,compatibility,orientation});continue;}
   const rec=recommendGolfShot(course,course.start,{...opts,trace:false}),i=SEGMENT_ORDER.indexOf(rec.shot.number);if(i<0){row+="-";counts.unqualified++;failures.push({key,difficulty,compatibility,orientation,bull:true});continue;}
   row+=alphabet[i];counts.qualified++;firstSectors.add(rec.shot.number);
   // Replaying the reflected physical directions is sufficient to prove route
   // feasibility without repeating the beam search. No geometry is relabeled.
   for(const bits of [1,2,3]){const mirrored={...golfCourseVariant(mirrorGolfCourse(variant.course,bits),difficulty),orientation:mirrorBearing(orientation,bits)};if(!replay(mirrored,route.map(s=>mirroredShot(s,bits)),opts))mirrorFailures.push({key,difficulty,compatibility,orientation,bits});else counts.mirrorReplays++;}
  }if(!legacyIds.has(base.id)&&!/[0-9a-j]/.test(row)){throw new Error("New course has no safe view: "+key+"/"+difficulty+"/"+compatibility);}rows.push(row);}
 }
 table[key]=rows.join("");console.log(key,counts.qualified,counts.unqualified,counts.mirrorReplays);
}
const geometrySha=digest(JSON.stringify(geometry));
if(mirrorFailures.length)throw new Error(JSON.stringify({mirrorFailures,counts}));
const pool=[],indexes={};for(const [key,record] of Object.entries(table)){let packed="";for(let i=0;i<120;i+=20){const row=record.slice(i,i+20);let index=pool.indexOf(row);if(index<0){index=pool.length;pool.push(row);}packed+=index.toString(36).padStart(2,"0");}indexes[key]=packed;}
const output='// Generated by scripts/generate-mini-golf-aim-catalog.mjs; do not hand edit.\nexport const GOLF_AIM_CATALOG_VERSION=1;\nexport const GOLF_AIM_CATALOG_PITCH='+GOLF_AIM_PITCH+';\nexport const GOLF_AIM_CATALOG_PHYSICS_SHA="'+physicsSha+'";\nexport const GOLF_AIM_CATALOG_GEOMETRY_SHA="'+geometrySha+'";\nexport const GOLF_AIM_CATALOG_LEGACY_GEOMETRY_SHA="'+legacyGeometrySha+'";\nexport const GOLF_AIM_CATALOG_ROWS=Object.freeze('+JSON.stringify(pool)+');\nexport const GOLF_AIM_CATALOG=Object.freeze('+JSON.stringify(indexes,null,1)+');\n';
await writeFile(new URL("../src/domain/mini-golf-aim-catalog.js",import.meta.url),output);console.log(JSON.stringify({counts,keys:Object.keys(table).length,firstSectors:[...firstSectors],failures,physicsSha,geometrySha,bytes:Buffer.byteLength(output)}));
