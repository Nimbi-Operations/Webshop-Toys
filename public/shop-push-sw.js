/* shop-push-sw.js · pushmeldingen van een webwinkel: voorraad- en prijsalarm, bestelling verzonden en
 * winkelwagen. Alleen geregistreerd na een klik van de klant (src/pages/shop/shopPush.jsx), met de
 * winkel als scope: BASE_PATH (src/config.js). Geen fetch-handler: deze worker onderschept geen paginaverkeer en cachet niets.
 * Een tik op de melding opent alleen een pagina binnen de eigen scope, nooit een ander adres.
 */

self.addEventListener('install', () => { self.skipWaiting(); });
self.addEventListener('activate', (event) => { event.waitUntil(self.clients.claim()); });

function inScope(path) {
  var scope = self.registration.scope;
  try {
    var u = new URL(String(path || ''), scope);
    if (u.origin !== self.location.origin || u.href.indexOf(scope) !== 0) return scope;
    return u.href;
  } catch (_) {
    return scope;
  }
}

self.addEventListener('push', function (event) {
  var data = {};
  try { data = event.data ? event.data.json() : {}; } catch (_) { data = {}; }
  if (!data || data.kind !== 'shop_notify') return;
  var options = {
    body: String(data.body || '').slice(0, 200),
    tag: String(data.tag || 'winkel'),
    data: { url: inScope(data.path) },
  };
  if (typeof data.icon === 'string' && data.icon.indexOf('https://') === 0) options.icon = data.icon;
  event.waitUntil(self.registration.showNotification(String(data.title || '').slice(0, 80) || 'Melding', options));
});

self.addEventListener('notificationclick', function (event) {
  event.notification.close();
  var url = inScope(event.notification.data && event.notification.data.url);
  event.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (wins) {
    for (var i = 0; i < wins.length; i += 1) {
      if (wins[i].url === url && 'focus' in wins[i]) return wins[i].focus();
    }
    return self.clients.openWindow ? self.clients.openWindow(url) : null;
  }));
});
