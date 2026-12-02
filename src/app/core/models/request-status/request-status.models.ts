export interface RequestStatusResponse {
    id: string;
    name: string;
    description: string;
    order: number;
    colorCode?: string | null;
    isBlocked: boolean;
    createdDate: string;
    updatedDate: string;
    // Talep bu duruma geçince (ya da bu durumla kapatılınca) talep sahibine e-posta gider
    notifyRequester?: boolean;
    // Yanıt hatırlatması: açık talep bu durumda bu kadar gün beklerse talep sahibine hatırlatma gider; boşsa gitmez
    reminderAfterDays?: number | null;
    // Hatırlatmadan bu kadar gün sonra da yanıt gelmezse talep otomatik tamamlanır; boşsa tamamlanmaz
    autoCloseAfterDays?: number | null;
    // Talep akışının sistem durumuysa anahtarı (InProgress, AwaitingReply, Answered, Completed, Cancelled); firmanın
    // eklediği durumda boş. Sistem durumu silinemez, pasif yapılamaz (API 400: REQUEST_STATUS_012)
    systemKey?: string | null;
}

// Hatırlatma süreleri (gün): 0 ya da boş kapalı, 1-60 geçerli (API aynı aralığı denetler)
export const REQUEST_STATUS_REMINDER_MAX_DAYS = 60;

export interface CreateRequestStatusRequest {
    name: string;
    description: string;
    order: number;
    colorCode?: string | null;
    notifyRequester?: boolean;
    reminderAfterDays?: number | null;
    autoCloseAfterDays?: number | null;
}

export interface UpdateRequestStatusRequest {
    name: string;
    description: string;
    order: number;
    colorCode?: string | null;
    isBlocked: boolean;
    notifyRequester?: boolean;
    // 0: kapalı; gönderilmezse değişmez
    reminderAfterDays?: number | null;
    autoCloseAfterDays?: number | null;
}
