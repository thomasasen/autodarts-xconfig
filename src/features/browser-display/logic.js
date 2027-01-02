export function resolveBrowserZoomFactor(zoomPercent) {
  const value = Number(zoomPercent);
  if (!Number.isFinite(value) || value <= 0 || value === 100) return null;
  return value / 100;
}

export function isMatchRoute(pathname) {
  return /^\/matches\/[^/]+/.test(String(pathname || ""));
}

export function extractMatchId(pathname) {
  const match = /^\/matches\/([^/]+)/.exec(String(pathname || ""));
  return match ? match[1] : null;
}
