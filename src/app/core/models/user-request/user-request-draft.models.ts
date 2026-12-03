// Talep taslağı (Taslaklar): yeni talep formunun gönderilmemiş hâli. Herkes yalnız kendi taslaklarını görür.
export interface UserRequestDraftResponse {
    id: string;
    applicationId?: string | null;
    applicationAreaId?: string | null;
    categoryId?: string | null;
    subject: string;
    description: string;
    pageUrl: string;
    checklistItems: string[];
    createdDate: string;
    updatedDate: string;
}

// id boşsa yeni taslak açılır, doluysa o taslak güncellenir
export interface SaveUserRequestDraftRequest {
    id: string | null;
    applicationId: string | null;
    applicationAreaId: string | null;
    categoryId: string | null;
    subject: string;
    description: string;
    pageUrl: string;
    checklistItems: string[];
}
