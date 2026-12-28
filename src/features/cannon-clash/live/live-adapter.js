// Read-only live adapter: polls the Autodarts match state and feeds the
// existing controller with domain-shaped states. It never writes to the
// API. When no token/match is available, or the state does not look like
// Cannon Clash, the adapter stays inactive and the offline demo runs.
//
// The adapter is driven by injectable schedule/unschedule functions so
// polling can be tested deterministically. A generation epoch guards
// against duplicate polling chains after stop()/start().

import { mapMatchStateToDomainState, liveAnnouncementForPlayerChange } from "./state-mapper.js";

const MAX_CONSECUTIVE_FAILURES = 5;
// Polling backs off exponentially (2x, 4x, then capped at 8x the base
// interval) so a dead token or a non-Cannon-Clash match does not hammer
// the API at the base rate for the whole session.
const MAX_BACKOFF_SHIFT = 3;

export function createCannonClashLiveAdapter({
  controller,
  apiClient,
  getToken,
  getMatchId,
  onLiveChange,
  pollIntervalMs = 1500,
  schedule = (fn, ms) => setTimeout(fn, ms),
  unschedule = (handle) => clearTimeout(handle),
} = {}) {
  let running = false;
  let timer = null;
  let epoch = 0;
  let live = false;
  let lastState = null;
  let lastMatchId = null;
  let visitSequence = 0;
  let consecutiveFailures = 0;

  const setLive = (active) => {
    if (active === live) {
      return;
    }
    live = active;
    if (!active) {
      lastState = null;
      visitSequence = 0;
    }
    onLiveChange?.(active);
  };

  const deactivate = () => {
    consecutiveFailures = 0;
    setLive(false);
  };

  const scheduleNext = (currentEpoch) => {
    if (!running || currentEpoch !== epoch) {
      return;
    }
    if (timer !== null) {
      unschedule(timer);
      timer = null;
    }
    const backoffShift = Math.min(consecutiveFailures, MAX_BACKOFF_SHIFT);
    timer = schedule(() => { void poll(currentEpoch); }, pollIntervalMs * (2 ** backoffShift));
  };

  const noteFailure = () => {
    consecutiveFailures += 1;
    if (consecutiveFailures >= MAX_CONSECUTIVE_FAILURES) {
      setLive(false);
    }
  };

  const poll = async (currentEpoch) => {
    if (!running || currentEpoch !== epoch) {
      return;
    }
    const token = getToken?.() || "";
    const matchId = getMatchId?.() || "";
    if (!token || !matchId) {
      deactivate();
      scheduleNext(currentEpoch);
      return;
    }
    if (matchId !== lastMatchId) {
      setLive(false);
      lastMatchId = matchId;
      lastState = null;
      visitSequence = 0;
      consecutiveFailures = 0;
    }
    const fetchState = async () => {
      try {
        return await apiClient?.fetchMatchState(matchId);
      } catch {
        return null;
      }
    };
    const raw = await fetchState();
    if (!running || currentEpoch !== epoch) {
      return;
    }
    if (!raw) {
      // Transient API failure: keep the last live frame for a while, back
      // off, and give up (deactivate) after a budget so a dead token/match
      // does not freeze the overlay forever.
      noteFailure();
      scheduleNext(currentEpoch);
      return;
    }
    const mapState = () => {
      try {
        return mapMatchStateToDomainState(raw, { visitSequence });
      } catch {
        return null;
      }
    };
    const mapped = mapState();
    if (!mapped) {
      // Not a Cannon Clash state (or a malformed one): back off instead of
      // re-polling at the base rate; only give up after the failure budget.
      noteFailure();
      scheduleNext(currentEpoch);
      return;
    }
    consecutiveFailures = 0;
    try {
      const previous = lastState;
      const announcement = previous
        ? liveAnnouncementForPlayerChange(previous, mapped)
        : "Live-Match erkannt";
      mapped.gameId = matchId;
      if (mapped.currentVisit && (!previous || !previous.currentVisit
        || previous.currentVisit.playerId !== mapped.currentVisit.playerId
        || previous.currentVisit.visitId !== mapped.currentVisit.visitId
        || mapped.currentVisit.darts.length < previous.currentVisit.darts.length)) {
        const syntheticId = mapped.currentVisit.visitId === `live-visit-${visitSequence}`;
        visitSequence += 1;
        mapped.visitSequence = visitSequence;
        if (syntheticId) mapped.currentVisit.visitId = `live-visit-${visitSequence}`;
      }
      lastState = mapped;
      controller?.setLiveState?.(mapped, announcement ? { announcement } : {});
      setLive(true);
    } catch {
      // A single bad render must not kill the polling loop.
    }
    scheduleNext(currentEpoch);
  };

  return {
    start() {
      if (running) {
        return;
      }
      running = true;
      epoch += 1;
      const currentEpoch = epoch;
      scheduleNext(currentEpoch);
    },
    stop() {
      if (!running) {
        return;
      }
      running = false;
      epoch += 1;
      if (timer !== null) {
        unschedule(timer);
        timer = null;
      }
      setLive(false);
    },
    isLive() {
      return live;
    },
  };
}
