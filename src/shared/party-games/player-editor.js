import { BOT_PROFILES } from "./bot-engine.js";

export const partyBotLabel = profile => `Bot Stufe ${profile.level} · ${profile.label} PPR`;
export const partyParticipantOptions = [["human","Mensch"], ...BOT_PROFILES.map(p=>[String(p.level),partyBotLabel(p)])];

// A single accessible editor contract. The game owns identities, team/fighter
// selection and participant count; this component only edits one slot.
export function createPartyPlayerEditor({documentRef:doc,player,slot,listen,onChange,nameLabel=`Name Spieler ${slot}`,kindLabel=`Teilnehmertyp Spieler ${slot}`,speedLabel=`Bot-Tempo Spieler ${slot}`,extraControl=null,onRemove=null,removeDisabled=false,maxLength=64,rowTag="div",rowClass="",nameClass="",kindClass="",removeClass=""}) {
  const row=doc.createElement(rowTag); row.className=`xc-party-player-editor ${rowClass}`.trim();
  const name=doc.createElement("input"); name.type="text";name.maxLength=maxLength;name.value=player.name;name.className=`xc-party-player-name ${nameClass}`.trim();name.setAttribute("aria-label",nameLabel);
  function select(label,options,value,cls){const node=doc.createElement("select");node.className=cls;node.setAttribute("aria-label",label);for(const [v,t] of options){const o=doc.createElement("option");o.value=String(v);o.textContent=t;node.appendChild(o);}node.value=String(value);return node;}
  const kind=select(kindLabel,partyParticipantOptions,player.kind==="human"?"human":player.botLevel,`xc-party-player-kind ${kindClass}`.trim());
  const speed=select(speedLabel,[["realistic","Tempo: Realistisch"],["fast","Tempo: Schnell"]],player.speed??"realistic","xc-party-player-speed");
  const info=doc.createElement("span");info.className="xc-party-player-info";
  let current={...player};let autoName=/^(Spieler|Bot) \d+$/.test(current.name);
  function refresh(){const isBot=current.kind==="bot";speed.hidden=!isBot;info.hidden=!isBot;info.textContent=isBot?`Level ${current.botLevel} · ${BOT_PROFILES[current.botLevel-1].label} PPR (Punkte pro 3 Darts)`:"";}
  function publish(){onChange({...current});refresh();}
  listen(name,"input",()=>{const v=name.value.trim();if(v){current.name=v;autoName=false;publish();}});
  listen(name,"blur",()=>{name.value=current.name;});
  listen(kind,"change",()=>{const human=kind.value==="human";const level=Number(kind.value);if(!human&&!BOT_PROFILES[level-1])return;if(autoName){current.name=human?`Spieler ${slot}`:`Bot ${level}`;name.value=current.name;}current.kind=human?"human":"bot";if(human){delete current.botLevel;delete current.speed;}else{current.botLevel=level;current.speed=speed.value||"realistic";}publish();});
  listen(speed,"change",()=>{if(current.kind==="bot"){current.speed=speed.value;publish();}});
  row.appendChild(name);row.appendChild(kind);
  if(extraControl)row.appendChild(extraControl);
  row.appendChild(speed);row.appendChild(info);
  if(onRemove){const remove=doc.createElement("button");remove.type="button";remove.className=`xc-party-player-remove ${removeClass}`.trim();remove.textContent="×";remove.disabled=removeDisabled;remove.setAttribute("aria-label",`Spieler ${slot} entfernen`);listen(remove,"click",onRemove);row.appendChild(remove);}
  refresh();return {row,kind,name,speed};
}

export const PARTY_PLAYER_EDITOR_STYLE=`
.xc-party-player-editor{box-sizing:border-box;display:grid!important;grid-template-columns:minmax(0,.82fr) minmax(0,1.3fr) auto!important;gap:8px;align-items:center;margin:0;padding:12px;border:1px solid #786d60;border-radius:8px;background:#1a222e;color:#f8e9c9;min-width:0}
.xc-party-player-editor input,.xc-party-player-editor select{box-sizing:border-box!important;width:100%!important;min-width:0!important;max-width:none!important;margin:0!important;font-size:15px!important;min-height:42px;padding:7px 8px!important;color:#f8e9c9!important;background:#191720!important;border:1px solid #aa814b!important;border-radius:6px!important}
.xc-party-player-editor :focus-visible{outline:2px solid #f4ca78!important;outline-offset:2px}
.xc-party-player-editor .xc-party-player-name{grid-column:1;grid-row:1}.xc-party-player-editor .xc-party-player-kind{grid-column:2;grid-row:1}.xc-party-player-editor .xc-party-player-speed{grid-column:2;grid-row:2}.xc-party-player-editor .xc-party-player-info{grid-column:1;grid-row:2;font:600 12px/1.3 system-ui;color:#efcf94;overflow-wrap:anywhere}.xc-party-player-editor .xc-party-player-remove{grid-column:3;grid-row:1;min-width:34px;min-height:42px;font-size:18px;padding:5px!important}.xc-party-player-editor [hidden]{display:none!important}.xc-party-player-editor .xc-party-player-extra{grid-column:1;grid-row:3}
@media(max-width:850px){.xc-party-player-editor{gap:5px;padding:7px}.xc-party-player-editor input,.xc-party-player-editor select{font-size:13px!important;min-height:37px}.xc-party-player-editor .xc-party-player-remove{min-height:37px;min-width:29px}}
`;
