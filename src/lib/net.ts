// Resilient JSON POST for the field: a timeout so a dead connection doesn't hang
// forever, automatic retry with backoff on transient failures (network drop,
// 5xx, timeout), offline detection, and friendly localized messages. Client
// errors (4xx) are surfaced immediately — retrying them is pointless.

class HttpError extends Error {
  constructor(
    message: string,
    readonly retryable: boolean,
  ) {
    super(message);
  }
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function postJson<T>(
  url: string,
  body: unknown,
  opts: { retries?: number; timeoutMs?: number; fr?: boolean } = {},
): Promise<T> {
  const { retries = 2, timeoutMs = 45000, fr = true } = opts;
  const offlineMsg = fr
    ? "Pas de connexion internet. Vérifie ton réseau et réessaie."
    : "No internet connection. Check your network and try again.";
  const slowMsg = fr
    ? "Le réseau est trop lent — réessaie dans un instant."
    : "The network is too slow — try again in a moment.";
  const netMsg = fr ? "Erreur réseau — réessaie." : "Network error — try again.";

  for (let attempt = 0; ; attempt++) {
    if (typeof navigator !== "undefined" && navigator.onLine === false) {
      throw new Error(offlineMsg);
    }
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
        signal: ctrl.signal,
      });
      clearTimeout(timer);
      const data = await res.json().catch(() => ({}));
      if (res.ok) return data as T;
      const msg =
        (data as { error?: string }).error ??
        (fr ? "Une erreur est survenue." : "Something went wrong.");
      throw new HttpError(msg, res.status >= 500);
    } catch (e) {
      clearTimeout(timer);
      const retryable = e instanceof HttpError ? e.retryable : true; // network/abort → retry
      if (!retryable || attempt >= retries) {
        if (e instanceof HttpError) throw new Error(e.message);
        const aborted = e instanceof DOMException && e.name === "AbortError";
        if (aborted) throw new Error(slowMsg);
        if (typeof navigator !== "undefined" && navigator.onLine === false) throw new Error(offlineMsg);
        throw new Error(netMsg);
      }
      // Backoff with jitter before the next attempt.
      await sleep(600 * 2 ** attempt + Math.random() * 300);
    }
  }
}
