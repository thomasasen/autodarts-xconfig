// Experimental independent local-board play. The game consumes verified
// Board Manager snapshots; this module never changes the Board Manager.
export function boardEndpoint(input) {
  const match = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})(?::3180)?$/.exec(String(input).trim());
  if (!match) return null;
  const octets = match.slice(1).map(Number);
  if (octets.some((n, i) => n > 255 || String(n) !== match[i + 1])) return null;
  const [a, b] = octets;
  if (!(a === 10 || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168))) return null;
  return `http://${octets.join(".")}:3180/api/state`;
}

function dart(raw) {
  const name = typeof raw?.segment === "string" ? raw.segment : raw?.segment?.name;
  if (typeof name !== "string") return null;
  const segment = name.trim().toUpperCase();
  const match = /^([SDT])([1-9]|1\d|20)$/.exec(segment);
  let score;
  if (match) score = Number(match[2]) * ({ S: 1, D: 2, T: 3 }[match[1]]);
  else if (["BULL", "DB", "D25", "50"].includes(segment)) score = 50;
  else if (["25", "SB", "S25", "OUTER BULL"].includes(segment)) score = 25;
  else if (["MISS", "OUT", "0", "M0"].includes(segment)) score = 0;
  else return null;
  const coords = raw.coords;
  if (coords != null && (!Number.isFinite(coords.x) || !Number.isFinite(coords.y))) return null;
  return { score, key: JSON.stringify([segment, coords?.x ?? null, coords?.y ?? null]) };
}

export function normalizeBoardState(raw) {
  if (raw?.connected !== true || raw.running !== true) return null;
  const status = String(raw.status ?? "").trim().toLowerCase();
  const event = String(raw.event ?? "").trim().toLowerCase();
  let phase;
  if (event === "takeout started" || status === "takeout in progress") phase = "taking";
  else if (status === "throw" && event === "takeout finished") phase = "cleared";
  else if (status === "throw") phase = "ready";
  // A real Board Manager switches to Takeout immediately on dart three,
  // while the event is still Throw detected. The full visit remains valid.
  else if (status === "takeout" && event === "throw detected") phase = "ready";
  else return null;
  const emptyThrows = raw.numThrows === 0 ? [] : null;
  const throws = Array.isArray(raw.throws) ? raw.throws : emptyThrows;
  if (!throws || throws.length > 3 || (raw.numThrows != null && raw.numThrows !== throws.length)) return null;
  if (status === "takeout" && event === "throw detected" && throws.length !== 3) return null;
  const darts = throws.map(dart);
  if (darts.includes(null)) return null;
  if (phase === "cleared" && darts.length) return null;
  return { phase, darts };
}

export function createBoardCursor({ onReady, onDart, onTakeout, onFault, onSnapshot }) {
  let started = false;
  let failed = false;
  let taking = false;
  let accepted = [];
  const fail = (message) => {
    failed = true;
    onFault(message);
  };
  return {
    accept(raw) {
      if (failed) return;
      const snapshot = normalizeBoardState(raw);
      if (!snapshot) { fail("Board-Zustand unbekannt oder nicht bereit."); return; }
      const { phase, darts } = snapshot;
      if (!started) {
        if (phase !== "taking" && darts.length === 0) {
          started = true;
          onReady();
        }
        return;
      }
      if (onSnapshot?.(snapshot) === false) { failed = true; return; }
      if (phase === "taking") {
        // Removal can shorten the list; never infer or score a new dart here.
        if (darts.length > accepted.length || darts.some((d) => !accepted.some((a) => a.key === d.key))) {
          fail("Nicht eindeutig erfasster Dart beim Abziehen.");
          return;
        }
        taking = true;
        return;
      }
      if (phase === "cleared") {
        if (accepted.length) {
          accepted = [];
          taking = false;
          onTakeout();
        } else taking = false;
        return;
      }
      if (taking || darts.length < accepted.length ||
          accepted.some((d, index) => d.key !== darts[index]?.key)) {
        fail("Wurfkorrektur oder Abziehen nicht eindeutig erkannt.");
        return;
      }
      for (const entry of darts.slice(accepted.length)) {
        accepted.push(entry);
        // Returning false signals a finished game; do not score remaining darts.
        if (onDart(entry.score) === false) { failed = true; break; }
      }
    },
    hasStarted: () => started,
  };
}

export function createBoardAdapter({ input, gmRequest, onReady, onDart, onTakeout, onFault, onSnapshot,
  schedule = setTimeout, unschedule = clearTimeout, now = Date.now, intervalMs = 500 }) {
  const url = boardEndpoint(input);
  let active = false;
  let timer = null;
  let request = null;
  let initialDeadline = 0;
  let closePending = null;
  function stop() {
    active = false;
    if (timer !== null) unschedule(timer);
    timer = null;
    closePending?.();
    closePending = null;
    request?.abort?.();
    request = null;
  }
  function fail(message) {
    stop();
    onFault(message);
  }
  const cursor = createBoardCursor({ onReady, onDart, onTakeout, onFault: fail, onSnapshot });
  function poll() {
    if (!active) return;
    if (!cursor.hasStarted() && now() >= initialDeadline) {
      fail("Board nicht innerhalb 60 Sekunden leer und wurfbereit.");
      return;
    }
    let finished = false;
    const complete = (raw) => {
      if (finished) return;
      finished = true;
      request = null;
      closePending = null;
      if (!active) return;
      if (!raw) { fail("Board-Verbindung unterbrochen. IP-Freigabe in Tampermonkey prüfen."); return; }
      try { cursor.accept(raw); } catch { fail("Board-Verarbeitung abgebrochen."); }
      if (active) timer = schedule(poll, intervalMs);
    };
    closePending = () => { finished = true; };
    try {
      request = gmRequest({
        method: "GET", url, anonymous: true, redirect: "error", timeout: 3000,
        responseType: "text", headers: { Accept: "application/json" },
        onload(response) {
          try {
            if (response.status !== 200 || (response.finalUrl && response.finalUrl !== url)
              || typeof response.responseText !== "string" || response.responseText.length > 65536) {
              complete(null);
            } else complete(JSON.parse(response.responseText));
          } catch { complete(null); }
        },
        onerror: () => complete(null), ontimeout: () => complete(null), onabort: () => complete(null),
      });
    } catch { complete(null); }
  }
  return {
    start() {
      if (active) return;
      if (!url || typeof gmRequest !== "function") {
        onFault("Private IPv4-Adresse des Boards (Port 3180) und Tampermonkey-Zugriff erforderlich.");
        return;
      }
      initialDeadline = now() + 60000;
      active = true;
      poll();
    },
    stop,
  };
}
