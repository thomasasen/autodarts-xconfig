/** Original scalable vault artwork. All parts stay addressable for motion. */
export function vaultArtwork(id = "vc") {
  const rivets = Array.from({ length: 24 }, (_, i) => {
    const a = i * Math.PI / 12;
    return `<circle cx="${(300 + 204 * Math.cos(a)).toFixed(2)}" cy="${(300 + 204 * Math.sin(a)).toFixed(2)}" r="5.1" fill="url(#${id}-brass)" stroke="#17242c" stroke-width="2"/>`;
  }).join("");
  const spokes = Array.from({ length: 6 }, (_, i) => `<path d="M300 225V275" transform="rotate(${i * 60} 300 300)" stroke="url(#${id}-brass)" stroke-width="10" stroke-linecap="round"/>`).join("");
  const leds = Array.from({ length: 5 }, (_, i) => `<circle class="vc-led" data-vc-led="${i}" cx="${246 + i * 27}" cy="152" r="8" stroke-width="2.5"/>`).join("");
  const bars = [[235,328],[274,328],[313,328],[352,328],[254,300],[293,300],[332,300],[274,272],[313,272],[293,244]];
  const gold = bars.map(([x,y]) => `<g transform="translate(${x} ${y})"><path d="M-24 0-17-15H18L25 0Z" fill="#ffe3a2" stroke="#6e4719" stroke-width="1.7"/><path d="M-24 0H25V13H-24Z" fill="url(#${id}-brass)" stroke="#694212" stroke-width="1.7"/><path d="M25 0 18-15V-2L25 13Z" fill="#9f661f" stroke="#694212" stroke-width="1.2"/></g>`).join("");
  return `<svg class="vc-vault" viewBox="0 0 600 600" role="img" aria-label="Stählerner Banktresor mit fünf Sicherheitsschlössern">
  <defs>
    <linearGradient id="${id}-wall" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#667d8c"/><stop offset=".2" stop-color="#233b49"/><stop offset=".65" stop-color="#122330"/><stop offset="1" stop-color="#5b7484"/></linearGradient>
    <linearGradient id="${id}-steel" x1="0" y1="0" x2=".8" y2="1"><stop offset="0" stop-color="#d6e0e6"/><stop offset=".13" stop-color="#7d97a6"/><stop offset=".35" stop-color="#354c5c"/><stop offset=".53" stop-color="#879aa3"/><stop offset=".74" stop-color="#455d6b"/><stop offset="1" stop-color="#1a2c39"/></linearGradient>
    <linearGradient id="${id}-brass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f9e1a1"/><stop offset=".23" stop-color="#ca9940"/><stop offset=".48" stop-color="#805520"/><stop offset=".67" stop-color="#f0c46c"/><stop offset="1" stop-color="#906220"/></linearGradient>
    <radialGradient id="${id}-inner"><stop offset="0" stop-color="#98642d"/><stop offset=".55" stop-color="#302718"/><stop offset="1" stop-color="#0a0e13"/></radialGradient>
    <radialGradient id="${id}-gleam"><stop offset="0" stop-color="#ffdc8d" stop-opacity=".55"/><stop offset="1" stop-color="#f8b44e" stop-opacity="0"/></radialGradient>
    <pattern id="${id}-brush" width="4" height="4" patternUnits="userSpaceOnUse"><path d="M0 0H4M0 2H4" stroke="#e9f4f9" stroke-opacity=".06" stroke-width=".45"/></pattern>
    <pattern id="${id}-mesh" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M0 20 20 0M-10 10 10-10M10 30 30 10" stroke="#a8d1d9" stroke-opacity=".09" stroke-width="1"/></pattern>
  </defs>
  <rect x="27" y="27" width="546" height="546" rx="33" fill="#070e17" stroke="#63808f" stroke-width="3"/>
  <rect x="37" y="37" width="526" height="526" rx="26" fill="url(#${id}-wall)" stroke="#07151e" stroke-width="5"/>
  <rect x="49" y="49" width="502" height="502" rx="21" fill="url(#${id}-mesh)" stroke="#a3b6be" stroke-opacity=".32" stroke-width="2"/>
  <path d="M53 88V53H88M512 53H547V88M547 512V547H512M88 547H53V512" fill="none" stroke="#c6d5de" stroke-opacity=".55" stroke-width="5" stroke-linecap="round"/>
  <path d="M50 300H77M523 300H550M300 50V75M300 525V550" stroke="#eac66a" stroke-opacity=".4" stroke-width="3"/>
  <circle cx="300" cy="300" r="228" fill="#0a1520" stroke="#a3b6bf" stroke-width="2"/>
  <circle cx="300" cy="300" r="214" fill="url(#${id}-steel)" stroke="#070e16" stroke-width="5"/>
  <circle cx="300" cy="300" r="187" fill="url(#${id}-inner)" stroke="#070d12" stroke-width="11"/>
  <circle class="vc-goldglow" cx="300" cy="300" r="174" fill="url(#${id}-gleam)"/>
  <path d="M152 381H448V405H152Z" fill="#1d2020" stroke="#96784b" stroke-width="3"/>
  ${gold}<text x="300" y="413" text-anchor="middle" fill="#c79e5a" font-size="14" font-weight="800" letter-spacing="3">RESERVE BANK</text>
  <g class="vc-door">
    <circle cx="300" cy="300" r="199" fill="url(#${id}-steel)" stroke="#0b1720" stroke-width="5"/>
    <circle cx="300" cy="300" r="188" fill="none" stroke="#dae2e2" stroke-opacity=".5" stroke-width="3"/>
    <circle cx="300" cy="300" r="177" fill="#1d303d" stroke="#0a1823" stroke-width="8"/>
    <circle cx="300" cy="300" r="167" fill="url(#${id}-steel)"/>
    <circle cx="300" cy="300" r="165" fill="url(#${id}-brush)"/>
    ${rivets}
    <path d="M141 262V338M459 262V338" stroke="#22303a" stroke-width="17" stroke-linecap="round"/>
    <rect x="224" y="128" width="152" height="47" rx="13" fill="#0c1a25" stroke="url(#${id}-brass)" stroke-width="2.2"/>
    ${leds}
    <g class="vc-wheel">
      <circle cx="300" cy="300" r="80" fill="#101f2a" stroke="#10202a" stroke-width="17"/>
      <circle cx="300" cy="300" r="74" fill="none" stroke="url(#${id}-brass)" stroke-width="13"/>
      ${spokes}<circle cx="300" cy="300" r="23" fill="url(#${id}-brass)" stroke="#263239" stroke-width="4"/><circle cx="300" cy="300" r="9" fill="#2a2a27" stroke="#e7b961" stroke-width="2"/>
    </g>
    <rect x="236" y="399" width="128" height="34" rx="7" fill="#12232d" stroke="#c99e50" stroke-width="1.5"/>
    <text x="300" y="420" text-anchor="middle" fill="#ebcd8e" font-size="12" font-weight="850" letter-spacing="3">VAULT 05</text>
    <path d="M100 210H125V270H100ZM100 330H125V390H100Z" fill="url(#${id}-steel)" stroke="#071722" stroke-width="3"/>
    <path d="M101 220H124M101 260H124M101 340H124M101 380H124" stroke="#c7dce4" stroke-opacity=".5" stroke-width="3"/>
    <g class="vc-bolt" fill="url(#${id}-brass)" stroke="#0a1620" stroke-width="2"><rect x="480" y="215" width="31" height="22" rx="4"/><rect x="488" y="287" width="32" height="26" rx="4"/><rect x="480" y="363" width="31" height="22" rx="4"/></g>
  </g>
  <circle class="vc-alert" cx="300" cy="300" r="260" fill="none" stroke="#ee3b52" stroke-width="14" opacity="0"/>
  <circle class="vc-spark" cx="300" cy="300" r="231" fill="none" stroke="#94ffd1" stroke-width="5" style="transform-origin:center"/>
  </svg>`;
}