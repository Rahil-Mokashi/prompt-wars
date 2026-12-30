/**
 * Registers the service worker that stores the app shell and guidance for use without a signal.
 * A failure is ignored on purpose: the app works the same online without it.
 * @param production - only production builds contain sw.js
 */
export function registerServiceWorker(production: boolean): void {
  if (!production || !('serviceWorker' in navigator)) return;
  navigator.serviceWorker.register('/sw.js').catch(() => undefined);
}
