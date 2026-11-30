// Şirket Talep Ayarları: şirketin talep açabileceği uygulamalar ve şirketin öncelik seviyesi.

export interface CompanyRequestSettingResponse {
    companyId: string;
    companyName: string;
    isBlocked: boolean;
    priorityLevelId: string | null;
    priorityLevelName: string | null;
    priorityLevelOrder: number | null;
    applicationIds: string[];
}

// Tüm alanlar birlikte yazılır: gönderilmeyen uygulama eşleştirmesi silinir, priorityLevelId null ise öncelik kalkar.
export interface UpdateCompanyRequestSettingRequest {
    priorityLevelId: string | null;
    applicationIds: string[];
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
