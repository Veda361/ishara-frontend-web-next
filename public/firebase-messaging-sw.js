/* ISHAARA Firebase Cloud Messaging Service Worker
 * Initialized purely with public Firebase Web SDK configuration parameters passed via URL query string.
 * Private Firebase Admin credentials are strictly prohibited here.
 */

const swUrl = new URL(self.location.href);
const projectId = swUrl.searchParams.get('projectId') || '';
const messagingSenderId = swUrl.searchParams.get('messagingSenderId') || '';

function resolveSafePath(data) {
  if (!data || typeof data !== 'object') return '/passenger/notifications';
  const explicit = typeof data.deepLink === 'string' ? data.deepLink : '';
  if (
    explicit.startsWith('/passenger/') &&
    !explicit.startsWith('//') &&
    !/[:\r\n]/.test(explicit)
  ) {
    return explicit;
  }
  if (typeof data.incidentId === 'string' && data.incidentId) {
    return '/passenger/sos';
  }
  if (typeof data.bookingId === 'string' && data.bookingId) {
    return '/passenger/requests/' + encodeURIComponent(data.bookingId);
  }
  return '/passenger/notifications';
}

self.addEventListener('push', (event) => {
  if (!event.data) return;
  let parsed = {};
  try {
    parsed = event.data.json();
  } catch {
    parsed = { notification: { title: 'ISHAARA Update', body: event.data.text() } };
  }

  const notification = parsed.notification || {};
  const data = parsed.data || {};
  const title = notification.title || data.title || 'ISHAARA Ride Update';
  const body = notification.body || data.body || '';
  const targetUrl = resolveSafePath(data);

  event.waitUntil(
    self.registration.showNotification(title, {
      body,
      data: {
        url: targetUrl,
        projectId,
        messagingSenderId,
      },
      tag: data.eventId || data.bookingId || 'ishaara-passenger-alert',
    }),
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl =
    (event.notification.data && event.notification.data.url) ||
    '/passenger/notifications';

  event.waitUntil(
    self.clients
      .matchAll({ type: 'window', includeUncontrolled: true })
      .then((clientList) => {
        for (const client of clientList) {
          if ('focus' in client) {
            if ('navigate' in client) {
              return client.navigate(targetUrl).then((c) => (c ? c.focus() : undefined));
            }
            return client.focus();
          }
        }
        if (self.clients.openWindow) {
          return self.clients.openWindow(targetUrl);
        }
        return undefined;
      }),
  );
});
