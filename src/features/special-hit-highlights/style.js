import {
  ELECTRIC_FILTER_SOFT_ID,
  ELECTRIC_FILTER_STRONG_ID,
} from "../../shared/electric-border-engine.js";

export const STYLE_ID = "ad-ext-special-hit-highlights-style";
export const HIT_BASE_CLASS = "ad-ext-hit-highlight";
export const HIT_MODERN_CLASS = "ad-ext-hit-highlight--modern";
export const HIT_EFFECT_LAYER_CLASS = "ad-ext-hit-effect-layer";
export const HIT_FRAME_LAYER_CLASS = "ad-ext-hit-frame-layer";
export const HIT_IDLE_LOOP_CLASS = "ad-ext-hit-highlight--idle";
export const HIT_SCORE_CLASS = "ad-ext-hit-score";
export const HIT_SEGMENT_CLASS = "ad-ext-hit-segment";
export const HIT_KIND_CLASS = Object.freeze({
  triple: "ad-ext-hit-highlight--triple",
  double: "ad-ext-hit-highlight--double",
  bullInner: "ad-ext-hit-highlight--bull-inner",
  bullOuter: "ad-ext-hit-highlight--bull-outer",
});
export const HIT_THEME_CLASS = Object.freeze({
  "kind-signal": "ad-ext-hit-theme--kind-signal",
  "ember-rush": "ad-ext-hit-theme--ember-rush",
  "ice-circuit": "ad-ext-hit-theme--ice-circuit",
  "volt-lime": "ad-ext-hit-theme--volt-lime",
  "crimson-steel": "ad-ext-hit-theme--crimson-steel",
  "arctic-mint": "ad-ext-hit-theme--arctic-mint",
  "champagne-night": "ad-ext-hit-theme--champagne-night",
});
export const HIT_ANIMATION_CLASS = Object.freeze({
  "pop-hit": "ad-ext-hit-animation--pop-hit",
  "side-shake": "ad-ext-hit-animation--side-shake",
  "glow-pop": "ad-ext-hit-animation--glow-pop",
  "flip-spin": "ad-ext-hit-animation--flip-spin",
  "light-sweep": "ad-ext-hit-animation--light-sweep",
  "shockwave-ring": "ad-ext-hit-animation--shockwave-ring",
  "electric-jolt": "ad-ext-hit-animation--electric-jolt",
});
export const HIT_ANIMATION_TRIGGER_CLASS = "ad-ext-hit-highlight--animate";
const LEGACY_HIT_SURFACE_SELECTOR = ".ad-ext-turn-throw." + HIT_BASE_CLASS;
const MODERN_HIT_SURFACE_SELECTOR = `.${HIT_MODERN_CLASS}.${HIT_BASE_CLASS}`;
const MODERN_HIT_TEXT_SELECTOR = `${MODERN_HIT_SURFACE_SELECTOR}[data-ad-ext-hit-kind][data-ad-ext-hit-segment][data-ad-ext-hit-theme]`;
const HIT_SURFACE_SELECTOR = `:is(.ad-ext-turn-throw, .${HIT_MODERN_CLASS}).${HIT_BASE_CLASS}`;
const hitEffectLayerSelector = (stateSelector = "") =>
  `${LEGACY_HIT_SURFACE_SELECTOR}${stateSelector}::before,\n${MODERN_HIT_SURFACE_SELECTOR}${stateSelector} > .${HIT_EFFECT_LAYER_CLASS}`;
const hitFrameLayerSelector = (stateSelector = "") =>
  `${LEGACY_HIT_SURFACE_SELECTOR}${stateSelector}::after,\n${MODERN_HIT_SURFACE_SELECTOR}${stateSelector} > .${HIT_FRAME_LAYER_CLASS}`;

export function buildStyleText() {
  return `
${HIT_SURFACE_SELECTOR} {
  --ad-ext-hit-theme-a: #31f7a0;
  --ad-ext-hit-theme-b: #8cf34a;
  --ad-ext-hit-theme-c: #a0ffd0;
  --ad-ext-hit-theme-d: #f5ffbb;
  --ad-ext-hit-edge: rgba(170, 255, 115, 0.9);
  --ad-ext-hit-glow: rgba(117, 255, 145, 0.6);
  --ad-ext-hit-soft-glow: rgba(117, 255, 145, 0.28);
  --ad-ext-hit-text-main: #f8fcff;
  --ad-ext-hit-text-sub: rgba(231, 251, 255, 0.92);
  --ad-ext-hit-surface-a: rgba(8, 12, 22, 0.98);
  --ad-ext-hit-surface-b: rgba(12, 18, 32, 0.96);
  --ad-ext-hit-surface-c: rgba(6, 10, 18, 0.98);
  --ad-ext-hit-stripe-alpha: 0;
  --ad-ext-hit-gradient-opacity: 0.88;
  --ad-ext-hit-border-opacity: 0.92;
  --ad-ext-hit-shadow-size: 34px;
  --ad-ext-hit-outer-shadow-size: 15px;
  --ad-ext-hit-delay-ms: 0ms;
  --ad-ext-hit-img-opacity: 0.15;
  --ad-ext-hit-img-filter: grayscale(1) brightness(0.24) contrast(1.56);
  --ad-ext-hit-electric-filter-soft: url(#${ELECTRIC_FILTER_SOFT_ID});
  --ad-ext-hit-electric-filter-strong: url(#${ELECTRIC_FILTER_STRONG_ID});
  position: relative;
  overflow: hidden;
  isolation: isolate;
  border-radius: 14px;
  border: 1px solid rgba(255, 255, 255, 0.14);
  background:
    linear-gradient(165deg, var(--ad-ext-hit-surface-a) 0%, var(--ad-ext-hit-surface-b) 48%, var(--ad-ext-hit-surface-c) 100%);
  box-shadow:
    inset 0 0 0 1px rgba(255, 255, 255, 0.04),
    inset 0 -8px 18px rgba(0, 0, 0, 0.28),
    0 0 0 1px var(--ad-ext-hit-edge),
    0 0 var(--ad-ext-hit-outer-shadow-size) var(--ad-ext-hit-soft-glow),
    0 10px 18px rgba(0, 0, 0, 0.34),
    0 0 0 1px rgba(0, 0, 0, 0.28);
  transform-origin: center center;
  transform-style: preserve-3d;
  backface-visibility: hidden;
  perspective: 1100px;
  will-change: transform, opacity, border-color;
  transition: box-shadow 180ms ease-out, border-color 180ms ease-out, opacity 180ms ease-out;
}

${LEGACY_HIT_SURFACE_SELECTOR} > * {
  position: relative;
}

${LEGACY_HIT_SURFACE_SELECTOR} img {
  z-index: 2 !important;
  opacity: var(--ad-ext-hit-img-opacity) !important;
  filter: var(--ad-ext-hit-img-filter) !important;
  transform: scale(1.02);
  transition: opacity 180ms ease-out, filter 180ms ease-out;
}

${LEGACY_HIT_SURFACE_SELECTOR} > p,
${LEGACY_HIT_SURFACE_SELECTOR} > .chakra-text {
  position: absolute !important;
  inset: 0 !important;
  margin: 0 !important;
  width: 100% !important;
  height: 100% !important;
  display: flex !important;
  align-items: center !important;
  justify-content: center !important;
  text-align: center !important;
  z-index: 8 !important;
  pointer-events: none;
}

${LEGACY_HIT_SURFACE_SELECTOR} > p > div,
${LEGACY_HIT_SURFACE_SELECTOR} > .chakra-text > div,
${LEGACY_HIT_SURFACE_SELECTOR} [style*="flex-direction: column"][style*="align-items: center"] {
  display: flex !important;
  flex-direction: column !important;
  align-items: center !important;
  justify-content: center !important;
  width: 100% !important;
  height: 100% !important;
  margin: 0 !important;
  padding: 0 !important;
  line-height: 1 !important;
  text-align: center !important;
}

${hitEffectLayerSelector()},
${hitFrameLayerSelector()} {
  content: "";
  position: absolute;
  inset: 0;
  border-radius: inherit;
  pointer-events: none;
}

${hitEffectLayerSelector()} {
  z-index: 3;
  inset: -14%;
  opacity: var(--ad-ext-hit-gradient-opacity);
  background-image:
    radial-gradient(circle at 18% 16%, rgba(255, 255, 255, 0.18) 0%, rgba(255, 255, 255, 0) 38%),
    radial-gradient(circle at 82% 84%, rgba(255, 255, 255, 0.1) 0%, rgba(255, 255, 255, 0) 42%),
    repeating-linear-gradient(130deg, rgba(255, 255, 255, var(--ad-ext-hit-stripe-alpha)) 0 10px, rgba(255, 255, 255, 0) 10px 28px),
    conic-gradient(from 190deg at 50% 50%, rgba(0, 0, 0, 0.42), rgba(0, 0, 0, 0.08), rgba(0, 0, 0, 0.4), rgba(0, 0, 0, 0.12), rgba(0, 0, 0, 0.42)),
    linear-gradient(116deg, var(--ad-ext-hit-theme-a) 0%, var(--ad-ext-hit-theme-b) 34%, var(--ad-ext-hit-theme-c) 67%, var(--ad-ext-hit-theme-d) 100%);
  background-size: 120% 120%, 120% 120%, 240px 240px, 220% 220%, 220% 220%;
  background-position: 14% 22%, 78% 74%, 0 0, 0% 50%, 0% 50%;
  background-blend-mode: screen, screen, normal, overlay, normal;
  filter: saturate(1.08) contrast(1.02) brightness(0.94);
  transform: translate3d(0, 0, 0) scale(1.03);
}

${hitFrameLayerSelector()} {
  z-index: 6;
  opacity: var(--ad-ext-hit-border-opacity);
  border: 1px solid color-mix(in srgb, var(--ad-ext-hit-edge) 72%, white 28%);
  background:
    linear-gradient(120deg, rgba(255, 255, 255, 0.09), rgba(255, 255, 255, 0) 28%, rgba(255, 255, 255, 0) 72%, rgba(255, 255, 255, 0.09));
  box-shadow:
    inset 0 0 0 1px rgba(255, 255, 255, 0.06),
    inset 0 0 16px rgba(255, 255, 255, 0.02),
    0 0 calc(var(--ad-ext-hit-shadow-size) * 0.45) var(--ad-ext-hit-soft-glow),
    0 0 0 1px color-mix(in srgb, var(--ad-ext-hit-edge) 82%, white 18%);
}

${MODERN_HIT_TEXT_SELECTOR}::before {
  position: relative;
  z-index: 9;
  color: var(--ad-ext-hit-text-main) !important;
  font-family: inherit !important;
  font-size: clamp(2.25rem, 38cqw, 2.6rem) !important;
  font-weight: 900 !important;
  line-height: 1 !important;
  text-shadow:
    0 2px 0 rgba(0, 0, 0, 0.3),
    0 0 14px rgba(0, 0, 0, 0.6),
    0 0 24px var(--ad-ext-hit-soft-glow),
    0 0 42px var(--ad-ext-hit-glow);
  pointer-events: none;
}

${HIT_SURFACE_SELECTOR} .${HIT_SCORE_CLASS},
${HIT_SURFACE_SELECTOR} .${HIT_SEGMENT_CLASS} {
  position: relative;
  z-index: 9;
  display: inline-block;
  transform-origin: center center;
  will-change: transform, filter, letter-spacing, text-shadow, opacity;
  text-align: center !important;
}

${HIT_SURFACE_SELECTOR} .${HIT_SCORE_CLASS} {
  color: var(--ad-ext-hit-text-main) !important;
  font-weight: 900;
  text-shadow:
    0 2px 0 rgba(0, 0, 0, 0.3),
    0 0 14px rgba(0, 0, 0, 0.6),
    0 0 24px var(--ad-ext-hit-soft-glow),
    0 0 42px var(--ad-ext-hit-glow);
  -webkit-text-stroke: 0.45px rgba(0, 0, 0, 0.38);
}

${HIT_SURFACE_SELECTOR} .${HIT_SEGMENT_CLASS} {
  color: var(--ad-ext-hit-text-sub) !important;
  letter-spacing: 0.11em;
  text-transform: uppercase;
  text-shadow:
    0 0 10px rgba(0, 0, 0, 0.54),
    0 0 16px var(--ad-ext-hit-soft-glow);
  -webkit-text-stroke: 0.35px rgba(0, 0, 0, 0.3);
}

${MODERN_HIT_TEXT_SELECTOR} > .${HIT_SEGMENT_CLASS} {
  color: var(--ad-ext-hit-text-main) !important;
  font-family: inherit !important;
  /* Match the shared turn-value size used by non-highlight rows so that
     triple/double/bull hits keep the same font size as singles. */
  font-size: var(--ad-ext-checkout-turn-value-font-size, var(--ad-game-layout-turn-value-font-size, clamp(2.625rem, 3.35vw, 3rem))) !important;
  font-weight: 900 !important;
  line-height: 1 !important;
  letter-spacing: 0.04em !important;
  opacity: 1 !important;
}

${MODERN_HIT_TEXT_SELECTOR} > .${HIT_SEGMENT_CLASS} * {
  color: var(--ad-ext-hit-text-main) !important;
  font-family: inherit !important;
}

${HIT_SURFACE_SELECTOR}.${HIT_KIND_CLASS.triple} {
  --ad-ext-hit-gradient-opacity: 0.96;
  --ad-ext-hit-border-opacity: 1;
  --ad-ext-hit-shadow-size: 46px;
  filter: saturate(1.14);
}

${HIT_SURFACE_SELECTOR}.${HIT_KIND_CLASS.double} {
  --ad-ext-hit-gradient-opacity: 0.9;
  --ad-ext-hit-border-opacity: 0.97;
  --ad-ext-hit-shadow-size: 38px;
}

${HIT_SURFACE_SELECTOR}.${HIT_KIND_CLASS.bullOuter} {
  --ad-ext-hit-gradient-opacity: 0.74;
  --ad-ext-hit-border-opacity: 0.84;
  --ad-ext-hit-shadow-size: 26px;
  --ad-ext-hit-img-opacity: 0.11;
  filter: saturate(0.98);
}

${HIT_SURFACE_SELECTOR}.${HIT_KIND_CLASS.bullInner} {
  --ad-ext-hit-gradient-opacity: 1;
  --ad-ext-hit-border-opacity: 1;
  --ad-ext-hit-shadow-size: 52px;
  --ad-ext-hit-img-opacity: 0.19;
  --ad-ext-hit-soft-glow: color-mix(in srgb, var(--ad-ext-hit-glow) 70%, white 30%);
  box-shadow:
    inset 0 0 0 1px rgba(255, 255, 255, 0.08),
    inset 0 -12px 30px rgba(0, 0, 0, 0.34),
    0 18px 34px rgba(0, 0, 0, 0.46),
    0 0 30px color-mix(in srgb, var(--ad-ext-hit-glow) 58%, white 42%);
}

${HIT_SURFACE_SELECTOR}.${HIT_THEME_CLASS["ember-rush"]} {
  --ad-ext-hit-theme-a: #4e0f19;
  --ad-ext-hit-theme-b: #8f1e2a;
  --ad-ext-hit-theme-c: #c94d1f;
  --ad-ext-hit-theme-d: #f5a53f;
  --ad-ext-hit-edge: rgba(255, 156, 77, 0.94);
  --ad-ext-hit-glow: rgba(255, 123, 59, 0.66);
  --ad-ext-hit-soft-glow: rgba(255, 123, 59, 0.3);
  --ad-ext-hit-surface-a: rgba(10, 8, 14, 0.98);
  --ad-ext-hit-surface-b: rgba(20, 11, 15, 0.96);
  --ad-ext-hit-surface-c: rgba(9, 7, 10, 0.99);
  --ad-ext-hit-stripe-alpha: 0.05;
}

${HIT_SURFACE_SELECTOR}.${HIT_THEME_CLASS["ice-circuit"]} {
  --ad-ext-hit-theme-a: #0f2948;
  --ad-ext-hit-theme-b: #0f4c73;
  --ad-ext-hit-theme-c: #1487b6;
  --ad-ext-hit-theme-d: #45d6ff;
  --ad-ext-hit-edge: rgba(107, 214, 255, 0.94);
  --ad-ext-hit-glow: rgba(89, 189, 255, 0.64);
  --ad-ext-hit-soft-glow: rgba(89, 189, 255, 0.28);
  --ad-ext-hit-surface-a: rgba(5, 11, 22, 0.98);
  --ad-ext-hit-surface-b: rgba(8, 17, 30, 0.96);
  --ad-ext-hit-surface-c: rgba(4, 9, 19, 0.99);
  --ad-ext-hit-stripe-alpha: 0.02;
}

${HIT_SURFACE_SELECTOR}.${HIT_THEME_CLASS["volt-lime"]} {
  --ad-ext-hit-theme-a: #1a3410;
  --ad-ext-hit-theme-b: #2f5f13;
  --ad-ext-hit-theme-c: #57a61d;
  --ad-ext-hit-theme-d: #b3f249;
  --ad-ext-hit-edge: rgba(186, 255, 83, 0.95);
  --ad-ext-hit-glow: rgba(150, 255, 79, 0.67);
  --ad-ext-hit-soft-glow: rgba(150, 255, 79, 0.3);
  --ad-ext-hit-surface-a: rgba(8, 12, 12, 0.98);
  --ad-ext-hit-surface-b: rgba(11, 19, 12, 0.96);
  --ad-ext-hit-surface-c: rgba(6, 11, 8, 0.99);
  --ad-ext-hit-stripe-alpha: 0.03;
}

${HIT_SURFACE_SELECTOR}.${HIT_THEME_CLASS["crimson-steel"]} {
  --ad-ext-hit-theme-a: #3d1028;
  --ad-ext-hit-theme-b: #661436;
  --ad-ext-hit-theme-c: #8e2a4f;
  --ad-ext-hit-theme-d: #7796bd;
  --ad-ext-hit-edge: rgba(255, 126, 166, 0.92);
  --ad-ext-hit-glow: rgba(244, 90, 145, 0.64);
  --ad-ext-hit-soft-glow: rgba(244, 90, 145, 0.3);
  --ad-ext-hit-surface-a: rgba(9, 10, 18, 0.98);
  --ad-ext-hit-surface-b: rgba(16, 13, 24, 0.96);
  --ad-ext-hit-surface-c: rgba(8, 9, 16, 0.99);
  --ad-ext-hit-stripe-alpha: 0.07;
}

${HIT_SURFACE_SELECTOR}.${HIT_THEME_CLASS["arctic-mint"]} {
  --ad-ext-hit-theme-a: #103241;
  --ad-ext-hit-theme-b: #145266;
  --ad-ext-hit-theme-c: #1e9387;
  --ad-ext-hit-theme-d: #65f3d3;
  --ad-ext-hit-edge: rgba(143, 252, 235, 0.93);
  --ad-ext-hit-glow: rgba(102, 246, 218, 0.62);
  --ad-ext-hit-soft-glow: rgba(102, 246, 218, 0.26);
  --ad-ext-hit-surface-a: rgba(6, 13, 20, 0.98);
  --ad-ext-hit-surface-b: rgba(10, 18, 28, 0.96);
  --ad-ext-hit-surface-c: rgba(5, 11, 18, 0.99);
  --ad-ext-hit-stripe-alpha: 0.02;
}

${HIT_SURFACE_SELECTOR}.${HIT_THEME_CLASS["champagne-night"]} {
  --ad-ext-hit-theme-a: #2e2512;
  --ad-ext-hit-theme-b: #5f4a1a;
  --ad-ext-hit-theme-c: #9a7a2e;
  --ad-ext-hit-theme-d: #f1d788;
  --ad-ext-hit-edge: rgba(255, 212, 130, 0.94);
  --ad-ext-hit-glow: rgba(255, 196, 99, 0.64);
  --ad-ext-hit-soft-glow: rgba(255, 196, 99, 0.28);
  --ad-ext-hit-surface-a: rgba(8, 10, 16, 0.98);
  --ad-ext-hit-surface-b: rgba(13, 14, 22, 0.96);
  --ad-ext-hit-surface-c: rgba(7, 8, 14, 0.99);
  --ad-ext-hit-stripe-alpha: 0.015;
}

${HIT_SURFACE_SELECTOR}.${HIT_THEME_CLASS["kind-signal"]}.${HIT_KIND_CLASS.triple} {
  --ad-ext-hit-theme-a: #0c2a14;
  --ad-ext-hit-theme-b: #1b7a34;
  --ad-ext-hit-theme-c: #2eaf50;
  --ad-ext-hit-theme-d: #9ef57e;
  --ad-ext-hit-edge: rgba(158, 245, 126, 0.94);
  --ad-ext-hit-glow: rgba(76, 217, 100, 0.64);
  --ad-ext-hit-soft-glow: rgba(76, 217, 100, 0.28);
}

${HIT_SURFACE_SELECTOR}.${HIT_THEME_CLASS["kind-signal"]}.${HIT_KIND_CLASS.double} {
  --ad-ext-hit-theme-a: #3b0a11;
  --ad-ext-hit-theme-b: #7f1124;
  --ad-ext-hit-theme-c: #c62828;
  --ad-ext-hit-theme-d: #ff8a80;
  --ad-ext-hit-edge: rgba(255, 128, 128, 0.94);
  --ad-ext-hit-glow: rgba(255, 82, 82, 0.66);
  --ad-ext-hit-soft-glow: rgba(255, 82, 82, 0.3);
}

${HIT_SURFACE_SELECTOR}.${HIT_THEME_CLASS["kind-signal"]}.${HIT_KIND_CLASS.bullOuter},
${HIT_SURFACE_SELECTOR}.${HIT_THEME_CLASS["kind-signal"]}.${HIT_KIND_CLASS.bullInner} {
  --ad-ext-hit-theme-a: #0c2a14;
  --ad-ext-hit-theme-b: #1b7a34;
  --ad-ext-hit-theme-c: #2eaf50;
  --ad-ext-hit-theme-d: #9ef57e;
  --ad-ext-hit-edge: rgba(158, 245, 126, 0.94);
  --ad-ext-hit-glow: rgba(76, 217, 100, 0.64);
  --ad-ext-hit-soft-glow: rgba(76, 217, 100, 0.28);
}

${HIT_SURFACE_SELECTOR}.${HIT_ANIMATION_TRIGGER_CLASS} {
  animation: ad-ext-hit-row-pop-hit 780ms cubic-bezier(0.14, 0.92, 0.24, 1);
}

${hitEffectLayerSelector(`.${HIT_ANIMATION_TRIGGER_CLASS}`)} {
  animation: ad-ext-hit-burst-surface 900ms cubic-bezier(0.12, 0.9, 0.2, 1);
}

${hitFrameLayerSelector(`.${HIT_ANIMATION_TRIGGER_CLASS}`)} {
  animation: ad-ext-hit-burst-border 860ms ease-out;
}

${HIT_SURFACE_SELECTOR}.${HIT_ANIMATION_TRIGGER_CLASS} .${HIT_SCORE_CLASS} {
  animation: ad-ext-hit-score-burst 760ms cubic-bezier(0.14, 0.92, 0.24, 1);
}

${HIT_SURFACE_SELECTOR}.${HIT_ANIMATION_TRIGGER_CLASS} .${HIT_SEGMENT_CLASS} {
  animation: ad-ext-hit-segment-burst 620ms ease-out;
}

${HIT_SURFACE_SELECTOR}.${HIT_ANIMATION_CLASS["pop-hit"]}.${HIT_ANIMATION_TRIGGER_CLASS} {
  animation-name: ad-ext-hit-row-pop-hit;
}

${HIT_SURFACE_SELECTOR}.${HIT_ANIMATION_CLASS["side-shake"]}.${HIT_ANIMATION_TRIGGER_CLASS} {
  animation-name: ad-ext-hit-row-side-shake;
}

${HIT_SURFACE_SELECTOR}.${HIT_ANIMATION_CLASS["glow-pop"]}.${HIT_ANIMATION_TRIGGER_CLASS} {
  animation-name: ad-ext-hit-row-glow-pop;
}

${HIT_SURFACE_SELECTOR}.${HIT_ANIMATION_CLASS["flip-spin"]}.${HIT_ANIMATION_TRIGGER_CLASS} {
  animation-name: ad-ext-hit-row-flip-spin;
}

${HIT_SURFACE_SELECTOR}.${HIT_ANIMATION_CLASS["light-sweep"]}.${HIT_ANIMATION_TRIGGER_CLASS} {
  animation-name: ad-ext-hit-row-light-sweep;
}

${hitEffectLayerSelector(`.${HIT_ANIMATION_CLASS["light-sweep"]}.${HIT_ANIMATION_TRIGGER_CLASS}`)} {
  animation: ad-ext-hit-light-sweep-surface 780ms cubic-bezier(0.12, 0.9, 0.2, 1);
}

${HIT_SURFACE_SELECTOR}.${HIT_ANIMATION_CLASS["shockwave-ring"]}.${HIT_ANIMATION_TRIGGER_CLASS} {
  animation-name: ad-ext-hit-row-shockwave-ring;
}

${HIT_SURFACE_SELECTOR}.${HIT_ANIMATION_CLASS["electric-jolt"]}.${HIT_ANIMATION_TRIGGER_CLASS} {
  --ad-ext-hit-gradient-opacity: 0.22;
  --ad-ext-hit-border-opacity: 1;
  --ad-ext-hit-shadow-size: 42px;
  --ad-ext-hit-outer-shadow-size: 19px;
  overflow: visible;
  z-index: 2;
  animation-name: ad-ext-hit-row-electric-jolt;
}

${hitEffectLayerSelector(`.${HIT_ANIMATION_CLASS["electric-jolt"]}.${HIT_ANIMATION_TRIGGER_CLASS}`)} {
  inset: -7px;
  border-radius: calc(14px + 3px);
  border: 1.1px solid color-mix(in srgb, var(--ad-ext-hit-edge) 74%, white 26%);
  background:
    linear-gradient(112deg, rgba(255, 255, 255, 0.2) 0%, rgba(255, 255, 255, 0) 34%, rgba(255, 255, 255, 0) 66%, rgba(255, 255, 255, 0.22) 100%);
  background-blend-mode: normal;
  mix-blend-mode: screen;
  opacity: 0.9;
  transform: translate3d(0, 0, 0);
  box-shadow:
    inset 0 0 0 1px rgba(255, 255, 255, 0.08),
    inset 0 0 8px color-mix(in srgb, var(--ad-ext-hit-edge) 18%, transparent),
    0 0 12px color-mix(in srgb, var(--ad-ext-hit-glow) 42%, white 58%),
    0 0 24px color-mix(in srgb, var(--ad-ext-hit-soft-glow) 46%, white 54%);
  filter: var(--ad-ext-hit-electric-filter-strong);
  animation:
    ad-ext-hit-electric-jolt-frame-electric 760ms steps(4, end),
    ad-ext-hit-electric-jolt-frame-glow 760ms ease-in-out;
}

${hitFrameLayerSelector(`.${HIT_ANIMATION_CLASS["electric-jolt"]}.${HIT_ANIMATION_TRIGGER_CLASS}`)} {
  inset: -12px;
  border-radius: calc(14px + 6px);
  border: none;
  opacity: 0.62;
  background:
    radial-gradient(66% 150% at 50% 0%, color-mix(in srgb, var(--ad-ext-hit-edge) 52%, white 48%), transparent 74%),
    radial-gradient(66% 150% at 50% 100%, color-mix(in srgb, var(--ad-ext-hit-glow) 62%, white 38%), transparent 76%);
  box-shadow: none;
  filter: var(--ad-ext-hit-electric-filter-soft) brightness(1.02);
  animation: ad-ext-hit-electric-jolt-frame-aura 760ms ease-out;
}

${HIT_SURFACE_SELECTOR}.${HIT_ANIMATION_CLASS["electric-jolt"]}.${HIT_ANIMATION_TRIGGER_CLASS} .${HIT_SCORE_CLASS} {
  animation: ad-ext-hit-score-electric-jolt 760ms cubic-bezier(0.14, 0.92, 0.24, 1);
}

${HIT_SURFACE_SELECTOR}.${HIT_ANIMATION_CLASS["electric-jolt"]}.${HIT_ANIMATION_TRIGGER_CLASS} .${HIT_SEGMENT_CLASS} {
  animation: ad-ext-hit-segment-electric-jolt 620ms linear;
}

@keyframes ad-ext-hit-gradient-flow {
  0% { background-position: 14% 22%, 78% 74%, 0 0, 0% 50%, 0% 50%; }
  50% { background-position: 24% 28%, 74% 68%, 120px -38px, 100% 50%, 100% 50%; }
  100% { background-position: 14% 22%, 78% 74%, 240px -76px, 0% 50%, 0% 50%; }
}

@keyframes ad-ext-hit-border-sweep {
  0% { box-shadow: inset 0 0 0 1px rgba(255,255,255,0.05), inset 0 0 22px rgba(255,255,255,0.03), 0 0 22px var(--ad-ext-hit-soft-glow), 0 0 0 1px color-mix(in srgb, var(--ad-ext-hit-edge) 70%, white 30%); }
  50% { box-shadow: inset 0 0 0 1px rgba(255,255,255,0.16), inset 0 0 30px rgba(255,255,255,0.05), 0 0 48px var(--ad-ext-hit-glow), 0 0 0 1px color-mix(in srgb, var(--ad-ext-hit-edge) 88%, white 12%); }
  100% { box-shadow: inset 0 0 0 1px rgba(255,255,255,0.05), inset 0 0 22px rgba(255,255,255,0.03), 0 0 22px var(--ad-ext-hit-soft-glow), 0 0 0 1px color-mix(in srgb, var(--ad-ext-hit-edge) 70%, white 30%); }
}

@keyframes ad-ext-hit-burst-surface {
  0% { opacity: 0.48; filter: saturate(0.9) brightness(0.75); }
  34% { opacity: 1; filter: saturate(1.42) brightness(1.12); }
  100% { opacity: var(--ad-ext-hit-gradient-opacity); filter: saturate(1.22) brightness(0.92); }
}

@keyframes ad-ext-hit-burst-border {
  0% { opacity: 0.36; }
  34% { opacity: 1; }
  100% { opacity: var(--ad-ext-hit-border-opacity); }
}

@keyframes ad-ext-hit-score-burst {
  0% { transform: translateY(0) scale(1); letter-spacing: 0.01em; }
  28% { transform: translateY(-5px) scale(1.24); letter-spacing: 0.08em; }
  56% { transform: translateY(2px) scale(0.97); letter-spacing: 0.02em; }
  100% { transform: translateY(0) scale(1); letter-spacing: 0.01em; }
}

@keyframes ad-ext-hit-segment-burst {
  0% { opacity: 0.72; letter-spacing: 0.1em; transform: translateY(0); }
  40% { opacity: 1; letter-spacing: 0.2em; transform: translateY(-2px); }
  100% { opacity: 1; letter-spacing: 0.11em; transform: translateY(0); }
}

@keyframes ad-ext-hit-score-glitch {
  0%, 100% { transform: translateX(0) scale(1); }
  18% { transform: translateX(3px) scale(1.16); }
  32% { transform: translateX(-4px) scale(0.98); }
  48% { transform: translateX(5px) scale(1.08); }
  64% { transform: translateX(-2px) scale(1.02); }
}

@keyframes ad-ext-hit-row-pop-hit {
  0% { transform: translateY(3px) scale(0.95) rotateZ(-0.6deg); }
  34% { transform: translateY(-9px) scale(1.11) rotateZ(0.9deg); }
  68% { transform: translateY(2px) scale(1.02) rotateZ(-0.2deg); }
  100% { transform: translateY(0) scale(1) rotateZ(0deg); }
}

@keyframes ad-ext-hit-row-side-shake {
  0%, 100% { transform: translateX(0) translateY(0) scale(1) rotateZ(0deg); }
  14% { transform: translateX(-7px) translateY(-1px) scale(1.035) rotateZ(-1.2deg); }
  28% { transform: translateX(8px) translateY(1px) scale(1.055) rotateZ(1deg); }
  44% { transform: translateX(-5px) translateY(0) scale(1.025) rotateZ(-0.6deg); }
  62% { transform: translateX(3px) translateY(0) scale(1.01) rotateZ(0.35deg); }
}

@keyframes ad-ext-hit-row-glow-pop {
  0% { transform: scale(0.97); filter: saturate(1) brightness(0.96); }
  36% { transform: scale(1.1); filter: saturate(1.36) brightness(1.16); }
  62% { transform: scale(1.025); filter: saturate(1.16) brightness(1.04); }
  100% { transform: scale(1); filter: saturate(1.06) brightness(1); }
}

@keyframes ad-ext-hit-row-flip-spin {
  0% { transform: perspective(1200px) rotateY(0deg) translateZ(0) scale(1); }
  38% { transform: perspective(1200px) rotateY(360deg) translateZ(8px) scale(1.07); }
  70% { transform: perspective(1200px) rotateY(-28deg) translateZ(0) scale(0.985); }
  100% { transform: perspective(1200px) rotateY(0deg) translateZ(0) scale(1); }
}

@keyframes ad-ext-hit-row-light-sweep {
  0% { transform: translateX(-12px) skewX(-4deg) scale(1.01); }
  44% { transform: translateX(10px) skewX(2deg) scale(1.045); }
  100% { transform: translateX(0) skewX(0deg) scale(1); }
}

@keyframes ad-ext-hit-light-sweep-surface {
  0% {
    opacity: 0.58;
    filter: saturate(1.02) brightness(0.86);
    background-position: -70% 22%, 78% 74%, -160px 0, 0% 50%, 0% 50%;
  }
  42% {
    opacity: 1;
    filter: saturate(1.38) brightness(1.18);
    background-position: 46% 22%, 78% 74%, 40px -22px, 64% 50%, 64% 50%;
  }
  100% {
    opacity: var(--ad-ext-hit-gradient-opacity);
    filter: saturate(1.18) brightness(0.94);
    background-position: 14% 22%, 78% 74%, 120px -38px, 0% 50%, 0% 50%;
  }
}

@keyframes ad-ext-hit-row-shockwave-ring {
  0% { transform: scale(0.94) rotateX(0deg); }
  32% { transform: scale(1.12) rotateX(6deg); }
  58% { transform: scale(1.01) rotateX(-2deg); }
  100% { transform: scale(1) rotateX(0deg); }
}

@keyframes ad-ext-hit-row-electric-jolt {
  0% {
    transform: translate(0, 0) scale(0.992);
    filter: saturate(1.04) brightness(0.98);
  }
  36% {
    transform: translate(-1px, .6px) scale(1.012);
    filter: saturate(1.14) brightness(1.1);
  }
  68% {
    transform: translate(1px, -.7px) scale(1.006);
    filter: saturate(1.08) brightness(1.04);
  }
  100% {
    transform: translate(0, 0) scale(1);
    filter: saturate(1.06) brightness(1.02);
  }
}

@keyframes ad-ext-hit-score-electric-jolt {
  0% {
    transform: translateX(0) scale(1);
    letter-spacing: 0.01em;
    filter: brightness(1.02);
  }
  24% {
    transform: translateX(1.8px) scale(1.16);
    letter-spacing: 0.07em;
    filter: brightness(1.24) drop-shadow(0 0 7px rgba(221,249,255,.56));
  }
  48% {
    transform: translateX(-1.6px) scale(1.06);
    letter-spacing: 0.05em;
    filter: brightness(1.14) drop-shadow(0 0 5px rgba(180,250,255,.38));
  }
  70% {
    transform: translateX(1px) scale(1.03);
    letter-spacing: 0.04em;
    filter: brightness(1.14);
  }
  100% {
    transform: translateX(0) scale(1);
    letter-spacing: 0.01em;
    filter: brightness(1.03);
  }
}

@keyframes ad-ext-hit-segment-electric-jolt {
  0% {
    transform: translateX(0) translateY(0);
    letter-spacing: 0.1em;
    opacity: 1;
    filter: brightness(1.02);
  }
  42% {
    transform: translateX(-1.4px) translateY(-.4px);
    letter-spacing: 0.13em;
    filter: brightness(1.22);
  }
  68% {
    transform: translateX(1px) translateY(.4px);
    letter-spacing: 0.11em;
    filter: brightness(1.14);
  }
  100% {
    transform: translateX(0) translateY(0);
    letter-spacing: 0.1em;
    opacity: 1;
    filter: brightness(1.02);
  }
}

@keyframes ad-ext-hit-electric-jolt-frame-electric {
  0%, 100% {
    transform: translate(0, 0);
    filter: var(--ad-ext-hit-electric-filter-strong);
  }
  38% {
    transform: translate(-1px, .5px);
    filter: var(--ad-ext-hit-electric-filter-strong) brightness(1.12) saturate(1.08);
  }
  72% {
    transform: translate(1.1px, -.8px);
    filter: var(--ad-ext-hit-electric-filter-strong) brightness(1.06) saturate(1.04);
  }
}

@keyframes ad-ext-hit-electric-jolt-frame-glow {
  0%, 100% {
    box-shadow:
      inset 0 0 0 1px rgba(255, 255, 255, 0.1),
      inset 0 0 12px color-mix(in srgb, var(--ad-ext-hit-edge) 24%, transparent),
      0 0 18px color-mix(in srgb, var(--ad-ext-hit-soft-glow) 58%, white 42%),
      0 0 34px color-mix(in srgb, var(--ad-ext-hit-glow) 46%, white 54%);
    opacity: 0.82;
  }
  44% {
    box-shadow:
      inset 0 0 0 1px rgba(255, 255, 255, 0.16),
      inset 0 0 18px color-mix(in srgb, var(--ad-ext-hit-edge) 34%, transparent),
      0 0 24px color-mix(in srgb, var(--ad-ext-hit-soft-glow) 64%, white 36%),
      0 0 48px color-mix(in srgb, var(--ad-ext-hit-glow) 54%, white 46%);
    opacity: 1;
  }
}

@keyframes ad-ext-hit-electric-jolt-frame-aura {
  0%, 100% {
    opacity: 0.52;
    transform: scale(1);
  }
  46% {
    opacity: 0.84;
    transform: scale(1.02);
  }
}

@keyframes ad-ext-hit-idle-row-neon {
  0%, 100% { transform: scale(1); }
  50% { transform: scale(1.02); }
}

@keyframes ad-ext-hit-idle-row-outline {
  0%, 100% { transform: scale(1); }
  50% { transform: scale(1.013); }
}

@keyframes ad-ext-hit-idle-row-charge {
  0%, 100% { transform: scale(1) translateY(0); }
  46% { transform: scale(1.03) translateY(-1px); }
}

@keyframes ad-ext-hit-idle-row-beacon {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.82; }
}

@keyframes ad-ext-hit-idle-score-charge {
  0%, 100% { transform: translateY(0) scale(1); }
  50% { transform: translateY(-2px) scale(1.04); }
}

@keyframes ad-ext-hit-idle-surface-beacon {
  0%, 100% { filter: saturate(1.18) brightness(0.94); }
  50% { filter: saturate(0.98) brightness(0.82); }
}

@keyframes ad-ext-hit-idle-segment-beacon {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.72; }
}

`;
}
