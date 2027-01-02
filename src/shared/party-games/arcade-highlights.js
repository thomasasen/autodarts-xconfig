// Optional, ephemeral match memories. These are never a ranking or a persisted statistic.
const escapeHtml=value=>String(value??"").replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;").replaceAll("'","&#39;");
const bigHits={50:"Bullseye",54:"T18",57:"T19",60:"T20"};

export function arcadeHighlightEntries(game,state,players=state?.players??[]) {
  const terminalStatus=game==="vault"?"finished":"series-over";
  const terminal=game==="cannon"?state?.phase==="finished":state?.status===terminalStatus;
  if(!terminal)return [];
  const humanPlayers=players.filter(p=>p.kind!=="bot");
  return humanPlayers.flatMap(p=>{
    let title,detail;
    switch(game){
      case "retro":
        if(state.perfectComboPlayers?.includes(p.id)){title="Perfect Combo";detail="Alle drei Angriffsziele in einer Aufnahme getroffen.";}break;
      case "golf": {
        const index=state.players.findIndex(player=>player.id===p.id);
        const hole=state.scores?.[index]?.history?.findIndex(score=>score.holed&&score.strokes===1)??-1;
        if(hole>=0){title="Hole-in-One";detail=`Bahn ${hole+1} mit einem Schlag eingelocht.`;}break;
      }
      case "vault":
        if(Object.values(state.vaults??{}).some(v=>v.status==="cracked"&&v.crackedBy===p.id)){title="Letzter Code";detail="Das fünfte Schloss geöffnet.";}break;
      case "cannon": {
        const hit=state.highlightHits?.find(h=>h.playerId===p.id);
        if(hit&&Object.hasOwn(bigHits,hit.score)){title="Starker Treffer";detail=`${bigHits[hit.score]} · ${hit.score} Dartpunkte.`;}break;
      }
      default:break;
    }
    const name=players.filter(other=>other.name===p.name).length>1?`#${players.findIndex(other=>other.id===p.id)+1} ${p.name}`:p.name;
    return title?[{name,title,detail}]:[];
  });
}

// Closed by default: a player can ignore this card entirely. Text is escaped,
// no links, network calls, storage, analytics, export or external sharing.
export function arcadeHighlightCardMarkup(entries) {
  if(!entries.length)return "";
  const entryMarkup=entries.map(entry=>`<li style="padding:4px 0;overflow-wrap:anywhere"><strong style="font-size:inherit;color:inherit;line-height:1.25">${escapeHtml(entry.name)} · ${escapeHtml(entry.title)}</strong><br><span style="font-size:inherit;color:inherit;letter-spacing:normal">${escapeHtml(entry.detail)}</span></li>`).join("");
  return `<details data-xc-arcade-highlights style="box-sizing:border-box;pointer-events:auto;max-width:100%;min-width:0;margin:8px auto;padding:8px 12px;border:1px solid #e8ba63;border-radius:8px;background:#172236;color:#f8fafc;font-size:clamp(14px,1.35vw,22px);text-align:left"><summary style="cursor:pointer;font-weight:700;color:#ffe4a3">Persönliche Highlights ansehen (optional)</summary><div style="display:block;max-height:min(28vh,240px);overflow:auto"><span style="font-size:.85em;color:#d9e3ed;letter-spacing:normal">Nur bestätigte Highlights menschlicher Spieler dieser Partie.</span><ul style="list-style:none;padding:0;margin:6px 0">${entryMarkup}</ul></div></details>`;
}

export function mountArcadeHighlightCard(host) {
  const node=host.ownerDocument.createElement("div");
  node.hidden=true;host.appendChild(node);
  let prior="";
  return entries=>{
    const markup=arcadeHighlightCardMarkup(entries);
    if(markup!==prior){node.innerHTML=markup;node.hidden=!markup;prior=markup;}
  };
}
