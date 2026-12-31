/** Optional Fair fighter style: at most one two-point *transfer*, never extra
 * score. Broader primary ring/sequence conditions plus a third-dart fallback.
 * Full-health attacks and ineffective healing remain neutral.
 */
const FALLBACK=" Sonst beim dritten Wurf, falls er ein wirksamer Zieldart ist und eine Umverteilung möglich ist. Max. 1× je Aufnahme.";
export const RETRO_COMBAT_TRAITS = Object.freeze({
  tidal:Object.freeze({name:"Gezeiten",description:"Bis 50 HP: 2 Angriffspunkte werden zu Heilung."+FALLBACK}),
  quake:Object.freeze({name:"Erdbeben",description:"Double- oder Triple-Angriff: 2 Schaden werden zu Heilung."+FALLBACK}),
  volt:Object.freeze({name:"Impulsschutz",description:"Zweiter unterschiedlicher Angriffstreffer: 2 Schaden werden zu Heilung."+FALLBACK}),
  tempest:Object.freeze({name:"Aufwind",description:"Angriff nach Block oder auf ein zweites unterschiedliches Angriffsziel: 2 Schaden werden zu Heilung."+FALLBACK}),
  monolith:Object.freeze({name:"Standfest",description:"Single- oder Double-Angriff: 2 Schaden werden zu Heilung."+FALLBACK}),
  inferno:Object.freeze({name:"Feuerkonter",description:"Heiltreffer: 2 Heilpunkte werden zu Schaden; alternativ Triple-Angriff bis 50 HP: 2 Schaden werden zu Heilung."+FALLBACK}),
  thorn:Object.freeze({name:"Lebensdorn",description:"Perfect Heal: 2 Basisheilpunkte werden zu Schaden; alternativ zweiter unterschiedlicher Angriff bis 50 HP: 2 Schaden werden zu Heilung."+FALLBACK}),
  wraith:Object.freeze({name:"Schattenkonter",description:"Wechsel Angriff/Heilung oder zweiter unterschiedlicher Triple-Angriff: 2 Aktionspunkte werden umverteilt."+FALLBACK}),
});
const SHIFT=2;
function primaryTrigger(fighter, context) {
  switch(fighter){
    case "tidal":return context.kind==="attack"&&context.hp<=50;
    case "quake":return context.kind==="attack"&&["D","T"].includes(context.ring);
    case "volt":return context.kind==="attack"&&context.distinct>=2;
    case "tempest":return context.kind==="attack"&&(context.previous?.kind==="blocked"||context.distinct>=2);
    case "monolith":return context.kind==="attack"&&["S","D"].includes(context.ring);
    case "inferno":return context.kind==="recovery"||(context.kind==="attack"&&context.ring==="T"&&context.hp<=50);
    case "thorn":return context.kind==="recovery"?context.perfect:context.distinct>=2&&context.hp<=50;
    case "wraith":return context.previous?.kind===(context.kind==="attack"?"recovery":"attack")||(context.kind==="attack"&&context.ring==="T"&&context.distinct>=2);
    default:return false;
  }
}
export function redistributeRetroCombatTrait(state,{kind,parsed,scoringHp,perfectCombo,perfectRecovery,damage,healing,bonusHealing=0}) {
  const neutral={damage,healing,trait:null};
  if(!state.traits||!state.exchange||!["attack","recovery"].includes(kind)||state.visit.darts.some(d=>d.trait))return neutral;
  const previousDarts=state.visit.darts,fighter=state.players[state.activePlayerIndex].fighter,description=RETRO_COMBAT_TRAITS[fighter];
  const priorNumbers=previousDarts.filter(d=>d.kind===kind).map(d=>d.number);
  const context={kind,ring:parsed.ring,hp:scoringHp,perfect:kind==="attack"?perfectCombo:perfectRecovery,
    previous:previousDarts.at(-1),distinct:new Set([...priorNumbers,parsed.number]).size};
  const primary=primaryTrigger(fighter,context);
  if(!primary&&previousDarts.length!==2)return neutral;
  if(kind==="attack"&&damage>=SHIFT&&100-scoringHp-healing-bonusHealing>=SHIFT){
    return {damage:damage-SHIFT,healing:healing+SHIFT,trait:{name:description.name,shift:SHIFT,to:"healing",primary,base:true}};
  }
  if(kind==="recovery"&&healing>=SHIFT){
    return {damage:damage+SHIFT,healing:healing-SHIFT,trait:{name:description.name,shift:SHIFT,to:"damage",primary,base:true}};
  }
  return neutral;
}