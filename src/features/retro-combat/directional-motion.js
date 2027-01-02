// Preserve a sprite's authored orientation. Legacy sprites face right;
// the independently authored right-hand uppercut has both native directions.
export function spriteFacingScale(player, asset) {
  const desired = player === 1 ? -1 : 1;
  const authored = asset?.facing === -1 ? -1 : 1;
  return desired === authored ? 1 : -1;
}

// All keyframes share one uniform scale, calibrated only on the contact
// frame (index 2). A low-loaded fist stays low; the final fist rises above
// contact. Never stretch a single limb or independently resize poses.
export function fitDirectionalFrames(frames, targetUp) {
  const contact = frames[2];
  const contactUp = (1 - contact.anchor[1]) * contact.h;
  const factor = Number.isFinite(targetUp) && targetUp > 0 && contactUp > 0
    ? targetUp / contactUp : 1;
  return frames.map(({ url, w, h, facing, anchor }) => ({
    asset: { url, w: w * factor, h: h * factor, facing },
    anchor
  }));
}
