// A local tournament scores only a game's confirmed ranking, never its raw points.
export const ARCADE_TOURNAMENT_GAMES = Object.freeze([
  {key:"cannon-clash",title:"Cannon Clash",min:2,max:8,even:true},
  {key:"vault-cracker",title:"Vault Cracker",min:2,max:8},
  {key:"retro-combat",title:"Retro Combat",min:2,max:2},
  {key:"mini-golf",title:"Mini Golf",min:2,max:8},
]);
export function tournamentGameCompatible(key,count){
  const game=ARCADE_TOURNAMENT_GAMES.find(row=>row.key===key);
  return Boolean(game&&Number.isInteger(count)&&count>=game.min&&count<=game.max&&(!game.even||count%2===0));
}
function validatePlayers(players){
  if(!Array.isArray(players)||players.length<2||players.length>8)throw new RangeError("2-8 tournament participants required");
  const ids=new Set();
  return players.map(player=>{
    const {id,name,kind,botLevel,speed}=player??{};
    if(typeof id!=="string"||!id||ids.has(id)||typeof name!=="string"||!name.trim()||name.trim().length>64||!["human","bot"].includes(kind)||kind==="bot"&&(!Number.isInteger(botLevel)||botLevel<1||botLevel>11||!["fast","realistic"].includes(speed)))throw new RangeError("Invalid tournament player");
    ids.add(id);return {id,name:name.trim(),kind,...(kind==="bot"?{botLevel,speed}:{})};
  });
}
export function createArcadeTournament({players,games,mode="board"}={}){
  const roster=validatePlayers(players);
  if(!["board","demo"].includes(mode)||mode==="board"&&!roster.some(p=>p.kind==="human"))throw new RangeError("Invalid tournament play mode");
  if(!Array.isArray(games)||games.length<2||games.length>4||new Set(games).size!==games.length||games.some(key=>!tournamentGameCompatible(key,roster.length)))throw new RangeError("Select two to four compatible distinct games");
  return {players:roster,games:[...games],mode,results:[],attempt:0,active:null,status:"between"};
}
export function startArcadeTournamentStage(state){
  if(state.status!=="between"||state.active||state.results.length>=state.games.length)return state;
  const attempt=state.attempt+1;
  return {...state,attempt,active:{key:state.games[state.results.length],attempt},status:"playing"};
}
export function cancelArcadeTournamentStage(state,attempt){
  if(state.status!=="playing"||state.active?.attempt!==attempt)return state;
  return {...state,active:null,status:"between"};
}
export function tournamentPlacementUnits(players,ranking){
  if(!Array.isArray(ranking)||!ranking.length||ranking.some(group=>!Array.isArray(group)||!group.length))throw new RangeError("Invalid confirmed ranking");
  const ids=new Set(players.map(player=>player.id)),flat=ranking.flat();
  if(flat.length!==ids.size||new Set(flat).size!==ids.size||flat.some(id=>!ids.has(id)))throw new RangeError("Ranking must partition tournament participants");
  let first=0;const entries=[];
  for(const group of ranking){
    // Average equally shared occupied positions, stored as doubled integer units.
    const units=2*(players.length-1-first)-(group.length-1);
    for(const id of group)entries.push([id,units]);
    first+=group.length;
  }
  return Object.fromEntries(entries);
}
export function finishArcadeTournamentStage(state,{key,attempt,ranking}={}){
  if(state.status!=="playing"||state.active?.attempt!==attempt||state.active?.key!==key)return state;
  const points=tournamentPlacementUnits(state.players,ranking),results=[...state.results,{key,ranking:ranking.map(group=>[...group]),points}];
  return {...state,results,active:null,status:results.length===state.games.length?"finished":"between"};
}
export function arcadeTournamentStandings(state){
  const sorted=state.players.map(player=>({...player,units:state.results.reduce((sum,result)=>sum+result.points[player.id],0)})).sort((a,b)=>b.units-a.units);
  return sorted.map((row,index)=>({...row,place:sorted.findIndex(candidate=>candidate.units===row.units)+1,index}));
}
export function rankingByWinners(players,winnerIds,{draw=false}={}){
  const ids=players.map(p=>p.id),winnerSet=new Set(winnerIds??[]);
  if(!winnerSet.size){if(draw){return [ids];}throw new RangeError("Missing confirmed game winner");}
  const winners=ids.filter(id=>winnerSet.has(id)),others=ids.filter(id=>!winnerSet.has(id));
  if(winners.length!==winnerSet.size)throw new RangeError("Unknown game winner");
  return others.length?[winners,others]:[winners];
}
export function rankingByPlaces(players,standings){
  const groups=[];let previous=-1;
  for(const row of standings){if(!Number.isInteger(row.place)||row.place<1||row.place<previous||!players[row.index]){throw new RangeError("Invalid game standings");}if(previous!==row.place){groups.push([]);}groups.at(-1).push(players[row.index].id);previous=row.place;}
  tournamentPlacementUnits(players,groups);return groups;
}
