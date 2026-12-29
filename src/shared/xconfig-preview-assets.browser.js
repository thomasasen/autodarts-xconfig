import themeGlobalTypographyWebp from "../assets/xconfig-previews/theme-global-typography.webp";
import themeGameLayoutWebp from "../assets/xconfig-previews/theme-game-layout.webp";
import turnDartDisplayWebp from "../assets/xconfig-previews/turn-dart-display.webp";
import checkoutScoreHighlightWebp from "../assets/xconfig-previews/checkout-score-highlight.webp";
import x01RemainingScoreBarWebp from "../assets/xconfig-previews/x01-remaining-score-bar.webp";
import x01BustActivePlayerHighlightWebp from "../assets/xconfig-previews/x01-bust-active-player-highlight.webp";
import checkoutTargetHighlightsWebp from "../assets/xconfig-previews/checkout-target-highlights.webp";
import tvBoardZoomWebp from "../assets/xconfig-previews/tv-board-zoom.webp";
import checkoutSuggestionStylesWebp from "../assets/xconfig-previews/checkout-suggestion-styles.webp";
import cricketTargetHighlighterWebp from "../assets/xconfig-previews/cricket-target-highlighter.webp";
import cricketLayoutWebp from "../assets/xconfig-previews/cricket-layout.webp";
import cricketGridStatusEffectsWebp from "../assets/xconfig-previews/cricket-grid-status-effects.webp";
import avgTrendArrowWebp from "../assets/xconfig-previews/avg-trend-arrow.webp";
import specialHitHighlightsWebp from "../assets/xconfig-previews/special-hit-highlights.webp";
import dartboardMarkerHighlightWebp from "../assets/xconfig-previews/dartboard-marker-highlight.webp";
import dartMarkerReplacerWebp from "../assets/xconfig-previews/dart-marker-replacer.webp";
import takeOutDartsAlertWebp from "../assets/xconfig-previews/take-out-darts-alert.webp";
import singleBullHitSoundWebp from "../assets/xconfig-previews/single-bull-hit-sound.webp";
import turnScoreCounterWebp from "../assets/xconfig-previews/turn-score-counter.webp";
import cannonClashWebp from "../assets/xconfig-previews/cannon-clash.webp";
import vaultCrackerWebp from "../assets/xconfig-previews/vault-cracker.webp";
import retroCombatWebp from "../assets/xconfig-previews/retro-combat.webp";

export const XCONFIG_PREVIEW_ASSETS = Object.freeze({
  "theme-global-background": themeGlobalTypographyWebp,
  "theme-global-typography": themeGlobalTypographyWebp,
  "theme-global-presets": themeGlobalTypographyWebp,
  "theme-game-layout": themeGameLayoutWebp,
  "turn-dart-display": turnDartDisplayWebp,
  "checkout-score-highlight": checkoutScoreHighlightWebp,
  "x01-remaining-score-bar": x01RemainingScoreBarWebp,
  "x01-bust-active-player-highlight": x01BustActivePlayerHighlightWebp,
  "checkout-target-highlights": checkoutTargetHighlightsWebp,
  "tv-board-zoom": tvBoardZoomWebp,
  "checkout-suggestion-styles": checkoutSuggestionStylesWebp,
  "cricket-target-highlighter": cricketTargetHighlighterWebp,
  "cricket-layout": cricketLayoutWebp,
  "cricket-grid-status-effects": cricketGridStatusEffectsWebp,
  "avg-trend-arrow": avgTrendArrowWebp,
  "special-hit-highlights": specialHitHighlightsWebp,
  "dartboard-marker-highlight": dartboardMarkerHighlightWebp,
  "dart-marker-replacer": dartMarkerReplacerWebp,
  "take-out-darts-alert": takeOutDartsAlertWebp,
  "single-bull-hit-sound": singleBullHitSoundWebp,
  "turn-score-counter": turnScoreCounterWebp,
  "cannon-clash": cannonClashWebp,
  "vault-cracker": vaultCrackerWebp,
  "retro-combat": retroCombatWebp,
});

export function resolveXConfigPreviewAsset(featureKey) {
  const key = String(featureKey || "").trim();
  return XCONFIG_PREVIEW_ASSETS[key] || "";
}
