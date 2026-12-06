'use strict';

// Jadwaly Plus - Service Worker
// Displays notifications requested by the page and handles notification clicks.
// Background reminders still require a push/scheduling service; this file alone
// cannot run timed reminders after the page has been closed.

self.addEventListener('install', event => {
  self.skipWaiting();
});

self.addEventListener('activate', event => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('notificationclick', event => {
  event.notification.close();

  const targetUrl = new URL('./', self.registration.scope).href;

  event.waitUntil((async () => {
    const windowClients = await self.clients.matchAll({
      type: 'window',
      includeUncontrolled: true
    });

    for (const client of windowClients) {
      if (client.url.startsWith(self.registration.scope) && 'focus' in client) {
        await client.focus();
        return;
      }
    }

    if (self.clients.openWindow) {
      await self.clients.openWindow(targetUrl);
    }
  })());
});
