import dartAIReplicantPng from "../assets/darts/Dart_aIreplicant.png";
import dartAutodartsPng from "../assets/darts/Dart_autodarts.png";
import dartBlackbluePng from "../assets/darts/Dart_blackblue.png";
import dartBlackgreenPng from "../assets/darts/Dart_blackgreen.png";
import dartBlackredPng from "../assets/darts/Dart_blackred.png";
import dartBluePng from "../assets/darts/Dart_blue.png";
import dartBulletPng from "../assets/darts/Dart_bullet.png";
import dartCamouflagePng from "../assets/darts/Dart_camoflage.png";
import dartGermanGiantPng from "../assets/darts/Dart_germangiant.png";
import dartGreenPng from "../assets/darts/Dart_green.png";
import dartMandalorianPng from "../assets/darts/Dart_mandalorian.png";
import dartNukePng from "../assets/darts/Dart_nuke.png";
import dartPhilTaylorPng from "../assets/darts/Dart_philtaylor.png";
import dartPridePng from "../assets/darts/Dart_pride.png";
import dartRedPng from "../assets/darts/Dart_red.png";
import dartSnakebitePng from "../assets/darts/Dart_snakebite.png";
import dartStandardPng from "../assets/darts/Dart_standard.png";
import dartStandardYellowPng from "../assets/darts/Dart_stdyellow.png";
import dartStandardYellow2Png from "../assets/darts/Dart_stdyellow2.png";
import dartUltramarinePng from "../assets/darts/Dart_ultramarine.png";
import dartWhitePng from "../assets/darts/Dart_white.png";
import dartWhiteTriplePng from "../assets/darts/Dart_whitetrible.png";
import dartYellowPng from "../assets/darts/Dart_yellow.png";
import dartYellowSkullPng from "../assets/darts/Dart_yellowscull.png";
import turnDartBlueLightningWebp from "../assets/turn-darts/runtime/turn-dart-blue-lightning.webp";
import turnDartBulletRedWebp from "../assets/turn-darts/runtime/turn-dart-bullet-red.webp";
import turnDartCarbonGoldWebp from "../assets/turn-darts/runtime/turn-dart-carbon-gold.webp";
import turnDartCoolHandLukeWebp from "../assets/turn-darts/runtime/turn-dart-cool-hand-luke.webp";
import turnDartCopperGridWebp from "../assets/turn-darts/runtime/turn-dart-copper-grid.webp";
import turnDartGermanGiantWebp from "../assets/turn-darts/runtime/turn-dart-german-giant.webp";
import turnDartGvvBlueWebp from "../assets/turn-darts/runtime/turn-dart-gvv-blue.webp";
import turnDartIcemanBlueWebp from "../assets/turn-darts/runtime/turn-dart-iceman-blue.webp";
import turnDartSnakebitePurpleWebp from "../assets/turn-darts/runtime/turn-dart-snakebite-purple.webp";
import turnDartTargetNeonWebp from "../assets/turn-darts/runtime/turn-dart-target-neon.webp";
import turnDartVectaGoldWebp from "../assets/turn-darts/runtime/turn-dart-vecta-gold.webp";
import boardBullsNlAdvantage701Webp from "../assets/board-styles/bulls-nl-advantage-701.webp";
import boardMissionSamurai4Webp from "../assets/board-styles/mission-samurai-4.webp";
import boardOne80G4SurgeWebp from "../assets/board-styles/one80-g4-surge.webp";
import boardShotBanditWebp from "../assets/board-styles/shot-bandit.webp";
import boardTargetAsparWebp from "../assets/board-styles/target-aspar.webp";
import boardTargetTorWebp from "../assets/board-styles/target-tor.webp";
import boardUnicornEclipsePro2Webp from "../assets/board-styles/unicorn-eclipse-pro-2.webp";
import boardWinmauBlade360TcWebp from "../assets/board-styles/winmau-blade-360-tc.webp";
import boardWinmauBlade6TcWebp from "../assets/board-styles/winmau-blade-6-tc.webp";
import boardWinmauBladeXWebp from "../assets/board-styles/winmau-blade-x.webp";
export { DART_DESIGN_KEYS } from "./feature-assets.manifest.js";
export { TURN_DART_ASSET_KEYS } from "./turn-dart-assets.manifest.js";
export { BOARD_STYLE_DESIGN_KEYS } from "./board-style-assets.manifest.js";
export { default as TAKEOUT_IMAGE_ASSET } from "../assets/TakeOut.png";
export { default as SINGLE_BULL_SOUND_ASSET } from "../assets/singlebull.mp3";
export { default as X01_BUST_GLASS_CRACK_SOUND_ASSET } from "../assets/glasscrack.mp3";

export const DART_DESIGNS = Object.freeze({
  aireplicant: dartAIReplicantPng,
  bullet: dartBulletPng,
  germangiant: dartGermanGiantPng,
  mandalorian: dartMandalorianPng,
  nuke: dartNukePng,
  philtaylor: dartPhilTaylorPng,
  snakebite: dartSnakebitePng,
  standard: dartStandardPng,
  stdyellow: dartStandardYellowPng,
  stdyellow2: dartStandardYellow2Png,
  ultramarine: dartUltramarinePng,
  autodarts: dartAutodartsPng,
  blackblue: dartBlackbluePng,
  blackgreen: dartBlackgreenPng,
  blackred: dartBlackredPng,
  blue: dartBluePng,
  camoflage: dartCamouflagePng,
  green: dartGreenPng,
  pride: dartPridePng,
  red: dartRedPng,
  white: dartWhitePng,
  whitetrible: dartWhiteTriplePng,
  yellow: dartYellowPng,
  yellowscull: dartYellowSkullPng,
});

export function resolveDartDesignAsset(designKey) {
  const key = String(designKey || "").trim().toLowerCase();
  return DART_DESIGNS[key] || DART_DESIGNS.autodarts;
}

export const TURN_DART_ASSETS = Object.freeze({
  "german-giant": turnDartGermanGiantWebp,
  "blue-lightning": turnDartBlueLightningWebp,
  "copper-grid": turnDartCopperGridWebp,
  "snakebite-purple": turnDartSnakebitePurpleWebp,
  "iceman-blue": turnDartIcemanBlueWebp,
  "bullet-red": turnDartBulletRedWebp,
  "carbon-gold": turnDartCarbonGoldWebp,
  "vecta-gold": turnDartVectaGoldWebp,
  "gvv-blue": turnDartGvvBlueWebp,
  "cool-hand-luke": turnDartCoolHandLukeWebp,
  "target-neon": turnDartTargetNeonWebp,
});

export function resolveTurnDartAsset(assetKey) {
  const key = String(assetKey || "").trim().toLowerCase();
  return TURN_DART_ASSETS[key] || TURN_DART_ASSETS["german-giant"];
}

export const BOARD_STYLE_DESIGN_ASSETS = Object.freeze({
  "winmau-blade-6-tc": boardWinmauBlade6TcWebp,
  "winmau-blade-x": boardWinmauBladeXWebp,
  "winmau-blade-360-tc": boardWinmauBlade360TcWebp,
  "target-tor": boardTargetTorWebp,
  "target-aspar": boardTargetAsparWebp,
  "unicorn-eclipse-pro-2": boardUnicornEclipsePro2Webp,
  "mission-samurai-4": boardMissionSamurai4Webp,
  "bulls-nl-advantage-701": boardBullsNlAdvantage701Webp,
  "shot-bandit": boardShotBanditWebp,
  "one80-g4-surge": boardOne80G4SurgeWebp,
});

export function resolveBoardStyleDesignAsset(designKey) {
  const key = String(designKey || "").trim().toLowerCase();
  return BOARD_STYLE_DESIGN_ASSETS[key] || BOARD_STYLE_DESIGN_ASSETS["winmau-blade-6-tc"];
}

