import {GOLF_AIM_PITCH} from "../../domain/mini-golf-physics.js";

// Coarse visual bearing towards the cup, not a solved dart or safe route.
// World yaw is projected back to the fixed, upright physical rose.
const directions=[["↑","Oben"],["↗","Rechts oben"],["→","Rechts"],["↘","Rechts unten"],["↓","Unten"],["↙","Links unten"],["←","Links"],["↖","Links oben"]];
export function createGolfDirectionHint(course,position){
 const dx=course.hole.x-position.x,dy=course.hole.y-position.y,t=-(course.orientation??0)*Math.PI/10,cos=Math.cos(t),sin=Math.sin(t);
 const x=cos*dx-sin*dy,y=(sin*dx+cos*dy)*GOLF_AIM_PITCH,distance=Math.hypot(dx,dy);
 const [arrow,label]=directions[(Math.round(Math.atan2(x,-y)*4/Math.PI)+8)%8];
 let power="Weit";
 if(distance<100)power="Kurz";
 else if(distance<235)power="Mittel";
 return {arrow,label,power};
}
