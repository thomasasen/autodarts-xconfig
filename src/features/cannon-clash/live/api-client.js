// Read-only Autodarts Cloud API client for Cannon Clash live state.
//
// Uses a Bearer token captured from the app's own requests (see
// auth-bridge.js). Never throws: every failure resolves to null so the
// caller can fall back to the offline demo. Read-only by design — no
// write endpoints exist here; corrections and token refresh stay out of
// Phase A until a real match has been captured and verified.

export const AUTODARTS_API_BASE = "https://api.autodarts.com";
export const DEFAULT_REQUEST_TIMEOUT_MS = 8000;

export function createCannonClashApiClient({ fetchImpl, gmRequest, getToken, timeoutMs = DEFAULT_REQUEST_TIMEOUT_MS } = {}) {
  const doFetch = fetchImpl || (typeof globalThis.fetch === "function" ? globalThis.fetch.bind(globalThis) : null);
  const requestTimeoutMs = Number.isFinite(timeoutMs) && timeoutMs > 0 ? timeoutMs : DEFAULT_REQUEST_TIMEOUT_MS;

  const requestViaGm = (method, url, headers, body) => new Promise((resolve) => {
    try {
      gmRequest({
        method,
        url,
        redirect: "error",
        anonymous: true,
        headers,
        data: body === undefined ? "" : JSON.stringify(body),
        responseType: "json",
        timeout: requestTimeoutMs,
        onabort() { resolve(null); },
        onload(response) {
          try {
            const status = response?.status ?? 0;
            if (status < 200 || status >= 300 || (response.finalUrl && response.finalUrl !== url)) {
              resolve(null);
              return;
            }
            const data = typeof response?.response === "string" ? JSON.parse(response.response) : response?.response;
            resolve(data ?? null);
          } catch {
            resolve(null);
          }
        },
        onerror() { resolve(null); },
        ontimeout() { resolve(null); },
      });
    } catch {
      resolve(null);
    }
  });

  const requestJson = async (method, path, token, body) => {
    const headers = { Accept: "application/json" };
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
    if (body !== undefined) {
      headers["Content-Type"] = "application/json";
    }
    const url = `${AUTODARTS_API_BASE}${path}`;
    if (doFetch) {
      const abortController = typeof AbortController !== "undefined" ? new AbortController() : null;
      const timeoutHandle = abortController
        ? setTimeout(() => abortController.abort(), requestTimeoutMs)
        : null;
      try {
        const response = await doFetch(url, {
          method,
          redirect: "error",
          credentials: "omit",
          headers,
          body: body === undefined ? undefined : JSON.stringify(body),
          signal: abortController?.signal,
        });
        if (response && response.ok) {
          return await response.json();
        }
      } catch {
        // Fall through to the GM transport below.
      } finally {
        if (timeoutHandle !== null) {
          clearTimeout(timeoutHandle);
        }
      }
    }
    if (typeof gmRequest === "function") {
      return requestViaGm(method, url, headers, body);
    }
    return null;
  };

  return {
    async fetchLobby(lobbyId) {
      const token = getToken?.() || "";
      if (!token || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(lobbyId)) return null;
      return requestJson("GET", `/gs/v0/lobbies/${lobbyId}`, token);
    },
    async fetchMatchState(matchId) {
      if (!matchId) {
        return null;
      }
      const token = getToken?.() || "";
      if (!token) {
        return null;
      }
      return requestJson("GET", `/gs/v0/matches/${encodeURIComponent(matchId)}/state`, token);
    },
  };
}
