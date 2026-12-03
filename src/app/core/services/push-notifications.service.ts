import { Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { HttpClientService } from './http-client.service';
import { AuthSessionService } from './auth-session.service';
import { AuthStateService } from './auth-state.service';
import {
    PushDeviceRequest,
    PushPublicKeyResponse,
    PushState,
    PushTestResponse,
    SavePushSubscriptionRequest,
} from '../models/push-notification/push-notification.models';

const CONTROLLER = 'PushNotifications';
const WORKER_URL = '/push-sw.js';
// public/push-sw.js ile birlikte değişir
const OPEN_MESSAGE = 'push-open';

// Bildirimleri bu cihazda açan kullanıcı. Çıkışta localStorage temizlendiği için ayrı yerde durur: aynı kişi yeniden
// girince bildirimler kendiliğinden açılır, başkası girerse açılmaz.
const OWNER_CACHE = 'da-push';
const OWNER_KEY = '/push-owner';

/**
 * Telefon / tarayıcı bildirimleri (Web Push): uygulama kapalıyken de gelir. Kime ne gideceğine API karar verir (zille
 * aynı). Bildirimi `public/push-sw.js` gösterir.
 */
@Injectable({ providedIn: 'root' })
export class PushNotificationsService {
    private listening = false;

    constructor(
        private http: HttpClientService,
        private authSession: AuthSessionService,
        private authState: AuthStateService,
        private router: Router,
    ) {}

    /** Bildirime dokununca uygulama açıksa sayfa yeniden yüklenmeden ilgili talebe geçilir. */
    listenForOpen(): void {
        if (this.listening || !('serviceWorker' in navigator)) return;
        this.listening = true;
        navigator.serviceWorker.addEventListener('message', (event: MessageEvent<{ type?: string; url?: string }>) => {
            const { type, url } = event.data ?? {};
            if (type === OPEN_MESSAGE && url?.startsWith('/')) this.router.navigateByUrl(url);
        });
    }

    async getState(): Promise<PushState> {
        if (!isSupported()) return isIos() && !isInstalled() ? 'install-required' : 'unsupported';
        if (Notification.permission === 'denied') return 'denied';
        return (await this.findOwnSubscription()) ? 'on' : 'off';
    }

    /** Bu cihazda bildirimleri açar; tarayıcı izin sorar. İzin verilmezse yeni durumu döner, hata atmaz. */
    async enable(): Promise<PushState> {
        // İzin sorusu doğrudan düğmeye basışta gelmelidir (Safari); öncesinde beklenmez
        if ((await Notification.requestPermission()) !== 'granted') return this.getState();

        await navigator.serviceWorker.register(WORKER_URL);
        const registration = await navigator.serviceWorker.ready;
        const response = await this.http.get<PushPublicKeyResponse>({ controller: CONTROLLER, action: 'public-key' });
        const publicKey = response?.data?.publicKey;
        if (!publicKey) throw new Error('Bildirim anahtarı alınamadı');

        await (await registration.pushManager.getSubscription())?.unsubscribe();
        const subscription = await registration.pushManager.subscribe({
            userVisibleOnly: true,
            applicationServerKey: decodeKey(publicKey),
        });
        await this.save(subscription);
        await writeOwner(this.userId);
        return 'on';
    }

    async disable(): Promise<void> {
        const subscription = await currentSubscription();
        if (subscription) {
            const body: PushDeviceRequest = { endpoint: subscription.endpoint };
            await this.http.post<unknown>({ controller: CONTROLLER, action: 'unsubscribe' }, body);
            await subscription.unsubscribe();
        }
        await writeOwner('');
    }

    /** Bu cihaza deneme bildirimi gönderir; bildirim servisine iletilemezse false. */
    async sendTest(): Promise<boolean> {
        const subscription = await currentSubscription();
        if (!subscription) return false;
        const body: PushDeviceRequest = { endpoint: subscription.endpoint };
        const response = await this.http.post<PushTestResponse>({ controller: CONTROLLER, action: 'test' }, body);
        return response?.data?.isSent === true;
    }

    /** Cihazı geçerli oturuma yeniden bağlar (giriş ve şifre değişikliği yeni oturum açar). Hata gösterilmez. */
    async sync(): Promise<void> {
        try {
            if (!isSupported() || Notification.permission !== 'granted') return;
            const subscription = await this.findOwnSubscription();
            if (subscription) await this.save(subscription);
        } catch {
            // Uygulama bir sonraki açılışta yeniden dener
        }
    }

    private get userId(): string {
        return this.authState.profile?.userId ?? '';
    }

    private async findOwnSubscription(): Promise<PushSubscription | null> {
        const userId = this.userId;
        if (!userId || (await readOwner()) !== userId) return null;
        return currentSubscription();
    }

    private async save(subscription: PushSubscription): Promise<void> {
        const keys = subscription.toJSON().keys ?? {};
        // Yenileme token'ı her yenilemede değişir: önce erişim token'ı geçerli kılınır, sonra okunur
        await this.authSession.getValidAccessToken();
        const body: SavePushSubscriptionRequest = {
            endpoint: subscription.endpoint,
            p256dh: keys['p256dh'] ?? '',
            auth: keys['auth'] ?? '',
            refreshToken: this.authSession.refreshToken ?? '',
        };
        await this.http.post<unknown>({ controller: CONTROLLER, action: 'subscribe' }, body);
    }
}

function isSupported(): boolean {
    return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window && 'caches' in window;
}

// iPadOS kendini Mac olarak tanıtır; dokunmatik ekranından ayırt edilir
function isIos(): boolean {
    return /iphone|ipad|ipod/i.test(navigator.userAgent) || (/macintosh/i.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
}

function isInstalled(): boolean {
    return window.matchMedia('(display-mode: standalone)').matches;
}

async function currentSubscription(): Promise<PushSubscription | null> {
    const registration = await navigator.serviceWorker.getRegistration(WORKER_URL);
    return (await registration?.pushManager.getSubscription()) ?? null;
}

async function readOwner(): Promise<string> {
    const response = await (await caches.open(OWNER_CACHE)).match(OWNER_KEY);
    return response ? response.text() : '';
}

async function writeOwner(userId: string): Promise<void> {
    const cache = await caches.open(OWNER_CACHE);
    if (userId) await cache.put(OWNER_KEY, new Response(userId));
    else await cache.delete(OWNER_KEY);
}

// base64url → bayt dizisi (tarayıcının beklediği biçim)
function decodeKey(value: string): Uint8Array<ArrayBuffer> {
    const binary = atob(value.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(value.length / 4) * 4, '='));
    return Uint8Array.from(binary, char => char.charCodeAt(0));
}
