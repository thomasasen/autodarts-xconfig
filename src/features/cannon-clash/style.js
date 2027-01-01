import { PARTY_PLAYER_EDITOR_STYLE } from "../../shared/party-games/player-editor.js";
import { CASTLE_COLLAPSE_MS } from "./logic.js";

export const STYLE_ID = "ad-xconfig-cannon-clash-style";
export const ROOT_CLASS = "xc-cannon-clash-root";

export function buildStyleText() {
  return `
.${ROOT_CLASS}{
  position:fixed;
  inset:0;
  z-index:9999;
  display:flex;
  flex-direction:column;
  background:#020817;
  font-family:system-ui,-apple-system,"Segoe UI",sans-serif;
  color:#f8fafc;
}
.${ROOT_CLASS} .xc-cc-scene-wrap{
  position:relative;
  flex:1 1 0;
  min-height:0;
  background:linear-gradient(#070e1f,#14213c);
  overflow:hidden;
}
.${ROOT_CLASS} .xc-cc-scene-wrap::before{
  content:"";
  position:absolute;
  inset:0 0 56.25vw;
  background:
    radial-gradient(circle at 75% 64%,#ffefcc 0 13px,#ffd89a33 14px,transparent 58px),
    radial-gradient(circle at 18% 39%,#fff9 0 1px,transparent 1.5px) 0 0 / 113px 97px,
    radial-gradient(circle at 65% 71%,#ffebbe99 0 1px,transparent 1.5px) 0 0 / 151px 83px,
    linear-gradient(#070e1f,#14213c);
}
.${ROOT_CLASS} .xc-cc-scene{
  display:block;
  position:absolute;
  bottom:0;
  width:100%;
  height:min(100%,56.25vw);
  overflow:hidden;
  filter:saturate(1.06);
}
.${ROOT_CLASS} .xc-cc-live{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
.${ROOT_CLASS} button{
  font:inherit;
  font-weight:700;
  border-radius:10px;
  border:1px solid rgba(255,255,255,.28);
  background:linear-gradient(180deg,#334155,#1e293b);
  color:#f8fafc;
  padding:8px 14px;
  cursor:pointer;
  box-shadow:0 3px 0 rgba(2,6,23,.45);
  transition:transform 120ms ease,filter 120ms ease,box-shadow 120ms ease;
}
.${ROOT_CLASS} button:hover:not(:disabled){transform:translateY(-1px);filter:brightness(1.2)}
.${ROOT_CLASS} button:active:not(:disabled){transform:translateY(1px);box-shadow:0 1px 0 rgba(2,6,23,.45)}
.${ROOT_CLASS} button:focus-visible{outline:2px solid #fbbf24;outline-offset:2px}
.${ROOT_CLASS} button:disabled{opacity:.45;cursor:default;transform:none}
/* Bottom HUD like the real game: team panels, turn panel, action row. */
.${ROOT_CLASS} .xc-cc-hud{
  flex:0 0 auto;
  padding:12px 16px 10px;
  background:linear-gradient(180deg,rgba(30,41,59,.92),rgba(15,23,42,.97));
  border-top:1px solid rgba(255,255,255,.16);
}
.${ROOT_CLASS} .xc-cc-hud-panels{
  display:grid;
  grid-template-columns:1fr 1.15fr 1fr;
  gap:12px;
  align-items:stretch;
}
.${ROOT_CLASS} .xc-cc-hud-panel{
  padding:10px 14px;
  border-radius:12px;
  border:1px solid rgba(255,255,255,.22);
  background:linear-gradient(160deg,rgba(30,41,59,.95),rgba(15,23,42,.95));
  min-width:0;
}
.${ROOT_CLASS} .xc-cc-hud-panel--blue{border-color:rgba(147,197,253,.55)}
.${ROOT_CLASS} .xc-cc-hud-panel--red{border-color:rgba(253,186,116,.55)}
/* The player whose turn it is not gets greyed out. */
.${ROOT_CLASS} .xc-cc-hud-panel--inactive{opacity:.55;filter:saturate(.35)}
.${ROOT_CLASS} .xc-cc-hud-panel--turn{border-color:rgba(251,191,36,.6);text-align:center}
.${ROOT_CLASS} .xc-cc-hud-team-row{display:flex;justify-content:space-between;gap:12px;font-size:15px;font-weight:800}
.${ROOT_CLASS} .xc-cc-hud-team{font-size:26px;letter-spacing:.02em}
.${ROOT_CLASS} .xc-cc-hud-xp{font-size:18px}
.${ROOT_CLASS} .xc-cc-hud-team--blue{color:#93c5fd}
.${ROOT_CLASS} .xc-cc-hud-team--red{color:#fdba74}
.${ROOT_CLASS} .xc-cc-hud-team--active{color:#fde68a}
.${ROOT_CLASS} .xc-cc-hud-xp{font-variant-numeric:tabular-nums;white-space:nowrap}
.${ROOT_CLASS} .xc-cc-hud-bar{height:12px;margin:8px 0 6px;border-radius:999px;background:rgba(255,255,255,.12);overflow:hidden}
.${ROOT_CLASS} .xc-cc-hud-bar-fill{display:block;height:100%;border-radius:999px;transition:width 300ms ease}
.${ROOT_CLASS} .xc-cc-hud-bar--blue .xc-cc-hud-bar-fill{background:linear-gradient(90deg,#67e8f9,#2563eb)}
.${ROOT_CLASS} .xc-cc-hud-bar--red .xc-cc-hud-bar-fill{background:linear-gradient(90deg,#fde68a,#dc2626)}
.${ROOT_CLASS} .xc-cc-hud-bar--critical .xc-cc-hud-bar-fill{animation:xc-cc-xp-critical-pulse 900ms ease-in-out infinite}
.${ROOT_CLASS} .xc-cc-hud-players{font-size:13px;color:#cbd5e1}
.${ROOT_CLASS} [hidden]{display:none!important}
.${ROOT_CLASS} .xc-cc-tactic-hud{margin:2px 0;font-size:clamp(16px,2vw,24px);font-weight:900;color:#fde68a;text-align:center;line-height:1.15}
.${ROOT_CLASS} .xc-cc-game-options{display:flex;gap:10px;justify-content:center;flex-wrap:wrap}
.${ROOT_CLASS} .xc-cc-game-option{display:grid;gap:3px;font-size:14px;color:#fde68a;font-weight:800;text-align:left}
.${ROOT_CLASS} .xc-cc-game-option select{min-height:44px;font-size:16px}
.${ROOT_CLASS} .xc-cc-duration-info{margin:0;max-width:85vw;font-size:clamp(14px,1.3vw,18px);font-weight:700;color:#e2e8f0;text-align:center}
.${ROOT_CLASS} .xc-cc-duration-warning{color:#fde047;border:2px solid #f59e0b;border-radius:8px;padding:8px}
.${ROOT_CLASS} .xc-cc-action-options{display:block;color:#f8fafc;padding:8px;font-size:14px}
.${ROOT_CLASS} .xc-cc-action-options summary{cursor:pointer;min-height:30px;font-weight:700}
.${ROOT_CLASS} .xc-cc-action-options[open] .xc-cc-sound-controls{flex-wrap:wrap}
.${ROOT_CLASS} .xc-cc-explosion--bonus{filter:drop-shadow(0 0 7px #fde047) hue-rotate(15deg)}
.${ROOT_CLASS} .xc-cc-hud-slots{display:flex;gap:10px;justify-content:center;margin:8px 0 6px}
.${ROOT_CLASS} .xc-cc-hud-slot{box-sizing:border-box;min-width:64px;height:56px;padding:6px 12px;font-size:30px;font-variant-numeric:tabular-nums}
.${ROOT_CLASS} .xc-cc-hud-slot--filled{background:linear-gradient(180deg,#fbbf24,#f59e0b);border-color:#92400e;color:#451a03}
.${ROOT_CLASS} .xc-cc-hud-slot.xc-cc-hud-slot--segment{font-size:clamp(15px,1.3vw,22px);white-space:nowrap;min-width:0;padding:4px}
.${ROOT_CLASS} .xc-cc-hud-slot--miss{background:linear-gradient(180deg,#64748b,#334155);color:#e2e8f0}
/* Fourth field: visit sum as a large display number in a dark chip. */
.${ROOT_CLASS} .xc-cc-hud-slot--total{box-sizing:border-box;display:flex;align-items:center;justify-content:center;min-width:64px;height:56px;padding:6px 12px;background:linear-gradient(180deg,#334155,#1e293b);border:1px solid rgba(251,191,36,.65);color:#fde68a;cursor:default}
.${ROOT_CLASS} .xc-cc-hud-slot--total-value[data-count]{position:relative;color:transparent}
.${ROOT_CLASS} .xc-cc-hud-slot--total-value[data-count]::after{content:attr(data-count);position:absolute;inset:0;text-align:center;color:#fffbeb;text-shadow:0 0 12px #fb923c}
.${ROOT_CLASS} .xc-cc-hud-slot--total-value{font-size:38px;font-weight:800;line-height:1;font-variant-numeric:tabular-nums}
/* The slot whose dart is being corrected pulses while the popover is open. */
.${ROOT_CLASS} .xc-cc-hud-slot--correcting{animation:xc-cc-slot-correcting 1s ease-in-out infinite}
@keyframes xc-cc-slot-correcting{0%,100%{box-shadow:0 0 0 0 rgba(251,191,36,.0)}50%{box-shadow:0 0 0 5px rgba(251,191,36,.55)}}
.${ROOT_CLASS} .xc-cc-sound-controls{display:flex;align-items:center;gap:8px;flex-shrink:0}
.${ROOT_CLASS} .xc-cc-sound-controls input{width:90px;max-width:22vw;accent-color:#f59e0b}
.${ROOT_CLASS} .xc-cc-hud-actions{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px;align-items:center}
.${ROOT_CLASS} .xc-cc-primary{background:linear-gradient(180deg,#fbbf24,#f59e0b);border-color:#92400e;color:#451a03}
.${ROOT_CLASS} .xc-cc-hud .xc-cc-demo-info{margin:8px 0 0;font-size:12px;color:#fbbf24;text-align:center}
/* Correct-dart popover: 3x3 grid of the board-field neighbours of the
   current dart, bed colors like Quick Correction (single cream,
   double green, triple red), plus a free two-digit value input. */
.${ROOT_CLASS} .xc-cc-correction{position:fixed;z-index:20;width:220px;padding:10px;border-radius:12px;background:rgba(15,23,42,.97);border:1px solid rgba(251,191,36,.55);box-shadow:0 18px 44px rgba(2,6,23,.65)}
.${ROOT_CLASS} .xc-cc-correction--hidden{display:none}
.${ROOT_CLASS} .xc-cc-correction__header{margin-bottom:8px;font-weight:700;font-size:13px;color:#fde68a;text-align:center}
.${ROOT_CLASS} .xc-cc-correction__connector{position:absolute;bottom:-18px;width:2px;height:18px;background:#fbbf24;pointer-events:none}
.${ROOT_CLASS} .xc-cc-correction__connector::after{content:"";position:absolute;left:-5px;bottom:-1px;border:6px solid transparent;border-top:8px solid #fbbf24;border-bottom:0}
.${ROOT_CLASS} .xc-cc-correction__grid{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}
.${ROOT_CLASS} .xc-cc-correction__custom{display:flex;gap:6px;margin-top:8px}
.${ROOT_CLASS} .xc-cc-correction__input{flex:1;min-width:0;padding:8px 10px;border-radius:10px;border:1px solid rgba(255,255,255,.28);background:rgba(2,6,23,.6);color:#f8fafc;font:inherit;font-variant-numeric:tabular-nums}
.${ROOT_CLASS} .xc-cc-correction__error{display:none;margin:8px 0 0;font-size:12px;color:#fca5a5}
.${ROOT_CLASS} .xc-cc-correction__error--visible{display:block}
.${ROOT_CLASS} .xc-cc-correction__cell{padding:8px 0;font-variant-numeric:tabular-nums}
.${ROOT_CLASS} .xc-cc-correction__cell--single{background:linear-gradient(180deg,#fefce8,#fef3c7);border-color:#d97706;color:#451a03}
.${ROOT_CLASS} .xc-cc-correction__cell--double{background:linear-gradient(180deg,#86efac,#22c55e);border-color:#15803d;color:#052e16}
.${ROOT_CLASS} .xc-cc-correction__cell--triple{background:linear-gradient(180deg,#fca5a5,#ef4444);border-color:#991b1b;color:#450a0a}
.${ROOT_CLASS} .xc-cc-correction__cell--miss{background:linear-gradient(180deg,#64748b,#334155);border-color:#94a3b8;color:#f8fafc}
.${ROOT_CLASS} .xc-cc-correction__cell--current{outline:2px solid #fde68a;outline-offset:1px}
/* End-battle confirmation dialog. */
.${ROOT_CLASS} .xc-cc-confirm{position:absolute;inset:0;z-index:30;display:flex;align-items:center;justify-content:center;background:rgba(2,6,23,.65)}
.${ROOT_CLASS} .xc-cc-confirm--hidden{display:none}
.${ROOT_CLASS} .xc-cc-confirm__card{display:flex;flex-direction:column;gap:10px;padding:20px 24px;border-radius:14px;background:rgba(15,23,42,.97);border:1px solid rgba(251,191,36,.55);box-shadow:0 18px 44px rgba(2,6,23,.65);text-align:center}
.${ROOT_CLASS} .xc-cc-confirm__title{margin:0;font-size:20px}
.${ROOT_CLASS} .xc-cc-confirm__text{margin:0;color:#cbd5e1}
.${ROOT_CLASS} .xc-cc-confirm__actions{display:flex;gap:10px;justify-content:center}
/* Pre-battle lobby like the real game: two team boards, shuffle, start. */
.${ROOT_CLASS} .xc-cc-lobby{
  position:absolute;
  inset:0;
  z-index:10;
  display:flex;
  flex-direction:column;
  align-items:center;
  justify-content:safe center;
  gap:10px;
  overflow:hidden;
  padding:18px;
  background:rgba(2,6,23,.55);
  text-align:center;
}
.${ROOT_CLASS} .xc-cc-setup-body{display:flex;flex:0 1 auto;flex-direction:column;align-items:center;gap:8px;min-height:0;width:100%;overflow:auto;scrollbar-width:thin;padding:4px 0;box-sizing:border-box}
.${ROOT_CLASS} .xc-cc-setup-step{margin:0;color:#ffdf8a;font-size:16px;line-height:1.15}
.${ROOT_CLASS} .xc-cc-advanced{width:min(850px,95vw);background:#111e30e8;border:1px solid #63758b;border-radius:8px;padding:5px 12px;box-sizing:border-box}
.${ROOT_CLASS} .xc-cc-advanced summary{cursor:pointer;min-height:32px;align-content:center;font-weight:700;color:#fbe2a2}
.${ROOT_CLASS} .xc-cc-advanced[open] .xc-cc-game-options{padding:8px}
.${ROOT_CLASS} .xc-cc-scroll-hint{display:none;font-size:12px;color:#dce7f1}@media(max-height:700px){.${ROOT_CLASS} .xc-cc-advanced[open] .xc-cc-scroll-hint{display:inline}}
.${ROOT_CLASS} .xc-cc-start-area{position:relative;z-index:11;width:min(960px,100%);box-sizing:border-box;display:grid;gap:6px;flex-shrink:0;padding:8px 12px;border:1px solid #556c85;border-radius:12px;background:#101b2cf5;box-shadow:0 -4px 20px #0007}
.${ROOT_CLASS} .xc-cc-start-area .xc-cc-lobby-note{line-height:1.2}
.${ROOT_CLASS} .xc-cc-start-area button,.${ROOT_CLASS} .xc-cc-start-area input{min-height:44px;box-sizing:border-box}
@media(max-height:700px){.${ROOT_CLASS} .xc-cc-lobby{justify-content:flex-start;padding:8px;gap:5px}.${ROOT_CLASS} .xc-cc-setup-body{gap:4px}.${ROOT_CLASS} .xc-cc-lobby-title{font-size:clamp(28px,4vw,40px)}.${ROOT_CLASS} .xc-cc-lobby-teams{width:100%;gap:8px}.${ROOT_CLASS} .xc-cc-lobby-team{padding:7px 10px;max-height:160px;overflow:auto;align-content:start}.${ROOT_CLASS} .xc-cc-lobby-team h3{margin:0;font-size:16px}.${ROOT_CLASS} .xc-cc-lobby-team .xc-cc-lobby-slot{padding:6px;margin:4px 0}.${ROOT_CLASS} .xc-cc-lobby-subtitle{font-size:11px}.${ROOT_CLASS} .xc-cc-start-area{gap:4px;padding:6px}.${ROOT_CLASS} .xc-cc-start-area .xc-cc-setup-step{display:none}.${ROOT_CLASS} .xc-cc-lobby-actions{gap:5px}}
.${ROOT_CLASS} .xc-cc-lobby--hidden{display:none}
.${ROOT_CLASS}:has(.xc-cc-lobby:not(.xc-cc-lobby--hidden)) :is(.xc-cc-hud,.xc-cc-banner-layer,.xc-cc-outcome,.xc-cc-big-hit,.xc-cc-callout){display:none!important}
/* A lobby displays only the unchanged arena landscape, never previous match objects or effects. */
.${ROOT_CLASS}:has(.xc-cc-lobby:not(.xc-cc-lobby--hidden)) .xc-cc-scene > :not(:is(defs,.xc-cc-arena-background,.xc-cc-cloud-layer,.xc-cc-lake-water,.xc-cc-gulls)){display:none!important}
.${ROOT_CLASS} .xc-cc-team-scroll-hint{display:none}@media(max-height:700px){.${ROOT_CLASS} .xc-cc-team-scroll-hint:not([hidden]){display:inline}}
.${ROOT_CLASS} .xc-cc-lobby-note:empty,.${ROOT_CLASS} .xc-cc-lobby-import:empty{display:none}
.${ROOT_CLASS} .xc-cc-lobby-title{margin:0;font-size:clamp(35px,5.5vw,62px);font-weight:900;letter-spacing:.04em;color:#fde68a;text-shadow:0 4px 0 rgba(69,26,3,.45),0 10px 28px rgba(0,0,0,.5)}
.${ROOT_CLASS} .xc-cc-lobby-subtitle{margin:0;font-size:13px;font-weight:800;letter-spacing:.22em;color:#f8fafc}
.${ROOT_CLASS} .xc-cc-lobby-count{display:flex;gap:6px;align-items:center;font-size:14px;font-weight:700}
.${ROOT_CLASS} .xc-cc-lobby-count button{padding:6px 12px;min-width:38px}
.${ROOT_CLASS} .xc-cc-lobby-count button[aria-pressed="true"]{background:linear-gradient(180deg,#fbbf24,#f59e0b);border-color:#92400e;color:#451a03}
.${ROOT_CLASS} .xc-cc-lobby-teams{display:flex;gap:16px;align-items:stretch;justify-content:center;flex-wrap:wrap}
.${ROOT_CLASS} .xc-cc-lobby-team{padding:16px 20px;min-width:220px;border-radius:14px;border:2px solid;background:rgba(15,23,42,.85)}
.${ROOT_CLASS} .xc-cc-lobby-team--blue{border-color:#38bdf8;color:#93c5fd}
.${ROOT_CLASS} .xc-cc-lobby-team--red{border-color:#fb923c;color:#fdba74}
.${ROOT_CLASS} .xc-cc-lobby-team h3{margin:0 0 10px;font-size:18px;letter-spacing:.1em}
.${ROOT_CLASS} .xc-cc-lobby-team ul{margin:0;padding:0;list-style:none}
.${ROOT_CLASS} .xc-cc-lobby-team li{display:flex;align-items:center;flex-wrap:wrap;gap:10px;margin:6px 0;color:#f8fafc;font-weight:700;text-align:left}
.${ROOT_CLASS} .xc-cc-lobby-avatar{display:inline-flex;align-items:center;justify-content:center;width:30px;height:30px;border-radius:8px;background:rgba(255,255,255,.14);font-size:13px;font-weight:800}
.${ROOT_CLASS} .xc-cc-lobby-name{padding:4px 8px;background:transparent;border-color:transparent;box-shadow:none;color:#f8fafc;text-align:left}
.${ROOT_CLASS} .xc-cc-lobby-name:hover:not(:disabled){filter:brightness(1.15);transform:none}
.${ROOT_CLASS} .xc-cc-lobby-rename{font:inherit;font-weight:700;padding:4px 8px;border-radius:8px;border:1px solid #fbbf24;background:rgba(2,6,23,.7);color:#f8fafc;width:150px}
.${ROOT_CLASS} .xc-cc-lobby-vs{display:flex;align-items:center;font-size:44px;font-weight:900;color:#fde68a;text-shadow:0 3px 0 rgba(69,26,3,.4)}
.${ROOT_CLASS} .xc-cc-lobby-actions{display:flex;flex-wrap:wrap;gap:8px;justify-content:center}
.${ROOT_CLASS} .xc-cc-lobby-xp{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:8px;margin:4px 0 0}
.${ROOT_CLASS} .xc-cc-lobby-xp-label{font-size:14px;font-weight:800}
.${ROOT_CLASS} .xc-cc-lobby-xp-button[aria-pressed="true"]{background:linear-gradient(180deg,#fbbf24,#f59e0b);border-color:#92400e;color:#451a03}
.${ROOT_CLASS} .xc-cc-lobby-xp-input{width:110px;padding:8px 10px;border-radius:10px;border:1px solid rgba(255,255,255,.28);background:rgba(2,6,23,.6);color:#f8fafc;font:inherit;text-align:center;font-variant-numeric:tabular-nums}
.${ROOT_CLASS} .xc-cc-lobby-input{width:160px;max-width:100%;padding:8px 10px;border-radius:10px;border:1px solid rgba(255,255,255,.28);background:rgba(2,6,23,.6);color:#f8fafc;font:inherit;text-align:center}
.${ROOT_CLASS} .xc-cc-lobby-team{box-sizing:border-box;width:min(460px,42vw);max-width:100%}
.${ROOT_CLASS} .xc-cc-lobby-team .xc-cc-lobby-slot{display:grid;grid-template-columns:1fr auto;gap:8px;padding:12px;border-radius:10px;border:1px solid rgba(255,255,255,.18);background:rgba(2,6,23,.66);margin:7px 0}
.${ROOT_CLASS} .xc-cc-lobby-slot-caption{font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:#b7c8d8;align-self:center}
.${ROOT_CLASS} .xc-cc-lobby-slot .xc-cc-lobby-select{grid-column:1/-1;width:100%;padding:10px;font-size:15px;font-weight:700}
.${ROOT_CLASS} .xc-cc-lobby-slot-name{grid-column:1/-1;display:flex;align-items:center;gap:8px;font-size:12px}
.${ROOT_CLASS} .xc-cc-lobby-slot-name input{flex:1;min-width:0;width:100%}
.${ROOT_CLASS} .xc-cc-lobby-slot-description{grid-column:1/-1;font-size:12px;color:#fde68a;min-height:28px}
@media (max-width:760px){.${ROOT_CLASS} .xc-cc-lobby{padding:12px;gap:8px}.${ROOT_CLASS} .xc-cc-lobby-teams{width:100%;gap:8px}.${ROOT_CLASS} .xc-cc-lobby-team{width:min(420px,100%);min-width:0;padding:10px 12px}.${ROOT_CLASS} .xc-cc-lobby-team h3{margin-bottom:5px}.${ROOT_CLASS} .xc-cc-lobby-team .xc-cc-lobby-slot{padding:8px;gap:6px;margin:3px 0}.${ROOT_CLASS} .xc-cc-lobby-slot button{padding:3px 8px}.${ROOT_CLASS} .xc-cc-lobby-vs{width:100%;justify-content:center}}
.${ROOT_CLASS} .xc-cc-lobby-select{max-width:100%;padding:5px;border:1px solid #64748b;border-radius:6px;color:#f8fafc;background:#0f172a;font:inherit}
.${ROOT_CLASS} .xc-cc-bot-label{font-size:11px;color:#fde68a}
.${ROOT_CLASS} .xc-cc-lobby-import{max-width:100%;max-height:30vh;overflow-y:auto;display:flex;flex-direction:column;gap:6px}
.${ROOT_CLASS} .xc-cc-lobby-note{margin:0;font-size:12px;color:#fde68a}
@media(max-height:700px){.${ROOT_CLASS} .xc-cc-lobby-subtitle{display:none}.${ROOT_CLASS} .xc-cc-start-area>.xc-cc-lobby-note:last-child{display:none}.${ROOT_CLASS} .xc-cc-lobby-title{font-size:clamp(28px,3.5vw,36px)}.${ROOT_CLASS} .xc-cc-lobby-teams{gap:8px}.${ROOT_CLASS} .xc-cc-lobby-team{padding:7px 10px}.${ROOT_CLASS} .xc-cc-lobby-team h3{margin:0;font-size:16px}.${ROOT_CLASS} .xc-cc-lobby-team .xc-cc-lobby-slot{padding:6px;margin:4px 0}.${ROOT_CLASS} .xc-cc-lobby-actions{gap:5px}}
@media (max-width:1100px){
  .${ROOT_CLASS} .xc-cc-hud-slots{gap:5px}
  .${ROOT_CLASS} .xc-cc-hud-slot{min-width:0;flex:1;padding:4px;font-size:clamp(18px,3vw,26px)}
  .${ROOT_CLASS} .xc-cc-hud-slot--total{flex:1.45}
  .${ROOT_CLASS} .xc-cc-hud-slot--total-value{font-size:clamp(21px,3.2vw,30px)}
}
@media (max-width:760px){
  .${ROOT_CLASS} .xc-cc-hud-panels{grid-template-columns:1fr}
  .${ROOT_CLASS} .xc-cc-lobby-vs{font-size:28px}
}
.${ROOT_CLASS} .xc-cc-big-hit{position:absolute;z-index:3;top:15%;left:50%;transform:translateX(-50%);min-width:170px;padding:8px 18px;text-align:center;border:2px solid #ffdb78;border-radius:12px;background:linear-gradient(180deg,#722c15f5,#24150df0);box-shadow:0 3px 0 #5f3019,0 0 20px #fb923c66;pointer-events:none;color:#fff4ce;font-variant-numeric:tabular-nums}
.${ROOT_CLASS} .xc-cc-big-hit strong{display:block;font-size:clamp(23px,4vw,47px);font-weight:950;line-height:1;text-shadow:0 2px #8d3719;letter-spacing:.04em}
.${ROOT_CLASS} .xc-cc-big-hit span{display:block;font-size:clamp(10px,1.3vw,15px);font-weight:800;letter-spacing:.09em;margin-top:5px;color:#ffdd93}
.${ROOT_CLASS} .xc-cc-big-hit--active{animation:xc-cc-big-hit-pop 940ms ease-out both}
@keyframes xc-cc-big-hit-pop{0%{opacity:0;transform:translateX(-50%) scale(.8)}18%{opacity:1;transform:translateX(-50%) scale(1.04)}36%,75%{opacity:1;transform:translateX(-50%) scale(1)}100%{opacity:0;transform:translateX(-50%) scale(.96)}}
.${ROOT_CLASS} .xc-cc-banner-layer{position:absolute;top:3%;left:50%;transform:translateX(-50%);width:min(100%,78vw,95vh);height:auto;pointer-events:none;overflow:visible}
.${ROOT_CLASS} .xc-cc-banner{font-size:36px;font-weight:900;letter-spacing:.05em;fill:#fff7cc;stroke:#451a03;stroke-width:4px;paint-order:stroke;filter:drop-shadow(0 4px 0 rgba(69,26,3,.35));transform-box:fill-box;transform-origin:50% 50%}
.${ROOT_CLASS} .xc-cc-banner:not(:empty){animation:xc-cc-banner-in 320ms cubic-bezier(.16,1.4,.36,1) both}
.${ROOT_CLASS} .xc-cc-pip{stroke:#ffffff;stroke-width:2;filter:drop-shadow(0 2px 3px rgba(2,6,23,.4))}
.${ROOT_CLASS} .xc-cc-pip--filled{fill:#fbbf24;stroke:#fff7cc}
.${ROOT_CLASS} .xc-cc-flag{transform-box:fill-box;transform-origin:0% 0%;animation:xc-cc-flag-wave 2.4s ease-in-out infinite alternate}
.${ROOT_CLASS} .xc-cc-cannon--active{filter:drop-shadow(0 0 10px rgba(253,230,138,.85))}
.${ROOT_CLASS} .xc-cc-cannon--damaged{filter:saturate(.9) brightness(.97)}
.${ROOT_CLASS} .xc-cc-cannon--breached{filter:saturate(.8) brightness(.92)}
.${ROOT_CLASS} .xc-cc-cannon--critical{filter:grayscale(.3) brightness(.86)}
.${ROOT_CLASS} .xc-cc-cannon--destroyed{filter:grayscale(.7) brightness(.8)}
.${ROOT_CLASS} .xc-cc-cloud{animation:xc-cc-cloud-drift 14s ease-in-out infinite alternate}
.${ROOT_CLASS} .xc-cc-glint{animation:xc-cc-glint 3.2s ease-in-out infinite alternate}
.${ROOT_CLASS} .xc-cc-explosion--active{animation:xc-cc-explosion-pop 420ms ease-out both;transform-box:fill-box;transform-origin:50% 50%}
.${ROOT_CLASS} .xc-cc-shockwave-ring{opacity:0}
.${ROOT_CLASS} .xc-cc-shockwave--active{animation:xc-cc-shockwave 480ms ease-out both;transform-box:fill-box;transform-origin:50% 50%}
.${ROOT_CLASS} .xc-cc-flash{opacity:0}
.${ROOT_CLASS} .xc-cc-flash--active{animation:xc-cc-flash 140ms ease-out both}
.${ROOT_CLASS} .xc-cc-tower-flag{transform-box:fill-box;transform-origin:left center;animation:xc-cc-tower-flag-wave 2.2s ease-in-out infinite alternate}
.${ROOT_CLASS} .xc-cc-tower-flag[data-flag="right"]{animation-delay:-.8s}
@keyframes xc-cc-tower-flag-wave{0%{transform:skewY(-7deg) scaleX(.86)}100%{transform:skewY(7deg) scaleX(1)}}
.${ROOT_CLASS} .xc-cc-castle--glowing{filter:brightness(1.25) saturate(1.4) drop-shadow(0 0 6px rgba(249,115,22,.8))}
.${ROOT_CLASS} .xc-cc-ruin-fire{display:none}
.${ROOT_CLASS} .xc-cc-castle-art--defeated .xc-cc-ruin-fire{display:inline}
.${ROOT_CLASS} .xc-cc-ruin-flame{transform-box:fill-box;transform-origin:center bottom;animation:xc-cc-ruin-flame 1.7s var(--xc-flame-delay,0s) ease-in-out infinite alternate}
@keyframes xc-cc-ruin-flame{0%{transform:scale(.92,.85) skewX(-4deg);opacity:.86}100%{transform:scale(1,1.04) skewX(4deg);opacity:1}}
.${ROOT_CLASS} .xc-cc-castle-smoke{opacity:.4}
.${ROOT_CLASS} .xc-cc-castle-smoke--dying{animation:xc-cc-castle-smoke-dying 2.8s var(--xc-smoke-delay,0ms) ease-out both;transform-box:fill-box;transform-origin:center}
@keyframes xc-cc-castle-smoke-dying{0%{opacity:0;transform:scale(.75)}24%{opacity:.33;transform:translateY(-8px) scale(1.05)}100%{opacity:0;transform:translateY(-42px) scale(1.8)}}
.${ROOT_CLASS} .xc-cc-castle-smoke--puff{animation:xc-cc-castle-smoke-puff 2.6s ease-in-out infinite;animation-delay:var(--xc-smoke-delay,0ms);transform-box:fill-box;transform-origin:50% 50%}
.${ROOT_CLASS} .xc-cc-explosion--active .xc-cc-explosion-ring{animation:xc-cc-ring 420ms ease-out both;transform-box:fill-box}
.${ROOT_CLASS} .xc-cc-explosion--active .xc-cc-explosion-core{animation:xc-cc-core 420ms ease-out both;transform-box:fill-box}
.${ROOT_CLASS} .xc-cc-ball{filter:drop-shadow(0 5px 8px rgba(2,6,23,.5))}
.${ROOT_CLASS} .xc-cc-trail{filter:drop-shadow(0 2px 4px rgba(253,230,138,.55))}
.${ROOT_CLASS} .xc-cc-ember--medium{fill:#fb923c;filter:drop-shadow(0 0 4px rgba(251,146,60,.9))}
.${ROOT_CLASS} .xc-cc-ember--large{fill:#fbbf24;filter:drop-shadow(0 0 6px rgba(251,191,36,1))}
.${ROOT_CLASS} .xc-cc-scene--shake{animation:xc-cc-shake 300ms linear}
.${ROOT_CLASS} .xc-cc-scene--shake-light{animation:xc-cc-shake-light 220ms linear}
.${ROOT_CLASS} .xc-cc-scene--shake-strong{animation:xc-cc-shake-strong 380ms linear}
.${ROOT_CLASS} .xc-cc-scene--big-hit{animation:xc-cc-shake-big 480ms ease-out}
@keyframes xc-cc-shake-big{0%,100%{transform:translate(0,0)}12%{transform:translate(8px,-5px)}28%{transform:translate(-8px,5px)}45%{transform:translate(6px,-3px)}65%{transform:translate(-4px,2px)}82%{transform:translate(2px,-1px)}}
.${ROOT_CLASS} .xc-cc-ball--big{stroke:#fff4ac;stroke-width:3.5;filter:drop-shadow(0 0 8px #fbbf24) drop-shadow(0 0 10px #f97316)}
.${ROOT_CLASS} .xc-cc-flight-flame{filter:drop-shadow(0 0 5px #f97316);pointer-events:none}
.${ROOT_CLASS} .xc-cc-flight-smoke{filter:blur(.6px);pointer-events:none}
.${ROOT_CLASS} .xc-cc-smoke--big.xc-cc-smoke--puff{animation:xc-cc-smoke-big 760ms ease-out both;transform-box:fill-box;transform-origin:center}
@keyframes xc-cc-smoke-big{0%{opacity:0;transform:scale(.7)}18%{opacity:.95;transform:scale(1.35)}100%{opacity:0;transform:translateY(-21px) scale(2.1)}}
.${ROOT_CLASS} .xc-cc-castle--hit{animation:xc-cc-castle-hit 320ms ease-out;transform-box:fill-box;transform-origin:50% 100%}
.${ROOT_CLASS} .xc-cc-banner--hit{animation:xc-cc-banner-hit 380ms cubic-bezier(.16,1.4,.36,1) both}
.${ROOT_CLASS} .xc-cc-banner.xc-cc-banner--win{animation:xc-cc-banner-win 650ms cubic-bezier(.16,1.4,.36,1) both}
.${ROOT_CLASS} .xc-cc-confetti{position:absolute;inset:0;overflow:hidden;pointer-events:none;z-index:5}
.${ROOT_CLASS} .xc-cc-confetti-piece{position:absolute;top:-24px;display:block;border-radius:2px;animation:xc-cc-confetti-fall linear forwards}
@keyframes xc-cc-banner-in{from{transform:translateY(-8px) scale(.85);opacity:0}to{transform:translateY(0) scale(1);opacity:1}}
@keyframes xc-cc-banner-hit{0%{transform:scale(.7) rotate(-2deg);opacity:0}55%{transform:scale(1.18) rotate(1deg);opacity:1}100%{transform:scale(1) rotate(0deg);opacity:1}}
@keyframes xc-cc-banner-win{0%{transform:scale(.6) translateY(10px);opacity:0}45%{transform:scale(1.22) translateY(-6px);opacity:1}70%{transform:scale(.94)}100%{transform:scale(1);opacity:1}}
@keyframes xc-cc-explosion-pop{0%{transform:scale(.4);opacity:1}60%{transform:scale(1.25);opacity:.9}100%{transform:scale(1);opacity:0}}
@keyframes xc-cc-ring{0%{transform:scale(.5);opacity:1}100%{transform:scale(1.9);opacity:0}}
@keyframes xc-cc-core{0%{transform:scale(.6);opacity:1}60%{transform:scale(1.15);opacity:.95}100%{transform:scale(.9);opacity:0}}
@keyframes xc-cc-shake{0%,100%{transform:translate(0,0)}20%{transform:translate(3px,-2px)}45%{transform:translate(-3px,2px)}70%{transform:translate(2px,1px)}}
@keyframes xc-cc-shake-light{0%,100%{transform:translate(0,0)}50%{transform:translate(1.5px,-1px)}}
@keyframes xc-cc-shake-strong{0%,100%{transform:translate(0,0)}15%{transform:translate(6px,-4px)}35%{transform:translate(-6px,4px)}55%{transform:translate(5px,-3px)}75%{transform:translate(-4px,3px)}}
@keyframes xc-cc-castle-hit{0%{transform:translateX(0)}20%{transform:translateX(-4px) rotate(-.6deg)}45%{transform:translateX(3px) rotate(.5deg)}70%{transform:translateX(-2px)}100%{transform:translateX(0)}}
@keyframes xc-cc-confetti-fall{0%{transform:translateY(-24px) rotate(0deg);opacity:1}85%{opacity:1}100%{transform:translateY(560px) rotate(720deg);opacity:0}}
@keyframes xc-cc-flag-wave{from{transform:rotate(-2deg)}to{transform:rotate(2deg)}}
@keyframes xc-cc-cloud-drift{from{transform:translateX(-10px)}to{transform:translateX(14px)}}
@keyframes xc-cc-glint{from{opacity:.18}to{opacity:.55}}
.${ROOT_CLASS} .xc-cc-ripple{opacity:.3;animation:xc-cc-ripple 4s ease-in-out infinite alternate;transform-box:fill-box;transform-origin:center}
.${ROOT_CLASS} .xc-cc-gulls{animation:xc-cc-glide 21s ease-in-out infinite alternate}
.${ROOT_CLASS} .xc-cc-callout{font-size:22px;font-weight:900;letter-spacing:.025em;fill:#fff1b7;paint-order:stroke;stroke:#551e10;stroke-width:3}
.${ROOT_CLASS} .xc-cc-miss .xc-cc-callout{fill:#ecfeff;stroke:#12304c;stroke-width:5}
@media (max-width:760px){
  .${ROOT_CLASS} .xc-cc-miss .xc-cc-callout{font-size:28px}
}
.${ROOT_CLASS} .xc-cc-flame{animation:xc-cc-flicker 540ms ease-in-out infinite alternate;transform-box:fill-box;transform-origin:50% 100%}
.${ROOT_CLASS} .xc-cc-miss--active .xc-cc-wake{animation:xc-cc-wake 790ms ease-out both}
.${ROOT_CLASS} .xc-cc-miss--active .xc-cc-splash{animation:xc-cc-splash 580ms ease-out both}
.${ROOT_CLASS} .xc-cc-miss--active .xc-cc-callout{animation:xc-cc-banner-hit 380ms ease-out both;transform-box:fill-box;transform-origin:center}
.${ROOT_CLASS} .xc-cc-cracks{filter:drop-shadow(1px 1px 0 #e9c498)}
.${ROOT_CLASS} .xc-cc-cracks--growing path{transition:stroke-dashoffset 480ms cubic-bezier(.15,.55,.3,1)}
.${ROOT_CLASS} .xc-cc-collapse-sequence{animation:xc-cc-collapse-sequence ${CASTLE_COLLAPSE_MS}ms linear both;pointer-events:none}
.${ROOT_CLASS} .xc-cc-collapse-fragment,.${ROOT_CLASS} .xc-cc-collapse-block{animation:xc-cc-collapse-fragment var(--xc-duration) var(--xc-delay) cubic-bezier(.36,.05,.78,.9) both}
.${ROOT_CLASS} .xc-cc-collapse-dust-puff{animation:xc-cc-collapse-dust 700ms var(--xc-dust-delay) ease-out both;transform-box:fill-box;transform-origin:center}
.${ROOT_CLASS}.xc-cc-win-delayed .xc-cc-banner-layer,.${ROOT_CLASS}.xc-cc-win-delayed .xc-cc-outcome{animation:xc-cc-victory-reveal 250ms ${CASTLE_COLLAPSE_MS}ms ease-out both}
/* Keep the winner pop visible: its parent is hidden through castle collapse. */
.${ROOT_CLASS}.xc-cc-win-delayed .xc-cc-banner--win{animation-delay:${CASTLE_COLLAPSE_MS}ms}
@keyframes xc-cc-ripple{from{opacity:.12;transform:translateX(-8px) scaleX(.8)}to{opacity:.62;transform:translateX(10px) scaleX(1.13)}}
@keyframes xc-cc-glide{0%{transform:translate(-23px,9px)}55%{transform:translate(78px,-21px)}100%{transform:translate(152px,2px)}}
@keyframes xc-cc-flicker{from{transform:scale(.94,.88) skewX(5deg)}to{transform:scale(1.06,1.08) skewX(-5deg);fill:#fcd34d}}
@keyframes xc-cc-wake{from{transform:scale(.2);opacity:1}to{transform:scale(1.85,.85);opacity:0}}
@keyframes xc-cc-splash{0%{transform:scale(.25,0)}42%{transform:scale(1,1.12);opacity:1}100%{transform:scale(1.28,.25);opacity:0}}
@keyframes xc-cc-collapse-sequence{0%,90%{opacity:1}100%{opacity:0}}
@keyframes xc-cc-collapse-fragment{0%{transform:translate(0,0);opacity:1}18%{transform:translate(0,4px);opacity:1}65%{opacity:1}100%{transform:translate(var(--xc-drift),var(--xc-drop));opacity:0}}
@keyframes xc-cc-collapse-dust{0%{transform:scale(.6);opacity:0}25%{transform:scale(1.05);opacity:.86}58%{transform:translateY(-13px) scale(1.23);opacity:.7}100%{transform:translateY(-24px) scale(1.4);opacity:0}}
@keyframes xc-cc-victory-reveal{from{opacity:0}to{opacity:1}}
.${ROOT_CLASS} .xc-cc-cloud--slow{animation:xc-cc-cloud-drift-slow 46s ease-in-out infinite alternate}
.${ROOT_CLASS} .xc-cc-cloud--fast{animation:xc-cc-cloud-drift-slow 32s ease-in-out infinite alternate-reverse}
.${ROOT_CLASS} .xc-cc-cannon--active{filter:drop-shadow(0 0 10px rgba(253,230,138,.85))}
.${ROOT_CLASS} .xc-cc-cannon--recoil{animation:xc-cc-cannon-recoil 260ms ease-out}
.${ROOT_CLASS} .xc-cc-cannon-smoke{opacity:0}
.${ROOT_CLASS} .xc-cc-smoke--puff{animation:xc-cc-smoke-puff 650ms ease-out both}
.${ROOT_CLASS} .xc-cc-castle--stage-change{animation:xc-cc-castle-stage-change 600ms ease-out}
.${ROOT_CLASS} .xc-cc-castle--hit{animation:xc-cc-castle-hit 320ms ease-out;transform-box:fill-box;transform-origin:50% 100%}
.${ROOT_CLASS} .xc-cc-debris-piece{animation:xc-cc-debris-fall 700ms cubic-bezier(.3,.7,.6,1) both;animation-delay:var(--xc-debris-delay,0ms)}
.${ROOT_CLASS} .xc-cc-effect{pointer-events:none}
.${ROOT_CLASS} .xc-cc-effect--pop{animation:xc-cc-effect-pop 420ms ease-out both}
.${ROOT_CLASS} .xc-cc-damage-number{font-weight:900;fill:#fff7cc;stroke:#451a03;stroke-width:4px;paint-order:stroke;pointer-events:none}
.${ROOT_CLASS} .xc-cc-damage--small{font-size:22px}
.${ROOT_CLASS} .xc-cc-damage--medium{font-size:30px}
.${ROOT_CLASS} .xc-cc-damage--large{font-size:38px;fill:#fbbf24}
.${ROOT_CLASS} .xc-cc-damage--float{animation:xc-cc-damage-float 750ms ease-out both;transform-box:fill-box;transform-origin:50% 100%}
@keyframes xc-cc-cannon-recoil{0%{transform:translate(0,0)}30%{transform:translate(-8px,2px)}100%{transform:translate(0,0)}}
@keyframes xc-cc-smoke-puff{0%{opacity:0;transform:scale(.6) translate(0,6px)}25%{opacity:.9}100%{opacity:0;transform:scale(1.35) translate(6px,-8px)}}
@keyframes xc-cc-castle-stage-change{0%{filter:brightness(1.8)}100%{filter:brightness(1)}}
@keyframes xc-cc-debris-fall{0%{transform:translateY(-4px) rotate(0deg);opacity:1}100%{transform:translateY(38px) rotate(140deg);opacity:0}}
@keyframes xc-cc-effect-pop{0%{opacity:0;filter:brightness(2)}25%{opacity:1}100%{opacity:0;filter:brightness(1)}}
@keyframes xc-cc-damage-float{0%{opacity:0;transform:translateY(6px) scale(.6)}20%{opacity:1;transform:translateY(-2px) scale(1.25)}45%{transform:translateY(-8px) scale(1)}100%{opacity:0;transform:translateY(-26px) scale(1)}}
@keyframes xc-cc-shockwave{0%{transform:scale(.5);opacity:1}100%{transform:scale(2.6);opacity:0}}
@keyframes xc-cc-flash{0%{opacity:0}25%{opacity:.35}100%{opacity:0}}
@keyframes xc-cc-castle-smoke-puff{0%{opacity:0;transform:translateY(0) scale(.8)}30%{opacity:.55}100%{opacity:0;transform:translateY(-22px) scale(1.5)}}
@keyframes xc-cc-xp-critical-pulse{0%,100%{filter:brightness(1)}50%{filter:brightness(1.7) saturate(1.3)}}
@keyframes xc-cc-cloud-drift-slow{from{transform:translateX(0)}to{transform:translateX(26px)}}
.${ROOT_CLASS}.xc-cc-hidden{display:none!important}
body:has(.${ROOT_CLASS}:not(.xc-cc-hidden)) [role="img"][aria-label="Dartboard"]{visibility:hidden!important}
.xc-cc-live-launch{position:fixed;bottom:1rem;left:1rem;z-index:9998;padding:.7rem 1rem;border:1px solid #38bdf8;border-radius:.5rem;background:#0f172a;color:#f8fafc;cursor:pointer;font:inherit}
.xc-cc-native-launch{left:auto;right:1rem}
.xc-cc-live-launch--hidden{display:none!important}
.xc-cc-demo-tile{position:relative;overflow:hidden;border:0;padding:0;width:100%;aspect-ratio:16/9;background:#0f172a;cursor:pointer;font:inherit;text-align:left}
.xc-cc-demo-tile .xc-cc-demo-tile-art{position:absolute;inset:0;display:block;width:100%;height:100%;transition:filter .25s ease}
.xc-cc-demo-tile:hover .xc-cc-demo-tile-art{filter:brightness(1.08)}
.xc-cc-demo-tile:focus-visible{outline:2px solid #fbbf24;outline-offset:3px}
.${ROOT_CLASS}.xc-cc-reduced *{animation:none!important;transition:none!important}
.${ROOT_CLASS}.xc-cc-reduced .xc-cc-falling,.${ROOT_CLASS}.xc-cc-reduced .xc-cc-debris{display:none}
@media (prefers-reduced-motion: reduce){
  .xc-cc-demo-tile .xc-cc-demo-tile-art{transition:none}
  .${ROOT_CLASS} .xc-cc-falling,.${ROOT_CLASS} .xc-cc-debris{display:none!important}
  .${ROOT_CLASS} *{animation:none!important;transition:none!important}
}
${PARTY_PLAYER_EDITOR_STYLE}`;
}
