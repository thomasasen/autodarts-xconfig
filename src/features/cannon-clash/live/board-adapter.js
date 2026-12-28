import { resolveLocalStorage, readStorageValue, writeStorageValue } from "../../../config/storage-access.js";
import { boardEndpoint } from "../../../shared/party-games/board-adapter.js";

// Compatibility wrapper: keep the original Cannon Clash public API and
// the existing browser-local preference, without duplicating board logic.
export { boardEndpoint, normalizeBoardState, createBoardCursor, createBoardAdapter } from "../../../shared/party-games/board-adapter.js";

// Browser-local preference, not part of shared/exported game configuration.
export const BOARD_PREFERENCE_KEY = "autodarts-xconfig.cannon-clash.board-ip";

export function loadBoardPreference(windowRef) {
  const saved = readStorageValue(resolveLocalStorage({ windowRef }), BOARD_PREFERENCE_KEY).value;
  return boardEndpoint(saved) ? new URL(boardEndpoint(saved)).hostname : "";
}

export function saveBoardPreference(windowRef, value) {
  const endpoint = boardEndpoint(value);
  if (!endpoint) return false;
  return writeStorageValue(resolveLocalStorage({ windowRef }), BOARD_PREFERENCE_KEY, new URL(endpoint).hostname).ok;
}
