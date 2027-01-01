export const MINI_GOLF_STYLES = `
.mg-game{--ink:#f4fce9;--mint:#a7f47e;--gold:#ffdf77;--panel:#132d36;display:grid;grid-template-columns:minmax(125px,14%) minmax(0,1fr) minmax(130px,15%);grid-template-rows:auto minmax(0,1fr) auto;grid-template-areas:"head head head" "players course aim" "status status status";gap:clamp(7px,1vw,17px);box-sizing:border-box;width:100%;height:100%;min-height:0;padding:clamp(8px,1vw,18px);overflow:hidden;background:radial-gradient(ellipse at 50% 30%,#295d69,#11272f 70%);color:var(--ink);font:600 clamp(12px,1.3vw,24px)/1.2 system-ui,sans-serif}
.mg-game *{box-sizing:border-box}
.mg-head{grid-area:head;display:flex;align-items:center;justify-content:space-between;gap:12px;padding:2px 6px}
.mg-title{font-size:clamp(18px,2.1vw,39px);font-weight:900;letter-spacing:-.03em;color:var(--mint)}
.mg-course-name{font-size:clamp(16px,2vw,36px);font-weight:850;text-align:center;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.mg-tag{font-size:clamp(10px,1.2vw,20px);color:#e6f4bd;white-space:nowrap}
.mg-panel{min-width:0;min-height:0;background:linear-gradient(160deg,#25444d,#142c34);border:1px solid #53746d;border-radius:12px;padding:clamp(7px,.8vw,15px);box-shadow:0 6px 12px #0e222769}
.mg-players{grid-area:players;display:flex;flex-direction:column;gap:clamp(3px,.5vw,9px);overflow:hidden}
.mg-label{font-size:clamp(10px,1.05vw,19px);font-weight:800;letter-spacing:.11em;text-transform:uppercase;color:#b9daca}
.mg-player{display:grid;grid-template-columns:9px minmax(0,1fr) auto;gap:5px;align-items:center;min-height:0;flex:0 1 auto;padding:clamp(3px,.5vh,8px) 5px;background:#1a333d;border:1px solid #3c5960;border-radius:8px}
.mg-player[data-active="true"]{border:2px solid #ebf78a;background:#3b6253}
.mg-player[data-done="true"]{opacity:.82}
.mg-player-mark{height:22px;border-radius:8px;align-self:center}
.mg-player-name{font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;line-height:1.15;font-size:clamp(12px,1.05vw,20px)}
.mg-player-sub{font-size:clamp(9px,.8vw,15px);color:#cae1d6;white-space:nowrap}
.mg-player-number{text-align:center;font-size:clamp(17px,1.75vw,32px);font-weight:900}
.mg-course{grid-area:course;display:grid;place-items:center;min-height:0;min-width:0;position:relative;overflow:hidden;background:linear-gradient(175deg,#99dddb,#378ea0 56%,#1a586c);border:1px solid #88bdae;border-radius:16px;box-shadow:0 9px 18px #091c24a1}
.mg-course svg{display:block;width:100%;height:100%;max-height:100%}
.mg-aim{grid-area:aim;display:flex;flex-direction:column;align-items:stretch;gap:clamp(5px,1.15vh,12px);overflow:hidden;text-align:center}
.mg-target-number{color:var(--gold);font-size:clamp(48px,7vw,135px);font-weight:950;line-height:.95;text-shadow:0 4px #354a30}
.mg-target-bull{font-size:clamp(24px,3.8vw,72px);line-height:1.6}
.mg-target-zone{text-transform:uppercase;font-size:clamp(13px,1.55vw,28px);font-weight:900}
.mg-power{display:flex;align-items:stretch;justify-content:center;gap:2px;height:clamp(14px,3vh,28px)}
.mg-power i{display:block;flex:3;background:#86a595;border:1px solid #deecd7}.mg-power i[data-ring="triple"],.mg-power i[data-ring="double"]{flex:1;background:#7d4a51}.mg-power i:first-child{border-radius:8px 0 0 8px}.mg-power i:last-child{border-radius:0 6px 6px 0}
.mg-power i[data-on="true"]{background:var(--gold);border-color:#fff2ba}
.mg-ring-key{display:flex;flex-direction:column;gap:4px;text-align:left}
.mg-ring-row{font-size:clamp(13px,1vw,17px);font-weight:800;padding:3px 4px;background:#25434c;border-radius:4px;color:#dce7d4}
.mg-bull-key{font-size:clamp(12px,.9vw,16px);text-align:left;color:#cde7d8;line-height:1.3}.mg-ring-row[data-selected="true"]{outline:2px solid var(--gold);color:var(--gold)}
.mg-status{grid-area:status;display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);align-items:center;gap:8px;padding:7px 12px;border:1px solid #53746d;border-radius:12px;background:#142b36}
.mg-turn{font-weight:900;font-size:clamp(14px,1.6vw,29px);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mg-status-message{color:var(--gold);font-size:clamp(16px,2.2vw,40px);font-weight:950;text-align:center;text-transform:uppercase;max-width:62vw}
.mg-darts{text-align:right;font-size:clamp(13px,1.3vw,25px);white-space:nowrap}
.mg-results{position:absolute;inset:8%;display:grid;align-content:center;gap:10px;padding:20px;background:#173940ef;border:2px solid #e8f78b;border-radius:18px;text-align:center;z-index:2}
.mg-results strong{font-size:clamp(22px,3vw,52px);color:var(--gold)}
.mg-results div{font-size:clamp(12px,1.45vw,27px);display:flex;justify-content:space-around;gap:8px}
@media(max-width:850px){.mg-game{grid-template-columns:minmax(95px,17%) minmax(0,1fr) minmax(95px,17%);padding:5px;gap:5px}.mg-target-number{font-size:clamp(35px,8vw,90px)}.mg-label{letter-spacing:0}.mg-player-mark{height:16px}.mg-panel{border-radius:8px;padding:5px}.mg-player{padding:3px}}
@media(orientation:portrait){.mg-game{grid-template-columns:minmax(0,1fr) minmax(115px,30%);grid-template-rows:auto minmax(0,1fr) auto auto;grid-template-areas:"head head" "course course" "players aim" "status status"}.mg-players{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:4px}.mg-players .mg-label{grid-column:1/-1}.mg-player{min-height:38px}.mg-aim{display:grid;grid-template-columns:1fr 1fr}.mg-ring-key{grid-column:1/-1;display:grid;grid-template-columns:1fr 1fr}.mg-target-number{font-size:37px}.mg-power{display:none}.mg-status-message{font-size:15px}}
@media(prefers-reduced-motion:reduce){.mg-game *{animation:none!important;transition:none!important}}
.mg-game{position:relative;isolation:isolate;grid-template-columns:minmax(125px,14%) minmax(0,1fr) minmax(130px,15%);background:#102e48;gap:6px;padding:8px;grid-template-rows:auto minmax(0,1fr) auto}
.mg-course{grid-column:1/-1;grid-row:1/-1;z-index:-1;background:#1f5378;border:0;border-radius:0;box-shadow:none;margin:-8px;overflow:hidden}
.mg-course canvas{position:absolute;inset:0;width:100%;height:100%;object-fit:fill;display:block}
.mg-scene-marker{position:absolute;inset:0;pointer-events:none}.mg-scene-data,.mg-sr-only{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap;pointer-events:none}
.mg-head,.mg-status,.mg-panel{z-index:1;align-self:start;background:linear-gradient(160deg,#102839f4,#020d22f7);border:2px solid #46cef8;border-radius:13px;box-shadow:inset 0 0 0 2px #142c61,0 2px 6px #0009;color:white}
.mg-head{background:none;border:0;box-shadow:none;padding:0;gap:8px}
.mg-title,.mg-course-name,.mg-tag{padding:7px 12px;border:2px solid #48cfff;border-radius:12px;background:#071b30f5;box-shadow:0 2px 3px #000a}
.mg-game[data-art="fallback"] .mg-title:after,.mg-game[data-art="loading"] .mg-title:after{display:block;color:#ffefb0;font:700 10px system-ui;letter-spacing:0;text-shadow:none}.mg-game[data-art="fallback"] .mg-title:after{content:"OFFLINE-GRAFIK"} .mg-game[data-art="loading"] .mg-title:after{content:"GRAFIK WIRD GEPRÜFT"}.mg-title{color:#ffd42d;font-style:italic;font-weight:1000;text-shadow:1px 2px #8a4711}
.mg-course-name{color:#ffdc2f;font-style:italic;font-weight:950}
.mg-tag{font-weight:900;color:#fff4bb}
.mg-panel{padding:8px 7px;gap:6px}.mg-label{color:white;letter-spacing:0;font-size:clamp(12px,1.35vw,23px)}
.mg-player{background:#071526;border:1px solid #3fb7ef}.mg-player[data-active="true"]{background:#18d4e5;color:#071526;border-color:#82faff}.mg-player[data-active="true"] .mg-player-sub{color:#06354c}
.mg-target-number,.mg-status-message{color:#ffd531;text-shadow:0 3px #704208}
.mg-status{align-self:end;width:86%;justify-self:center;gap:10px;background:#071c32f4;grid-template-columns:minmax(0,1.3fr) minmax(0,2fr) minmax(0,.65fr)}.mg-status .mg-turn{font-size:clamp(14px,1.75vw,32px)}.mg-status .mg-status-message{font-size:clamp(19px,2.4vw,43px);max-width:100%;line-height:1.04}.mg-status .mg-darts{font-size:clamp(14px,1.6vw,27px)}.mg-ring-row{color:white;background:#0b2540;border:1px solid #338fc1;padding:5px;font-size:clamp(13px,1.14vw,20px)}
.mg-aim{align-self:start;margin-top:8px;gap:5px}.mg-players{align-self:start;margin-top:8px}
.mg-bull-key{color:#edf3e6}
/* Exact next dart is the primary distance-readable HUD, never a CSS-only prefix. */
.mg-game{grid-template-columns:minmax(125px,14%) minmax(0,1fr) minmax(155px,17%)}
.mg-aim{padding:5px;gap:7px;overflow:visible}.mg-target-card{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;padding:10px 4px 11px;background:#ffdd35;color:#091929;border:2px solid #fff4ad;border-radius:10px;box-shadow:0 3px 5px #0009;text-align:center;min-width:0}
.mg-target-card .mg-label{color:inherit;font-weight:950;font-size:clamp(11px,1.08vw,21px);line-height:1.04}.mg-target-card .mg-target-number{color:inherit;font-size:clamp(45px,6.8vw,130px);font-weight:1000;line-height:.96;text-shadow:none;letter-spacing:-.06em;white-space:nowrap}.mg-target-card .mg-target-bull{font-size:clamp(39px,5.6vw,108px);line-height:1}.mg-target-card .mg-target-zone{font-size:clamp(14px,1.55vw,29px);line-height:1.05;max-width:100%;overflow-wrap:anywhere;letter-spacing:.015em}
.mg-aim[data-target-kind="actual"] .mg-target-card{background:#a9e3f5;border-color:#def8ff}.mg-aim[data-target-kind="waiting"] .mg-target-card{background:#173449;color:#f4f4e3;border-color:#45718d}.mg-aim[data-target-kind="waiting"] .mg-target-card .mg-target-number{font-size:clamp(30px,4vw,70px)}.mg-aim[data-target-kind="waiting"] .mg-target-zone{font-size:clamp(13px,1.15vw,22px)}
.mg-coach-details{display:block;padding:3px;min-width:0;font-size:clamp(11px,1vw,17px);text-align:left}.mg-coach-details>summary{cursor:pointer;text-align:center;padding:5px;border:1px solid #45718d;border-radius:6px;color:#dcf7ff}.mg-coach-details[open]{background:#102839f4;max-height:min(35vh,300px);overflow:auto}.mg-coach-details[open]>*:not(summary){margin-top:5px}.mg-player>div{min-width:0}
@media(max-height:700px){.mg-target-card{padding:7px 3px;gap:2px}.mg-target-card .mg-target-number{font-size:clamp(43px,6.2vw,102px)}.mg-target-card .mg-target-zone{font-size:clamp(13px,1.5vw,25px)}.mg-coach-details{gap:3px}.mg-ring-row{font-size:clamp(11px,1.04vw,17px);padding:3px}.mg-bull-key{font-size:clamp(10px,.87vw,14px)}.mg-players{gap:3px}.mg-player{padding:2px 3px}.mg-player-sub{font-size:clamp(9px,.8vw,13px)}}
@media(orientation:portrait){.mg-course{grid-row:2;grid-column:1/-1;margin:0}.mg-status{width:100%}.mg-course canvas{object-fit:contain}}
.mg-turn{display:flex;align-items:center;gap:6px;min-width:0}.mg-turn-name{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.mg-strokes{flex:none;font-size:clamp(12px,1.3vw,24px);white-space:nowrap}.mg-status-message small{display:block;color:#e5f4ff;font-size:clamp(11px,1.1vw,19px);font-weight:750;text-shadow:none;text-transform:none}.mg-always-key{font-weight:800;text-align:center;padding:2px;white-space:normal}
/* HUD keeps the exact dart large; explanation is an optional disclosure, not a second primary HUD. */
.mg-aim-note{margin:0;padding:4px;text-align:center;font-size:clamp(12px,1vw,19px);line-height:1.35;color:#e3f2f6}
.mg-direction-arrow{font-size:clamp(48px,6.6vw,120px);line-height:.98;color:#ffe46e;text-shadow:0 2px #142c61}
.mg-aim[data-target-kind="direction"] .mg-target-card,.mg-aim[data-target-kind="off"] .mg-target-card{background:#173449;color:#f4f4e3;border-color:#45718d}
.mg-player-sub{overflow:hidden;text-overflow:ellipsis;font-size:clamp(10px,1vw,18px);font-weight:750}.mg-player-name{font-size:clamp(13px,1.15vw,22px)}
.mg-game[data-final="true"] .mg-players,.mg-game[data-final="true"] .mg-aim{visibility:hidden}
.mg-game[data-final="true"] :is(.mg-turn,.mg-darts){display:none}.mg-game[data-final="true"] .mg-status{grid-template-columns:1fr}.mg-game[data-final="true"] .mg-status-message{text-align:center}
.mg-results{inset:auto;left:50%;top:50%;transform:translate(-50%,-50%);width:min(86%,1100px);align-content:start;max-height:74%;padding:clamp(8px,2vh,22px);gap:clamp(4px,1vh,12px);overflow:auto;pointer-events:auto;background:#173940ec;color:#fff}
.mg-results .mg-result-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px;min-width:0}
.mg-results .mg-result-row{display:flex;flex-direction:column;gap:2px;min-width:0;padding:5px 8px;border:1px solid #76aac4;border-radius:8px;background:#071c32b3}
.mg-result-row>span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-weight:900}.mg-result-row b{font-size:clamp(14px,1.5vw,25px);color:#e2f9fd}.mg-result-row small{font-size:clamp(11px,.95vw,18px)}
.mg-scorecard{position:relative;min-width:0;max-width:100%;text-align:left;font-size:clamp(12px,1.1vw,20px)}.mg-scorecard>summary{cursor:pointer;padding:7px;border-radius:6px;background:#0b2540}
.mg-results .mg-scorecard-scroll{display:block;width:100%;min-width:0;max-width:100%;max-height:25vh;overflow:auto;text-align:left}
.mg-scorecard table{border-collapse:separate;border-spacing:0;min-width:100%;font-size:inherit;white-space:nowrap;color:#f5fbff}.mg-scorecard :is(th,td){min-width:44px;padding:4px 8px;border:1px solid #53746d;text-align:center;background:#071c32;color:#f5fbff}.mg-scorecard th{background:#214862;color:#fff;font-weight:900}.mg-scorecard thead th{position:sticky;top:0;z-index:2}.mg-scorecard tr>th:first-child{position:sticky;left:0;z-index:1;max-width:16ch;overflow:hidden;text-overflow:ellipsis;text-align:left;background:#214862;color:#fff}.mg-scorecard thead th:first-child{z-index:3}
@media(max-height:650px){.mg-results{width:88%;padding:6px;max-height:76%}.mg-results .mg-result-row{padding:3px 6px}.mg-results .mg-result-grid{gap:4px}.mg-player-sub{font-size:clamp(10px,.95vw,15px)}}
@media(orientation:portrait){.mg-results{width:96%;max-height:96%;padding:7px}.mg-results .mg-result-grid{grid-template-columns:1fr}}

/* Event accents are decorative, never dim or move the authoritative target/status text. */
.mg-target-card,.mg-status-message,.mg-results>strong{position:relative}
.mg-accent-cue{position:absolute;pointer-events:none;left:8%;right:8%;bottom:1px;height:3px;border-radius:4px;background:currentColor;opacity:0;transform-origin:center}
.mg-hole-cue,.mg-result-cue{background:#ffdf77;bottom:-4px}
.mg-results .mg-result-row[data-winner="true"]{border-color:#ffdf77;box-shadow:inset 0 0 0 1px #ffdf7738}
@media(prefers-reduced-motion:reduce){.mg-accent-cue{display:none}}

/* Eight roster rows must fit above the status even with the demo controls
   wrapped at a 960×540 video display; active name remains large in the footer. */
@media(max-height:600px){
 .mg-players{padding:4px;gap:2px;max-height:100%}
 .mg-player{padding:1px 3px;gap:3px;flex-shrink:1}
 .mg-player-name{font-size:clamp(11px,1.08vw,17px);line-height:1.04}
 .mg-player-sub{font-size:clamp(10px,.95vw,15px);line-height:1.05}
 .mg-player-mark{height:16px}.mg-player-number{font-size:clamp(15px,1.5vw,25px)}
}

`;
