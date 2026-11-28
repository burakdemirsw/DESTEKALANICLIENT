// Talebin kontrol listesi (bir talepteki birden çok iş / sorun): GET / POST UserRequests/{id}/checklist,
// POST UserRequests/checklist/update|set-completed|delete/{itemId}. Kural API'de UserRequestChecklistService:
// talebi görebilen herkes madde ekler, tamamlandı işaretini yalnız destek yöneticisi koyar.

export interface UserRequestChecklistItemResponse {
    id: string;
    text: string;
    orderIndex: number;
    isCompleted: boolean;
    completedDate?: string | null;
    completedByName?: string | null;
    createdByName?: string | null;
    createdDate: string;
    // Giriş yapan maddeyi düzenleyip silebilir mi (yönetici her maddeyi; şirket kullanıcısı açık talepte kendi eklediği,
    // tamamlanmamış maddeyi)
    canEdit: boolean;
}

export interface CreateUserRequestChecklistItemRequest {
    text: string;
}

export interface UpdateUserRequestChecklistItemRequest {
    text: string;
}

export interface SetUserRequestChecklistItemCompletedRequest {
    isCompleted: boolean;
}
