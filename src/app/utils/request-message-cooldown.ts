// Şirket kullanıcısının aynı talebe art arda mesaj gönderme sınırı: her mesaj bildirim (zil + e-posta) ürettiği için
// son mesajdan sonra yenisi bu süre dolunca gönderilebilir; destek yöneticisi muaftır. Sınırı API uygular, burada yalnız
// geri sayım gösterilir. API'deki karşılığı: Application/Helpers/RequestMessagePolicy.cs (iki değer birlikte güncellenir).
export const REQUEST_MESSAGE_COOLDOWN_SECONDS = 10;

// Süre dolmadan gönderilen mesaja API'nin döndüğü hata kodu (429)
export const REQUEST_MESSAGE_TOO_SOON_ERROR = 'USER_REQUEST_MESSAGE_001';

export function isMessageTooSoonError(err: unknown): boolean {
    const httpError = err as { error?: { errorCode?: string | null } } | null;
    return httpError?.error?.errorCode === REQUEST_MESSAGE_TOO_SOON_ERROR;
}

// Yanıt kutusundaki geri sayım. Bitiş anına göre hesaplanır: sekme arka plandayken zamanlayıcı yavaşlasa da doğru kalır.
// Sayfa kapanırken stop() çağrılır.
export class MessageCooldown {
    remainingSeconds = 0;
    private endsAt = 0;
    private timer: ReturnType<typeof setInterval> | null = null;

    get active(): boolean {
        return this.remainingSeconds > 0;
    }

    start(seconds = REQUEST_MESSAGE_COOLDOWN_SECONDS): void {
        this.stop();
        this.endsAt = Date.now() + seconds * 1000;
        this.tick();
        if (this.active) this.timer = setInterval(() => this.tick(), 1000);
    }

    stop(): void {
        if (this.timer) clearInterval(this.timer);
        this.timer = null;
        this.remainingSeconds = 0;
    }

    private tick(): void {
        this.remainingSeconds = Math.max(0, Math.ceil((this.endsAt - Date.now()) / 1000));
        if (!this.active) this.stop();
    }
}
