/**
 * Web app set-up:
 *  - registers the service worker (production builds only) so the app opens offline
 *  - asks the browser to keep this site's storage, so check-ins aren't cleared when the
 *    device runs low on space (browsers may otherwise evict site data)
 */
export function setUpWebApp() {
  if (typeof window === 'undefined') return;
  if (!__DEV__ && 'serviceWorker' in navigator) {
    const register = () => navigator.serviceWorker.register('/sw.js').catch(() => undefined);
    if (document.readyState === 'complete') void register();
    else window.addEventListener('load', () => void register(), { once: true });
  }
  void navigator.storage?.persist?.().catch(() => false);
}
