import {GOLF_BALL_RADIUS,golfBoundaryClearance} from "../../domain/mini-golf-physics.js";
import {FALLBACK_ART,getMiniGolfArt} from "./art-loader.js";
import {navigationCamera,blendGolfCamera,ROSE_RADIUS} from "./navigation.js";
const W=1600,H=900, TAU=2*Math.PI,WALL_HEIGHT=28,PERFORMANCE_SCALE=.6;let activeCamera=null;
export const isGolfGraphicsMode=mode=>mode==="quality"||mode==="performance";
const numbers=[20,1,18,4,13,6,10,15,2,17,3,19,7,16,8,11,14,9,12,5];
export function projectGolf(p,z=0,camera=activeCamera){if(camera){return camera.project(p,z);}const t=p.y/600,s=.77+.39*t;return{x:800+(p.x-500)*s-52*(t-.5),y:170+t*505-(p.x-500)*.12-z*s,s};}
// Rail width is wholly outside the exact physical boundary (interior line).
export function golfRailOutline(boundary,width=9){
 const area=boundary.reduce((sum,v,i)=>{const w=boundary[(i+1)%boundary.length];return sum+v.x*w.y-v.y*w.x;},0),sign=area>=0?1:-1;
 const normal=(a,b)=>{const x=b.x-a.x,y=b.y-a.y,d=Math.hypot(x,y)||1;return{x:sign*y/d,y:-sign*x/d};};
 return boundary.map((v,i)=>{const a=normal(boundary[(i+boundary.length-1)%boundary.length],v),b=normal(v,boundary[(i+1)%boundary.length]),d=Math.max(.35,1+a.x*b.x+a.y*b.y);return{x:v.x+(a.x+b.x)*width/d,y:v.y+(a.y+b.y)*width/d};});
}
export function projectGolfDisc(center,r,z=0,camera=activeCamera){return Array.from({length:36},(_,i)=>{const a=i*TAU/36;return projectGolf({x:center.x+Math.cos(a)*r,y:center.y+Math.sin(a)*r},z,camera);});}
export function golfBallGeometry(position,camera=activeCamera){const ground=projectGolf(position,0,camera),center=projectGolf(position,GOLF_BALL_RADIUS,camera);return {ground,center,r:GOLF_BALL_RADIUS*center.s,footprint:projectGolfDisc(position,GOLF_BALL_RADIUS,0,camera)};}
function seedRandom(seed=159){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)|0;return (seed>>>0)/4294967296;};}
function poly(ctx,pts,fill,stroke,width=1){ctx.beginPath();for(let i=0;i<pts.length;i++){const p=pts[i];if(i){ctx.lineTo(p.x,p.y);}else {ctx.moveTo(p.x,p.y);}}ctx.closePath();ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke();}}
function line(ctx,a,b,c,width){ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.strokeStyle=c;ctx.lineWidth=width;ctx.lineCap="round";ctx.stroke();}
function oval(ctx,x,y,rx,ry,c){ctx.beginPath();ctx.ellipse(x,y,Math.max(.1,rx),Math.max(.1,ry),0,0,TAU);ctx.fillStyle=c;ctx.fill();}
function gradient(ctx,x,y,r,colors){const g=ctx.createRadialGradient(x-r*.35,y-r*.4,r*.05,x,y,r);colors.forEach((c,i)=>g.addColorStop(i/(colors.length-1),c));return g;}
function drawMountains(ctx,desert,r){
 for(let k=0;k<4;k++){
 const baseline=410+k*95,points=[{x:0,y:baseline}];
 for(let x=0;x<=W;x+=12){const peak=Math.abs(Math.sin(x*.0035+k*.97))*110+Math.abs(Math.sin(x*.0109+k*2))*75+(r()-.5)*18;points.push({x,y:baseline-peak*(1-k*.12)});}
 points.push({x:W,y:H},{x:0,y:H});const col=(desert?["#c6af98","#b59a79","#9a785b","#6d604c"]:["#a9c5d5","#789eaf","#477785","#214b57"])[k];poly(ctx,points,col);
 for(let j=1;j<points.length-3;j+=4){const a=points[j],b=points[j+3];poly(ctx,[a,b,{x:b.x+32,y:baseline+25},{x:a.x-8,y:baseline+31}],k%2?"#133c4219":"#f2fcff22");if(k<2&&a.y<baseline-125&&!desert){poly(ctx,[a,{x:a.x+13,y:a.y+12},{x:b.x,y:b.y+11},{x:b.x-7,y:b.y+32},{x:a.x+5,y:a.y+29}],"#f4fcf5c2");}}
 }
}
function sky(ctx,theme){
 const desert=theme==="canyon",neon=theme==="neon",r=seedRandom(32);
 const g=ctx.createLinearGradient(0,0,0,H),skyTop=desert?"#6fabc1":"#147ad1",skyBottom=desert?"#f5dab5":"#a8defa";g.addColorStop(0,neon?"#132244":skyTop);g.addColorStop(.57,neon?"#89397b":skyBottom);g.addColorStop(1,"#e4f2dc");ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
 for(let i=0;i<34;i++){const x=r()*W,y=35+r()*135,s=24+r()*60;oval(ctx,x,y,s,s*.23,"#ffffff16");oval(ctx,x+s*.65,y+3,s*.65,s*.2,"#ffffff10");}
 drawMountains(ctx,desert,r);
 const lake=ctx.createLinearGradient(0,486,0,900);lake.addColorStop(0,"#74b9c9");lake.addColorStop(.7,neon?"#402b69":"#1d7989");lake.addColorStop(1,"#143f57");ctx.fillStyle=lake;ctx.fillRect(0,553,W,347);
 for(let i=0;i<900;i++){const x=r()*W,y=555+r()*345;line(ctx,{x,y},{x:x+2+r()*40,y},i%3?"#a5e8e41c":"#173e6050",.7+r());}
 for(const [x,y,w] of [[120,435,47],[1400,450,68],[1510,415,32]]){const f=ctx.createLinearGradient(x,0,x+w,0);f.addColorStop(0,"#c0f1ec04");f.addColorStop(.34,"#e9ffffde");f.addColorStop(1,"#7dddf797");poly(ctx,[{x,y},{x:x+w,y:y+4},{x:x+w*.8,y:y+190},{x:x-w*.25,y:y+185}],f);for(let i=0;i<14;i++){const xx=x+r()*w;line(ctx,{x:xx,y:y+8},{x:xx-8,y:y+155+r()*30},"#efffff3d",.6+r()*2);}oval(ctx,x+w*.4,y+189,w,13,"#e7fffc38");}
 for(let i=0;i<130;i++){const x=r()*W,y=450+r()*235;if(x>190&&x<1410&&y>515){continue;}tree(ctx,x,y,22+r()*90,r,theme);}
}
function tree(ctx,x,y,h,r,theme){
 if(theme==="canyon"){oval(ctx,x,y,12,5,"#222c333a");line(ctx,{x,y},{x,y:y-h*.5},"#775a31",h*.05);for(let j=0;j<7;j++){oval(ctx,x+(r()-.5)*h*.9,y-h*.5-r()*h*.2,h*.14,h*.09,j%2?"#627a36":"#385636");}return;}
 line(ctx,{x,y},{x:x+1,y:y-h},"#68432e",Math.max(1,h*.044));for(let j=0;j<7;j++){const v=j/7,yy=y-h+v*h*.82,rad=h*(.055+v*.19);poly(ctx,[{x:x+(r()-.5)*3,y:yy-h*.18},{x:x+rad,y:yy+h*.21},{x:x+rad*.38,y:yy+h*.18},{x,y:yy+h*.25},{x:x-rad,y:yy+h*.19}],j%2?"#234c35":"#315d39");poly(ctx,[{x,y:yy-h*.12},{x:x-rad*.91,y:yy+h*.19},{x,y:yy+h*.18}],"#7f9d4466");}
}
function clipPoly(ctx,pts){ctx.beginPath();for(let i=0;i<pts.length;i++){if(i){ctx.lineTo(pts[i].x,pts[i].y);}else {ctx.moveTo(pts[i].x,pts[i].y);}}ctx.closePath();ctx.clip();}
const ready=img=>Boolean(img&&(img.naturalWidth??img.width)>0&&img.complete!==false);
function tile(ctx,img,pts,scale=1,angle=0){if(!ready(img)){return false;}const left=Math.max(0,Math.floor(Math.min(...pts.map(v=>v.x)))),right=Math.min(W,Math.ceil(Math.max(...pts.map(v=>v.x)))),top=Math.max(0,Math.floor(Math.min(...pts.map(v=>v.y)))),bottom=Math.min(H,Math.ceil(Math.max(...pts.map(v=>v.y))));if(left>=right||top>=bottom){return true;}ctx.save();clipPoly(ctx,pts);const pattern=ctx.createPattern(img,"repeat");if(pattern){pattern.setTransform(new DOMMatrix().rotate(angle).scale(scale));ctx.fillStyle=pattern;ctx.fillRect(left,top,right-left,bottom-top);}ctx.restore();return Boolean(pattern);}
function drawCliff(ctx,edge,boundary,cliff,theme,mats,r){
 oval(ctx,800,837,640,55,"#153f4350");
 const center=boundary.reduce((p,v)=>({x:p.x+v.x/boundary.length,y:p.y+v.y/boundary.length}),{x:0,y:0});
 const mass=boundary.map((v,i)=>projectGolf({x:v.x+(center.x-v.x)*.13,y:v.y+(center.y-v.y)*.13},-96-9*Math.sin(i*.45)));
 for(const i of edge.map((_,i)=>i).sort((a,b)=>(edge[a].y+edge[(a+1)%edge.length].y)-(edge[b].y+edge[(b+1)%edge.length].y))){
   const j=(i+1)%edge.length,face=[edge[i],edge[j],mass[j],mass[i]];
   poly(ctx,face,cliff);
   if(theme==="neon"){const a=edge[i],b=edge[j],c=mass[j],d=mass[i],g=ctx.createLinearGradient(0,(a.y+b.y)*.5,0,(c.y+d.y)*.5);g.addColorStop(0,"#293854");g.addColorStop(.24,"#475675");g.addColorStop(.55,"#162238");g.addColorStop(1,"#080f20");poly(ctx,face,g,"#6e88a436",.6);line(ctx,{x:a.x+(d.x-a.x)*.18,y:a.y+(d.y-a.y)*.18},{x:b.x+(c.x-b.x)*.18,y:b.y+(c.y-b.y)*.18},i%3?"#1ab3eac7":"#d14affaa",2.5);continue;}
   const covered=tile(ctx,mats.rock,face,.78+.025*Math.sin(i*.4),Math.sin(i*.45)*7);
   if(covered){const top=(edge[i].y+edge[j].y)/2,bottom=(mass[i].y+mass[j].y)/2,g=ctx.createLinearGradient(0,top,0,bottom);g.addColorStop(0,"#17282170");g.addColorStop(.21,edge[j].x<edge[i].x?"#ffdca515":"#071b3459");g.addColorStop(.65,"#08191e17");g.addColorStop(1,"#081f2b86");poly(ctx,face,g);if(theme==="canyon"){poly(ctx,face,"#a64f2391");}if(theme==="clockwork"){poly(ctx,face,"#bc9d5a28");}}
   else{ctx.save();clipPoly(ctx,face);for(let n=0;n<Math.max(3,Math.round(Math.hypot(edge[j].x-edge[i].x,edge[j].y-edge[i].y)/8));n++){const u=r(),v=r(),x=edge[i].x+(edge[j].x-edge[i].x)*u+(mass[i].x-edge[i].x)*v,y=edge[i].y+(edge[j].y-edge[i].y)*u+(mass[i].y-edge[i].y)*v,w=18+r()*50,h=18+r()*46;poly(ctx,[{x:x-w*.6,y:y-h*.24},{x:x+w*.3,y:y-h*.42},{x:x+w*.58,y:y+h*.12},{x:x+w*.08,y:y+h*.52},{x:x-w*.5,y:y+h*.34}],["#64717a","#8b9290","#4b5660","#716d5f","#9a9282","#444c51"][n%6],"#293f4844",1);}ctx.restore();}
 }
}
// Integer-padded bounding rectangle covers the existing polygon clip.
function fillGroundBounds(ctx,points){let left=W,right=0,top=H,bottom=0;for(const p of points){left=Math.min(left,p.x);right=Math.max(right,p.x);top=Math.min(top,p.y);bottom=Math.max(bottom,p.y);}left=Math.max(0,Math.floor(left)-1);top=Math.max(0,Math.floor(top)-1);right=Math.min(W,Math.ceil(right)+1);bottom=Math.min(H,Math.ceil(bottom)+1);if(right>left&&bottom>top)ctx.fillRect(left,top,right-left,bottom-top);}
function drawTurf(ctx,edge,p,b,theme,mats,r,performanceMode){
 const a=p({x:b.x,y:b.y}),d=p({x:b.x,y:b.y+b.h});
 poly(ctx,edge,"#344b2e","#283f28",10);ctx.save();clipPoly(ctx,edge);
 const g=ctx.createLinearGradient(0,a.y,0,d.y);g.addColorStop(0,theme==="neon"?"#2c6277":"#81bd41");g.addColorStop(.55,theme==="neon"?"#377f79":"#80b935");g.addColorStop(1,theme==="neon"?"#204558":"#4d8c28");ctx.fillStyle=g;fillGroundBounds(ctx,edge);
 if(ready(mats.grass)){const pat=ctx.createPattern(mats.grass,"repeat");for(let y=b.y;y<b.y+b.h;y+=46){const y2=Math.min(b.y+b.h,y+46),z1=p({x:b.x,y}),z2=p({x:b.x+b.w,y}),z3=p({x:b.x+b.w,y:y2}),z4=p({x:b.x,y:y2});const stripe=[z1,z2,z3,z4];ctx.save();clipPoly(ctx,stripe);if(pat){pat.setTransform(new DOMMatrix().translate(z1.x,z1.y).scale(Math.min(1,z1.s*.7),Math.min(.7,z1.s*.48)));ctx.fillStyle=pat;fillGroundBounds(ctx,stripe);}ctx.restore();}ctx.save();ctx.globalAlpha=.22;ctx.fillStyle=g;fillGroundBounds(ctx,edge);ctx.restore();}
 for(let i=0;i<7;i++){const v=p({x:b.x+r()*b.w,y:b.y+r()*b.h}),rad=65+r()*150,g=ctx.createRadialGradient(v.x,v.y,0,v.x,v.y,rad);g.addColorStop(0,i%2?"#fbe99518":"#23452220");g.addColorStop(1,"#00000000");ctx.fillStyle=g;ctx.fillRect(v.x-rad,v.y-rad,rad*2,rad*2);}for(let i=0;i<12;i++){const yy=b.y+b.h*i/12,yy2=yy+b.h/24;poly(ctx,[p({x:b.x,y:yy}),p({x:b.x+b.w,y:yy}),p({x:b.x+b.w,y:yy2}),p({x:b.x,y:yy2})],"#f2f6d20c");}
 const textured=ready(mats.grass),fast=activeCamera?.fast,detail=fast?[3000,950]:[10000,3500];
 for(let i=0;i<detail[Number(textured)];i++){const xx=b.x+r()*b.w,yy=b.y+r()*b.h,s=p({x:xx,y:yy});if(s.x<0||s.x>W||s.y<0||s.y>H){continue;}const w=Math.min(2.8,1.3+s.s*r()*1.7),h=Math.min(2.2,.6+s.s*r()*2);
 // Cosmetic speckles only: preserve the random stream and geometry, but
 // paint one in four in the explicit performance mode (all colors cycle).
 if(!performanceMode||i%4===0){ctx.fillStyle=["#1d501d45","#d1eb765c","#5680207a"][i%3];ctx.fillRect(s.x,s.y,w,h);}}
 if(theme==="neon"){ctx.fillStyle="#2637978a";fillGroundBounds(ctx,edge);}else if(theme==="canyon"){ctx.fillStyle="#dcc4812b";fillGroundBounds(ctx,edge);}else if(theme==="tropical"){ctx.fillStyle="#00c88a12";fillGroundBounds(ctx,edge);}
 ctx.restore();
}
function drawRails(ctx,course,boundary,p,theme,mats){
 const outside=golfRailOutline(boundary),wood=({neon:"#687e9a",clockwork:"#ab8b45"})[theme]??"#b57946";
 let railOffset=0;
 for(let i=0;i<boundary.length;i++){
  const j=(i+1)%boundary.length,a=boundary[i],b=boundary[j],c=outside[i],d=outside[j],height=12;
  const lo=[p(a),p(b)],hi=[p(a,height),p(b,height)],out=[p(c,height),p(d,height)],face=[...lo,hi[1],hi[0]],top=[...hi,out[1],out[0]];
  if(course.openEdges){continue;}
  const len=Math.hypot(b.x-a.x,b.y-a.y),angle=Math.atan2(lo[1].y-lo[0].y,lo[1].x-lo[0].x)*180/Math.PI;
  poly(ctx,[p(c),p(d),out[1],out[0]],theme==="neon"?"#192839":"#6a4227");poly(ctx,face,wood);
  if(theme!=="neon"&&tile(ctx,mats.wood,face,.6,angle)){poly(ctx,face,"#34220b22");}
  poly(ctx,top,({neon:"#9db4ca",clockwork:"#d6b565"})[theme]??"#d5a064");
  if(theme!=="neon"&&tile(ctx,mats.wood,top,.45,angle)){poly(ctx,top,"#ffce821f");}
  line(ctx,out[0],out[1],theme==="neon"?"#8ce9ff":"#f7cf8e",1.7);line(ctx,lo[0],lo[1],theme==="neon"?"#3e5b6d":"#3b3426",1.3);
  for(let n=(90-railOffset%90)%90;n<len;n+=90){const t=n/len,v={x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t},w={x:c.x+(d.x-c.x)*t,y:c.y+(d.y-c.y)*t};line(ctx,p(v,height),p(w,height),theme==="neon"?"#334759":"#68574a",2.5);}
  railOffset+=len;
 }
}
 function shape(o,z=0){const p=projectGolf;return [p(o,z),p({x:o.x+o.w,y:o.y},z),p({x:o.x+o.w,y:o.y+o.h},z),p({x:o.x,y:o.y+o.h},z)];}
function inset(o,f){const dx=o.w*f,dy=o.h*f;return{x:o.x+dx,y:o.y+dy,w:o.w-2*dx,h:o.h-2*dy};}
function surfaceGradient(ctx,points,colors){const a=points[0],b=points[2],g=ctx.createLinearGradient(a.x,a.y,b.x,b.y);colors.forEach((c,i)=>g.addColorStop(i/(colors.length-1),c));return g;}
function drawStoneCoping(ctx,edge,pool){
 for(let i=0;i<4;i++){const j=(i+1)%4;poly(ctx,[edge[i],edge[j],pool[j],pool[i]],i<2?"#a59a80":"#e6d5aa","#574f3e",.8);
  const a=edge[i],b=edge[j],n=Math.max(2,Math.round(Math.hypot(b.x-a.x,b.y-a.y)/10));
  for(let k=1;k<n;k++){const f=k/n,lerp=(a,b)=>({x:a.x+(b.x-a.x)*f,y:a.y+(b.y-a.y)*f});line(ctx,lerp(edge[i],edge[j]),lerp(pool[i],pool[j]),"#665d4b",1.3);}
  line(ctx,pool[i],pool[j],"#19383a",1.8);
 }
}
function drawWater(ctx,course,p,r){
 for(const o of course.water??[]){
  const pool=shape(o),pad=Math.min(7,Math.min(o.w,o.h)*.15),edge=shape({x:o.x-pad,y:o.y-pad,w:o.w+2*pad,h:o.h+2*pad}),middle=p({x:o.x+o.w/2,y:o.y+o.h/2});
  const b=course.bounds??{x:28,y:28,w:944,h:544},limit=course.boundary?.map(v=>p(v))??shape(b);
  ctx.save();clipPoly(ctx,limit);
  poly(ctx,edge,"#8d8069");poly(ctx,pool,"#083e49");
  ctx.save();clipPoly(ctx,pool);
  const inside=shape(inset(o,.055)),g=ctx.createRadialGradient(middle.x,middle.y,1,middle.x,middle.y,Math.max(o.w,o.h)*middle.s*.67);
  g.addColorStop(0,"#48cdb8");g.addColorStop(.52,"#1d9eac");g.addColorStop(1,"#164f63");poly(ctx,inside,g);
  for(let i=0;i<18;i++){
   const x=o.x+r()*o.w,y=o.y+r()*o.h,v=p({x,y}),rx=(2+r()*4)*v.s,ry=(1+r()*2)*v.s;
   oval(ctx,v.x+1,v.y+1,rx,ry,"#0f52616b");oval(ctx,v.x,v.y,rx*.83,ry*.8,i%2?"#8fc5b78c":"#326e7791");
  }
  for(let i=0;i<9;i++){
   const u=p({x:o.x+r()*o.w,y:o.y+r()*o.h}),z=3+r()*7;
   poly(ctx,[{x:u.x-z,y:u.y},{x:u.x-z*.3,y:u.y-z*.46},{x:u.x+z*.8,y:u.y-z*.2},{x:u.x+z*.36,y:u.y+z*.49}],"#b0ffdf25");
  }
  ctx.restore();drawStoneCoping(ctx,edge,pool);ctx.restore();
 }
}
function stoneWallFace(ctx,face,texture,warm,side){
 poly(ctx,face,side?"#65412e":"#ac744d");
 if(tile(ctx,texture,face,.6)){poly(ctx,face,side?"#583723bb":"#b77f429e");}
 for(let k=1;k<4;k++){
  const f=k/4,at=(a,b)=>({x:a.x+(b.x-a.x)*f,y:a.y+(b.y-a.y)*f}),a=at(face[0],face[3]),b=at(face[1],face[2]),middle={x:a.x+(b.x-a.x)*.46,y:a.y+(b.y-a.y)*.46+(k%2?1.6:-1.6)};
  line(ctx,a,middle,"#513421c0",1.6);line(ctx,middle,b,"#513421c0",1.6);
  line(ctx,{x:a.x,y:a.y-1.6},{x:middle.x,y:middle.y-1.6},warm?"#ecb787b2":"#ded9c8a0",1);
 }
}
function drawWall(ctx,o,p,theme,mats){
 const base=shape(o),top=shape(o,WALL_HEIGHT),stone=theme==="alpine"||theme==="canyon",texture=stone?mats.rock:mats.wood;
 // Strong, distinctly separated right/front face and pale cap keep the block legible.
 poly(ctx,base.map(v=>({x:v.x+12,y:v.y+9})),"#15271a77");
 stoneWallFace(ctx,[base[1],base[2],top[2],top[1]],texture,theme==="canyon",true);
 stoneWallFace(ctx,[base[2],base[3],top[3],top[2]],texture,theme==="canyon",false);
 for(const [a,b] of [[1,2],[2,3]]){line(ctx,base[a],base[b],"#32291d",1.3);}
 poly(ctx,top,stone?"#d9b48c":"#bb8952","#f2ca9b",1.3);
 if(tile(ctx,texture,top,.64)){poly(ctx,top,theme==="canyon"?"#f1bb84a8":"#ead7ad88");}
 ctx.save();clipPoly(ctx,top);
 const a=top[0],b=top[1],c=top[2],d=top[3],mid=(a,b,t)=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t});
 for(const t of [.28,.68]){const u=mid(a,d,t),v=mid(b,c,t+.06),m=mid(u,v,.47);line(ctx,u,{x:m.x-2,y:m.y+2},"#775a4260",1.3);line(ctx,{x:m.x-2,y:m.y+2},v,"#775a4260",1.3);}
 ctx.restore();line(ctx,top[0],top[1],"#ffe1b0",1.6);line(ctx,top[2],top[3],"#b17949",2);
}
function drawWalls(ctx,course,p,theme,mats){
 for(const o of course.walls??[]){drawWall(ctx,o,p,theme,mats);}
}
function boostArrows(ctx,o,t){
 const p=projectGolf,cx=o.x+o.w/2,cy=o.y+o.h/2,len=Math.hypot(o.ax??0,o.ay??0)||1,ux=(o.ax??0)/len,uy=(o.ay??0)/len,m=Math.min(o.w,o.h)*.28;
 for(let j=-1;j<=1;j++){const v={x:cx+ux*j*m,y:cy+uy*j*m},tip={x:v.x+ux*m*.63,y:v.y+uy*m*.63};const pt=(a,b)=>p({x:v.x+ux*m*a-uy*m*b,y:v.y+uy*m*a+ux*m*b},.5);poly(ctx,[p(tip,.5),pt(-.1,.56),pt(-.49,.56),pt(.14,0),pt(-.49,-.56),pt(-.1,-.56)],j===Math.floor(t*2)%3-1?"#ffffff":"#f6d79a","#51361b",.8);}
}
function drawBoosts(ctx,course,p){
 for(const o of course.slingshots??[]){
  const e=shape(o),top=shape(o,9);poly(ctx,[e[2],e[3],top[3],top[2]],"#d42c83");poly(ctx,[e[1],e[2],top[2],top[1]],"#354151");
  poly(ctx,top,surfaceGradient(ctx,top,["#dde4e9","#5d6576","#bec9da"]),"#e6e9ed",1);
  ctx.save();clipPoly(ctx,top);for(let n=1;n<6;n++){const y=o.y+o.h*n/6;line(ctx,p({x:o.x,y},9),p({x:o.x+o.w,y},9),"#20293644",.8);}ctx.restore();
  for(const [x,y] of [[.13,.14],[.87,.14],[.13,.86],[.87,.86]]){const v=p({x:o.x+o.w*x,y:o.y+o.h*y},9);oval(ctx,v.x,v.y,2.4,1.4,"#3b4557");}
 }
 for(const o of course.ramps??[]){
  const e=shape(o),inside=shape(inset(o,.11));poly(ctx,e,surfaceGradient(ctx,e,["#f2d594","#835423","#d2a35f"]),"#62431d",1.6);
  poly(ctx,inside,"#3f2a1b","#f1c776",1.1);
  for(const v of inside){oval(ctx,v.x,v.y,2.5,1.6,"#eee0b3");}
 }
}
function drawRoller(ctx,o,t){
 const p=projectGolf,inner=inset(o,.13),e=shape(inner);
 ctx.save();clipPoly(ctx,e);
 for(let j=-1;j<8;j++){
  const y=inner.y+inner.h*((j+t%1)/7),a=p({x:inner.x,y}),b=p({x:inner.x+inner.w,y});
  line(ctx,a,b,"#22160f",5);line(ctx,{x:a.x,y:a.y-1},{x:b.x,y:b.y-1},"#aa7b42",2.5);line(ctx,{x:a.x,y:a.y-2},{x:b.x,y:b.y-2},"#f2d392",.8);
 }
 boostArrows(ctx,o,t);ctx.restore();
}
function drawBumper(ctx,o){
 const base=projectGolfDisc(o,o.r),top=projectGolfDisc(o,o.r,10),center=projectGolf(o,10),radius=o.r*center.s;
 poly(ctx,base,"#242b37");for(let i=0;i<base.length;i++){const j=(i+1)%base.length;poly(ctx,[base[i],base[j],top[j],top[i]],i<18?"#485268":"#1c2433");}
 poly(ctx,projectGolfDisc(o,o.r*.99,3),"#bb448f","#ff8be3",1.7);
 poly(ctx,top,gradient(ctx,center.x,center.y,radius,["#e9edf6","#69788c","#202b41"]),"#d8dee8",1.2);
 poly(ctx,projectGolfDisc(o,o.r*.78,10),gradient(ctx,center.x,center.y,radius,["#c9d7e4","#384b61","#b0bfc9"]),"#384255",1);
 for(let i=0;i<4;i++){const a=i*TAU/4,v=projectGolf({x:o.x+Math.cos(a)*o.r*.53,y:o.y+Math.sin(a)*o.r*.53},10);oval(ctx,v.x,v.y,2.2,1.45,"#253342");}
}
function drawFixtures(ctx,course,p){
 for(const o of course.bumpers??[]){drawBumper(ctx,o);}
 for(const o of course.spinners??[]){const e=p(o),z=o.r*e.s;poly(ctx,projectGolfDisc(o,o.r),"#151e30","#a6b3cd",2);poly(ctx,projectGolfDisc(o,o.r*.84),gradient(ctx,e.x,e.y,z,["#375e75","#193447","#111c2c"]),"#63cdd9",1);}
 for(const o of course.tunnels??[]){const e=p(o),x=p(o.exit),z=o.r*e.s;poly(ctx,projectGolfDisc(o,o.r),"#757e78","#bac3b4",1);poly(ctx,projectGolfDisc(o,o.r*.83),"#17272a");ctx.strokeStyle="#d4c7a6";ctx.lineWidth=z*.16;ctx.beginPath();ctx.ellipse(e.x,e.y,z*.8,z*.65,0,Math.PI,TAU);ctx.stroke();poly(ctx,projectGolfDisc(o.exit,o.r),"#24474b","#b9d1c5",1.4);ctx.font="800 13px system-ui";ctx.textAlign="center";ctx.fillStyle="#fff6d5";ctx.strokeStyle="#152d24";ctx.lineWidth=3;for(const [v,label] of [[e,"EIN"],[x,"AUS"]]){ctx.strokeText(label,v.x,v.y+z*.8+12);ctx.fillText(label,v.x,v.y+z*.8+12);}}
 const h=p(course.hole);poly(ctx,projectGolfDisc(course.hole,course.hole.r),"#111f18","#d7e8ba",1.8);line(ctx,h,{x:h.x+50*h.s,y:h.y+27*h.s},"#28462c70",5*h.s);line(ctx,h,flagGeometry(course.hole).top,"#fff5dc",3);
}
function flagGeometry(hole,camera=activeCamera){const p=camera?.project??projectGolf,g=p(hole),height=Math.min(104,155/(g.s||1)),top=p(hole,height),w=Math.min(98,55*top.s),h=Math.min(64,38*top.s);return{ground:g,top,w,h};}
function drawFlag(ctx,hole,t){const {top:f,w,h}=flagGeometry(hole),amp=Math.sin(t*3)*Math.min(7,h*.15),tip={x:f.x+w,y:f.y+h*.5+amp};
 const pts=[f,{x:f.x+w*.45,y:f.y+h*.18+amp*.35},tip,{x:f.x+w*.45,y:f.y+h*.8-amp*.35},{x:f.x,y:f.y+h}];poly(ctx,pts,surfaceGradient(ctx,pts,["#ff6351","#d92725","#fc4535"]),"#b32120",.8);line(ctx,{x:f.x+w*.12,y:f.y+h*.08},{x:f.x+w*.43,y:f.y+h*.42+amp*.2},"#ff9b7a99",1.4);}
function drawRipples(ctx,o,t){
 const p=projectGolf,inner=inset(o,.08);ctx.save();clipPoly(ctx,shape(inner));
 for(let k=0;k<6;k++){
  const x=inner.x+inner.w*((k*.51+t*.11)%1),y=inner.y+inner.h*((k*.29+t*.045)%1),w=inner.w*(.14+.025*(k%3)),a=p({x:x-w,y}),b=p({x,y:y+Math.sin(t*2+k)*2}),c=p({x:x+w,y:y+1});
  ctx.strokeStyle=k%2?"#e0ffff77":"#8df8db66";ctx.lineWidth=1.2;ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.quadraticCurveTo(b.x,b.y-3,c.x,c.y);ctx.stroke();
 }
 ctx.restore();
}
function drawSpinner(ctx,o,t){
 const p=projectGolf,e=p(o);
 for(let i=0;i<3;i++){const a=i*TAU/3+t*1.25,dx=Math.cos(a),dy=Math.sin(a),tip={x:o.x+dx*o.r*.7,y:o.y+dy*o.r*.7};
  poly(ctx,[p(tip),p({x:o.x+dx*o.r*.3-dy*o.r*.19,y:o.y+dy*o.r*.3+dx*o.r*.19}),p({x:o.x+dx*o.r*.3+dy*o.r*.19,y:o.y+dy*o.r*.3-dx*o.r*.19}),e],"#61e4f0","#d0ffff",1);}
 oval(ctx,e.x,e.y,3,3,"#d8e6e8");
}
function drawFixtureMotion(ctx,course,t,swing){
 for(const o of course.water??[]){drawRipples(ctx,o,t);}
 for(const o of course.ramps??[]){drawRoller(ctx,o,t);}
 for(const o of course.spinners??[]){drawSpinner(ctx,o,t);}
 drawFlag(ctx,course.hole,t);
 const event=swing?.event,age=swing?.eventAge??Infinity;if(!event||age<0||age>300){return;}
 if(event.type==="bumper"){for(const o of course.bumpers??[]){if(Math.hypot(event.x-o.x,event.y-o.y)<=o.r+1){poly(ctx,projectGolfDisc(o,o.r,3),"#00000000","#ffd9f5",2.5);}}}
 if(event.type==="slingshot"){for(const o of course.slingshots??[]){if(event.x>=o.x-1&&event.x<=o.x+o.w+1&&event.y>=o.y-1&&event.y<=o.y+o.h+1){poly(ctx,shape(o,9),"#fbd0ff33","#ffb5fd",2);}}}
}
function drawCliffPlants(ctx,edge,r,theme){
 if(theme==="neon"){return;}
 ctx.save();ctx.beginPath();ctx.rect(0,0,W,H);for(const [i,v] of edge.entries()){if(i){ctx.lineTo(v.x,v.y);}else{ctx.moveTo(v.x,v.y);}}ctx.closePath();ctx.clip("evenodd");
 const shades=theme==="canyon"?["#7b652f","#927c45","#c09a45"]:["#435725","#6c8038","#8caa4c"],blooms=theme==="tropical"?["#f87154","#efb057"]:["#e7d4ee","#f4db76","#f7faf1"];
 for(let i=0;i<16;i++){
  const k=Math.floor(r()*edge.length),v=edge[k],w=edge[(k+1)%edge.length],u=r(),x=v.x+(w.x-v.x)*u,y=v.y+(w.y-v.y)*u+21;
  if(w.x<=v.x){continue;}
  oval(ctx,x,y+4,17,5,"#1d291ba0");oval(ctx,x-4,y+2,9,4,shades[0]+"ac");
  for(let j=0;j<13;j++){
   const xx=x+(r()-.5)*35,yy=y+r()*12,h=5+r()*7;
   line(ctx,{x:xx,y:yy},{x:xx+(r()-.5)*9,y:yy-h},shades[j%3],1.3+r()*1.7);
   if(j%4===0&&theme!=="canyon"){oval(ctx,xx,yy-h,2.4,1.8,blooms[j%blooms.length]);oval(ctx,xx-2,yy-h+1,1.6,1.4,blooms[j%blooms.length]);}
  }
 }ctx.restore();
}
function ground(ctx,course,mats={},performanceMode=false){
 const p=projectGolf,r=seedRandom(208),b=course.bounds??{x:28,y:28,w:944,h:544},theme=course.theme;
 const boundary=course.boundary?.length>=3?course.boundary:[{x:b.x,y:b.y},{x:b.x+b.w,y:b.y},{x:b.x+b.w,y:b.y+b.h},{x:b.x,y:b.y+b.h}],edge=boundary.map(v=>p(v)),cliff=theme==="canyon"?"#8b613d":"#53606c";
 drawCliff(ctx,edge,boundary,cliff,theme,mats,r);
 drawTurf(ctx,edge,p,b,theme,mats,r,performanceMode);
 drawRails(ctx,course,boundary,p,theme,mats);
 drawWater(ctx,course,p,r);
 drawWalls(ctx,course,p,theme,mats);
 drawBoosts(ctx,course,p);
 drawFixtures(ctx,course,p);
 drawCliffPlants(ctx,edge,r,theme);
}
export function recommendationLabel(rec){
 if(!rec){return "";}
 const shot=rec.shot??rec,b=shot.bed,n=shot.number;
 if(b==="db"){return "DB · BULLSEYE";}
 if(b==="sb"){return "SB · OUTER BULL";}
 const label={inner:"S · INNEN",outer:"S · AUSSEN",single:"S · SINGLE",triple:"T · TRIPLE",double:"D · DOUBLE"}[b];
 if(!label||!Number.isInteger(n)||n<1||n>20){return "";}
 return label[0]+n+label.slice(1);
}
function selectGuideCandidate(candidates,clearance,safe){
 let best,bestSafe,bestDistance=-Infinity,safeDistance=-Infinity;
 for(const candidate of candidates){
  const distance=clearance(candidate),isSafe=safe(candidate);
  if(distance>125&&isSafe){return candidate;}
  if(distance>bestDistance){best=candidate;bestDistance=distance;}
  if(isSafe&&distance>safeDistance){bestSafe=candidate;safeDistance=distance;}
 }
 return bestSafe??best;
}
function guidePath(ctx,rec,course,camera){
 if(!rec?.path||rec.path.length<2){return;}
 const path=rec.path.map(p=>projectGolf(p)),label=recommendationLabel(rec);
 ctx.beginPath();for(const [i,p] of path.entries()){i&&!rec.pathBreaks?.includes(i)?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y);}
 ctx.strokeStyle="#102b23c9";ctx.lineWidth=9;ctx.stroke();ctx.strokeStyle="#fff1a7";ctx.lineWidth=4.5;ctx.setLineDash([12,10]);ctx.stroke();ctx.setLineDash([]);
 const origin=path[0],distance=p=>Math.hypot(p.x-origin.x,p.y-origin.y);
 const end=path.find(p=>distance(p)>52)??path.at(-1),d=Math.hypot(end.x-origin.x,end.y-origin.y)||1,ux=(end.x-origin.x)/d,uy=(end.y-origin.y)/d;
 if(d>54){const tip={x:origin.x+ux*54,y:origin.y+uy*54};poly(ctx,[tip,{x:tip.x-ux*17-uy*8,y:tip.y-uy*17+ux*8},{x:tip.x-ux*17+uy*8,y:tip.y-uy*17-ux*8}],"#ffd12a","#293520",2);}
 if(!label){return;}const anchor=path.find(p=>distance(p)>255)??path.at(-1),bounce=(rec.events??[]).some(e=>["wall","bumper","slingshot"].includes(e.type));
 ctx.font="950 32px system-ui";const w=ctx.measureText(label).width+36,h=bounce?76:49;
 const candidates=[{x:anchor.x,y:anchor.y-62},{x:anchor.x,y:anchor.y+65},{x:anchor.x,y:anchor.y-140},{x:anchor.x,y:anchor.y+140},{x:origin.x+ux*(155+w*.5),y:origin.y+uy*(155+w*.5)-35},{x:origin.x-uy*(155+w*.5),y:origin.y+ux*(155+w*.5)},{x:origin.x+uy*(155+w*.5),y:origin.y-ux*(155+w*.5)},{x:800,y:128},{x:800,y:730},{x:440,y:170},{x:1160,y:170},{x:440,y:720},{x:1160,y:720}].map(p=>({x:Math.max(300+w/2,Math.min(1300-w/2,p.x)),y:Math.max(110+h/2,Math.min(770-h/2,p.y))}));
 const clearance=p=>Math.hypot(Math.max(0,Math.abs(p.x-origin.x)-w/2),Math.max(0,Math.abs(p.y-origin.y)-h/2));
 const areas=[...(course.water??[]),...(course.walls??[]),...(course.ramps??[]),...(course.slingshots??[]),...(course.bumpers??[]),...(course.spinners??[]),...(course.tunnels??[]),{...course.hole,r:Math.max(30,course.hole.r??16),flag:true}].map(o=>{
 const r=o.r??0,x=o.x-r,y=o.y-r,xx=o.x+(o.w??r),yy=o.y+(o.h??r),pts=[projectGolf({x,y}),projectGolf({x:xx,y}),projectGolf({x:xx,y:yy}),projectGolf({x,y:yy})];if(o.flag){pts.push(projectGolf(o,105));}return {x1:Math.min(...pts.map(v=>v.x))-25,y1:Math.min(...pts.map(v=>v.y))-35,x2:Math.max(...pts.map(v=>v.x))+25,y2:Math.max(...pts.map(v=>v.y))+25};});
 const rose=golfCompassLayout(rec.path[0],0,camera,course).labels;const safe=p=>(Math.abs(p.x-origin.x)>w/2+42||Math.abs(p.y-origin.y)>h/2+42)&&areas.every(a=>p.x+w/2<a.x1||p.x-w/2>a.x2||p.y+h/2<a.y1||p.y-h/2>a.y2)&&rose.every(v=>Math.abs(p.x-v.x)>w/2+30||Math.abs(p.y-v.y)>h/2+25);
 const {x,y}=selectGuideCandidate(candidates,clearance,safe);if(!safe({x,y})){return;}
 if(d>90)line(ctx,anchor,{x,y},"#fff1a7aa",2);
 ctx.fillStyle="#051c30f5";ctx.strokeStyle="#5ce5ff";ctx.lineWidth=2.5;
 ctx.beginPath();ctx.roundRect(x-w/2,y-h/2,w,h,12);ctx.fill();ctx.stroke();
 ctx.fillStyle="#ffdf32";ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText(label,x,y-(bounce?13:0));
 if(bounce){ctx.font="800 17px system-ui";ctx.fillStyle="#f1f8ff";ctx.fillText("MIT BANDE",x,y+18);}
}
function ball(ctx,position,col="#fff",active=true,haloAllowed=true){const {center,r,footprint}=golfBallGeometry(position);
 poly(ctx,footprint,"#17342155");if(active&&haloAllowed){ctx.save();ctx.strokeStyle="#e4faff9c";ctx.lineWidth=1.2;ctx.setLineDash([3,5]);ctx.beginPath();const halo=projectGolfDisc(position,GOLF_BALL_RADIUS+5);for(const [i,p] of halo.entries()){i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y);}ctx.closePath();ctx.stroke();ctx.restore();}
 if(active&&haloAllowed&&r<8){ctx.save();ctx.strokeStyle="#ffe362";ctx.lineWidth=1.6;ctx.setLineDash([3,5]);ctx.beginPath();ctx.arc(center.x,center.y,13,0,TAU);ctx.stroke();ctx.restore();}oval(ctx,center.x,center.y,r,r,gradient(ctx,center.x,center.y,r,["#ffffff","#f6f7ed","#81948f"]));oval(ctx,center.x,center.y,r*.21,r*.21,col);
 if(active){oval(ctx,center.x-r*.3,center.y-r*.35,r*.18,r*.13,"#ffffffaa");}
}
// Depth masking only where a raised, physically solid face is genuinely in
// front of the sphere. The cached scene supplies its original material pixels.
function drawGroundLayer(ctx,layer){if(layer.width===W&&layer.height===H)ctx.drawImage(layer,0,0);else ctx.drawImage(layer,0,0,W,H);}
function occludeBall(ctx,back,course,position){const {ground,center,r}=golfBallGeometry(position),p=projectGolf;
 const mask=pts=>{const left=Math.min(...pts.map(v=>v.x)),right=Math.max(...pts.map(v=>v.x)),top=Math.min(...pts.map(v=>v.y)),bottom=Math.max(...pts.map(v=>v.y));if(left>center.x+r||right<center.x-r||top>center.y+r||bottom<center.y-r){return;}ctx.save();ctx.beginPath();ctx.rect(center.x-r-1,center.y-r-1,2*r+2,2*r+2);ctx.clip();clipPoly(ctx,pts);drawGroundLayer(ctx,back);ctx.restore();};
 const edgeFront=(a,b)=>{const u=p(a),v=p(b),dx=v.x-u.x,dy=v.y-u.y,t=Math.max(0,Math.min(1,((ground.x-u.x)*dx+(ground.y-u.y)*dy)/(dx*dx+dy*dy||1)));return u.y+t*dy>ground.y+1;};
 const b=course.bounds??{x:28,y:28,w:944,h:544},boundary=course.boundary?.length>=3?course.boundary:[{x:b.x,y:b.y},{x:b.x+b.w,y:b.y},{x:b.x+b.w,y:b.y+b.h},{x:b.x,y:b.y+b.h}],outside=golfRailOutline(boundary);
 if(!course.openEdges){for(let i=0;i<boundary.length;i++){const j=(i+1)%boundary.length,a=boundary[i],b=boundary[j];if(!edgeFront(a,b)){continue;}mask([p(a),p(b),p(b,12),p(a,12)]);mask([p(a,12),p(b,12),p(outside[j],12),p(outside[i],12)]);}}
 for(const [items,height] of [[course.walls??[],WALL_HEIGHT],[course.slingshots??[],9]]){for(const o of items){const q={x:o.x+o.w/2,y:o.y+o.h/2};if(p(q).y<=ground.y){continue;}const corners=[o,{x:o.x+o.w,y:o.y},{x:o.x+o.w,y:o.y+o.h},{x:o.x,y:o.y+o.h}];mask(corners.map(v=>p(v,height)));for(let i=0;i<4;i++){const j=(i+1)%4;mask([p(corners[i]),p(corners[j]),p(corners[j],height),p(corners[i],height)]);}}}
 for(const o of course.bumpers??[]){if(p(o).y<=ground.y){continue;}const low=projectGolfDisc(o,o.r),top=projectGolfDisc(o,o.r,10);mask(top);for(let i=0;i<low.length;i++){const j=(i+1)%low.length;mask([low[i],low[j],top[j],top[i]]);}}
}
function contactEffect(ctx,swing){const e=swing?.event,age=swing?.eventAge;if(!e||!Number.isFinite(e.x)||!Number.isFinite(e.y)||!(age>=0&&age<220)){return;}const solid=["wall","bumper","slingshot"].includes(e.type),water=e.type==="water";if(!solid&&!water){return;}const q=projectGolf(e,solid?GOLF_BALL_RADIUS:0),f=age/220;
 ctx.save();ctx.globalAlpha=(1-f)*.8;ctx.strokeStyle=water?"#a7f5ff":"#fff2bd";ctx.lineWidth=1.6;ctx.beginPath();ctx.ellipse(q.x,q.y,(3+f*10)*q.s,(2+f*6)*q.s,0,0,TAU);ctx.stroke();for(let i=0;i<4;i++){const a=i*TAU/4+.5;line(ctx,{x:q.x+Math.cos(a)*(3+f*7),y:q.y+Math.sin(a)*(2+f*4)},{x:q.x+Math.cos(a)*(5+f*13),y:q.y+Math.sin(a)*(3+f*7)},water?"#a7f5ff":"#ffdf95",1.1);}if(water){for(let i=0;i<8;i++){const a=i*TAU/8,drop={x:e.x+Math.cos(a)*12*f,y:e.y+Math.sin(a)*12*f},v=projectGolf(drop,Math.sin(f*Math.PI)*(5+i%3*3));oval(ctx,v.x,v.y,1.6,2.4,"#e1ffff");}}ctx.restore();}
function golfer(ctx,origin,dir,{phase,progress=0,shot},color,frames){
 const putt=["sb","db"].includes(shot.bed);
 const base=projectGolf(origin),s=base.s*.98;const side=dir?.x<-.2?1:-1;let a=0;if(phase==="backswing"){a=-Math.sin(progress*Math.PI*.5);}else if(phase==="strike"){a=-1+2*progress;}else if(phase==="finish"){a=.8*(1-progress);}
 const x=base.x+side*35*s,y=base.y+18*s;const atlas=frames?.(color);if(atlas){const size=158*s,cell=(atlas.naturalWidth??atlas.width)/2,p=putt?Number(phase==="strike")*2:(({backswing:1,strike:2,roll:3,finish:3})[phase]??0);const mirror=side===1?-1:1;
 const footX=base.x+mirror*(.46875-.736)*size,footY=base.y+(.953125-.942)*size;
 ctx.save();ctx.translate(footX+20*s,footY+10*s);ctx.rotate(.31);const shade=ctx.createRadialGradient(0,0,1,0,0,34*s);shade.addColorStop(0,"#19301c78");shade.addColorStop(1,"#19301c00");oval(ctx,0,0,36*s,10*s,shade);ctx.restore();oval(ctx,footX,footY,18*s,5*s,"#1c2e2852");ctx.save();ctx.translate(base.x,base.y);ctx.scale(mirror,1);ctx.drawImage(atlas,(p%2)*cell,Math.floor(p/2)*cell,cell,cell,-.736*size,-.942*size,size,size);ctx.restore();return;}
 oval(ctx,x,y,23*s,9*s,"#243c2f59");
 function limb(x1,y1,x2,y2,w,c,light){line(ctx,{x:x+x1*s,y:y+y1*s},{x:x+x2*s,y:y+y2*s},c,w*s);line(ctx,{x:x+(x1-1)*s,y:y+y1*s},{x:x+(x2-1)*s,y:y+y2*s},light,w*s*.37);}
 limb(-8,-44,-13,-5,13,"#263e4d","#667b8a");limb(8,-44,16,-7,14,"#293e47","#566675");limb(-13,-3,-5,-3,10,"#e7e8da","#fff");limb(16,-3,24,-3,10,"#e6e9df","#fff");
 const lean=a*7*side;oval(ctx,x+lean*s,y-65*s,19*s,26*s,gradient(ctx,x+lean*s,y-66*s,29*s,[color,color,"#293e37"]));
 limb(-13+lean,-75,-7+side*a*10,-54,10,"#d0a47d","#f0c6a0");limb(13+lean,-75,side*9+side*a*10,-54,10,"#b88d6e","#efbc91");
 oval(ctx,x+lean*s,y-99*s,12*s,15*s,gradient(ctx,x+lean*s,y-99*s,15*s,["#ffcf9c","#d19a72","#8f5f46"]));oval(ctx,x+lean*s,y-109*s,14*s,8*s,color);line(ctx,{x:x+lean*s,y:y-107*s},{x:x+(lean+side*14)*s,y:y-103*s},"#d6e0d0",4*s);
 const hands={x:x+(side*8+side*a*10)*s,y:y-52*s};
 let head=base;if(phase==="backswing"){head={x:base.x-(dir?.x??1)*32*s,y:base.y-(dir?.y??0)*24*s-23*s};}else if(phase==="strike"){head={x:base.x+(dir?.x??1)*a*18*s,y:base.y+(dir?.y??0)*a*12*s};}
 line(ctx,hands,head,"#354550",5*s);line(ctx,hands,head,"#d6e5e9",2.5*s);line(ctx,{x:head.x-7*s,y:head.y},{x:head.x+9*s,y:head.y},"#49565a",7*s);oval(ctx,hands.x,hands.y,5*s,5*s,"#e0ad84");
}

// Camera is presentation only. The same transform covers scenery, colliders,
// physical samples, guide, ball and contact masks. Reduced motion keeps overview.
export function golfCamera(course,pos,rec,reduced,swing){return navigationCamera(course,pos,rec,{reduced,swing});}
// Prefer keeping numeric labels off visible obstacle footprints. Preserve
// the exact physical ray even if a crowded course has no fully clear label spot.
function compassObstacles(course,camera){
 if(!course)return [];
 const bounds=pts=>({x1:Math.min(...pts.map(v=>v.x)),x2:Math.max(...pts.map(v=>v.x)),y1:Math.min(...pts.map(v=>v.y)),y2:Math.max(...pts.map(v=>v.y))});
 return [[course.walls,28],[course.water,0],[course.bumpers,10],[course.ramps,0],[course.spinners,0],[course.slingshots,9],[course.tunnels,0]].flatMap(([items,height])=>(items??[]).map(o=>{
  if(o.r)return bounds([...projectGolfDisc(o,o.r,0,camera),...projectGolfDisc(o,o.r,height,camera)]);
  const corners=[o,{x:o.x+o.w,y:o.y},{x:o.x+o.w,y:o.y+o.h},{x:o.x,y:o.y+o.h}];return bounds(corners.flatMap(v=>[camera.project(v),camera.project(v,height)]));
 }));
}
const avoidsCompassBox=(v,b)=>v.x+31<b.x1||v.x-31>b.x2||v.y+24<b.y1||v.y-24>b.y2;
export function golfCompassLayout(pos,orientation,camera,course){
 const p=camera.project??projectGolf,ball=p(pos),center=ball,r=ROSE_RADIUS,cup=course&&p(course.hole),flag=course&&flagGeometry(course.hole,camera),labels=[];
 const obstacles=compassObstacles(course,camera),cupBox=course&&projectGolfDisc(course.hole,course.hole.r??23,0,camera),box=cupBox&&{x1:Math.min(...cupBox.map(v=>v.x)),x2:Math.max(...cupBox.map(v=>v.x)),y1:Math.min(...cupBox.map(v=>v.y)),y2:Math.max(...cupBox.map(v=>v.y))};
 for(const [i,number] of numbers.entries()){const a=i*Math.PI/10,at=d=>({number,x:center.x+Math.sin(a)*d,y:center.y-Math.cos(a)*d}),normal=at(r);let best=normal;
  if(course){const inside=v=>v.x>=275&&v.x<=1285&&v.y>=115&&v.y<=785;const clear=v=>{const cupClear=v.x+31<box.x1||v.x-31>box.x2||v.y+24<box.y1||v.y-24>box.y2;const flagClear=v.x+31<flag.top.x||v.x-31>flag.top.x+flag.w||v.y+24<flag.top.y||v.y-24>flag.top.y+flag.h;const poleClear=Math.abs(v.x-cup.x)>32||v.y+24<flag.top.y||v.y-24>cup.y;return cupClear&&flagClear&&poleClear&&labels.every(q=>Math.abs(v.x-q.x)>48||Math.abs(v.y-q.y)>38);};
   const candidates=[r,r+28,r+56,r+84,r+112,r+140,r-28,r-52].map(at).filter(v=>inside(v)&&clear(v));
   best=candidates.find(v=>obstacles.every(b=>avoidsCompassBox(v,b)))??candidates[0]??normal;}
  labels.push(best);
 }
 return{ball,center,labels};
}
function drawCompass(ctx,pos,course,camera,rec){const {center,labels}=golfCompassLayout(pos,course.orientation??0,camera,course),selectedNumber=Number(rec?.shot?.number??rec?.number);
 for(const v of labels){const selected=selectedNumber===v.number;line(ctx,{x:center.x+(v.x-center.x)*.45,y:center.y+(v.y-center.y)*.45},{x:center.x+(v.x-center.x)*.78,y:center.y+(v.y-center.y)*.78},selected?"#ffdb25":"#ffffffb0",selected?4:1.6);ctx.font=(selected?"950 49":"850 36")+"px system-ui";ctx.textAlign="center";ctx.textBaseline="middle";ctx.lineWidth=5;ctx.strokeStyle="#102331";ctx.strokeText(v.number,v.x,v.y);ctx.fillStyle=selected?"#ffdb25":"white";ctx.fillText(v.number,v.x,v.y);}
}
function golfTrail(ctx,swing,course){const path=swing?.trail,fire=swing?.shot?.bed==="triple",wind=swing?.shot?.bed==="double";if(!path||path.length<2||(!fire&&!wind))return;
 const points=path.slice(fire?-12:-23).map(p=>projectGolf(p,GOLF_BALL_RADIUS));ctx.save();const b=course.bounds??{x:28,y:28,w:944,h:544},edge=course.boundary?.map(p=>projectGolf(p))??shape(b);ctx.beginPath();for(const polyline of [edge,...(course.walls??[]).map(o=>shape(o)),...(course.bumpers??[]).map(o=>projectGolfDisc(o,o.r)),...(course.water??[]).map(o=>shape(o))]){polyline.forEach((v,i)=>i?ctx.lineTo(v.x,v.y):ctx.moveTo(v.x,v.y));ctx.closePath();}ctx.clip("evenodd");for(let i=1;i<points.length;i++){const f=i/(points.length-1),a=points[i-1],b=points[i],w=fire?2+5*f:2+9*f;if(Math.hypot(b.x-a.x,b.y-a.y)<.2){continue;}ctx.globalAlpha=f*.45;line(ctx,a,b,fire?"#ff6824":"#67d9ff",w*2);ctx.globalAlpha=f*.82;line(ctx,a,b,fire?"#ffcf56":"#e8ffff",w*.65);if(i%3===0){const dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy),off=Math.sin(i*2.7)*w*1.1,v={x:a.x-dy/d*off,y:a.y+dx/d*off};ctx.globalAlpha=f*.65;if(fire){oval(ctx,v.x,v.y,2.1,2.1,"#ffac34");}else{line(ctx,v,{x:v.x-dx/d*11,y:v.y-dy/d*11},"#bcf5ff",1.7);}}}ctx.restore();}
function inwardDirection(course,origin,dir,camera){const angle=camera.angle*Math.PI/180,cos=Math.cos(angle),sin=Math.sin(angle),preferred=dir.x*cos-dir.y*sin<-.2?1:-1;
 const inside=side=>{const x=origin.x+cos*side*42.2+sin*2/camera.pitch,y=origin.y-sin*side*42.2+cos*2/camera.pitch;if(course.boundary){return golfBoundaryClearance({x,y},course.boundary,11);}const b=course.bounds??{x:28,y:28,w:944,h:544};return x>=b.x+11&&x<=b.x+b.w-11&&y>=b.y+11&&y<=b.y+b.h-11;};
 return{x:-(inside(preferred)||!inside(-preferred)?preferred:-preferred),y:dir.y};}
export function createGolfScene(doc,getResourceText,onStatus=()=>{},initialGraphicsMode="quality"){
 const canvas=doc.createElement("canvas");canvas.width=W;canvas.height=H;canvas.setAttribute("role","img");canvas.setAttribute("aria-label","Perspektivische Minigolfbahn");const ctx=canvas.getContext("2d");const back=doc.createElement("canvas");const bg=back.getContext("2d");let graphicsMode=isGolfGraphicsMode(initialGraphicsMode)?initialGraphicsMode:"quality",fallbackSky=null,fallbackTheme=null,old,last,staticKey="",lastCamera,transitionStart,lastPhase,lastCourse,missReady,disposed=false,high=false,idleFrame=null,lastPaint=0;
 const win=doc.defaultView,media=win?.matchMedia?.("(prefers-reduced-motion: reduce)");
 function resizeGround(layer,context){const scale=graphicsMode==="performance"?PERFORMANCE_SCALE:1;layer.width=Math.round(W*scale);layer.height=Math.round(H*scale);if(scale!==1)context.setTransform(scale,0,0,scale,0,0);}
 function configureGraphics(){resizeGround(back,bg);fallbackSky=null;fallbackTheme=null;old=null;staticKey="";canvas.dataset.mgGraphics=graphicsMode;canvas.dataset.mgGroundSize=back.width+"x"+back.height;}
 configureGraphics();
 function setGraphicsMode(mode){if(disposed||!isGolfGraphicsMode(mode)){return false;}if(mode!==graphicsMode){stopIdle();graphicsMode=mode;configureGraphics();}return true;}
 const visible=()=>canvas.isConnected&&canvas.getClientRects().length>0;
 function idleTick(time){idleFrame=null;if(disposed||media?.matches||!last||last[4]||last[1].status==="paused"||last[1].status==="series-over"||!visible()){return;}if(time-lastPaint>=83){draw(...last);}else{idleFrame=win.requestAnimationFrame(idleTick);}}
 function stopIdle(){if(idleFrame!==null){win?.cancelAnimationFrame(idleFrame);idleFrame=null;}}const mats={},frames={},backgrounds={},tints=new Map();
 function refresh(){old=null;staticKey="";tints.clear();if(last&&!disposed&&canvas.isConnected){draw(...last);}}
 const load=(uri,callback)=>{const img=doc.createElement("img");img.onload=()=>{if(!disposed&&!high){callback?.(img);refresh();}};img.src=uri;return img;};
 backgrounds.alpine=load(FALLBACK_ART.alpine);frames.atlas=load(FALLBACK_ART.golfer);frames.mask=load(FALLBACK_ART.mask);
 load(FALLBACK_ART.materialAtlas,atlas=>{const cell=atlas.naturalHeight;for(const [i,name] of ["grass","wood","rock"].entries()){const c=doc.createElement("canvas");c.width=c.height=cell;c.getContext("2d").drawImage(atlas,i*cell,0,cell,cell,0,0,cell,cell);mats[name]=c;}});
 onStatus(typeof getResourceText==="function"?"loading":"fallback");
 void getMiniGolfArt(doc,getResourceText).then(result=>{if(disposed){return;}if(!result.ok){onStatus("fallback");return;}
  high=true;for(const k of ["alpine","tropical","canyon","clockwork","neon"]){if(result.data[k]){backgrounds[k]=result.data[k];}}for(const k of ["grass","wood","rock"]){mats[k]=result.data[k];}frames.atlas=result.data.golfer;frames.mask=result.data.mask;onStatus("verified");refresh();
 });
 function tint(color){const a=frames.atlas,m=frames.mask;if(!a?.complete||!a.naturalWidth){return null;}if(!m?.complete||!m.naturalWidth){return a;}if(tints.has(color)){return tints.get(color);}
  const c=doc.createElement("canvas");c.width=a.naturalWidth;c.height=a.naturalHeight;const g=c.getContext("2d");g.drawImage(a,0,0);const im=g.getImageData(0,0,c.width,c.height);g.clearRect(0,0,c.width,c.height);g.drawImage(m,0,0,c.width,c.height);const mask=g.getImageData(0,0,c.width,c.height).data,rgb=[1,3,5].map(i=>Number.parseInt(color.slice(i,i+2),16));
  for(let i=0;i<im.data.length;i+=4){const f=mask[i]/255;if(!f||!im.data[i+3]){continue;}const lum=(im.data[i]*.3+im.data[i+1]*.59+im.data[i+2]*.11)/255;for(let k=0;k<3;k++){im.data[i+k]=im.data[i+k]*(1-f)+Math.min(255,rgb[k]*(lum*.9+.2))*f;}}
  g.putImageData(im,0,0);tints.set(color,c);return c;
 }
 function cameraFor(course,pos,rec,reduced,swing){
  const phase=swing?.phase??"ready";
  if(lastCourse!==course){lastCamera=null;transitionStart=null;lastPhase=null;lastCourse=course;}
  if(phase!==lastPhase){transitionStart=lastCamera;if(swing?.shot?.bed==="miss"&&phase==="strike"){missReady=lastCamera;}lastPhase=phase;}
  let camera=golfCamera(course,pos,rec,reduced,swing);
  if(!reduced&&phase==="backswing"){const target=golfCamera(course,pos,null,false,{...swing,progress:1});camera=blendGolfCamera(course,transitionStart,target,Math.min(1,swing.progress*1.35));}
  else if(!reduced&&swing?.shot?.bed==="miss"){if(phase==="strike"){camera=blendGolfCamera(course,missReady,camera,Math.min(1,swing.progress*2));}else if(phase==="finish"&&missReady){camera=blendGolfCamera(course,transitionStart,missReady,swing.progress);}}
  else if(!reduced&&phase==="settle"){const target=golfCamera(course,pos,rec,false);camera=blendGolfCamera(course,transitionStart,target,swing.progress);}
  lastCamera=camera;camera.fast=Boolean(swing&&swing.phase!=="settle");return camera;
 }
 function draw(course,state,rec,position,swing,cameraRecommendation){stopIdle();last=[course,state,rec,position,swing,cameraRecommendation];lastPaint=win?.performance?.now()??0;const moving=!media?.matches&&state.status!=="paused"&&state.status!=="series-over";
 if(moving&&!swing&&win?.requestAnimationFrame&&visible()){idleFrame=win.requestAnimationFrame(idleTick);}
 const index=state.activePlayerIndex??0,players=state.players??[],score=state.scores[index],pos=position??score?.position??course.start,origin=swing?.origin??pos;
 const camera=cameraFor(course,pos,cameraRecommendation??rec,Boolean(media?.matches),swing);activeCamera=camera;try{canvas.dataset.mgZoom=camera.z.toFixed(3);canvas.dataset.mgOrientation=String(course.orientation??0);canvas.dataset.mgBearing=String(camera.angle);canvas.dataset.mgPitch=String(camera.pitch);canvas.dataset.mgPhase=swing?.phase??"ready";const bp=camera.project(pos);canvas.dataset.mgBallX=String(bp.x);canvas.dataset.mgBallY=String(bp.y);canvas.dataset.mgTrail=swing?.trail?.length>2?({double:"wind",triple:"fire"})[swing.shot.bed]??"":"";
 const key=[camera.focus.x,camera.focus.y,camera.x,camera.y,camera.scale,camera.pitch,camera.angle,camera.fast].join(":");if(old!==course||staticKey!==key){const backdrop=backgrounds[course.theme];if(ready(backdrop)){fallbackSky=null;fallbackTheme=null;bg.drawImage(backdrop,0,0,W,H);}else{if(!fallbackSky){fallbackSky=doc.createElement("canvas");resizeGround(fallbackSky,fallbackSky.getContext("2d"));}if(fallbackTheme!==course.theme){sky(fallbackSky.getContext("2d"),course.theme);fallbackTheme=course.theme;}drawGroundLayer(bg,fallbackSky);}ground(bg,course,mats,graphicsMode==="performance");old=course;staticKey=key;}ctx.save();drawGroundLayer(ctx,back);drawFixtureMotion(ctx,course,moving?lastPaint/1000:0,swing);guidePath(ctx,rec,course,camera);golfTrail(ctx,swing,course);
 otherBalls(state,players,index);
 if(!score?.holed||position){drawActive(course,players,index,origin,pos,swing,camera);}
 ctx.restore();if(!swing&&!score?.holed){drawCompass(ctx,pos,course,camera,rec);}}finally{activeCamera=null;}
 }
 function otherBalls(state,players,index){for(let i=0;i<players.length;i++){const o=state.scores[i];if(i!==index&&o.position&&!o.holed){ctx.save();ctx.globalAlpha=.5;ball(ctx,o.position,players[i].color??"#fff",false);ctx.restore();}}
 }
 function drawActive(course,players,index,origin,pos,swing,camera){const dx=course.hole.x-origin.x,dy=course.hole.y-origin.y,len=Math.hypot(dx,dy)||1;
 const dir=swing?.direction??{x:dx/len,y:dy/len};if(swing&&swing.phase!=="settle"){golfer(ctx,origin,inwardDirection(course,origin,dir,camera),swing,players[index]?.color??"#51d9ef",tint);}

 ball(ctx,pos,players[index]?.color,true,!swing);occludeBall(ctx,back,course,pos);contactEffect(ctx,swing);if(swing?.impact>0){const p=projectGolf(origin);const putt=["sb","db"].includes(swing.shot.bed);ctx.strokeStyle=putt?"#a6f2ff":"#ffef80";ctx.lineWidth=putt?1.7:3;ctx.beginPath();ctx.ellipse(p.x,p.y,(putt?7:15)+(1-swing.impact)*(putt?10:23),(putt?4:9)+(1-swing.impact)*(putt?5:9),0,0,TAU);ctx.stroke();}
 }
 return {canvas,draw,setGraphicsMode,dispose(){disposed=true;stopIdle();last=null;fallbackSky=null;fallbackTheme=null;tints.clear();}};
}
