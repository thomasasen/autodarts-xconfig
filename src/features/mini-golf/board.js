import { createBoardAdapter, normalizeBoardDart } from "../../shared/party-games/board-adapter.js";

const ringByName = new Map([
  ["singleinner", "inner"], ["innersingle", "inner"], ["singleouter", "outer"], ["outersingle", "outer"],
  ["single", "single"], ["triple", "triple"], ["treble", "triple"], ["double", "double"],
  ["innerbull", "db"], ["bullinner", "db"], ["doublebull", "db"], ["db", "db"],
  ["outerbull", "sb"], ["bullouter", "sb"], ["singlebull", "sb"], ["sb", "sb"],
  ["miss", "miss"], ["out", "miss"], ["outside", "miss"],
]);

const bedName = value => typeof value === "string" ? value.trim().replace(/[\s_-]/g, "").toLowerCase() : "";
const nonRegularNumber=segment=>segment==="MISS"?0:25;
function nonRegularBed(segment){if(segment==="MISS")return "miss";
 return segment==="D25"?"db":"sb";}
function resolveReportedBed(expected,reported,compatibility){
 if(expected!=="single")return reported!=null&&reported!==expected?null:expected;
 if(reported==="inner"||reported==="outer")return compatibility?"single":reported;
 return compatibility&&(reported==null||reported==="single")?"single":null;
}
function validReportedBullOrMiss(raw,flat,expected){
 // Legacy number/multiplier/points must not contradict segment labels.
 const rawNumber=flat?raw.segmentNumber:raw.segment?.number;
 const rawMultiplier=flat?raw.multiplier:raw.segment?.multiplier;
 if(expected==="db"||expected==="sb"){
  if(rawNumber!=null&&rawNumber!==25)return false;
  if(rawMultiplier!=null&&rawMultiplier!==(expected==="db"?2:1))return false;
 }else if(expected==="miss"&&rawMultiplier!=null&&rawMultiplier!==0)return false;
 return true;
}
function strictDart(raw, compatibility, base = normalizeBoardDart(raw)) {
  if (!base) return null;
  const flat = typeof raw?.segmentName === "string" && raw.segment == null;
  // Do not accept conflicting simultaneous representations.
  if (!flat && raw?.segmentName != null) return null;
  const name = flat ? raw.bed : raw?.segment?.bed;
  const token = bedName(name);
  if (name != null && (!token || !ringByName.has(token))) return null;
  const reported = ringByName.get(token);
  const segment = base.segment;
  const regular = /^([SDT])([1-9]|1\d|20)$/.exec(segment);
  const number = regular ? Number(regular[2]) : nonRegularNumber(segment);
  const expected = regular ? ({S:"single",D:"double",T:"triple"}[regular[1]]) : nonRegularBed(segment);
  const bed=resolveReportedBed(expected,reported,compatibility);
  if(bed===null)return null;
  if(!validReportedBullOrMiss(raw,flat,expected))return null;
  // The documented protocol uses coordinates as physical identity. Their unit
  // scale/ring thresholds are not part of that contract, so never guess a bed
  // from a radius. Preserve the measured coordinates and reported ring in key.
  const [rawSegment, x, y] = JSON.parse(base.key);
  return {...base, number, bed, key: JSON.stringify([rawSegment, x, y, reported ?? null])};
}

export function normalizeMiniGolfBoardDart(raw, compatibility = false) {
  const entry = strictDart(raw, compatibility === true);
  return entry ? {number: entry.number, bed: entry.bed, segment: entry.segment} : null;
}

function publicDart({number, bed, segment}) { return {number, bed, segment}; }

// A new controller instance is created per physical board session. The shared
// cursor owns snapshot identity, ordered delivery, takeout and reconnect.
export function createMiniGolfBoardController({gmRequest, onReady, onDart, onTakeout, onFault,
  onCorrection, onSnapshot, onAcceptedVisit, onPause, onResume, schedule, unschedule,
  now, intervalMs, requestTimeoutMs, reconnectAttempts = 2, compatibility = false} = {}) {
  let adapter = null;
  const stop = () => { const current = adapter; adapter = null; current?.stop(); };
  return {
    start(boardIp) {
      if (adapter) return false;
      const fault = (message, code) => { stop(); onFault?.(message, code); };
      adapter = createBoardAdapter({
        input: boardIp, gmRequest, schedule, unschedule, now, intervalMs, requestTimeoutMs, reconnectAttempts,
        normalizeDart: (raw, base) => strictDart(raw, compatibility === true, base),
        onReady: (snapshot, metadata) => onReady?.(snapshot, metadata),
        onSnapshot(snapshot, metadata) {
          if (onSnapshot?.(snapshot, metadata) === false) { stop(); return false; }
          return true;
        },
        onDart(_score, entry) {
          // A game may ignore remaining physical darts after early holing; it
          // returns true to keep tracking identities until confirmed removal.
          // Returning false explicitly ends the input session.
          if (onDart?.(publicDart(entry), entry) === false) { stop(); return false; }
          return true;
        },
        onTakeout: () => onTakeout?.(),
        onFault: fault,
        onCorrection(before, after, metadata) {
          // Same physical position, no implicit change, no correction after
          // removal. The application must explicitly confirm and replay.
          const changes = before.filter((entry, i) => entry.key !== after[i]?.key);
          if (changes.length !== 1) return false;
          const i = before.findIndex((entry, index) => entry.key !== after[index]?.key);
          const [, x, y] = JSON.parse(before[i].key);
          const [, nx, ny] = JSON.parse(after[i].key);
          if (!Number.isFinite(x) || !Number.isFinite(y) || x !== nx || y !== ny) return false;
          return onCorrection?.(before, after, metadata) === true;
        },
        onAcceptedVisit: (entries, metadata) => onAcceptedVisit?.(entries, metadata),
        onPause: onPause ? reason => onPause(reason) : undefined,
        onResume: onResume ? () => onResume() : undefined,
      });
      adapter.start();
      return adapter !== null;
    },
    stop,
    dispose: stop,
    getRequestSequence: () => adapter?.getRequestSequence() ?? 0,
  };
}
