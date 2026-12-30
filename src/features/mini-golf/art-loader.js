import {ART_RESOURCE} from "./art.js";
import {exactKeys,readDataUrl,readMiniGolfResource} from "./resource.js";
const spec={alpine:["image/webp",1280,720,200000],tropical:["image/webp",1280,720,200000],canyon:["image/webp",1280,720,200000],clockwork:["image/webp",1280,720,200000],neon:["image/webp",1280,720,200000],grass:["image/webp",256,256,30000],wood:["image/webp",256,256,30000],rock:["image/webp",256,256,30000],golfer:["image/webp",352,352,50000],mask:["image/png",352,352,15000]};
export async function decodeGolfImage(doc,uri){const image=doc.createElement("img");image.src=uri;await image.decode();return image;}
export async function validateMiniGolfArtPack(value,doc,decode=uri=>decodeGolfImage(doc,uri)){
 const keys=Object.keys(spec);if(!exactKeys(value,["version","images"])||!exactKeys(value.images,keys)){return null;}
 const images={};
 for(const k of keys){const e=value.images[k],[mime,w,h,max]=spec[k];if(!exactKeys(e,["mime","bytes","width","height","data"])||e.width!==w||e.height!==h){return null;}
  const uri=readDataUrl({mime:e.mime,bytes:e.bytes,data:e.data},mime,max);if(!uri){return null;}
  const image=await decode(uri);if(image.naturalWidth!==w||image.naturalHeight!==h){return null;}images[k]=image;
 }
 return images;
}
export async function getMiniGolfArt(doc,getResourceText){return readMiniGolfResource(getResourceText,ART_RESOURCE,value=>validateMiniGolfArtPack(value,doc));}
export {FALLBACK_ART} from "./art.js";
