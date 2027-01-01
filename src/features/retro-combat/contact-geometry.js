// Coordinates measured against the actual, unmirrored right-facing original crops.
// The forward cheek/face surface is used rather than the crown or body midpoint.
export const RETRO_FACE_PIXELS=Object.freeze({
 inferno:[163,43],tidal:[145,43],quake:[181,38],volt:[141,46],
 tempest:[143,45],monolith:[194,56],thorn:[154,54],wraith:[128,39]
});
// Leading lower shin measured at the visible front-leg silhouette, not the gap between legs.
export const RETRO_SHIN_PIXELS=Object.freeze({inferno:[231,259],tidal:[222,259],quake:[233,288],volt:[218,246],tempest:[212,258],monolith:[236,274],thorn:[200,264],wraith:[180,253]});
// [shoulderX,shoulderY,knuckleX,knuckleY,innerTop,innerBottom,outerTop,outerBottom]
// Tempest uses the leading fan rim, not the wrist. The two masks overlap at the
// anatomical shoulder so the rotating extended limb stays connected to the body.
const arms={
 inferno:[176,69,302,70,50,91,49,91],
 tidal:[178,65,305,55,41,90,35,85],
 quake:[196,54,352,52,28,88,22,82],
 volt:[188,68,296,55,43,101,38,91],
 tempest:[162,68,331,53,49,88,0,119],
 monolith:[232,76,399,73,51,113,45,108],
 thorn:[181,70,299,70,45,110,38,105],
 wraith:[158,54,271,52,38,78,34,73]
};
const custom={
 volt:{arm:"180,50 212,43 300,38 300,91 212,101 180,87",body:"194,50 212,43 300,38 300,91 212,101 194,87"},
 monolith:{arm:"224,56 256,51 404,45 404,108 256,113 224,101",body:"238,56 256,51 404,45 404,108 256,113 238,101"},
 // The loose lower ribbon stays at the waist; the attached upper ribbon moves
 // with the arm. Do not copy any of the thigh into the rotating arm.
 wraith:{arm:"150,41 182,38 275,34 275,73 205,68 198,86 196,107 178,129 166,132 168,116 174,109 182,83 170,75 150,70",body:"164,41 182,38 275,34 275,73 205,68 198,86 196,107 178,129 166,132 168,116 174,109 182,83 170,75 164,70"}
};
// Inferno's authored raised fist remains intact. Lower-body compression and a
// modest forward torso shear put that intact fist at the measured face, with
// no arm cutout or detached pixels. All geometry is generated once per strike.
function articulateInfernoUppercut(asset,targetUp){
 const hand=[184,13],waist=164,shear=.24,upperScale=.94;
 const h=Math.ceil(targetUp+hand[1]*upperScale),w=Math.ceil(asset.w+waist*shear);
 const waistY=waist*upperScale,lowerScale=(h-waistY)/(asset.h-waist);
 if(lowerScale<=0)return null;
 const bands=Array.from({length:16},(_,i)=>{const y=waist+(asset.h-waist)*i/16,q=(i+1)/16;return {y,height:(asset.h-waist)/16+.8,xScale:1-.18*q*q};});
 const bandDefs=bands.map((b,i)=>`<clipPath id="leg${i}"><rect y="${b.y}" width="${asset.w}" height="${b.height}"/></clipPath>`).join("");
 const bandUses=bands.map((b,i)=>`<g transform="translate(${asset.w*.45} 0) scale(${b.xScale} 1) translate(${-asset.w*.45} 0)"><use href="#src" clip-path="url(#leg${i})"/></g>`).join("");
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><defs><image id="src" width="${asset.w}" height="${asset.h}" href="${asset.url}"/><clipPath id="torso"><rect width="${asset.w}" height="${waist+1}"/></clipPath>${bandDefs}</defs><g transform="translate(0 ${waistY}) scale(1 ${lowerScale}) translate(0 ${-waist})">${bandUses}</g><g transform="matrix(1 0 ${-shear} ${upperScale} ${waist*shear} 0)"><use href="#src" clip-path="url(#torso)"/></g></svg>`;
 return {asset:{url:"data:image/svg+xml;charset=utf-8,"+encodeURIComponent(svg),w,h},anchor:[(hand[0]+(waist-hand[1])*shear)/w,(h-targetUp)/h],angle:0,stanceScale:upperScale,legScale:lowerScale,sourceGroundOffset:0,error:0};
}
const poly=(a,w,cut)=>{const [sx,sy,,,top,bot,et,eb]=a;return `${sx+cut},${sy-18} ${sx+24},${top} ${w},${et} ${w},${eb} ${sx+24},${bot} ${sx+cut},${sy+19}`;};
const points=s=>s.split(" ").map(p=>p.split(",").map(Number));
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
const upright={inferno:305,tidal:305,quake:339,volt:289,tempest:304,monolith:322,thorn:311,wraith:298};
const waists={inferno:[143,135],tidal:[143,139],quake:[149,166],volt:[130,145],tempest:[132,140],monolith:[155,195],thorn:[144,135],wraith:[132,137]};
/** A local shoulder articulation, with unchanged torso and both feet, using the
 * project's original sprite image once inside a clipped SVG. Target is measured
 * in original source pixels above the unchanged ground line. */
export function articulateRetroPunch(fighter,pose,asset,targetUp){
 const a=arms[fighter];
 if(!a||!asset?.url||!Number.isFinite(targetUp)||!(pose==="highpunch"||(fighter==="inferno"&&pose==="uppercut")))return null;
 if(pose==="uppercut")return articulateInfernoUppercut(asset,targetUp);
 const [sx,sy]=a,[ex,ey]=a.slice(2,4);
 const arm=custom[fighter]?.arm??poly(a,asset.w,-8);
 const body=custom[fighter]?.body??poly(a,asset.w,6);
 targetUp=Math.round(targetUp*1000)/1000;
 const excess=targetUp-(asset.h-ey),stretch=pose==="highpunch"&&excess>45?Math.min(1.13,(upright[fighter]+18)/asset.h,1+(excess-35)/350):1;
 // A rising punch straightens the crouched stance and tucks the forward foot
 // back, keeping both feet on the floor and avoiding body penetration against
 // much taller opponents. The arm is still rotated at its original length.
 const legScale=stretch>1.015?1-Math.min(.26,(excess-35)/230):1;
 const vx=ex-sx,vy=ey-sy,r=Math.hypot(vx,vy),requestedY=asset.h-targetUp/stretch;
 // Forward-reaching root of the circle equation. Only the extended limb turns.
 const dy=clamp(requestedY-sy,-r+.01,r-.01),theta=Math.asin(dy/r)-Math.atan2(vy,vx);
 const turn=(x,y)=>[sx+(x-sx)*Math.cos(theta)-(y-sy)*Math.sin(theta),sy+(x-sx)*Math.sin(theta)+(y-sy)*Math.cos(theta)];
 const [handX,handY]=turn(ex,ey),rotated=points(arm).map(([x,y])=>turn(x,y));
 // Fit the turned limb while preserving the original bottom (ground) line.
 const minX=Math.floor(Math.min(0,...rotated.map(p=>p[0]))),maxX=Math.ceil(Math.max(asset.w,...rotated.map(p=>p[0]))),
 minY=Math.floor(Math.min(0,...rotated.map(p=>p[1]))),maxY=Math.ceil(Math.max(asset.h,...rotated.map(p=>p[1])));
 const w=maxX-minX,baseH=maxY-minY,h=Math.ceil(baseH*stretch),actualStretch=h/baseH,anchor=[(handX-minX)/w,(handY-minY)/baseH];
 const inverse=`M0 0H${asset.w}V${asset.h}H0Z M${body.replaceAll(" "," L")}Z`;
 const [waist,hip]=waists[fighter],narrow=legScale<1,pivot=10+(hip-10)*.2;
 // Smoothly narrow the original lunge from the waist to the rear planted foot
 // in small overlapping strips. Avoid a hard waist seam or telescoping arm.
 const bands=narrow?Array.from({length:32},(_,i)=>{const y=waist+(asset.h-waist)*i/32,h=(asset.h-waist)/32+1.6,q=(i+1)/32;return {y,h,k:1-(1-legScale)*q*q*(3-2*q)};}):[];
 const bandDefs=bands.map((b,i)=>`<clipPath id="l${i}"><rect y="${b.y}" width="${asset.w}" height="${b.h}"/></clipPath>`).join("");
 const stanceDefs=narrow?`<clipPath id="upper"><rect width="${asset.w}" height="${waist+4}"/></clipPath>${bandDefs}`:"";
 const bandUses=bands.map((b,i)=>`<g transform="translate(${pivot} 0) scale(${b.k} 1) translate(${-pivot} 0)"><use href="#src" clip-path="url(#l${i})"/></g>`).join("");
 const stance=narrow?`<g clip-path="url(#body)"><use href="#src" clip-path="url(#upper)"/>${bandUses}</g>`:`<use href="#src" clip-path="url(#body)"/>`;
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${minX} ${minY} ${w} ${baseH}" preserveAspectRatio="none"><defs><image id="src" width="${asset.w}" height="${asset.h}" href="${asset.url}"/><clipPath id="body"><path clip-rule="evenodd" d="${inverse}"/></clipPath><clipPath id="arm"><polygon points="${arm}"/></clipPath>${stanceDefs}</defs>${stance}<g transform="rotate(${theta*180/Math.PI} ${sx} ${sy})"><use href="#src" clip-path="url(#arm)"/></g></svg>`;
 return {asset:{url:"data:image/svg+xml;charset=utf-8,"+encodeURIComponent(svg),w,h},anchor,angle:theta,stanceScale:actualStretch,legScale,sourceGroundOffset:(maxY-asset.h)*actualStretch,error:(asset.h-handY)*actualStretch-targetUp};
}
