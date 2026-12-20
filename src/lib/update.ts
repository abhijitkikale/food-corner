// Web app updates: the browser fetches a new version in the background, then we offer "Update" instead of switching silently.
type Listener = () => void;
let waiting: ServiceWorker | null = null;
let reg: ServiceWorkerRegistration | null = null;
let applying = false;
const listeners = new Set<Listener>();
const emit = () => listeners.forEach((l) => l());

export const subscribe = (l: Listener) => { listeners.add(l); return () => { listeners.delete(l); }; };
export const updateReady = () => waiting !== null;

const hasSW = () => typeof navigator !== 'undefined' && 'serviceWorker' in navigator;

function watch(r: ServiceWorkerRegistration) {
  const found = (w: ServiceWorker | null) => { if (w && navigator.serviceWorker.controller) { waiting = w; emit(); } };
  found(r.waiting);
  r.addEventListener('updatefound', () => {
    const w = r.installing;
    w?.addEventListener('statechange', () => { if (w.state === 'installed') found(w); });
  });
}

/** Call once at start (web only). Registers the worker, looks for updates now and whenever the app is brought back. */
export function startUpdates(): void {
  if (!hasSW()) return;
  const had = !!navigator.serviceWorker.controller;
  let reloaded = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if ((had || applying) && !reloaded) { reloaded = true; window.location.reload(); }
  });
  navigator.serviceWorker.register('/food-corner/sw.js', { scope: '/food-corner/' }).then((r) => {
    reg = r;
    watch(r);
    r.update().catch(() => {});
  }).catch(() => {});
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') reg?.update().catch(() => {}); });
  setInterval(() => reg?.update().catch(() => {}), 30 * 60 * 1000);
}

/** The "Check for updates" button. */
export async function checkForUpdate(): Promise<'ready' | 'latest' | 'unsupported'> {
  if (!hasSW() || !reg) return 'unsupported';
  try { await reg.update(); } catch { /* offline: fall through to what we already know */ }
  await new Promise((res) => setTimeout(res, 1500)); // give a new version a moment to finish downloading
  return waiting ? 'ready' : 'latest';
}

/** The "Update" button: the new version takes over and the page reloads. */
export function applyUpdate(): void {
  applying = true;
  if (waiting) waiting.postMessage('SKIP_WAITING');
  else window.location.reload();
}
