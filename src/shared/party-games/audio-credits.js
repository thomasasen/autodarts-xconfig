import {arcadeSoundStatus,clearArcadeSounds,importArcadeSounds} from "./arcade-local-sfx.js";
// Actual in-game attribution for the licensed, user-provided release media.
// This module owns only presentation; opening credits never starts, pauses,
// resets or otherwise alters music, scoring, or physical board recognition.
const SOUNDIMAGE="https://soundimage.org/";
const SOUNDIMAGE_LICENSE="https://soundimage.org/sample-page/";
const CC0="https://creativecommons.org/publicdomain/zero/1.0/";
const CC_BY="https://creativecommons.org/licenses/by/4.0/";
const RELEASE_SOURCES="https://github.com/thomasasen/autodarts-xconfig/blob/main/docs/party-games/audio-sources.md";
const SOUNDIMAGE_TITLES=Object.freeze({
  cannon: ["Quirky Platformer", "The Battle Begins", "High Seas Adventures", "The Key to the Kingdom", "Move It Out", "Tower Defense", "Fantasy Forest Battle"],
  vault: ["Nighttime Escape", "Endless Cyber Runner 2", "Desert Heist", "Starting Line", "Friendly Machines", "The Triumph of Technology", "Network", "Corporate Espionage", "High-Tech City"],
  retro: ["Pixel City Cruising", "Street Chaos", "Ninja Game Intro"],
});
const CC0_STREAMS=Object.freeze({
  cannon: [["Firefly Stream – Loop 1","Blue Lava","https://blue-lava.itch.io/melodic-autumn-free-music-pack"],["Royal Castle","HydroGene","https://hydrogene.itch.io/high-quality-16-bit-music"],["Minstrel Dance – Loop","RandomMind","https://www.youtube.com/watch?v=seA8VXl9mn4"],["Falling Leaf Path / Autumnly Town – Loop 2","Blue Lava","https://blue-lava.itch.io/melodic-autumn-free-music-pack"]],
  vault: [["Peaceful Sleepless","Spring Spring","https://opengameart.org/content/peaceful-sleepless"],["Exploration 2 – Military Base","Juhani Junkala","https://opengameart.org/content/jrpg-pack-1"]],
  retro: [["Level 1","Juhani Junkala","https://opengameart.org/content/5-chiptunes-action"],["Bamboo Battle – Loop 1","Blue Lava","https://blue-lava.itch.io/melodic-autumn-free-music-pack"],["Battle Theme II full","HydroGene","https://hydrogene.itch.io/high-quality-16-bit-music"]],
});
const EFFECTS=Object.freeze({
  cannon:[["Triumphant success (Siegesgeräusch)","mokasza","https://freesound.org/s/810330/",CC_BY,"CC BY 4.0"],["Cannon_02 (Kanonenschuss)","RubberDuck","https://opengameart.org/content/25-cc0-bang-firework-sfx",CC0,"CC0"],["8 Bit Flame or Lava (ON FIRE)","silver887","https://freesound.org/s/573117/",CC_BY,"CC BY 4.0"]],
  vault:[["Access granted (Treffer)","heyheytheree","https://freesound.org/s/872701/",CC_BY,"CC BY 4.0"],["Access Denied (Fehlwurf)","LilMati","https://freesound.org/s/489486/",CC0,"CC0"],["Access Granted (Tresoröffnung)","JohnnyRaySounds","https://freesound.org/s/502221/",CC0,"CC0"],["Ready / Mission Completed / Hurry Up","Kenney","https://kenney.nl/assets/voiceover-pack",CC0,"CC0"]],
  retro:[["Begin / Combo / Flawless Victory / Game Over","Kenney","https://kenney.nl/assets/voiceover-pack",CC0,"CC0"],["Kill Him / Kill Her","Kenney","https://kenney.nl/assets/voiceover-pack-fighter",CC0,"CC0"],["Heal 1","maximilianfeix / plinkfx","https://github.com/maximilianfeix/plinkfx",CC0,"CC0"],["Free Kick & Punch Impact Sound Effects Library (bearbeitet)","Henri K. W. Rapp","https://henrirapp.com/free-kick-punch-impact-sound-effects-library/","https://creativecommons.org/licenses/by/3.0/us/","CC BY 3.0 US"],["Impact Sounds 1.0 (bearbeitet: Block, Tritt, Landung)","Kenney","https://kenney.nl/assets/impact-sounds",CC0,"CC0"]],
});
const FALLBACK=Object.freeze({cannon:["Forge Circuit (Foundry)"],vault:["Code Red"],retro:["Forge Circuit (Foundry)","Storm Temple"]});
const GAME_NAMES=Object.freeze({cannon:"Cannon Clash",vault:"Vault Cracker",retro:"Retro Combat"});
const STYLE=`.xc-party-audio-credits:not([open]){display:none!important}.xc-party-audio-credits{box-sizing:border-box;width:min(760px,calc(100vw - 24px));max-width:calc(100vw - 24px);max-height:min(84dvh,760px);overflow:auto;overscroll-behavior:contain;color:#f6eee2;background:#181e29;border:1px solid #b98e58;border-radius:14px;padding:0;box-shadow:0 12px 55px #0009;font:15px/1.45 system-ui,sans-serif;z-index:2147483647}.xc-party-audio-credits::backdrop{background:rgba(0,0,0,.72)}.xc-party-audio-credits .xc-credits-head{padding:14px 18px;position:sticky;top:0;background:#222b3a;border-bottom:1px solid #b98e58;display:flex;align-items:center;gap:12px;justify-content:space-between;z-index:1}.xc-party-audio-credits h2{color:#ffd69b;font:800 clamp(18px,3vw,24px)/1.2 system-ui,sans-serif;margin:0}.xc-party-audio-credits .xc-credits-body{padding:10px 18px 20px}.xc-party-audio-credits h3{color:#ffdcaa;margin:17px 0 6px;font-size:16px}.xc-party-audio-credits p{margin:8px 0;color:#e3ddda}.xc-party-audio-credits ul{margin:6px 0 10px;padding-left:22px;display:grid;gap:5px}.xc-party-audio-credits a{color:#b9daff!important;text-decoration:underline!important;overflow-wrap:anywhere;white-space:normal!important}.xc-party-audio-credits button{font:700 15px system-ui,sans-serif;padding:9px 13px;border:1px solid #c7a46d;border-radius:7px;background:#302a23;color:#fff4da;white-space:nowrap;cursor:pointer}.xc-party-audio-credits button:focus-visible,.xc-party-audio-credits a:focus-visible{outline:2px solid #ffdcaa;outline-offset:3px}.xc-party-credits-button{white-space:nowrap!important;min-height:32px}.xc-party-audio-credits .xc-credits-note{font-size:13px;color:#c7c2bd}`;
function make(doc,tag,content="",className=""){const node=doc.createElement(tag);if(content){node.textContent=content;}if(className){node.className=className;}return node;}
function link(doc,label,url){const a=make(doc,"a",label);a.setAttribute("href",url);a.setAttribute("target","_blank");a.setAttribute("rel","noopener noreferrer");return a;}
function section(doc,body,title){body.appendChild(make(doc,"h3",title));const list=make(doc,"ul");body.appendChild(list);return list;}
function credit(doc,list,[title,author,url,licenseUrl,license]){const li=make(doc,"li");li.appendChild(make(doc,"strong",title));li.appendChild(make(doc,"span",` — ${author} · `));li.appendChild(link(doc,"Originalquelle",url));li.appendChild(make(doc,"span"," · "));li.appendChild(link(doc,license,licenseUrl));list.appendChild(li);}

export function createPartyGameCredits(documentRef,root,game){
  const doc=documentRef;
  if(!Object.hasOwn(GAME_NAMES,game))throw new RangeError("Unknown party game credits");
  const dialog=make(doc,"dialog","","xc-party-audio-credits");dialog.setAttribute("data-xc-party-credits",game);dialog.setAttribute("aria-label",`Audio-Credits: ${GAME_NAMES[game]}`);
  const style=make(doc,"style",STYLE);dialog.appendChild(style);
  const header=make(doc,"div","","xc-credits-head");header.appendChild(make(doc,"h2",`Audio-Credits · ${GAME_NAMES[game]}`));const close=make(doc,"button","Schließen");close.type="button";header.appendChild(close);dialog.appendChild(header);
  const body=make(doc,"div","","xc-credits-body");dialog.appendChild(body);
  const win=doc.defaultView;
  const privateTitle=make(doc,"h3","Eigene Arcade-Sounds (optional)");body.appendChild(privateTitle);
  const localLabel=make(doc,"label","Lokale Klangpaket-Datei (JSON): "),file=make(doc,"input");file.type="file";file.accept=".json,application/json";localLabel.appendChild(file);body.appendChild(localLabel);
  const reset=make(doc,"button","Originalton");reset.type="button";body.appendChild(reset);
  const status=make(doc,"p");status.setAttribute("role","status");body.appendChild(status);
  function syncLocal(){status.textContent=({original:"Originalton aktiv. Keine Datei gespeichert.",loading:"Klangpaket wird geprüft …",verified:"Privates Klangpaket aktiv (nur bis zum Neuladen).",invalid:"Klangpaket ungültig oder nicht freigegeben. Originalton bleibt aktiv."})[arcadeSoundStatus(win)];}
  file.addEventListener("change",async()=>{const selected=file.files?.[0];file.value="";if(!selected){return;}const job=importArcadeSounds(win,selected);syncLocal();await job;syncLocal();});
  reset.addEventListener("click",()=>{clearArcadeSounds(win);syncLocal();});syncLocal();
  const attribution=make(doc,"p");attribution.appendChild(make(doc,"strong","Music by Eric Matyas"));attribution.appendChild(make(doc,"span"," · "));attribution.appendChild(link(doc,"soundimage.org",SOUNDIMAGE));attribution.appendChild(make(doc,"span"," · "));attribution.appendChild(link(doc,"Soundimage International Public License",SOUNDIMAGE_LICENSE));body.appendChild(attribution);
  const tracks=section(doc,body,"Musik von Eric Matyas");for(const title of SOUNDIMAGE_TITLES[game]){tracks.appendChild(make(doc,"li",`${title} — Eric Matyas · soundimage.org`));}body.appendChild(make(doc,"p","Aus bereitgestellten Originaldateien nach Ogg/Opus transkodiert, lautheitsnormalisiert und bei Bedarf mit kurzen Fades zur Klickunterdrückung versehen; keine neue Komposition.","xc-credits-note"));
  if(game==="vault")credit(doc,section(doc,body,"Weitere Musik"),["Loop Percussion Music","CorentinGazon","https://freesound.org/s/760881/",CC_BY,"CC BY 4.0"]);
  const older=section(doc,body,"Weitere Hintergrundmusik (CC0)");for(const [title,author,url] of CC0_STREAMS[game])credit(doc,older,[title,author,url,CC0,"CC0 1.0"]);
  const original=section(doc,body,"Originalmusik als Offline-Ersatz");for(const title of FALLBACK[game])original.appendChild(make(doc,"li",`${title} — xConfig Originalmusik · GPL-2.0-only (TimGM6mb: Tim Brechbill / David Bolton)`));
  const effects=section(doc,body,"Weitere Geräusche und Ansagen");for(const row of EFFECTS[game]){credit(doc,effects,row);}body.appendChild(make(doc,"p","CC BY 4.0- und CC0-Dateien wurden für das Spiel transkodiert und im Pegel angepasst. Die übrigen ursprünglichen Spieleffekte sind eigene xConfig-Effekte.","xc-credits-note"));
  const detail=make(doc,"p");detail.appendChild(link(doc,"Vollständige Audioquellen, Lizenzhinweise und Änderungen",RELEASE_SOURCES));body.appendChild(detail);
  root.appendChild(dialog);
  let lastTrigger=null;
  function dismiss(){if(!dialog.open&&dialog.getAttribute("open")===null){return;}if(typeof dialog.close==="function"&&dialog.open){dialog.close();}else{dialog.removeAttribute("open");}lastTrigger?.focus?.();}
  close.addEventListener("click",dismiss);dialog.addEventListener("close",()=>lastTrigger?.focus?.());
  function addButton(parent){const button=make(doc,"button","Credits / SFX","xc-party-credits-button");button.type="button";button.setAttribute("aria-label",`Musik und Sound-Credits für ${GAME_NAMES[game]}`);button.setAttribute("aria-haspopup","dialog");button.addEventListener("click",()=>{lastTrigger=button;syncLocal();if(typeof dialog.showModal==="function"){if(!dialog.open){dialog.showModal();}}else{dialog.setAttribute("open","");}close.focus?.();});parent.appendChild(button);return button;}
  return {addButton,close:dismiss,dispose(){if(dialog.open&&typeof dialog.close==="function"){dialog.close();}dialog.remove?.();}};
}