import { boardManagerUrl, RECOGNITION_STOPPED } from "./board-adapter.js";

// A web navigation affordance, not a board command. The manager Home page
// offers the documented manual Start control; no new API permission or write.
export function createBoardActivationLink(documentRef,parent){
  const link=documentRef.createElement("a");link.setAttribute("data-xc-board-activation","true");link.setAttribute("target","_blank");link.setAttribute("rel","noopener noreferrer");link.setAttribute("aria-label","Board Manager öffnen: Erkennung starten (neue Registerkarte)");link.textContent="BOARD GESTOPPT · Erkennung im Board Manager starten ↗";link.className="xc-party-board-activation";link.style.cssText="display:none;color:#141820;background:#ffcf70;border:2px solid #fff0ba;border-radius:6px;padding:10px 14px;min-height:44px;font:900 16px/1.2 system-ui,sans-serif;text-decoration:underline;align-items:center;justify-content:center;text-align:center;width:min(100%,560px);max-width:100%;margin:4px auto;align-self:center;box-sizing:border-box;box-shadow:0 2px 8px #0005";link.hidden=true;parent.appendChild(link);
  return link;
}
export function setBoardActivationLink(link,input,code){
  const url=code===RECOGNITION_STOPPED?boardManagerUrl(input):null;
  if(url){link.setAttribute("href",url);link.style.display="inline-flex";link.hidden=false;}
  else{link.removeAttribute("href");link.style.display="none";link.hidden=true;}
}
