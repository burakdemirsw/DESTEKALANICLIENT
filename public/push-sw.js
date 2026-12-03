// Telefon / tarayıcı bildirimleri (Web Push). Uygulama kapalıyken de çalışır. Sayfaları önbelleğe ALMAZ ("fetch" dinlenmez):
// yayından sonra kimse eski sürümde kalmaz. Bildirimin alanları (title, body, url, tag) API'deki
// PushNotificationService.BuildPayload ile, OPEN_MESSAGE client'taki push-notifications.service.ts ile birlikte değişir.
const OPEN_MESSAGE = 'push-open';
const TEST_TAG = 'push-test';

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', event => event.waitUntil(self.clients.claim()));

self.addEventListener('push', event => event.waitUntil(showNotification(readPayload(event))));

self.addEventListener('notificationclick', event => {
    event.notification.close();
    event.waitUntil(openUrl(event.notification.data?.url));
});

function readPayload(event) {
    try {
        return event.data?.json() ?? {};
    } catch {
        return {};
    }
}

async function showNotification({ title, body, url, tag }) {
    // Uygulama ekranda açıksa bildirim zaten sayfanın içinde çıkar. Tarayıcılar her bildirimin gösterilmesini şart koşar:
    // sessizce gösterilip hemen kapatılır.
    const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const isOnScreen = tag !== TEST_TAG && windows.some(client => client.visibilityState === 'visible');

    await self.registration.showNotification(title || 'Destek Alanı', {
        body: body || '',
        icon: '/app-icon-192.png',
        tag: tag || undefined,
        renotify: !!tag && !isOnScreen,
        silent: isOnScreen,
        data: { url },
    });

    if (isOnScreen) {
        const shown = await self.registration.getNotifications({ tag });
        shown.forEach(notification => notification.close());
    }
}

async function openUrl(path) {
    const url = new URL(path || '/dashboard', self.location.origin);
    const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const target = windows.find(client => client.visibilityState === 'visible') ?? windows[0];
    if (target) {
        try {
            // Açık sayfa yeniden yüklenmez, uygulama kendi içinde talebe geçer
            const focused = await target.focus();
            focused.postMessage({ type: OPEN_MESSAGE, url: url.pathname + url.search });
            return;
        } catch {
            // Pencere öne alınamadı: yenisi açılır
        }
    }
    await self.clients.openWindow(url.href);
}
