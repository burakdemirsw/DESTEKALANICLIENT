// Telefon / tarayıcı bildirimleri (`PushNotifications`); kullanıcı token'dan alınır.

export interface PushPublicKeyResponse {
    publicKey: string;
}

// Abonelik bu cihazın oturumuna bağlanır: çıkışta ya da şifre değişince o cihaza bildirim gitmez
export interface SavePushSubscriptionRequest {
    endpoint: string;
    p256dh: string;
    auth: string;
    refreshToken: string;
}

export interface PushDeviceRequest {
    endpoint: string;
}

export interface PushTestResponse {
    isSent: boolean;
}

// unsupported: tarayıcı desteklemiyor; install-required: iPhone / iPad'de önce ana ekrana eklenmeli; denied: izin reddedilmiş
export type PushState = 'unsupported' | 'install-required' | 'denied' | 'off' | 'on';
