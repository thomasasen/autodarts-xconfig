// Deterministic non-musical Foley: recorded material for contact and landing, original synthesis for elemental cues.
import { RETRO_RECORDED_PCM } from "./recorded-foley-assets.js";
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
const moves=Object.freeze({
  highpunch:{length:.19,low:86,body:490,air:2200,weight:.62,swish:.13},
  roundhouse:{length:.245,low:108,body:720,air:3100,weight:.54,swish:.19},
  lowkick:{length:.215,low:67,body:360,air:1550,weight:.78,swish:.16},
  jumpkick:{length:.32,low:59,body:560,air:2450,weight:.92,swish:.23},
});
const elements=Object.freeze({
  inferno:{low:93,body:760,air:3800,texture:28,grain:.72,desc:"ember/crackle"},
  tidal:{low:68,body:480,air:2250,texture:9,grain:.3,desc:"water/ice"},
  volt:{low:137,body:1300,air:5300,texture:61,grain:.85,desc:"electric/static"},
  quake:{low:53,body:310,air:1800,texture:13,grain:.77,desc:"earth/gravel"},
  tempest:{low:80,body:580,air:2950,texture:19,grain:.18,desc:"wind/pressure"},
  monolith:{low:44,body:215,air:970,texture:5,grain:.58,desc:"stone/metal"},
  thorn:{low:103,body:960,air:2750,texture:37,grain:.91,desc:"wood/thorn"},
  wraith:{low:62,body:420,air:1460,texture:3,grain:.1,desc:"spectral/breath"},
});
export const RETRO_FOLEY_FIGHTERS=Object.freeze(Object.keys(elements));
export const RETRO_FOLEY_POSES=Object.freeze(Object.keys(moves));
export function retroSoundHash(value){let n=2166136261;for(const c of String(value??"")){const point=c.codePointAt(0);/* Preserve the legacy first UTF-16 unit for astral symbols and stable audio variants. */n^=point>0xffff?0xd800+((point-0x10000)>>>10):point;n=Math.imul(n,16777619);}return n>>>0;}
export function retroSoundVariant(meta={}){return retroSoundHash(meta.variantKey??meta.pose??meta.fighter??"0")%3;}
const variantFactor=[.89,1,1.12];
const ringGains=[.47,.65,.82];
const foleyKinds=new Set(["anticipation","impact","block","land","charge","projectile","combo-impact","combo-tail","ko","daze","finisher-charge","finisher-projectile","finisher-impact","finisher-tail","recovery","perfect-heal","round","step","dash","chip","big","miss","finisher","victory"]);
export function resolveRetroFoley(kind, meta={}){
  if(!foleyKinds.has(kind))return null;
  const variant=retroSoundVariant(meta),pose=moves[meta.pose]?meta.pose:"highpunch",fighter=elements[meta.fighter]?meta.fighter:"inferno";
  const level=clamp(Math.round(Number(meta.level)|| (kind==="big"?3:1)),1,3);
  const ring=({S:1,D:2,T:3})[meta.ring]??level;
  const family=foleyFamily(kind);
  return {family,pose,fighter,variant,level,key:[family,pose,fighter,variant,level].join(":"),gain:foleyGain(family,level,ring)};
}
function foleyFamily(kind){
  switch(kind){
    case "big":return "impact";
    case "dash":return "anticipation";
    case "finisher":return "finisher-impact";
    default:return kind;
  }
}
function foleyGain(family,level,ring){
  switch(family){
    case "impact":return .75*ringGains[level-1]+.25*ringGains[ring-1];
    case "block":return .46;
    case "land":return .35;
    case "combo-impact":return .92;
    case "finisher-impact":return .96;
    case "ko":return .67;
    case "daze":return .2;
    case "charge":case "finisher-charge":return .36;
    case "projectile":case "finisher-projectile":return .49;
  }
  if(family.endsWith("tail"))return .3;
  switch(family){
    case "perfect-heal":return .45;
    case "recovery":return .33;
    case "anticipation":case "chip":return .28;
    case "step":return .16;
    case "miss":return .23;
    default:return .5;
  }
}
function randomGenerator(seed){let x=seed||1;return ()=>{x^=x<<13;x^=x>>>17;x^=x<<5;return ((x>>>0)/4294967296)*2-1;};}
const decay=(t,a,d)=>t<0?0:Math.min(1,t/a)*Math.exp(-t/d);
const edge=(t,d)=>Math.min(1,t/.004,Math.max(0,(d-t)/.018));
const osc=(t,hz,rate=0)=>Math.sin(2*Math.PI*(hz*t+rate*t*t*.5));
function durationFor(spec){const m=moves[spec.pose];switch(spec.family){
  case "impact":return m.length;case "anticipation":return m.swish;case "block":
    if(spec.pose==="jumpkick")return .275;
    if(spec.pose==="lowkick")return .205;
    return .18;
  case "land":return .23;case "charge":return .54;case "projectile":return .44;case "combo-impact":return .52;case "combo-tail":return .45;
  case "finisher-charge":return .82;case "finisher-projectile":return .55;case "finisher-impact":return .88;case "finisher-tail":return .72;
  case "ko":return .5;case "daze":return .35;case "recovery":return .54;case "perfect-heal":return .82;
  case "step":return .1;case "chip":return .11;case "miss":return .2;case "round":return .41;default:return .44;
}}
function impulse(t,low,body,air,weight,noiseMid,noiseHigh,variant){
  const k=variantFactor[variant],v=decay(t,.004,.046+k*.008);
  return v*(.71*weight*osc(t,low*k,-low*.8)+.19*osc(t,body*k,-body*.5)+.47*noiseMid+.33*noiseHigh*decay(t,.003,.016+air/250000));
}
function signature(t,d,e,noiseMid,noiseHigh,variant){
  const q=t/d,k=variantFactor[variant],pulse=Math.max(.15,.55+.45*osc(t,e.texture*k,7*q));
  // Each element has an original, easily distinguished temporal/material texture,
  // not just a pitch-shift. Aperiodic pressure, crackle and resonances are non-musical.
  const body=.65*noiseMid,air=.72*noiseHigh,rumble=osc(t,e.low*k,18*q);
  switch(e.desc){
    case "ember/crackle":return body*.76+air*(.3+.7*pulse*pulse);
    case "water/ice":return (body+air*.2)*(.54+.46*Math.sin(Math.PI*q*2)**2)+.09*rumble;
    case "electric/static":return (air*.95+body*.35)*(.12+.88*pulse**4)+.09*rumble*pulse;
    case "earth/gravel":return (.78*rumble+body*.74+air*.31)*(.38+.62*pulse);
    case "wind/pressure":return (body*.69+air*.53)*(.25+.75*Math.sin(Math.PI*q)**2);
    case "stone/metal":return .54*rumble+.35*osc(t,e.body*k*1.41,-e.body*.25)*Math.exp(-t*8)+body*.47;
    case "wood/thorn":return (air*.75+body*.74)*(.12+.88*Math.max(.2,pulse)**3);
    case "spectral/breath":return (body*.67+air*.13+.19*rumble)*(.3+.7*Math.sin(Math.PI*q)**3);
    default:return body+e.grain*air*pulse;
  }
}
// Signed 16-bit mono at 24 kHz. A bounded linear resampler keeps contact cues
// synchronous on the current WebAudio sample rate; no asynchronous network/decode.
export function recordedFoleyFamily(spec){
  if(spec.family==="impact")return ({highpunch:"punch",roundhouse:"highkick",lowkick:"lowkick",jumpkick:"jumpkick"})[spec.pose];
  if(spec.family==="block"){
    if(spec.pose==="lowkick")return "blocklow";
    if(spec.pose==="jumpkick")return "blockjump";
    return "blockhigh";
  }
  if(spec.family==="land")return "landing";
  return null;
}
function renderRecorded(spec,sampleRate){
  const family=recordedFoleyFamily(spec),encoded=RETRO_RECORDED_PCM[family]?.[spec.variant];if(!encoded)return null;
  const bytes=globalThis.atob(encoded),length=bytes.length/2,source=new Float32Array(length);
  for(let i=0;i<length;i++){const raw=bytes.codePointAt(2*i)|(bytes.codePointAt(2*i+1)<<8);source[i]=(raw>=32768?raw-65536:raw)/32767;}
  if(sampleRate===24000)return source;
  const output=new Float32Array(Math.max(1,Math.round(length*sampleRate/24000)));
  for(let i=0;i<output.length;i++){const offset=i*24000/sampleRate,a=Math.min(length-1,Math.floor(offset)),b=Math.min(length-1,a+1),f=offset-a;output[i]=source[a]+(source[b]-source[a])*f;}
  return output;
}
export function renderRetroFoley(spec,sampleRate=48000){
  if(!spec)return null;
  const recorded=renderRecorded(spec,sampleRate);if(recorded)return recorded;
  const duration=durationFor(spec),data=new Float32Array(Math.max(1,Math.round(duration*sampleRate)));
  const m=moves[spec.pose],e=elements[spec.fighter],k=variantFactor[spec.variant],rng=randomGenerator(retroSoundHash(spec.key));
  let hi=0,lo=0,body=0,peak=0;const coeff=hz=>1-Math.exp(-2*Math.PI*hz/sampleRate);
  const isElement=/^(?:charge|projectile|combo-|finisher-)/.test(spec.family),band=isElement?e:m;
  const a=coeff(band.air*k),b=coeff(band.body*k),c=coeff(band.low*k);
  for(let i=0;i<data.length;i++){
    const t=i/sampleRate,q=t/duration,white=rng();hi+=a*(white-hi);body+=b*(white-body);lo+=c*(white-lo);
    const mid=body-lo,high=hi-body;let s=0;
    switch(spec.family){
      case "anticipation":s=(mid*.86+high*.62)*Math.pow(Math.sin(Math.PI*q),1.7);break;
      case "charge":case "finisher-charge":s=signature(t,duration,e,mid,high,spec.variant)*Math.pow(Math.sin(Math.PI*q*.78),1.6);break;
      case "projectile":case "finisher-projectile":s=signature(t,duration,e,mid,high,spec.variant)*Math.sin(Math.PI*q)*(.9+.1*Math.sin(t*75));break;
      case "combo-impact":case "finisher-impact":s=impulse(t,e.low,e.body,e.air,.92,mid,high,spec.variant)+.95*signature(t,duration,e,mid,high,spec.variant)*decay(t,.009,spec.family==="combo-impact"?.15:.24);break;
      case "combo-tail":case "finisher-tail":s=signature(t,duration,e,mid,high,spec.variant)*decay(t,.02,spec.family==="combo-tail"?.12:.23);break;
      case "ko":s=impulse(t,51,255,1400,.95,mid,high,spec.variant)+.47*impulse(t-.11,38,190,900,.76,mid,high,spec.variant);break;
      case "daze":s=(mid*.65+lo*.3)*Math.sin(Math.PI*q)*(.7+.3*osc(t,11));break;
      case "recovery":case "perfect-heal":{
        const bonus=spec.family==="perfect-heal",glint=high*.58+mid*.34;
        s=glint*decay(t,.08,.19)+(bonus?.7:.33)*glint*decay(t-.16,.06,.24)+.08*osc(t,652*k,0)*decay(t,.035,.15);
        break;
      }
      case "step":s=impulse(t,68,310,900,.45,mid,high*.25,spec.variant);break;
      case "chip":s=impulse(t,120,820,2500,.22,mid,high,spec.variant);break;
      case "miss":s=(mid*.6+high*.9)*Math.sin(Math.PI*q)*.8;break;
      case "round":case "victory":s=impulse(t,77,400,1650,.83,mid,high,spec.variant)+.5*impulse(t-.105,63,520,1200,.65,mid,high,spec.variant);break;
      default:break;
    }
    const value=s*edge(t,duration);data[i]=value;peak=Math.max(peak,Math.abs(value));
  }
  // Normalize texture, then apply perceptual strength externally. A bounded peak leaves headroom for layered cues.
  if(peak>0){const scale=.7/peak;for(let i=0;i<data.length;i++)data[i]*=scale;}
  return data;
}
// Seamless source-independent ambient foley. A periodic sum of slowly changing filtered noise, with crossfade at the seam.
export function renderRetroAmbience(stage,sampleRate=48000){
  const duration=4,n=Math.round(sampleRate*duration),fade=Math.min(Math.round(sampleRate*.18),n>>2),data=new Float32Array(n+fade),rng=randomGenerator(retroSoundHash(stage));
  const foundry=stage==="foundry";let low=0,mid=0;
  const a=1-Math.exp(-2*Math.PI*(foundry?95:145)/sampleRate),b=1-Math.exp(-2*Math.PI*(foundry?360:800)/sampleRate);
  for(let i=0;i<data.length;i++){const t=i/sampleRate,white=rng();low+=a*(white-low);mid+=b*(white-mid);const drift=.68+.28*Math.sin(2*Math.PI*t/duration);data[i]=(drift*(mid-low)*(foundry?.19:.25)+low*.17)+(foundry?(.021*Math.sin(2*Math.PI*55*t)+.01*Math.sin(2*Math.PI*110*t)):.018*Math.sin(2*Math.PI*.5*t)*mid);}
  // Start at the continuous continuation of the loop end and overlap into the original start.
  for(let i=0;i<fade;i++){const blend=i/fade;data[i]=data[n+i]*(1-blend)+data[i]*blend;}
  return data.slice(0,n);
}
// A single wall-clock gain envelope for HTML streams and local fallback; no restart and no abrupt duck restoration.
export function createRetroDucking({now=()=>performance.now(),schedule=setTimeout,unschedule=clearTimeout,onGain,depth=.42,attackMs=40,releaseMs=180}={}){
  let gain=1,timeout=null,holdUntil=0,phase=null,disposed=false;
  function clear(){if(timeout!==null){unschedule(timeout);}timeout=null;}
  function value(t){if(!phase){return gain;}const q=clamp((t-phase.at)/phase.ms,0,1);return phase.from+(phase.to-phase.from)*(q*q*(3-2*q));}
  function tick(){timeout=null;if(disposed){return;}const t=now();gain=value(t);onGain?.(gain);
    if(phase&&t>=phase.at+phase.ms){gain=phase.to;phase=null;}
    if(!phase&&gain<1&&t>=holdUntil)phase={from:gain,to:1,at:t,ms:releaseMs};
    if(phase||gain<1)timeout=schedule(tick,10);
  }
  function duck(seconds=.8){if(disposed){return;}const t=now();gain=value(t);holdUntil=Math.max(holdUntil,t+attackMs+Math.max(0,Number(seconds)||0)*1000);
    if(gain>depth){phase={from:gain,to:depth,at:t,ms:attackMs};}else phase=null;
    clear();tick();
  }
  function reset(){clear();phase=null;holdUntil=0;gain=1;onGain?.(1);}
  return{duck,reset,get gain(){return value(now());},dispose(){reset();disposed=true;}};
}
