// Firma Ayarları (`TenantSettings`, yalnız firma yöneticisi): giriş yapanın firmasının kendi ayarları.

// Talep formu: "Sizinle nasıl iletişim kuralım?" sorusunda sunulan yöntemler; ikisi de kapalıysa soru sorulmaz
export interface TenantRequestFormSettings {
    contactPhoneEnabled: boolean;
    contactRemoteEnabled: boolean;
}

// İki alan birlikte yazılır
export type UpdateTenantRequestFormSettingsRequest = TenantRequestFormSettings;

// Kurulum sihirbazının durumu; bitmemişse Anasayfa sihirbazı önerir
export interface TenantOnboardingResponse {
    firmName: string;
    completed: boolean;
}
