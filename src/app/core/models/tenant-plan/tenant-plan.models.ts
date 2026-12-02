// Firmanın planı ve kullanımı (A9). Sınır: null = uygulanmaz (plan / sınır belirlenmemiş), 0 = sınırsız.
// Firma Ayarları `TenantSettings/plan` (yalnız firma yöneticisi), platform yönetimi `PlatformTenants`
// (yalnız Platform Yöneticisi) aynı alanları döner.
export interface TenantPlanUsage {
    planKey: string | null;
    planName: string | null;
    planNameEn: string | null;
    planEndDate: string | null;
    staffCount: number;
    staffLimit: number | null;
    companyCount: number;
    companyLimit: number | null;
    storageBytes: number;
    storageFileCount: number;
    storageLimitGb: number | null;
}

// Platform yönetimi > Firmalar satırı
export interface PlatformTenant {
    id: string;
    name: string;
    slug: string;
    isBlocked: boolean;
    isOwner: boolean;
    createdDate: string;
    defaultLanguage: string;
    onboardingCompleted: boolean;
    planId: string | null;
    usage: TenantPlanUsage;
    requestCount: number;
    lastRequestDate: string | null;
    managerEmail: string | null;
}

// Firmaya verilebilecek plan; Sınırsız (isForSale: false) yalnız ürün sahibinin firmasına verilir
export interface PlatformPlanOption {
    id: string;
    key: string;
    name: string;
    nameEn: string | null;
    isForSale: boolean;
}

export interface UpdateTenantPlanRequest {
    planId: string;
    planEndDate: string | null;
}

export interface UpdateTenantBlockRequest {
    isBlocked: boolean;
}
