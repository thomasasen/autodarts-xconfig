import { resolveLocalStorage, readStorageValue, writeStorageValue } from "../../../config/storage-access.js";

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

// Browser-local preference, not part of shared/exported game configuration.
export const BOARD_PREFERENCE_KEY = "autodarts-xconfig.cannon-clash.board-ip";

export function loadBoardPreference(windowRef) {
  const saved = readStorageValue(resolveLocalStorage({ windowRef }), BOARD_PREFERENCE_KEY).value;
  return boardEndpoint(saved) ? new URL(boardEndpoint(saved)).hostname : "";
}

export function saveBoardPreference(windowRef, value) {
  const endpoint = boardEndpoint(value);
  if (!endpoint) return false;
  return writeStorageValue(resolveLocalStorage({ windowRef }), BOARD_PREFERENCE_KEY, new URL(endpoint).hostname).ok;
}

// Board Manager 2.1 uses camelCase status/event names and flat dart fields.
// Verified against HomeDarts' published real 2.1.0 captures; the legacy
// nested representation remains separately accepted.
function boardPhrase(value) {
  return String(value ?? "").trim().replace(/([a-z])([A-Z])/g, "$1 $2").toLowerCase();
}

function legacySegmentName(raw) {
  return typeof raw?.segment === "string" ? raw.segment : raw?.segment?.name;
}

function isExplicitBouncer(flat, raw, segment, score) {
  return flat && raw.bouncer === true && segment === "MISS" && score === 0;
}

function hasConsistentPhysicalPoints(raw, score) {
  return (raw.points == null || raw.points === score) && raw.cheated !== true;
}

function dart(raw) {
  const flat = typeof raw?.segmentName === "string" && raw.segment == null;
  const name = flat ? raw.segmentName : legacySegmentName(raw);
  if (typeof name !== "string") return null;
  const segment = name.trim().toUpperCase();
  const match = /^([SDT])([1-9]|1\d|20)$/.exec(segment);
  const miss = /^M([1-9]|1\d|20)$/.exec(segment);
  const number = flat ? raw.segmentNumber : raw.segment?.number;
  const multiplier = flat ? raw.multiplier : raw.segment?.multiplier;
  let score;
  if (match) {
    const expectedNumber = Number(match[2]);
    const expectedMultiplier = ({ S: 1, D: 2, T: 3 }[match[1]]);
    if ((number != null && number !== expectedNumber) || (multiplier != null && multiplier !== expectedMultiplier)) return null;
    score = expectedNumber * expectedMultiplier;
  } else if (["BULL", "DB", "D25", "50"].includes(segment)) score = 50;
  else if (["25", "SB", "S25", "OUTER BULL"].includes(segment)) score = 25;
  else if (["MISS", "OUT", "0", "M0"].includes(segment)) score = 0;
  else if (miss && number === Number(miss[1]) && multiplier === 0) score = 0;
  else return null;
  if (flat && (!Number.isInteger(number) || !Number.isInteger(multiplier) || number * multiplier !== score)) return null;
  // Newer detection additionally reports points and a cheated marker.
  // These must not contradict a physical segment or be interpreted as a throw.
  if (!hasConsistentPhysicalPoints(raw, score)) return null;
  // A failed 2.1 bouncer explicitly reported as Miss is worth zero;
  // any other failed placement has no trustworthy physical score.
  if (raw.failed === true && !isExplicitBouncer(flat, raw, segment, score)) return null;
  const coords = flat ? { x: raw.coordsX, y: raw.coordsY } : raw.coords;
  if (coords != null && (!Number.isFinite(coords.x) || !Number.isFinite(coords.y))) return null;
  const position = raw.failed === true ? null : coords;
  return { score, key: JSON.stringify([segment, position?.x ?? null, position?.y ?? null]) };
}

export function normalizeBoardState(raw) {
  if (raw?.connected !== true || raw.running !== true) return null;
  const status = boardPhrase(raw.status);
  const event = boardPhrase(raw.event);
  const emptyThrows = raw.numThrows === 0 ? [] : null;
  const throws = Array.isArray(raw.throws) ? raw.throws : emptyThrows;
  if (!throws || throws.length > 3 || (raw.numThrows != null && raw.numThrows !== throws.length)) return null;
  const darts = throws.map(dart);
  if (darts.includes(null)) return null;
  let phase;
  if (event === "takeout started" || status === "takeout in progress") phase = "taking";
  else if (status === "throw" && event === "takeout finished") {
    if (!darts.length) phase = "cleared";
    // A real 2.1 board can publish the first new dart before changing
    // the event from takeoutFinished to throwDetected. Require the exact
    // observed flat shape; the cursor still requires the preceding clear.
    else if (raw.event === "takeoutFinished" && raw.numThrows == null &&
      throws.every((entry) => typeof entry?.segmentName === "string" && entry.segment == null)) phase = "ready";
    else return null;
  } else if (status === "throw") phase = "ready";
  // A real Board Manager switches to Takeout immediately on dart three,
  // while the event is still Throw detected. The full visit remains valid.
  else if (status === "takeout" && event === "throw detected" && darts.length === 3) phase = "ready";
  else return null;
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
      if (!snapshot) {
        if (raw?.connected === false) fail("Board Manager erreichbar, aber die Board-Erkennung ist nicht verbunden.");
        else if (raw?.running === false) fail("Board Manager erreichbar, aber die Erkennung ist angehalten. Erkennung dort starten.");
        else fail("Board-Zustand unbekannt oder nicht wurfbereit.");
        return;
      }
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
  schedule = setTimeout, unschedule = clearTimeout, now = Date.now, intervalMs = 500,
  requestTimeoutMs = 4000 }) {
  const url = boardEndpoint(input);
  let active = false;
  let timer = null;
  let request = null;
  let initialDeadline = 0;
  let closePending = null;
  let requestDeadline = null;
  function stop() {
    active = false;
    if (timer !== null) unschedule(timer);
    timer = null;
    closePending?.();
    closePending = null;
    if (requestDeadline !== null) clearTimeout(requestDeadline);
    requestDeadline = null;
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
    const complete = (raw, errorMessage = "") => {
      if (finished) return;
      finished = true;
      const pendingRequest = request;
      request = null;
      closePending = null;
      if (requestDeadline !== null) clearTimeout(requestDeadline);
      requestDeadline = null;
      if (!active) return;
      if (!raw) {
        pendingRequest?.abort?.();
        fail(errorMessage || "Board nicht erreichbar oder Anfrage blockiert. LAN-Verbindung, Port 3180 und IP-Freigabe in Tampermonkey prüfen.");
        return;
      }
      try { cursor.accept(raw); } catch { fail("Board-Verarbeitung abgebrochen."); }
      if (active) timer = schedule(poll, intervalMs);
    };
    closePending = () => { finished = true; };
    requestDeadline = setTimeout(() => complete(null, "Keine Antwort des Board Managers. LAN-IP, Port 3180, laufende Erkennung und Tampermonkey-IP-Freigabe prüfen."), requestTimeoutMs);
    try {
      const handle = gmRequest({
        method: "GET", url, anonymous: true, redirect: "error", timeout: 3000,
        responseType: "text", headers: { Accept: "application/json" },
        onload(response) {
          try {
            if (response.finalUrl && response.finalUrl !== url) {
              complete(null, "Board-Anfrage umgeleitet und aus Sicherheitsgründen abgebrochen.");
            } else if (response.status === 401 || response.status === 403) {
              complete(null, "Board-Zugriff verweigert. Board Manager und Tampermonkey-IP-Freigabe prüfen.");
            } else if (response.status !== 200) {
              complete(null, `Board nicht erreichbar (HTTP ${response.status || 0}). LAN-IP, Port 3180 und Tampermonkey-IP-Freigabe prüfen.`);
            } else if (typeof response.responseText !== "string" || response.responseText.length > 65536) {
              complete(null, "Ungültige Board-API-Antwort. Board Manager und Version prüfen.");
            } else complete(JSON.parse(response.responseText));
          } catch { complete(null, "Ungültige JSON-Antwort vom Board Manager."); }
        },
        onerror: () => complete(null), ontimeout: () => complete(null, "Keine Antwort des Board Managers. LAN-IP, Port 3180 und Tampermonkey-IP-Freigabe prüfen."), onabort: () => complete(null),
      });
      if (!finished) request = handle;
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
