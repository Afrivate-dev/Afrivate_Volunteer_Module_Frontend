/**
 * Wake the Render API as soon as the site opens.
 *
 * The free API sleeps after idle time. The first request then waits while
 * Render starts the server. A health ping on page load lets that start happen
 * while the person is still reading or filling a form.
 */
import { getApiBaseUrl } from "./api";

const KEEP_ALIVE_MS = 10 * 60 * 1000;

let started = false;
let timer = null;
let inFlight = null;

function onVisible() {
  if (document.visibilityState === "visible") wakeApi();
}

function healthUrl() {
  return `${getApiBaseUrl()}/api/health/`;
}

export function wakeApi() {
  if (typeof fetch !== "function") return Promise.resolve();
  if (inFlight) return inFlight;

  inFlight = fetch(healthUrl(), {
    method: "GET",
    cache: "no-store",
  })
    .catch(() => {})
    .finally(() => {
      inFlight = null;
    });

  return inFlight;
}

export function startApiKeepAlive() {
  if (started || typeof window === "undefined") return;
  started = true;

  wakeApi();

  timer = window.setInterval(() => {
    if (document.visibilityState === "visible") wakeApi();
  }, KEEP_ALIVE_MS);

  document.addEventListener("visibilitychange", onVisible);
}

export function stopApiKeepAlive() {
  if (timer) {
    window.clearInterval(timer);
    timer = null;
  }
  if (typeof document !== "undefined") {
    document.removeEventListener("visibilitychange", onVisible);
  }
  started = false;
}
