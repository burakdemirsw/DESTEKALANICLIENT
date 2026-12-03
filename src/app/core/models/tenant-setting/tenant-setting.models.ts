// Firma Ayarları (`TenantSettings`, yalnız firma yöneticisi): giriş yapanın firmasının kendi ayarları.

// Talep formu: "Sizinle nasıl iletişim kuralım?" sorusunda sunulan yöntemler; ikisi de kapalıysa soru sorulmaz
export interface TenantRequestFormSettings {
    contactPhoneEnabled: boolean;
    contactRemoteEnabled: boolean;
}

// İki alan birlikte yazılır
export type UpdateTenantRequestFormSettingsRequest = TenantRequestFormSettings;

// Dil ve saat dilimi (A8): firmanın varsayılan dili (dil seçmemiş kullanıcılar, e-postalar) ve saat dilimi (IANA adı;
// mesai, günlük talep sınırı, raporların günleri, zamanlı görev saati)
export interface TenantLocaleSettings {
    defaultLanguage: string;
    timeZoneId: string;
}

// İki alan birlikte yazılır
export type UpdateTenantLocaleSettingsRequest = TenantLocaleSettings;

// Mesai dışı bildirimler: mesai saatleri dışında destek ekibine talep e-postası / telefon bildirimi gitsin mi (kapalıyken
// yalnız zil)
export interface TenantNotificationSettings {
    staffMailOutsideHoursEnabled: boolean;
    staffPushOutsideHoursEnabled: boolean;
}

export type UpdateTenantNotificationSettingsRequest = TenantNotificationSettings;

// Kurulum sihirbazının durumu; bitmemişse Anasayfa sihirbazı önerir
export interface TenantOnboardingResponse {
    firmName: string;
    completed: boolean;
}
