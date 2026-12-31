import {createGolfCourses,GOLF_ROUND_LENGTHS} from "./mini-golf-courses.js";
import {normalizeGolfShot,simulateGolfShot,GOLF_DIFFICULTIES} from "./mini-golf-physics.js";
import { BOT_PROFILES } from "../shared/party-games/bot-engine.js";
export const MINI_GOLF_MAX_STROKES=9,MINI_GOLF_VISIT_DARTS=3;
export const MINI_GOLF_AIM_HELP=Object.freeze(["full","direction","off"]);
const validStatus=new Set(["active-visit","waiting-takeout"]);
const colors=["#e9b64d","#40c9a2","#66b8ff","#ef7487","#ac88ff","#ff8c43","#f3df63","#82ca70"];
function cloneScore(s){return {...s,position:{...s.position},history:[...s.history]};}
function initialScore(course){return {position:{...course.start},strokes:0,holed:false,done:false,total:0,holesHoled:0,holeInOnes:0,history:[]};}
function playerRows(players){
 if(!Array.isArray(players)||players.length<1||players.length>8)throw new RangeError("1–8 players required");
 const ids=new Set();
 return players.map((p,i)=>{if(!p||typeof p.id!=="string"||!p.id||ids.has(p.id)||typeof p.name!=="string"||!p.name.trim()||p.name.length>64||!["human","bot"].includes(p.kind)||p.kind==="bot"&&(!BOT_PROFILES[p.botLevel-1]||!Number.isInteger(p.botLevel)))throw new RangeError("Invalid golf player");
  ids.add(p.id);return {...p,color:colors[i]};});
}
export function createMiniGolfState({players,length=5,difficulty="easy",compatibility=false,seed=0,firstLayout="standard",aimHelp="full",aimPath=true}={}){
 if(!GOLF_ROUND_LENGTHS.includes(length)||!Object.hasOwn(GOLF_DIFFICULTIES,difficulty)||!Number.isInteger(seed)||!MINI_GOLF_AIM_HELP.includes(aimHelp)||typeof aimPath!=="boolean"||typeof compatibility!=="boolean"||!["standard","dogleg","scenic","varied"].includes(firstLayout))throw new RangeError("Invalid golf settings");
 const roster=playerRows(players),courses=createGolfCourses(length,difficulty,seed,{firstLayout,compatibility}),first=(seed%roster.length+roster.length)%roster.length;
 return {players:roster,courses,difficulty,compatibility,aimHelp,aimPath,seed,status:"waiting-board-empty",generation:1,holeIndex:0,activePlayerIndex:first,firstStarter:first,scores:roster.map(()=>initialScore(courses[0])),visit:null,visitCounter:0,standings:[],pauseStatus:null};
}
function result(state,events=[]){return {state,events};}
function openVisit(state,index){
 const visitCounter=state.visitCounter+1;return {...state,activePlayerIndex:index,visitCounter,status:"active-visit",visit:{id:visitCounter,darts:[],seen:[],before:cloneScore(state.scores[index])}};
}
function ranked(scores,players){
 const rows=scores.map((s,i)=>({index:i,name:players[i].name,total:s.total,holesHoled:s.holesHoled,holeInOnes:s.holeInOnes,best:s.history.length?Math.min(...s.history.map(h=>h.strokes)):null})).sort((a,b)=>a.total-b.total||b.holesHoled-a.holesHoled||a.index-b.index);
 return rows.map((row,i)=>({...row,place:i>0&&row.total===rows[i-1].total&&row.holesHoled===rows[i-1].holesHoled?rows.findIndex(x=>x.total===row.total&&x.holesHoled===row.holesHoled)+1:i+1}));
}
function validEvent(state,event){return event&&event.generation===state.generation&&typeof event.id==="string"&&event.id.length>0;}
function currentEvent(state,event){return validEvent(state,event)&&event.visitId===state.visit?.id&&event.playerId===state.players[state.activePlayerIndex]?.id&&event.source===state.players[state.activePlayerIndex]?.kind&&!state.visit.seen.includes(event.id);}
function scoreDart(state,shot,id){
 const p=state.activePlayerIndex,score=cloneScore(state.scores[p]),course=state.courses[state.holeIndex],movement=simulateGolfShot(course,score.position,shot,{difficulty:state.difficulty,compatibility:state.compatibility});
 score.position=movement.end;score.strokes++;score.total++;score.holed=movement.holed;score.done=score.holed||score.strokes>=MINI_GOLF_MAX_STROKES;if(score.holed){score.holesHoled++;if(score.strokes===1)score.holeInOnes++;}
 const scores=[...state.scores];scores[p]=score;const accepted={...shot,movement,stroke:score.strokes},visit={...state.visit,darts:[...state.visit.darts,accepted],seen:[...state.visit.seen,id]};
 const status=score.done||visit.darts.length>=MINI_GOLF_VISIT_DARTS?"waiting-takeout":"active-visit";
 return result({...state,scores,visit,status},[{type:"shot",playerIndex:p,...accepted}]);
}
function finishVisit(state){
 const size=state.players.length,index=state.activePlayerIndex;
 for(let offset=1;offset<=size;offset++){const next=(index+offset)%size;if(!state.scores[next].done)return result(openVisit(state,next),[{type:"visit-start",playerIndex:next}]);}
 const course=state.courses[state.holeIndex],scores=state.scores.map(s=>({...s,history:[...s.history,{courseId:course.id,strokes:s.strokes,holed:s.holed}]})),holeIndex=state.holeIndex+1;
 const event={type:"hole-end",courseId:course.id,scores};
 if(holeIndex>=state.courses.length){const standings=ranked(scores,state.players);return result({...state,scores,visit:null,status:"series-over",standings},[event,{type:"match-end",standings}]);}
 const newCourse=state.courses[holeIndex],fresh=scores.map(s=>({...s,position:{...newCourse.start},strokes:0,holed:false,done:false})),next=(state.firstStarter+holeIndex)%size;
 return result(openVisit({...state,holeIndex,scores:fresh},next),[event,{type:"hole-start",courseId:newCourse.id,playerIndex:next}]);
}
export function reduceMiniGolf(state,event){
 if(!validEvent(state,event))return result(state);
 if(event.type==="begin"){if(state.status!=="waiting-board-empty"||event.empty!==true)return result(state);
  return result(openVisit(state,state.activePlayerIndex),[{type:"hole-start",courseId:state.courses[0].id,playerIndex:state.activePlayerIndex}]);}
 if(event.type==="pause"&&validStatus.has(state.status))return result({...state,generation:state.generation+1,status:"paused",pauseStatus:state.status},[{type:"paused"}]);
 if(event.type==="resume"&&state.status==="paused"&&event.confirmed===true)return result({...state,generation:state.generation+1,status:state.pauseStatus,pauseStatus:null},[{type:"resumed"}]);
 if(event.type==="quit"&&state.status!=="quit")return result({...state,generation:state.generation+1,status:"quit",visit:null},[{type:"quit"}]);
 if(!validStatus.has(state.status)||!currentEvent(state,event))return result(state);
 if(event.type==="dart"){
  if(state.status!=="active-visit"||event.dartIndex!==state.visit.darts.length)return result(state);
  const shot=normalizeGolfShot(event.shot,state.compatibility);if(!shot)return result(state);
  return scoreDart(state,shot,event.id);
 }
 if(event.type==="takeout"){
  if(event.empty!==true||event.confirmed!==true||state.status!=="waiting-takeout")return result(state);
  return finishVisit(state);
 }
 if(event.type==="correct")return correctVisit(state,event);
 return result(state);
}

function correctVisit(state,event){
  const shots=event.shots;if(!Array.isArray(shots)||shots.length>MINI_GOLF_VISIT_DARTS||shots.length>state.visit.darts.length&&event.physicalConfirmed!==true||event.confirmed!==true)return result(state);
  const normalized=shots.map(s=>normalizeGolfShot(s,state.compatibility));if(normalized.includes(null))return result(state);
  const scores=[...state.scores];scores[state.activePlayerIndex]=cloneScore(state.visit.before);
  let rebuilt={...state,scores,generation:state.generation+1,status:"active-visit",visit:{...state.visit,darts:[],seen:[event.id]}};
  for(let i=0;i<normalized.length&&rebuilt.status==="active-visit";i++)rebuilt=scoreDart(rebuilt,normalized[i],event.id+":"+i).state;
  return result(rebuilt,[{type:"visit-rebuilt",playerIndex:state.activePlayerIndex}]);
 }
