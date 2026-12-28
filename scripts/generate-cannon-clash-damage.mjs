import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

// Derive the nine damaged living silhouettes from the intact drawing. The
// final ruin is separately authored. Every boundary is monotonic per vertex
// and interpolates toward the exact final ruin contour (never past it).
const assets = fileURLToPath(new URL("../src/features/cannon-clash/assets/", import.meta.url));
const profiles = [
  [0, .6, 0], [.2, .64, 0], [.42, .69, 0], [.58, .73, .13],
  [.65, .77, .3], [.71, .81, .45], [.77, .85, .62], [.85, .89, .78], [.94, .95, .94],
];
const clipPattern = /<clipPath id="damage"><path d="([^"]+)"\s*\/><\/clipPath>/;
const flags = /<g class="xc-cc-tower-flag" data-flag="(left|right)">.*?<\/g>/g;
function profileIndex(x) {
  if (x < 140) return 0;
  if (x > 340) return 2;
  return 1;
}
for (const team of ["blue", "red"]) {
  const intact = readFileSync(path.join(assets, `castle-${team}-intact.svg`), "utf8");
  const ruin = readFileSync(path.join(assets, `castle-${team}-ruin.svg`), "utf8");
  const outline = ruin.match(clipPattern)?.[1].split("V360")[0];
  if (!outline) throw new Error(`Missing ${team} ruin outline`);
  const numbers = outline.match(/\d+/g).map(Number);
  const points = [];
  for (let i = 0; i < numbers.length; i += 2) points.push([numbers[i], numbers[i + 1]]);
  for (const [index, profile] of profiles.entries()) {
    const damage = (index + 1) * 10;
    const vertices = points.map(([x, y]) => `${x} ${Math.floor(y * profile[profileIndex(x)])}`);
    const silhouette = `M${vertices.join("L")}V360H0Z`;
    const art = intact.replace(clipPattern, `<clipPath id="damage"><path d="${silhouette}"/></clipPath>`)
      .replace(`${team} castle intact`, `${team} castle ${damage}% damaged`)
      .replace(flags, (flag, side) => {
        const lastFlagStage = side === "left" ? 10 : 30;
        return damage <= lastFlagStage ? flag : "";
      });
    writeFileSync(path.join(assets, `castle-${team}-damage-${damage}.svg`), art, "utf8");
  }
}
