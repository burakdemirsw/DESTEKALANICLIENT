// Talep sahibine giden yanıt hatırlatmaları ve otomatik tamamlanma bildirimleri: GET UserRequests/{id}/reminders
// (yalnız destek yöneticisi). Süreler durum bazındadır (Talep Durumları); kural API'de UserRequestReminderService.

// Reminder: "yanıtınızı bekliyoruz" hatırlatması; AutoClosed: yanıt gelmediği için talep tamamlandı
export type UserRequestReminderKind = 'Reminder' | 'AutoClosed';

// sent: gönderildi, pending: kuyrukta / yeniden deneniyor, failed: gönderilemedi, noMail: talep sahibinin e-posta
// adresi yok (yalnız bildirim gitti), unknown: gönderim kaydı silinmiş (30 günden eski)
export type UserRequestReminderDeliveryStatus = 'sent' | 'pending' | 'failed' | 'noMail' | 'unknown';

export interface UserRequestReminderResponse {
    id: string;
    kind: UserRequestReminderKind | string;
    createdDate: string;
    statusName?: string | null;
    recipientName?: string | null;
    recipientEmail?: string | null;
    // Hatırlatmada yazılan otomatik tamamlanma tarihi; otomatik tamamlama kapalıysa boş
    autoCloseDate?: string | null;
    deliveryStatus: UserRequestReminderDeliveryStatus | string;
    sentDate?: string | null;
    // Mail gönderilemediyse ya da yeniden deneniyorsa son hata
    deliveryError?: string | null;
}

export interface UserRequestRemindersResponse {
    // Yeniden eskiye
    items: UserRequestReminderResponse[];
    // Yanıt gelmezse hatırlatmanın gideceği tarih (bu bekleme döneminde henüz gitmediyse)
    nextReminderDate?: string | null;
    // Hatırlatma gittiyse, yanıt gelmezse talebin otomatik tamamlanacağı tarih
    plannedAutoCloseDate?: string | null;
    // Talebin şu anki durumunun süreleri (gün); boşsa kapalı
    reminderAfterDays?: number | null;
    autoCloseAfterDays?: number | null;
}

// Şirket kullanıcısının geciken talebini destek ekibine hatırlatması: UserRequests/{id}/customer-reminder
export interface CustomerReminderResponse {
    // Talep açık ve gecikmiş: hatırlatma alanı gösterilir
    isAvailable: boolean;
    remainingToday: number;
    dailyLimit: number;
}
