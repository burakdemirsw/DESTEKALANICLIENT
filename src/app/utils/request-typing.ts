import { t } from '@core/i18n/translate';

// Talep detayında "yazıyor" bilgisi. Kayda geçmez: yazan kişi yazdıkça sunucuya "yazıyor" gönderilir, sunucu talebi o an
// açık tutan diğer kişilere iletir. Süreler burada tek yerdedir.

// Yazmaya devam edilirken "yazıyor" en çok bu sıklıkta yeniden gönderilir
const TYPING_RESEND_MS = 3000;
// Bu kadar süre tuşa basılmazsa "yazmıyor" gönderilir
const TYPING_IDLE_MS = 4000;
// Karşı taraftan bu kadar süre yeni "yazıyor" gelmezse gösterge kendiliğinden kalkar (bağlantısı kopan kişi takılı kalmasın)
const TYPING_EXPIRE_MS = 7000;

// Yazan taraf: yazı alanındaki değişikliği "yazıyor / yazmıyor" olaylarına çevirir.
export class TypingEmitter {
    private typing = false;
    private lastSentAt = 0;
    private idleTimer: ReturnType<typeof setTimeout> | null = null;

    constructor(private readonly send: (isTyping: boolean) => void) {}

    // Yazı alanı her değiştiğinde çağrılır; alan boşaldıysa "yazmıyor" gönderilir
    onInput(hasText: boolean): void {
        if (!hasText) {
            this.stop();
            return;
        }

        const now = Date.now();
        if (!this.typing || now - this.lastSentAt >= TYPING_RESEND_MS) {
            this.typing = true;
            this.lastSentAt = now;
            this.send(true);
        }

        this.clearIdleTimer();
        this.idleTimer = setTimeout(() => this.stop(), TYPING_IDLE_MS);
    }

    // Mesaj gönderildi, iç nota geçildi ya da sayfadan çıkıldı
    stop(): void {
        this.clearIdleTimer();
        if (!this.typing) return;
        this.typing = false;
        this.send(false);
    }

    private clearIdleTimer(): void {
        if (this.idleTimer) clearTimeout(this.idleTimer);
        this.idleTimer = null;
    }
}

// Okuyan taraf: o an yazan kişiler ve ekranda gösterilecek metin.
export class TypingIndicator {
    private readonly names = new Map<string, string>();
    private readonly timers = new Map<string, ReturnType<typeof setTimeout>>();

    // "Ahmet Yılmaz yazıyor" / "Ahmet ve Ayşe yazıyor"; kimse yazmıyorsa boş
    label = '';

    update(userId: string, userName: string, isTyping: boolean): void {
        const key = userId.toLowerCase();
        if (!key) return;
        if (!isTyping) {
            this.clear(key);
            return;
        }

        this.names.set(key, userName.trim() || t('Karşı taraf'));
        this.clearTimer(key);
        this.timers.set(key, setTimeout(() => this.clear(key), TYPING_EXPIRE_MS));
        this.refreshLabel();
    }

    // Kişinin mesajı geldi ya da yazmayı bıraktı
    clear(userId: string): void {
        const key = userId.toLowerCase();
        this.clearTimer(key);
        if (this.names.delete(key)) this.refreshLabel();
    }

    // Sayfadan çıkılınca ya da bağlantı kopunca
    reset(): void {
        this.timers.forEach(timer => clearTimeout(timer));
        this.timers.clear();
        this.names.clear();
        this.label = '';
    }

    private clearTimer(key: string): void {
        const timer = this.timers.get(key);
        if (timer) clearTimeout(timer);
        this.timers.delete(key);
    }

    private refreshLabel(): void {
        const names = [...this.names.values()];
        if (names.length === 0) this.label = '';
        else if (names.length === 1) this.label = t('{name} yazıyor', { name: names[0] });
        else if (names.length === 2) this.label = t('{first} ve {second} yazıyor', { first: names[0], second: names[1] });
        else this.label = t('Birkaç kişi yazıyor');
    }
}
