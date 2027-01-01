import {createArcadeMotionScope} from "../../shared/party-games/arcade-motion.js";

// Decorative timelines only. The original sprite/projectile positions remain
// authoritative and supply the anchor; no duplicate game RAF or score timing.
const OPACITY=(opacity,transform)=>({opacity,transform});
const MOTION={
 charge:{duration:420,main:[OPACITY(0,"scale(.65)"),OPACITY(.78,"scale(.92)"),OPACITY(0,"scale(1.48)")],second:[OPACITY(0,"scale(.42)"),OPACITY(.5,"scale(.76)"),OPACITY(0,"scale(1.25)")]},
 launch:{duration:320,main:[OPACITY(.72,"scaleX(.45)"),OPACITY(.58,"scaleX(1.2)"),OPACITY(0,"scaleX(1.6)")],second:[OPACITY(0,"scaleX(.25)"),OPACITY(.42,"scaleX(.9)"),OPACITY(0,"scaleX(1.4)")]},
 block:{duration:340,main:[OPACITY(.92,"scale(.55,.65)"),OPACITY(.72,"scale(1.05,1)"),OPACITY(0,"scale(1.55,1.14)")],second:[OPACITY(.48,"scale(.48)"),OPACITY(.72,"scale(1)"),OPACITY(0,"scale(1.35)")]},
 impact:{duration:400,main:[OPACITY(.86,"scale(.38)"),OPACITY(.66,"scale(1.15)"),OPACITY(0,"scale(1.9)")],second:[OPACITY(.52,"scale(.55)"),OPACITY(.56,"scale(1.35)"),OPACITY(0,"scale(1.8)")]},
 combo:{duration:720,main:[OPACITY(0,"scaleX(.3)"),OPACITY(.88,"scaleX(1)"),OPACITY(0,"scaleX(1.12)")],second:[OPACITY(0,"scaleX(.4)"),OPACITY(.48,"scaleX(.98)"),OPACITY(0,"scaleX(1.15)")]},
 finish:{duration:820,main:[OPACITY(0,"scaleX(.22)"),OPACITY(.92,"scaleX(1)"),OPACITY(0,"scaleX(1.08)")],second:[OPACITY(0,"scaleX(.38)"),OPACITY(.55,"scaleX(1)"),OPACITY(0,"scaleX(1.12)")]}
};
function setColor(node,color){if(node.style?.setProperty)node.style.setProperty("--rc-motion-color",color);else node.style.color=color;}
function makeTrack(doc,parent,name){
 if(!doc||!parent)return null;
 const node=doc.createElement("span"),main=doc.createElement("i"),second=doc.createElement("b");
 node.className="rc-motion-accent rc-motion-"+name;node.dataset.rcMotion=name;node.hidden=true;node.setAttribute("aria-hidden","true");
 main.className="rc-motion-main";second.className="rc-motion-secondary";node.appendChild(main);node.appendChild(second);parent.appendChild(node);
 return {node,main,second,handles:[],until:0,follow:false,position:null};
}
function position(track,anchor,direction){
 const left=anchor?.css?.left,top=anchor?.css?.top;if(!track||!left||!top)return false;
 const key=left+":"+top+":"+direction;if(track.position!==key){track.node.style.left=left;track.node.style.top=top;track.node.style.transform=`translate(-50%,-50%) scaleX(${direction})`;track.position=key;}return true;
}
function accentCue(job,kind){
 if(kind==="charge"||kind==="finisher-charge")return "charge";
 if(kind==="projectile"||kind==="finisher-projectile")return "launch";
 if(kind==="block")return "block";
 if(kind==="combo-impact"||kind==="finisher-impact"||kind==="big"||kind==="impact"&&(job.event?.level??1)>=2)return "impact";
 if(kind==="perfect"||kind==="perfect-heal")return "combo";
 return null;
}
function hide(track){
 if(!track){return;}
 for(const handle of track.handles){handle?.cancel?.();}
 track.handles=[];track.node.hidden=true;track.node.dataset.static="false";track.follow=false;track.until=0;
}
function contactGrade(job,type){
 if(type==="block"){return "block";}
 if(job.action==="perfect"||job.action==="finish"){return "triple";}
 return String(job.event?.level??1);
}
export function createRetroMotionAccents({stage,impact,prompt,backend="native",reducedMotion=false,now=()=>performance.now()}={}){
 const doc=stage?.ownerDocument;if(!doc||backend==="off")return {cue(){},frame(){},clear(){},dispose(){}};
 const scope=createArcadeMotionScope({backend,document:doc});
 const energy=makeTrack(doc,stage,"energy"),contact=makeTrack(doc,stage,"contact"),combo=makeTrack(doc,impact,"banner"),finish=makeTrack(doc,prompt,"banner"),tracks=[energy,contact,combo,finish].filter(Boolean);
 let cueQueue=[],activeJob=null,disposed=false;
 function hideTracks(){for(const track of tracks){hide(track);}}
 function clear(){scope.cancelAll();hideTracks();cueQueue=[];activeJob=null;}
 function play(track,type,color,duration,{anchor=null,direction=1,grade="",follow=false}={}){
  if(!track||disposed||!MOTION[type])return;
  if(reducedMotion&&type!=="combo"&&type!=="finish")return;
  if(anchor&&!position(track,anchor,direction))return;
  hide(track);track.node.dataset.kind=type;track.node.dataset.grade=grade;setColor(track.node,color);track.node.hidden=false;track.follow=follow;
  const preset=MOTION[type],length=Math.max(1,Math.min(preset.duration,duration));track.until=now()+length;
  if(reducedMotion){track.node.dataset.static="true";return;}
  track.handles.push(scope.animate(track.main,preset.main,{duration:length,easing:"cubic-bezier(.22,.72,.24,1)",fill:"none"}));
  const delay=Math.min(70,length*.2);track.handles.push(scope.animate(track.second,preset.second,{duration:Math.max(1,length-delay),delay,easing:"cubic-bezier(.22,.72,.24,1)",fill:"none"}));
 }
 function cue(job,kind){
  if(disposed||!job){return;}
  const type=accentCue(job,kind);
  if(type){cueQueue.push({job,type});}
 }
 function startJob(job,color){
  hideTracks();activeJob=job;
  if(job.action==="prompt"){play(finish,"finish","#ffb8d7",job.length);}
  else if(job.action==="finish"){play(combo,"finish",color,job.length);}
 }
 function playCue(job,type,{fx,spark,color,remaining,direction}){
  if(type==="charge"||type==="launch"){
   if(fx){play(energy,type,color,remaining,{anchor:fx,direction,follow:true});}
  }else if(type==="block"||type==="impact"){
   hide(energy);const anchor=spark??fx;
   if(anchor){play(contact,type,type==="block"?"#a8defb":color,remaining,{anchor,direction,grade:contactGrade(job,type)});}
  }else if(type==="combo"){
   play(combo,"combo",job.action==="perfect-heal"?"#a4ffd7":"#ffe998",remaining);
  }
 }
 function followEnergy(fx,direction){
  // Already computed frameFx is the only moving anchor; no additional reads,
  // layout queries, timers or frame callbacks. Clear as soon as the source
  // effect disappears so no detached charge ring can be rendered.
  if(!energy?.follow){return;}
  if(fx){position(energy,fx,direction);}else{hide(energy);}
 }
 function frame(job,{fx=null,spark=null,color="#ffd47e"}={}){
  if(disposed||!job){return;}
  if(activeJob!==job){startJob(job,color);}
  const time=now(),remaining=Math.max(1,job.length-(time-job.start)),direction=job.player===0?1:-1;
  for(const item of cueQueue.length?cueQueue.splice(0):[]){
   if(item.job!==job){continue;}
   playCue(job,item.type,{fx,spark,color,remaining,direction});
  }
  followEnergy(fx,direction);
  for(const track of tracks){
   if(track.until&&time>=track.until){hide(track);}
  }
 }
 function dispose(){
  if(disposed){return;}
  disposed=true;clear();
  for(const track of tracks){track.node.remove?.();}
 }
 return {cue,frame,clear,dispose};
}
