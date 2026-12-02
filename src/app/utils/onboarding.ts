import { WorkingHourDay } from '@core/models/working-hour/working-hour.models';

// Kurulum sihirbazı (/admin/onboarding): yeni firmanın ilk ayarları. Adımlar, öneriler ve hazır mesai seçenekleri.

export type OnboardingStepKey = 'welcome' | 'statuses' | 'definitions' | 'contact' | 'done';

export interface OnboardingStep {
    key: OnboardingStepKey;
    title: string;
}

export const ONBOARDING_STEPS: readonly OnboardingStep[] = [
    { key: 'welcome', title: 'Hoş geldiniz' },
    { key: 'statuses', title: 'Talep durumları' },
    { key: 'definitions', title: 'Uygulamalar ve kategoriler' },
    { key: 'contact', title: 'İletişim ve mesai' },
    { key: 'done', title: 'Hazır' },
];

// Kategori önerileri (seçilenler eklenir; firmada aynı adla varsa eklenmez)
export const SUGGESTED_CATEGORIES: readonly string[] = ['Hata', 'Soru', 'İstek / Geliştirme', 'Eğitim', 'Kurulum'];

// Yeni durumun / kategorinin varsayılan rengi (gri; Talep Durumları ekranından değiştirilir)
export const ONBOARDING_DEFAULT_COLOR = '#64748b';

export const ONBOARDING_NAME_MAX_LENGTH = 100;

// Hazır mesai seçenekleri; "Şimdilik tanımlama" mesaiyi kaydetmez (mesai dışı bildirimi yapılmaz)
export type WorkingHoursPresetKey = 'weekdays' | 'weekdays-saturday' | 'none';

export interface WorkingHoursPreset {
    key: WorkingHoursPresetKey;
    label: string;
    note: string;
}

export const WORKING_HOURS_PRESETS: readonly WorkingHoursPreset[] = [
    { key: 'weekdays', label: 'Hafta içi 09:00 – 18:00', note: 'Pazartesi – Cuma' },
    { key: 'weekdays-saturday', label: 'Hafta içi 09:00 – 18:00, Cumartesi 09:00 – 13:00', note: 'Pazar kapalı' },
    { key: 'none', label: 'Şimdilik tanımlama', note: 'Mesai Saatleri ekranından sonra girebilirsiniz' },
];

// .NET DayOfWeek: 0 = Pazar … 6 = Cumartesi
export function workingDaysForPreset(key: WorkingHoursPresetKey): WorkingHourDay[] | null {
    if (key === 'none') return null;
    return [0, 1, 2, 3, 4, 5, 6].map(dayOfWeek => {
        const weekday = dayOfWeek >= 1 && dayOfWeek <= 5;
        const saturday = dayOfWeek === 6 && key === 'weekdays-saturday';
        return {
            dayOfWeek,
            isOpen: weekday || saturday,
            startTime: '09:00',
            endTime: saturday ? '13:00' : '18:00',
        };
    });
}

// Ad listesinde var mı (büyük / küçük harf ve baştaki / sondaki boşluk önemsiz)
export function hasName(names: readonly (string | null | undefined)[], name: string): boolean {
    const key = name.trim().toLocaleLowerCase('tr-TR');
    return names.some(existing => (existing ?? '').trim().toLocaleLowerCase('tr-TR') === key);
}
