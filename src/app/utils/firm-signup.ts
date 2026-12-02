// Firma kaydı alan sınırları: API'deki FirmSignupPolicy ile birlikte değişir. Şifre kuralı utils/password-policy.ts'tedir.
import { t } from '@core/i18n/translate';

export const FIRM_NAME_MIN_LENGTH = 2;
export const FIRM_NAME_MAX_LENGTH = 120;
export const FIRM_PERSON_NAME_MAX_LENGTH = 60;
export const FIRM_PHONE_MAX_LENGTH = 30;

/**
 * Firma kaydıyla açılan firmanın planı (API'deki TenantPlanPolicy.SignupPlanKey ile birlikte değişir). Ücretli plana
 * geçişi platform yöneticisi Abone Firmalar'dan yapar (ödeme havale).
 */
export const FIRM_SIGNUP_PLAN_KEY = 'ucretsiz';

export interface FirmSignupForm {
    firmName: string;
    name: string;
    lastName: string;
    email: string;
    phoneNumber: string;
}

// Basit biçim denetimi; asıl kural API'dedir
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Formdaki ilk eksik / hatalı alanın açıklaması (şifre hariç); form geçerliyse boş. */
export function describeFirmSignupError(form: FirmSignupForm): string {
    const firmName = form.firmName.trim();
    if (firmName.length < FIRM_NAME_MIN_LENGTH || firmName.length > FIRM_NAME_MAX_LENGTH) {
        return t('Firma adı {min} ile {max} karakter arasında olmalıdır.', { min: FIRM_NAME_MIN_LENGTH, max: FIRM_NAME_MAX_LENGTH });
    }
    if (!form.name.trim() || form.name.trim().length > FIRM_PERSON_NAME_MAX_LENGTH) return t('Adınızı yazın.');
    if (!form.lastName.trim() || form.lastName.trim().length > FIRM_PERSON_NAME_MAX_LENGTH) return t('Soyadınızı yazın.');
    if (!EMAIL_PATTERN.test(form.email.trim())) return t('Geçerli bir e-posta adresi yazın.');
    if (form.phoneNumber.trim().length > FIRM_PHONE_MAX_LENGTH) return t('Telefon en çok {max} karakter olabilir.', { max: FIRM_PHONE_MAX_LENGTH });
    return '';
}
