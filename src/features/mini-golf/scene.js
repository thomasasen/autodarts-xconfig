import {GOLF_BALL_RADIUS} from "../../domain/mini-golf-physics.js";
import {FALLBACK_ART,getMiniGolfArt} from "./art-loader.js";
const W=1600,H=900, TAU=2*Math.PI;
const numbers=[20,1,18,4,13,6,10,15,2,17,3,19,7,16,8,11,14,9,12,5];
export function projectGolf(p,z=0){const t=p.y/600,s=.77+.39*t;return{x:800+(p.x-500)*s-52*(t-.5),y:170+t*505-(p.x-500)*.12-z*s,s};}
// Rail width is wholly outside the exact physical boundary (interior line).
export function golfRailOutline(boundary,width=9){
 const area=boundary.reduce((sum,v,i)=>{const w=boundary[(i+1)%boundary.length];return sum+v.x*w.y-v.y*w.x;},0),sign=area>=0?1:-1;
 const normal=(a,b)=>{const x=b.x-a.x,y=b.y-a.y,d=Math.hypot(x,y)||1;return{x:sign*y/d,y:-sign*x/d};};
 return boundary.map((v,i)=>{const a=normal(boundary[(i+boundary.length-1)%boundary.length],v),b=normal(v,boundary[(i+1)%boundary.length]),d=Math.max(.35,1+a.x*b.x+a.y*b.y);return{x:v.x+(a.x+b.x)*width/d,y:v.y+(a.y+b.y)*width/d};});
}
export function projectGolfDisc(center,r,z=0){return Array.from({length:36},(_,i)=>{const a=i*TAU/36;return projectGolf({x:center.x+Math.cos(a)*r,y:center.y+Math.sin(a)*r},z);});}
export function golfBallGeometry(position){const ground=projectGolf(position),center=projectGolf(position,GOLF_BALL_RADIUS);return {ground,center,r:GOLF_BALL_RADIUS*ground.s,footprint:projectGolfDisc(position,GOLF_BALL_RADIUS)};}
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
function tile(ctx,img,pts,scale=1,angle=0){if(!ready(img)){return false;}ctx.save();clipPoly(ctx,pts);const pattern=ctx.createPattern(img,"repeat");if(pattern){pattern.setTransform(new DOMMatrix().rotate(angle).scale(scale));ctx.fillStyle=pattern;ctx.fillRect(0,0,W,H);}ctx.restore();return Boolean(pattern);}
function drawCliff(ctx,edge,cliff,theme,mats,r){
 oval(ctx,800,837,640,55,"#153f4350");
 const mass=edge.map((v,i)=>({x:800+(v.x-800)*(.85+.035*Math.sin(i*.35)),y:v.y+118+(v.y-250)*.06+12*Math.sin(i*.45)+5*Math.sin(i*1.8)}));
 for(let i=0;i<edge.length;i++){
   const j=(i+1)%edge.length,face=[edge[i],edge[j],mass[j],mass[i]];
   poly(ctx,face,cliff);
   if(theme==="neon"){const a=edge[i],b=edge[j],c=mass[j],d=mass[i],g=ctx.createLinearGradient(0,(a.y+b.y)*.5,0,(c.y+d.y)*.5);g.addColorStop(0,"#293854");g.addColorStop(.24,"#475675");g.addColorStop(.55,"#162238");g.addColorStop(1,"#080f20");poly(ctx,face,g,"#6e88a436",.6);line(ctx,{x:a.x+(d.x-a.x)*.18,y:a.y+(d.y-a.y)*.18},{x:b.x+(c.x-b.x)*.18,y:b.y+(c.y-b.y)*.18},i%3?"#1ab3eac7":"#d14affaa",2.5);continue;}
   const covered=tile(ctx,mats.rock,face,.78+.025*Math.sin(i*.4),Math.sin(i*.45)*7);
   if(covered){const top=(edge[i].y+edge[j].y)/2,bottom=(mass[i].y+mass[j].y)/2,g=ctx.createLinearGradient(0,top,0,bottom);g.addColorStop(0,"#17282170");g.addColorStop(.21,edge[j].x<edge[i].x?"#ffdca515":"#071b3459");g.addColorStop(.65,"#08191e17");g.addColorStop(1,"#081f2b86");poly(ctx,face,g);if(theme==="canyon"){poly(ctx,face,"#a64f2391");}if(theme==="clockwork"){poly(ctx,face,"#bc9d5a28");}}
   else{ctx.save();clipPoly(ctx,face);for(let n=0;n<Math.max(3,Math.round(Math.hypot(edge[j].x-edge[i].x,edge[j].y-edge[i].y)/8));n++){const u=r(),v=r(),x=edge[i].x+(edge[j].x-edge[i].x)*u+(mass[i].x-edge[i].x)*v,y=edge[i].y+(edge[j].y-edge[i].y)*u+(mass[i].y-edge[i].y)*v,w=18+r()*50,h=18+r()*46;poly(ctx,[{x:x-w*.6,y:y-h*.24},{x:x+w*.3,y:y-h*.42},{x:x+w*.58,y:y+h*.12},{x:x+w*.08,y:y+h*.52},{x:x-w*.5,y:y+h*.34}],["#64717a","#8b9290","#4b5660","#716d5f","#9a9282","#444c51"][n%6],"#293f4844",1);}ctx.restore();}
 }
}
function drawTurf(ctx,edge,p,b,theme,mats,r){
 const a=p({x:b.x,y:b.y}),d=p({x:b.x,y:b.y+b.h});
 poly(ctx,edge,"#344b2e","#283f28",10);ctx.save();clipPoly(ctx,edge);
 const g=ctx.createLinearGradient(0,a.y,0,d.y);g.addColorStop(0,theme==="neon"?"#2c6277":"#81bd41");g.addColorStop(.55,theme==="neon"?"#377f79":"#80b935");g.addColorStop(1,theme==="neon"?"#204558":"#4d8c28");ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
 if(ready(mats.grass)){for(let y=b.y;y<b.y+b.h;y+=46){const y2=Math.min(b.y+b.h,y+46),z1=p({x:b.x,y}),z2=p({x:b.x+b.w,y}),z3=p({x:b.x+b.w,y:y2}),z4=p({x:b.x,y:y2});ctx.save();clipPoly(ctx,[z1,z2,z3,z4]);const pat=ctx.createPattern(mats.grass,"repeat");if(pat){pat.setTransform(new DOMMatrix().translate(z1.x,z1.y).scale(z1.s*.7,z1.s*.48));ctx.fillStyle=pat;ctx.fillRect(0,0,W,H);}ctx.restore();}ctx.save();ctx.globalAlpha=.22;ctx.fillStyle=g;ctx.fillRect(0,0,W,H);ctx.restore();}
 for(let i=0;i<7;i++){const v=p({x:b.x+r()*b.w,y:b.y+r()*b.h}),rad=65+r()*150,g=ctx.createRadialGradient(v.x,v.y,0,v.x,v.y,rad);g.addColorStop(0,i%2?"#fbe99518":"#23452220");g.addColorStop(1,"#00000000");ctx.fillStyle=g;ctx.fillRect(v.x-rad,v.y-rad,rad*2,rad*2);}for(let i=0;i<12;i++){const yy=b.y+b.h*i/12,yy2=yy+b.h/24;poly(ctx,[p({x:b.x,y:yy}),p({x:b.x+b.w,y:yy}),p({x:b.x+b.w,y:yy2}),p({x:b.x,y:yy2})],"#f2f6d20c");}
 for(let i=0;i<(ready(mats.grass)?3500:23000);i++){const xx=b.x+r()*b.w,yy=b.y+r()*b.h,s=p({x:xx,y:yy});ctx.fillStyle=["#1d501d45","#d1eb765c","#5680207a"][i%3];ctx.fillRect(s.x,s.y,1.3+s.s*r()*1.7,.6+s.s*r()*2);}
 if(theme==="neon"){ctx.fillStyle="#2637978a";ctx.fillRect(0,0,W,H);}else if(theme==="canyon"){ctx.fillStyle="#dcc4812b";ctx.fillRect(0,0,W,H);}else if(theme==="tropical"){ctx.fillStyle="#00c88a12";ctx.fillRect(0,0,W,H);}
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
function drawWater(ctx,course,p,r){
 for(const o of course.water??[]){
  const e=shape(o),top=e[0].y,bottom=e[2].y,g=ctx.createLinearGradient(0,top,0,bottom);
  g.addColorStop(0,"#3caac4");g.addColorStop(.58,"#147d97");g.addColorStop(1,"#13566b");poly(ctx,e,g);ctx.save();clipPoly(ctx,e);poly(ctx,e,"#00000000","#183d42",8);poly(ctx,e,"#00000000","#83b0a7",2);ctx.restore();
  ctx.save();clipPoly(ctx,e);for(let i=0;i<80;i++){const x=o.x+r()*o.w,y=o.y+r()*o.h;line(ctx,p({x,y}),p({x:Math.min(x+8+r()*18,o.x+o.w),y}),i%3?"#d2ffff39":"#0b54667c",.7+r()*1.5);}ctx.restore();
 }
}
function drawWall(ctx,o,p,theme,mats){
  const e=shape(o),top=shape(o,18),side1=[e[1],e[2],top[2],top[1]],side2=[e[2],e[3],top[3],top[2]],rock=theme==="alpine"||theme==="canyon",stoneTop=theme==="canyon"?"#bd8863":"#a39c88";
  poly(ctx,e.map(v=>({x:v.x+8,y:v.y+7})),"#17362155");poly(ctx,side1,rock?"#615851":"#684525");poly(ctx,side2,rock?"#78716a":"#85532e");
  if(tile(ctx,rock?mats.rock:mats.wood,side2,.5)){poly(ctx,side2,"#13272a40");}
  if(tile(ctx,rock?mats.rock:mats.wood,side1,.5)){poly(ctx,side1,"#081d2855");}
  poly(ctx,top,rock?stoneTop:"#b68b56",rock?"#c5b9a2":"#deb178",1);if(tile(ctx,rock?mats.rock:mats.wood,top,.64)){poly(ctx,top,theme==="canyon"?"#bc632952":"#fff4c719");}ctx.save();clipPoly(ctx,top);for(let n=1;n<4;n++){const x=o.x+o.w*n/4;line(ctx,p({x,y:o.y},18),p({x,y:o.y+o.h},18),rock?"#493b3055":"#69442561",1);}ctx.restore();line(ctx,e[1],e[2],"#312e26",1.2);line(ctx,e[2],e[3],"#312e26",1.2);
}
function drawWalls(ctx,course,p,theme,mats){
 for(const o of course.walls??[]){drawWall(ctx,o,p,theme,mats);}
}
function drawBoosts(ctx,course,p,theme){
 // The exact collision faces are projected from world coordinates. Decorative
 // highlights are clipped to their physical footprints, with no phantom solid area.
 function boostArrow(o,kind){const cx=o.x+o.w/2,cy=o.y+o.h/2,dx=kind==="sling"?o.vx:o.ax,dy=kind==="sling"?o.vy:o.ay,len=Math.hypot(dx??0,dy??0)||1,ux=(dx??0)/len,uy=(dy??0)/len,m=Math.min(o.w,o.h)*.31;
  for(let j=-1;j<=1;j++){const v={x:cx+ux*j*m,y:cy+uy*j*m};poly(ctx,[p({x:v.x+ux*m*.63,y:v.y+uy*m*.63},.5),p({x:v.x-uy*m*.5-ux*m*.25,y:v.y+ux*m*.5-uy*m*.25},.5),p({x:v.x+uy*m*.5-ux*m*.25,y:v.y-ux*m*.5-uy*m*.25},.5)],"#fff3b1");}}
 for(const o of course.slingshots??[]){const e=shape(o),top=shape(o,9);poly(ctx,[e[2],e[3],top[3],top[2]],"#503456");poly(ctx,[e[1],e[2],top[2],top[1]],"#734884");poly(ctx,top,"#b46acb","#d5a8e4",1);ctx.save();clipPoly(ctx,top);for(let n=0;n<4;n++){const y=o.y+o.h*(n+1)/5;line(ctx,p({x:o.x,y},9),p({x:o.x+o.w,y},9),"#f0a3ff88",2);}ctx.restore();poly(ctx,e,"#00000000","#744e8b",1);}
 for(const o of course.ramps??[]){const e=shape(o),g=ctx.createLinearGradient(e[0].x,e[0].y,e[2].x,e[2].y);g.addColorStop(0,theme==="neon"?"#5fa5b2":"#b0a86c");g.addColorStop(1,theme==="neon"?"#18445d":"#586247");poly(ctx,e,g);ctx.save();clipPoly(ctx,e);line(ctx,e[0],e[1],"#f5d399",5);line(ctx,e[3],e[2],"#483f24",5);for(let j=0;j<7;j++){const y=o.y+o.h*(j+1)/8;line(ctx,p({x:o.x,y}),p({x:o.x+o.w,y}),"#2b442855",1.5);}boostArrow(o,"ramp");ctx.restore();poly(ctx,e,"#00000000","#bfac65",1.1);}
}
function drawFixtures(ctx,course,p){
 for(const o of course.bumpers??[]){const base=projectGolfDisc(o,o.r),top=projectGolfDisc(o,o.r,10),cap=projectGolfDisc(o,o.r*.78,11),v=p(o,10),z=o.r*v.s;
  poly(ctx,base,"#172c3c");for(let i=0;i<base.length;i++){const j=(i+1)%base.length;poly(ctx,[base[i],base[j],top[j],top[i]],i<18?"#34526d":"#172b4c");}
  poly(ctx,top,gradient(ctx,v.x,v.y,z,["#dceef6","#688ca6","#344869"]),"#879eb4",.8);poly(ctx,cap,gradient(ctx,v.x,v.y,z,["#d5b9ef","#956ac8","#45386e"]));poly(ctx,projectGolfDisc(o,o.r*.52,12),"#5b418c","#dfd2f3",1.1);poly(ctx,base,"#00000000","#233344",1);}
 for(const o of course.spinners??[]){const e=p(o),z=o.r*e.s;poly(ctx,projectGolfDisc(o,o.r),"#203551","#6aced7",1.4);poly(ctx,projectGolfDisc(o,o.r*.82),gradient(ctx,e.x,e.y,z,["#b6edf2","#49a5bd","#375777"]));for(let i=0;i<3;i++){const a=i*TAU/3;line(ctx,e,p({x:o.x+Math.cos(a)*o.r*.65,y:o.y+Math.sin(a)*o.r*.65}),"#e3f3ec",2.7);}oval(ctx,e.x,e.y,3,3,"#f3d9a8");}
 for(const o of course.tunnels??[]){const e=p(o),x=p(o.exit),z=o.r*e.s;poly(ctx,projectGolfDisc(o,o.r),"#757e78","#bac3b4",1);poly(ctx,projectGolfDisc(o,o.r*.83),"#17272a");ctx.strokeStyle="#d4c7a6";ctx.lineWidth=z*.16;ctx.beginPath();ctx.ellipse(e.x,e.y,z*.8,z*.65,0,Math.PI,TAU);ctx.stroke();poly(ctx,projectGolfDisc(o.exit,o.r),"#24474b","#b9d1c5",1.4);ctx.font="800 13px system-ui";ctx.textAlign="center";ctx.fillStyle="#fff6d5";ctx.strokeStyle="#152d24";ctx.lineWidth=3;for(const [v,label] of [[e,"EIN"],[x,"AUS"]]){ctx.strokeText(label,v.x,v.y+z*.8+12);ctx.fillText(label,v.x,v.y+z*.8+12);}}
 const h=p(course.hole);poly(ctx,projectGolfDisc(course.hole,course.hole.r),"#111f18","#d7e8ba",1.8);line(ctx,h,{x:h.x+50*h.s,y:h.y+27*h.s},"#28462c70",5*h.s);line(ctx,h,p(course.hole,104),"#fff5dc",3);const f=p(course.hole,104);poly(ctx,[f,{x:f.x+55*h.s,y:f.y+19*h.s},{x:f.x,y:f.y+38*h.s}],"#f32b28","#b82625",1.3);
}
function drawCliffPlants(ctx,edge,mats,r){
 for(let i=0;i<(ready(mats.rock)?0:12);i++){const k=Math.floor(r()*edge.length),v=edge[k],w=edge[(k+1)%edge.length],u=r(),x=v.x+(w.x-v.x)*u,y=v.y+(w.y-v.y)*u+18;if(w.x>=v.x){continue;}for(let j=0;j<10;j++){const xx=x+(r()-.5)*40,yy=y+r()*12;oval(ctx,xx,yy,3+r()*5,2+r()*3,"#698335");if(j%3===0){oval(ctx,xx,yy-3,3,2,i%2?"#f59ab1":"#fff2a1");}}}
}
function ground(ctx,course,mats={}){
 const p=projectGolf,r=seedRandom(208),b=course.bounds??{x:28,y:28,w:944,h:544},theme=course.theme;
 const boundary=course.boundary?.length>=3?course.boundary:[{x:b.x,y:b.y},{x:b.x+b.w,y:b.y},{x:b.x+b.w,y:b.y+b.h},{x:b.x,y:b.y+b.h}],edge=boundary.map(v=>p(v)),cliff=theme==="canyon"?"#8b613d":"#53606c";
 drawCliff(ctx,edge,cliff,theme,mats,r);
 drawTurf(ctx,edge,p,b,theme,mats,r);
 drawRails(ctx,course,boundary,p,theme,mats);
 drawWater(ctx,course,p,r);
 drawWalls(ctx,course,p,theme,mats);
 drawBoosts(ctx,course,p,theme);
 drawFixtures(ctx,course,p);
 drawCliffPlants(ctx,edge,mats,r);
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
function guidePath(ctx,rec,course){
 if(!rec?.path||rec.path.length<2){return;}
 const path=rec.path.map(p=>projectGolf(p,1)),label=recommendationLabel(rec);
 ctx.beginPath();for(const [i,p] of path.entries()){i&&!rec.pathBreaks?.includes(i)?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y);}
 ctx.strokeStyle="#102b23c9";ctx.lineWidth=9;ctx.stroke();ctx.strokeStyle="#fff1a7";ctx.lineWidth=4.5;ctx.setLineDash([12,10]);ctx.stroke();ctx.setLineDash([]);
 const origin=path[0],distance=p=>Math.hypot(p.x-origin.x,p.y-origin.y);
 const end=path.find(p=>distance(p)>52)??path.at(-1),d=Math.hypot(end.x-origin.x,end.y-origin.y)||1,ux=(end.x-origin.x)/d,uy=(end.y-origin.y)/d;
 if(d>18){const tip={x:origin.x+ux*54,y:origin.y+uy*54};poly(ctx,[tip,{x:tip.x-ux*17-uy*8,y:tip.y-uy*17+ux*8},{x:tip.x-ux*17+uy*8,y:tip.y-uy*17-ux*8}],"#ffd12a","#293520",2);}
 if(!label){return;}const anchor=path.find(p=>distance(p)>255)??path.at(-1),bounce=(rec.events??[]).some(e=>["wall","bumper","slingshot"].includes(e.type));
 ctx.font="950 32px system-ui";const w=ctx.measureText(label).width+36,h=bounce?76:49;
 const candidates=[{x:anchor.x,y:anchor.y-62},{x:anchor.x,y:anchor.y+65},{x:anchor.x,y:anchor.y-140},{x:anchor.x,y:anchor.y+140},{x:origin.x+ux*(155+w*.5),y:origin.y+uy*(155+w*.5)-35},{x:origin.x-uy*(155+w*.5),y:origin.y+ux*(155+w*.5)},{x:origin.x+uy*(155+w*.5),y:origin.y-ux*(155+w*.5)},{x:800,y:128},{x:800,y:730}].map(p=>({x:Math.max(300+w/2,Math.min(1300-w/2,p.x)),y:Math.max(110+h/2,Math.min(770-h/2,p.y))}));
 const clearance=p=>Math.hypot(Math.max(0,Math.abs(p.x-origin.x)-w/2),Math.max(0,Math.abs(p.y-origin.y)-h/2));
 const areas=[...(course.water??[]),...(course.walls??[]),...(course.ramps??[]),...(course.slingshots??[]),...(course.bumpers??[]),...(course.spinners??[]),...(course.tunnels??[]),{...course.hole,r:Math.max(30,course.hole.r??16),flag:true}].map(o=>{
 const r=o.r??0,x=o.x-r,y=o.y-r,xx=o.x+(o.w??r),yy=o.y+(o.h??r),pts=[projectGolf({x,y}),projectGolf({x:xx,y}),projectGolf({x:xx,y:yy}),projectGolf({x,y:yy})];if(o.flag){pts.push(projectGolf(o,105));}return {x1:Math.min(...pts.map(v=>v.x))-25,y1:Math.min(...pts.map(v=>v.y))-35,x2:Math.max(...pts.map(v=>v.x))+25,y2:Math.max(...pts.map(v=>v.y))+25};});
 const safe=p=>areas.every(a=>p.x+w/2<a.x1||p.x-w/2>a.x2||p.y+h/2<a.y1||p.y-h/2>a.y2);
 const {x,y}=selectGuideCandidate(candidates,clearance,safe);
 line(ctx,anchor,{x,y},"#fff1a7aa",2);
 ctx.fillStyle="#051c30f5";ctx.strokeStyle="#5ce5ff";ctx.lineWidth=2.5;
 ctx.beginPath();ctx.roundRect(x-w/2,y-h/2,w,h,12);ctx.fill();ctx.stroke();
 ctx.fillStyle="#ffdf32";ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText(label,x,y-(bounce?13:0));
 if(bounce){ctx.font="800 17px system-ui";ctx.fillStyle="#f1f8ff";ctx.fillText("MIT BANDE",x,y+18);}
}
function ball(ctx,position,col="#fff",active=true,haloAllowed=true){const {center,r,footprint}=golfBallGeometry(position);
 poly(ctx,footprint,"#17342155");if(active&&haloAllowed){ctx.save();ctx.strokeStyle="#e4faff9c";ctx.lineWidth=1.2;ctx.setLineDash([3,5]);ctx.beginPath();const halo=projectGolfDisc(position,GOLF_BALL_RADIUS+5);for(const [i,p] of halo.entries()){i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y);}ctx.closePath();ctx.stroke();ctx.restore();}
 oval(ctx,center.x,center.y,r,r,gradient(ctx,center.x,center.y,r,["#ffffff","#f6f7ed","#81948f"]));oval(ctx,center.x,center.y,r*.21,r*.21,col);
 if(active){oval(ctx,center.x-r*.3,center.y-r*.35,r*.18,r*.13,"#ffffffaa");}
}
// Depth masking only where a raised, physically solid face is genuinely in
// front of the sphere. The cached scene supplies its original material pixels.
function occludeBall(ctx,back,course,position){const {ground,center,r}=golfBallGeometry(position),p=projectGolf;
 const mask=pts=>{const left=Math.min(...pts.map(v=>v.x)),right=Math.max(...pts.map(v=>v.x)),top=Math.min(...pts.map(v=>v.y)),bottom=Math.max(...pts.map(v=>v.y));if(left>center.x+r||right<center.x-r||top>center.y+r||bottom<center.y-r){return;}ctx.save();ctx.beginPath();ctx.rect(center.x-r-1,center.y-r-1,2*r+2,2*r+2);ctx.clip();clipPoly(ctx,pts);ctx.drawImage(back,0,0);ctx.restore();};
 const edgeFront=(a,b)=>{const u=p(a),v=p(b),dx=v.x-u.x,dy=v.y-u.y,t=Math.max(0,Math.min(1,((ground.x-u.x)*dx+(ground.y-u.y)*dy)/(dx*dx+dy*dy||1)));return u.y+t*dy>ground.y+1;};
 const b=course.bounds??{x:28,y:28,w:944,h:544},boundary=course.boundary?.length>=3?course.boundary:[{x:b.x,y:b.y},{x:b.x+b.w,y:b.y},{x:b.x+b.w,y:b.y+b.h},{x:b.x,y:b.y+b.h}],outside=golfRailOutline(boundary);
 if(!course.openEdges){for(let i=0;i<boundary.length;i++){const j=(i+1)%boundary.length,a=boundary[i],b=boundary[j];if(!edgeFront(a,b)){continue;}mask([p(a),p(b),p(b,12),p(a,12)]);mask([p(a,12),p(b,12),p(outside[j],12),p(outside[i],12)]);}}
 for(const [items,height] of [[course.walls??[],18],[course.slingshots??[],9]]){for(const o of items){const q={x:o.x+o.w/2,y:o.y+o.h/2};if(p(q).y<=ground.y){continue;}const corners=[o,{x:o.x+o.w,y:o.y},{x:o.x+o.w,y:o.y+o.h},{x:o.x,y:o.y+o.h}];mask(corners.map(v=>p(v,height)));for(let i=0;i<4;i++){const j=(i+1)%4;mask([p(corners[i]),p(corners[j]),p(corners[j],height),p(corners[i],height)]);}}}
 for(const o of course.bumpers??[]){if(p(o).y<=ground.y){continue;}const low=projectGolfDisc(o,o.r),top=projectGolfDisc(o,o.r,10);mask(top);for(let i=0;i<low.length;i++){const j=(i+1)%low.length;mask([low[i],low[j],top[j],top[i]]);}}
}
function contactEffect(ctx,swing){const e=swing?.event,age=swing?.eventAge;if(!e||!Number.isFinite(e.x)||!Number.isFinite(e.y)||!(age>=0&&age<220)){return;}const solid=["wall","bumper","slingshot"].includes(e.type),water=e.type==="water";if(!solid&&!water){return;}const q=projectGolf(e,solid?GOLF_BALL_RADIUS:0),f=age/220;
 ctx.save();ctx.globalAlpha=(1-f)*.8;ctx.strokeStyle=water?"#a7f5ff":"#fff2bd";ctx.lineWidth=1.6;ctx.beginPath();ctx.ellipse(q.x,q.y,(3+f*10)*q.s,(2+f*6)*q.s,0,0,TAU);ctx.stroke();for(let i=0;i<4;i++){const a=i*TAU/4+.5;line(ctx,{x:q.x+Math.cos(a)*(3+f*7),y:q.y+Math.sin(a)*(2+f*4)},{x:q.x+Math.cos(a)*(5+f*13),y:q.y+Math.sin(a)*(3+f*7)},water?"#a7f5ff":"#ffdf95",1.1);}ctx.restore();}
function golfer(ctx,origin,dir,phase,progress,color,frames){
 const base=projectGolf(origin),s=base.s*.98;const side=dir?.x<-.2?1:-1;let a=0;if(phase==="backswing"){a=-Math.sin(progress*Math.PI*.5);}else if(phase==="strike"){a=-1+2*progress;}else if(phase==="finish"){a=.8*(1-progress);}
 const x=base.x+side*35*s,y=base.y+18*s;const atlas=frames?.(color);if(atlas){const size=158*s,cell=(atlas.naturalWidth??atlas.width)/2,p=({backswing:1,strike:2,roll:3,finish:3})[phase]??0;const mirror=side===1?-1:1;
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
function drawCompass(ctx,pos,p,center,rec){
for(const [i,n] of numbers.entries()){const a=i*Math.PI/10,point={x:pos.x+Math.sin(a)*105,y:pos.y-Math.cos(a)*105},v=projectGolf(point),selected=Number(rec?.shot?.number??rec?.number)===n;line(ctx,{x:p.x+(v.x-p.x)*.24,y:p.y+(v.y-p.y)*.24},{x:p.x+(v.x-p.x)*.75,y:p.y+(v.y-p.y)*.75},selected?"#ffdb25":"#ffffffaa",selected?4:1.6);ctx.font=(selected?"900 ":"800 ")+Math.round((selected?31:23)*center.s)+"px system-ui";ctx.textAlign="center";ctx.textBaseline="middle";ctx.lineWidth=3;ctx.strokeStyle="#192c21";ctx.strokeText(n,v.x,v.y);ctx.fillStyle=selected?"#ffdb25":"white";ctx.fillText(n,v.x,v.y);}
}
export function createGolfScene(doc,getResourceText,onStatus=()=>{}){
 const canvas=doc.createElement("canvas");canvas.width=W;canvas.height=H;canvas.setAttribute("role","img");canvas.setAttribute("aria-label","Perspektivische Minigolfbahn");const ctx=canvas.getContext("2d");const back=doc.createElement("canvas");back.width=W;back.height=H;const bg=back.getContext("2d");let old,last,disposed=false,high=false;const mats={},frames={},backgrounds={},tints=new Map();
 function refresh(){old=null;tints.clear();if(last&&!disposed&&canvas.isConnected){draw(...last);}}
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
 function draw(course,state,rec,position,swing){last=[course,state,rec,position,swing];if(old!==course){const backdrop=backgrounds[course.theme];if(ready(backdrop)){bg.drawImage(backdrop,0,0,W,H);}else {sky(bg,course.theme);}ground(bg,course,mats);old=course;}ctx.drawImage(back,0,0);
 const index=state.activePlayerIndex??0,players=state.players??[],score=state.scores[index],pos=position??score?.position??course.start,origin=swing?.origin??pos;
 guidePath(ctx,rec,course);
 for(let i=0;i<players.length;i++){const o=state.scores[i];if(i!==index&&o.position&&!o.holed){ball(ctx,o.position,players[i].color??"#fff",false);}}
 if(!score?.holed||position){const p=projectGolf(pos),center=projectGolf(origin);const dx=course.hole.x-origin.x,dy=course.hole.y-origin.y,len=Math.hypot(dx,dy)||1;
 const dir=swing?.direction??{x:dx/len,y:dy/len};golfer(ctx,origin,dir,swing?.phase,swing?.progress??0,players[index]?.color??"#51d9ef",tint);
 if(!swing){drawCompass(ctx,pos,p,center,rec);}
 ball(ctx,pos,players[index]?.color,true,!swing);occludeBall(ctx,back,course,pos);contactEffect(ctx,swing);if(swing?.impact>0){const p=projectGolf(origin);ctx.strokeStyle="#ffef80";ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(p.x,p.y,15+(1-swing.impact)*23,9+(1-swing.impact)*9,0,0,TAU);ctx.stroke();}
 }
 }
 return {canvas,draw,dispose(){disposed=true;last=null;tints.clear();}};
}
