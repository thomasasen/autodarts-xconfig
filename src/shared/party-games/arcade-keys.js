// Shared keyboard/remote controls. Never synthesize a scoring dart or board takeout.
const labels = { pause: ["P", "Pause / Fortsetzen"], correct: ["C", "Dart korrigieren"], quit: ["Q", "Partie verlassen"], help: ["H", "Tastenhilfe"] };

export function arcadeShortcut(event) {
  if (!event || event.defaultPrevented || event.repeat || event.isComposing || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return null;
  if (event.target?.closest?.("input,textarea,select,[contenteditable]:not([contenteditable=false]),[role=textbox]")) return null;
  const key = typeof event.key === "string" ? event.key.toLowerCase() : "";
  const actions = { p: "pause", c: "correct", q: "quit", h: "help" }; return Object.hasOwn(actions,key) ? actions[key] : null;
}

function available(button) {
  return Boolean(button?.isConnected && !button.disabled &&
    button.getAttribute?.("aria-disabled") !== "true" && !button.closest?.("[hidden],[inert]") &&
    (button.getClientRects?.().length ?? 0));
}

function activeModal(documentRef, root) {
  return Boolean(documentRef.querySelector?.("dialog[open]") || [...root.querySelectorAll('[role="dialog"]')].some(available));
}

export function installArcadeKeys({ documentRef, root, actions = {}, isActive = () => true, helpHost = null }) {
  if (!root || !documentRef?.addEventListener) return { dispose() {} };
  let dialog = null, restoreFocus = null;
  const targets = key => key === "pause" ? [actions.resume?.(), actions.pause?.()] : [actions[key]?.()];
  const target = key => targets(key).find(available);
  const mark = (button, key) => {
    if (typeof button?.hasAttribute === "function" && !button.hasAttribute("aria-keyshortcuts")) {
      button.setAttribute("aria-keyshortcuts", labels[key][0]);
      const title = button.getAttribute("title");
      button.title = (title ? title + " · " : "") + labels[key][1] + " (" + labels[key][0] + ")";
    }
  };
  function close() {
    if (!dialog) return;
    const element = dialog;
    dialog = null;
    if (element.open) element.close();
    element.remove();
    if (restoreFocus?.isConnected && !restoreFocus.closest("[hidden],[inert]")) restoreFocus.focus?.();
    restoreFocus = null;
  }
  function show(key) {
    if (dialog || typeof documentRef.createElement !== "function") return;
    const panel = documentRef.createElement("dialog");
    if (typeof panel.showModal !== "function") return;
    dialog = panel;
    restoreFocus = documentRef.activeElement;
    panel.setAttribute("aria-label", key === "quit" ? "Partie verlassen bestätigen" : "Arcade-Tastenhilfe");
    panel.style.cssText = "color:#fff;background:#142331;border:2px solid #e8cf58;border-radius:12px;padding:24px;max-width:min(90vw,540px);font:20px/1.5 system-ui,sans-serif;box-shadow:0 10px 40px #000b";
    const title = documentRef.createElement("h2");
    title.textContent = key === "quit" ? "Partie verlassen?" : "Bedienung per Tastatur";
    panel.append(title);
    if (key === "help") {
      const list = documentRef.createElement("ul");
      for (const action of ["pause", "correct", "quit", "help"]) {
        const item = documentRef.createElement("li");
        item.textContent = labels[action].join(" · ") + (action !== "help" && !target(action) ? " (hier nicht verfügbar)" : "");
        list.append(item);
      }
      panel.append(list);
    }
    const note = documentRef.createElement("p");
    const lock = root.dataset?.partyWakeLock;
    if (key === "quit") {
      note.textContent = "Die laufende Partie wird beendet. Der aktuelle Spielstand kann dabei verloren gehen.";
    } else {
      const wakeLockMessage = lock === "active" ? "Bildschirm-Wachhaltung aktiv." : "Bildschirm-Wachhaltung nicht aktiv. Bei Bedarf Bildschirm-Standby am Gerät deaktivieren.";
      note.textContent = wakeLockMessage + " Die Dartboard-Erkennung ist davon unabhängig. Die Partie läuft weiter; zum Pausieren P verwenden, sofern verfügbar.";
    }
    panel.append(note);
    const cancel = documentRef.createElement("button");
    cancel.type = "button";
    cancel.textContent = key === "quit" ? "Weiterspielen" : "Schließen";
    cancel.style.cssText = "min-height:44px;padding:8px 18px;font:inherit;cursor:pointer";
    cancel.addEventListener("click", close);
    panel.append(cancel);
    if (key === "quit") {
      const confirm = documentRef.createElement("button");
      confirm.type = "button";
      confirm.textContent = "Partie verlassen";
      confirm.style.cssText = "min-height:44px;padding:8px 18px;margin-left:10px;font:inherit;cursor:pointer";
      confirm.addEventListener("click", () => { const button = target("quit"); close(); if (isActive() && available(button)) button.click(); });
      panel.append(confirm);
    }
    panel.addEventListener("cancel", e => { e.preventDefault(); close(); });
    panel.addEventListener("close", () => { if (dialog === panel) close(); });
    root.append(panel);
    try { panel.showModal(); cancel.focus(); } catch { close(); }
  }
  function onKey(event) {
    const key = arcadeShortcut(event);
    if (!key || !root.isConnected || root.closest("[hidden],[inert]") || !isActive()) return;
    if (event.target && event.target !== documentRef && event.target !== documentRef.body && !root.contains(event.target)) return;
    if (key === "help" && dialog?.open && dialog.contains(event.target) && dialog.getAttribute("aria-label") === "Arcade-Tastenhilfe") {
      event.preventDefault(); close(); return;
    }
    if (activeModal(documentRef, root)) return;
    if (key === "help") {
      event.preventDefault();
      show("help");
    } else {
      const button = target(key);
      if (!button) return;
      mark(button, key);
      event.preventDefault();
      if (key === "quit") show("quit");
      else button.click();
    }
  }
  let helpButton = null;
  if (helpHost && typeof documentRef.createElement === "function") {
    helpButton = documentRef.createElement("button"); helpButton.type = "button";
    helpButton.textContent = "Tastenhilfe (H)"; helpButton.setAttribute("aria-label", "Arcade-Tastenhilfe öffnen");
    helpButton.addEventListener("click", () => { if (!activeModal(documentRef, root)) show("help"); }); helpHost.appendChild(helpButton); mark(helpButton, "help");
  }
  documentRef.addEventListener("keydown", onKey);
  for (const key of ["pause", "correct", "quit", "help"]) for (const button of targets(key)) mark(button, key);
  return { dispose() { documentRef.removeEventListener("keydown", onKey); close(); helpButton?.remove(); } };
}
