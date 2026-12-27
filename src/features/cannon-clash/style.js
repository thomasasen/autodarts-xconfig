export const STYLE_ID = "ad-xconfig-cannon-clash-style";
export const ROOT_CLASS = "xc-cannon-clash-root";

export function buildStyleText() {
  return `
.${ROOT_CLASS}{
  position:fixed;
  left:50%;
  bottom:16px;
  transform:translateX(-50%);
  width:min(960px,94vw);
  z-index:9999;
  font-family:system-ui,-apple-system,"Segoe UI",sans-serif;
  color:#0f172a;
}
.${ROOT_CLASS} .xc-cc-scene{
  display:block;
  width:100%;
  height:auto;
  border-radius:20px;
  box-shadow:0 24px 64px rgba(2,6,23,.55),0 0 0 2px rgba(255,255,255,.45) inset,0 0 0 1px rgba(15,23,42,.25);
  overflow:hidden;
  filter:saturate(1.06);
  max-height:72vh;
}
.${ROOT_CLASS} .xc-cc-scene-wrap{position:relative}
.${ROOT_CLASS} .xc-cc-live{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
.${ROOT_CLASS} .xc-cc-panel{
  display:flex;
  flex-wrap:wrap;
  gap:8px;
  align-items:center;
  margin-top:12px;
  padding:12px 14px;
  border-radius:16px;
  background:linear-gradient(160deg,rgba(30,41,59,.96),rgba(15,23,42,.96));
  border:1px solid rgba(255,255,255,.16);
  color:#f8fafc;
  box-shadow:0 16px 40px rgba(2,6,23,.5);
}
.${ROOT_CLASS} .xc-cc-panel button,
.${ROOT_CLASS} .xc-cc-panel input{
  font:inherit;
  font-weight:600;
  border-radius:10px;
  border:1px solid rgba(255,255,255,.28);
  background:linear-gradient(180deg,#334155,#1e293b);
  color:#f8fafc;
  padding:7px 12px;
  cursor:pointer;
  box-shadow:0 3px 0 rgba(2,6,23,.45);
  transition:transform 120ms ease,filter 120ms ease,box-shadow 120ms ease;
}
.${ROOT_CLASS} .xc-cc-panel button:hover{transform:translateY(-1px);filter:brightness(1.2)}
.${ROOT_CLASS} .xc-cc-panel button:active{transform:translateY(1px);box-shadow:0 1px 0 rgba(2,6,23,.45)}
.${ROOT_CLASS} .xc-cc-panel button:focus-visible,
.${ROOT_CLASS} .xc-cc-panel input:focus-visible{outline:2px solid #fbbf24;outline-offset:2px}
.${ROOT_CLASS} .xc-cc-panel button:disabled{opacity:.45;cursor:default;transform:none}
.${ROOT_CLASS} .xc-cc-panel .xc-cc-primary{
  background:linear-gradient(180deg,#fbbf24,#f59e0b);
  border-color:#92400e;
  color:#451a03;
}
.${ROOT_CLASS} .xc-cc-panel .xc-cc-quick{
  min-width:40px;
  padding:7px 0;
  background:linear-gradient(180deg,#0ea5e9,#0369a1);
  border-color:rgba(186,230,253,.6);
}
.${ROOT_CLASS} .xc-cc-panel input{
  width:76px;
  cursor:text;
  background:rgba(2,6,23,.65);
  box-shadow:inset 0 2px 6px rgba(2,6,23,.6);
}
.${ROOT_CLASS} .xc-cc-demo-note{
  width:100%;
  margin:0;
  font-size:12px;
  font-weight:700;
  letter-spacing:.08em;
  color:#fbbf24;
  text-transform:uppercase;
}
.${ROOT_CLASS} .xc-cc-panel-hint{
  width:100%;
  margin:0;
  font-size:12.5px;
  color:#cbd5e1;
}
.${ROOT_CLASS} .xc-cc-panel-hint strong{color:#fef08a}
.${ROOT_CLASS} .xc-cc-team-label{font-size:19px;font-weight:800;letter-spacing:.12em;stroke:rgba(15,23,42,.65);stroke-width:3px;paint-order:stroke}
.${ROOT_CLASS} .xc-cc-team-label--blue{fill:#93c5fd}
.${ROOT_CLASS} .xc-cc-team-label--red{fill:#fdba74}
.${ROOT_CLASS} .xc-cc-xp-text{font-size:12.5px;font-weight:800;fill:#ffffff;stroke:rgba(15,23,42,.65);stroke-width:2.5px;paint-order:stroke}
.${ROOT_CLASS} .xc-cc-banner{font-size:36px;font-weight:900;letter-spacing:.05em;fill:#fff7cc;stroke:#451a03;stroke-width:4px;paint-order:stroke;filter:drop-shadow(0 4px 0 rgba(69,26,3,.35));transform-box:fill-box;transform-origin:50% 50%}
.${ROOT_CLASS} .xc-cc-banner:not(:empty){animation:xc-cc-banner-in 320ms cubic-bezier(.16,1.4,.36,1) both}
.${ROOT_CLASS} .xc-cc-status{font-size:13.5px;font-weight:600;fill:#f8fafc;paint-order:stroke;stroke:rgba(15,23,42,.7);stroke-width:3px}
.${ROOT_CLASS} .xc-cc-active{font-size:16px;font-weight:700;fill:#fef08a;paint-order:stroke;stroke:rgba(15,23,42,.7);stroke-width:3px}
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
.${ROOT_CLASS} .xc-cc-explosion--active .xc-cc-explosion-ring{animation:xc-cc-ring 420ms ease-out both;transform-box:fill-box}
.${ROOT_CLASS} .xc-cc-explosion--active .xc-cc-explosion-core{animation:xc-cc-core 420ms ease-out both;transform-box:fill-box}
.${ROOT_CLASS} .xc-cc-ball{filter:drop-shadow(0 5px 8px rgba(2,6,23,.5))}
.${ROOT_CLASS} .xc-cc-trail{filter:drop-shadow(0 2px 4px rgba(253,230,138,.55))}
.${ROOT_CLASS} .xc-cc-scene--shake{animation:xc-cc-shake 300ms linear}
.${ROOT_CLASS} .xc-cc-scene--shake-light{animation:xc-cc-shake-light 220ms linear}
.${ROOT_CLASS} .xc-cc-scene--shake-strong{animation:xc-cc-shake-strong 380ms linear}
.${ROOT_CLASS} .xc-cc-castle--hit{animation:xc-cc-castle-hit 320ms ease-out;transform-box:fill-box;transform-origin:50% 100%}
.${ROOT_CLASS} .xc-cc-banner--hit{animation:xc-cc-banner-hit 380ms cubic-bezier(.16,1.4,.36,1) both}
.${ROOT_CLASS} .xc-cc-banner--win{animation:xc-cc-banner-win 650ms cubic-bezier(.16,1.4,.36,1) both}
.${ROOT_CLASS} .xc-cc-xp--flash{animation:xc-cc-xp-flash 420ms ease-out both}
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
@keyframes xc-cc-xp-flash{0%{filter:brightness(1.9) saturate(1.4)}100%{filter:brightness(1)}}
@keyframes xc-cc-confetti-fall{0%{transform:translateY(-24px) rotate(0deg);opacity:1}85%{opacity:1}100%{transform:translateY(560px) rotate(720deg);opacity:0}}
@keyframes xc-cc-flag-wave{from{transform:rotate(-2deg)}to{transform:rotate(2deg)}}
@keyframes xc-cc-cloud-drift{from{transform:translateX(-10px)}to{transform:translateX(14px)}}
@keyframes xc-cc-glint{from{opacity:.18}to{opacity:.55}}
.${ROOT_CLASS} .xc-cc-crest{pointer-events:none}
.${ROOT_CLASS} .xc-cc-dart-icon{pointer-events:none}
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
.${ROOT_CLASS} .xc-cc-damage--large{font-size:38px}
.${ROOT_CLASS} .xc-cc-damage--float{animation:xc-cc-damage-float 750ms ease-out both}
.${ROOT_CLASS} .xc-cc-xp--critical{animation:xc-cc-xp-critical-pulse 900ms ease-in-out infinite}
@keyframes xc-cc-cannon-recoil{0%{transform:translate(0,0)}30%{transform:translate(-8px,2px)}100%{transform:translate(0,0)}}
@keyframes xc-cc-smoke-puff{0%{opacity:0;transform:scale(.6) translate(0,6px)}25%{opacity:.9}100%{opacity:0;transform:scale(1.35) translate(6px,-8px)}}
@keyframes xc-cc-castle-stage-change{0%{filter:brightness(1.8)}100%{filter:brightness(1)}}
@keyframes xc-cc-debris-fall{0%{transform:translateY(-4px) rotate(0deg);opacity:1}100%{transform:translateY(38px) rotate(140deg);opacity:.15}}
@keyframes xc-cc-effect-pop{0%{opacity:0;filter:brightness(2)}25%{opacity:1}100%{opacity:0;filter:brightness(1)}}
@keyframes xc-cc-damage-float{0%{opacity:0;transform:translateY(6px)}20%{opacity:1}100%{opacity:0;transform:translateY(-26px)}}
@keyframes xc-cc-xp-critical-pulse{0%,100%{filter:brightness(1)}50%{filter:brightness(1.7) saturate(1.3)}}
@keyframes xc-cc-cloud-drift-slow{from{transform:translateX(0)}to{transform:translateX(26px)}}
.${ROOT_CLASS}.xc-cc-hidden{display:none!important}
.xc-cc-demo-tile{position:relative;overflow:hidden;border:0;padding:0;width:100%;aspect-ratio:16/9;background:#0f172a;cursor:pointer;font:inherit;text-align:left}
.xc-cc-demo-tile .xc-cc-demo-tile-art{position:absolute;inset:0;display:block;width:100%;height:100%;transition:transform .5s ease}
.xc-cc-demo-tile:hover .xc-cc-demo-tile-art{transform:scale(1.05)}
.xc-cc-demo-tile__label{position:absolute;left:14px;bottom:12px;color:#fff;font-weight:900;font-size:clamp(16px,2.4vw,28px);letter-spacing:.04em;text-shadow:0 2px 10px rgba(0,0,0,.8);pointer-events:none}
.xc-cc-demo-tile__badge{position:absolute;top:10px;right:10px;background:#f59e0b;color:#451a03;font-weight:800;font-size:11px;padding:3px 9px;border-radius:999px;letter-spacing:.08em;pointer-events:none}
@media (prefers-reduced-motion: reduce){
  .${ROOT_CLASS} *{animation:none!important;transition:none!important}
}
`;
}
