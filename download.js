'use strict';

// Keep the blank file for this page even if a newer worker takes over mid-session.
// The browser releases the object URL when this document is unloaded.
const offlineLink = document.getElementById('offline');
if (offlineLink?.href && 'caches' in window && navigator.serviceWorker && URL.createObjectURL) {
  let bound = false, binding = null;
  const bindOffline = () => {
    if (bound) return Promise.resolve();
    if (binding) return binding;
    binding = navigator.serviceWorker.ready.then(async ({scope}) => {
      // Reuse the installed file without another request, including on first launch.
      const name = installedMode ? 'manual' : 'browser';
      const response = await caches.match(offlineLink.href, {
        cacheName:'webapp:' + scope + ':' + name, ignoreSearch:true
      });
      if (!response?.ok) return;
      const file = await response.blob();
      if ((await file.text()).includes("const RELEASE = '" + RELEASE + "';")) {
        offlineLink.href = URL.createObjectURL(file);
        bound = true;
      }
    }).catch(() => { /* The direct download link still works on a later retry. */ })
      .finally(() => { binding = null; });
    return binding;
  };
  bindOffline();
  window.addEventListener('webapp-cache-ready', bindOffline);
  document.getElementById('help')?.addEventListener('click', bindOffline);
  offlineLink.addEventListener('pointerenter', bindOffline);
  offlineLink.addEventListener('focus', bindOffline);
}

// Both the shortcut and the touch target save the same clean, static document.
document.addEventListener('keydown', event => {
  if (event.defaultPrevented || event.altKey || event.shiftKey ||
      event.ctrlKey === event.metaKey || event.key.toLowerCase() !== 's') return;
  const link = document.getElementById('offline');
  if (!link || !event.cancelable) return;
  event.preventDefault();
  if (!event.repeat) link.click();
});
