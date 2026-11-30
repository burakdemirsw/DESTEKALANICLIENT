// Destek yöneticilerinin ortak hazır yanıtları
export interface CannedReplyResponse {
    id: string;
    title: string;
    text: string;
    order: number;
    isBlocked: boolean;
    createdByUserId: string;
    createdByUserName: string;
    createdDate: string;
    updatedDate: string;
    // Yanıt gönderilince talebin çekileceği durum (örn. Cevaplandı); boşsa durum sorulmaz. Ad yalnız gösterim için.
    requestStatusId?: string | null;
    requestStatusName?: string | null;
}

export interface CreateCannedReplyRequest {
    title: string;
    text: string;
    order?: number;
    requestStatusId?: string | null;
}

// Tüm alanlar birlikte yazılır: requestStatusId gönderilmezse durum eşleştirmesi kaldırılır.
export interface UpdateCannedReplyRequest {
    title: string;
    text: string;
    order: number;
    isBlocked: boolean;
    requestStatusId: string | null;
}
