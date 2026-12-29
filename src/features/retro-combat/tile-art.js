// Original arcade versus menu cover. Reuses the actual embedded fighter and arena assets.
import { RETRO_ARENAS, RETRO_SPRITES } from "./assets.js";

export const RETRO_TILE_ART = `<defs>
<linearGradient id="xc-rc-bg" x1="0" x2="0" y1="0" y2="1"><stop stop-color="#152a35"/><stop offset="1" stop-color="#101116"/></linearGradient>
<linearGradient id="xc-rc-flare"><stop stop-color="#d65b2b" stop-opacity=".55"/><stop offset=".5" stop-color="#251b22" stop-opacity=".05"/><stop offset="1" stop-color="#2aa9c3" stop-opacity=".55"/></linearGradient>
<linearGradient id="xc-rc-gold" x1="0" x2="0" y1="0" y2="1"><stop stop-color="#fff5c3"/><stop offset=".46" stop-color="#eac15e"/><stop offset="1" stop-color="#b7752c"/></linearGradient>
<linearGradient id="xc-rc-floor" x1="0" x2="0" y1="0" y2="1"><stop stop-color="#0b1018" stop-opacity="0"/><stop offset="1" stop-color="#080c12"/></linearGradient>
<clipPath id="xc-rc-frame"><rect x="7" y="7" width="1586" height="886" rx="34"/></clipPath>
</defs>
<g clip-path="url(#xc-rc-frame)">
<rect width="1600" height="900" fill="url(#xc-rc-bg)"/>
<image href="${RETRO_ARENAS.foundry}" width="1600" height="900" preserveAspectRatio="xMidYMid slice" opacity=".8"/>
<rect width="1600" height="900" fill="url(#xc-rc-flare)"/>
<path d="M845 0L751 320 829 289 727 665 853 377 783 405 935 0Z" fill="#e1ba75" opacity=".34"/>
<path d="M860 0L769 304 845 272 750 590" fill="none" stroke="#f6d797" stroke-width="4" opacity=".75"/>
<g opacity=".8" fill="#f3a05f"><path d="M130 290l17-46 6 39zM290 138l8-32 6 27zM710 470l11-35 5 30zM206 532l18-29-4 33zM578 92l6-26 7 28z"/></g>
<g opacity=".8" fill="#76daf3"><path d="M1490 330l-18-43 4 41zM1240 120l-9-24 2 28zM924 466l-13-30-1 35zM1370 520l-16-29 1 32z"/></g>

<image href="${RETRO_SPRITES.inferno.guard.url}" x="78" y="60" width="650" height="750" preserveAspectRatio="xMidYMid meet"/>
<image href="${RETRO_SPRITES.tidal.guard.url}" x="78" y="60" width="650" height="750" preserveAspectRatio="xMidYMid meet" transform="translate(1600 0) scale(-1 1)"/>
<rect y="490" width="1600" height="410" fill="url(#xc-rc-floor)"/>
<g fill="#e9dbc0" font-family="Arial, sans-serif" font-weight="800" font-size="29" letter-spacing="5">
<text x="60" y="75">INFERNO</text><text x="1540" y="75" text-anchor="end">TIDAL</text></g>
<path d="M60 96H238" stroke="#d65b2b" stroke-width="8"/><path d="M1362 96H1540" stroke="#51cae4" stroke-width="8"/>
<g transform="translate(800 361)"><path d="M-131 -103H131L157 -77V77L131 103H-131L-157 77V-77Z" fill="#10151b" stroke="#967445" stroke-width="5"/><path d="M-122 -88H122" stroke="#e0b86a" stroke-width="3"/><text y="61" x="0" fill="url(#xc-rc-gold)" stroke="#080b10" stroke-width="8" paint-order="stroke" font-size="167" text-anchor="middle" font-family="Impact,Arial Black,sans-serif" font-weight="900" font-style="italic">VS</text></g>
<rect y="690" width="1600" height="210" fill="#090d15" opacity=".91"/><path d="M0 690H1600" stroke="#caa36a" stroke-width="3" opacity=".7"/>
<text x="800" y="806" text-anchor="middle" fill="url(#xc-rc-gold)" font-family="Impact,Arial Black,sans-serif" font-size="132" font-weight="900" stroke="#060815" stroke-width="7" paint-order="stroke" letter-spacing="2">RETRO COMBAT</text>
<text x="800" y="862" text-anchor="middle" fill="#c6d6e5" font-family="Arial,sans-serif" font-size="28" letter-spacing="7" font-weight="800">ARCADE DART DUEL</text>
<g transform="translate(1360 820)"><rect width="184" height="48" rx="24" fill="#102329" stroke="#638d8d" stroke-width="2"/><circle cx="23" cy="24" r="7" fill="#76deb2"/><text x="105" y="33" text-anchor="middle" fill="#e8f4ff" font-family="Arial,sans-serif" font-size="24" font-weight="900" letter-spacing="2">LOKAL</text></g>
</g><rect x="7" y="7" width="1586" height="886" rx="34" fill="none" stroke="#9c9b8a" stroke-width="5"/>
`;
