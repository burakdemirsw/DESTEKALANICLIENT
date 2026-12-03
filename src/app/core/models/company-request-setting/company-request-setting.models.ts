// Şirket Talep Ayarları: şirketin talep açabileceği uygulamalar, öncelik seviyesi ve günlük talep sınırı.

export interface CompanyRequestSettingResponse {
    companyId: string;
    companyName: string;
    isBlocked: boolean;
    priorityLevelId: string | null;
    priorityLevelName: string | null;
    priorityLevelOrder: number | null;
    // null = sınırsız
    dailyRequestLimit: number | null;
    applicationIds: string[];
}

// Tüm alanlar birlikte yazılır: gönderilmeyen uygulama eşleştirmesi silinir, priorityLevelId null ise öncelik,
// dailyRequestLimit null ise sınır kalkar.
export interface UpdateCompanyRequestSettingRequest {
    priorityLevelId: string | null;
    applicationIds: string[];
    dailyRequestLimit: number | null;
}

// Giriş yapanın şirketinin bugünkü talep hakkı; limit null ise sınır yoktur (yönetici ya da sınırsız şirket)
export interface DailyRequestQuotaResponse {
    limit: number | null;
    usedToday: number;
    remaining: number | null;
    // Hak dolduysa talep girilebilecek ilk gün ve saat (ileri tarihli talebin önerisi)
    nextAvailableDate?: string | null;
}

// Öncelik seviyesi: sırası (order) küçük olan daha önceliklidir.
export interface CompanyPriorityLevelResponse {
    id: string;
    name: string;
    order: number;
    isBlocked: boolean;
    companyCount: number;
    createdDate: string;
    updatedDate: string;
}

export interface CreateCompanyPriorityLevelRequest {
    name: string;
    order: number;
}

export interface UpdateCompanyPriorityLevelRequest {
    name: string;
    order: number;
    isBlocked: boolean;
}

export const COMPANY_PRIORITY_LEVEL_NAME_MAX_LENGTH = 100;
