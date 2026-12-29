/* Muestra los avisos del portal y abre la sección correspondiente al tocarlos. */
self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('activate', (event) => {
  // Borra el caché de la versión anterior, que podía dejar el portal desactualizado.
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = new URL(event.notification.data?.url || '/', self.location.origin).href;
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windows) => {
      const open = windows.find((w) => w.url.startsWith(self.location.origin));
      return open ? open.navigate(url).then((w) => w?.focus()) : self.clients.openWindow(url);
    })
  );
});
