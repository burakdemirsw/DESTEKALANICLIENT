// Firma kaydı alan sınırları: API'deki FirmSignupPolicy ile birlikte değişir. Şifre kuralı utils/password-policy.ts'tedir.
export const FIRM_NAME_MIN_LENGTH = 2;
export const FIRM_NAME_MAX_LENGTH = 120;
export const FIRM_PERSON_NAME_MAX_LENGTH = 60;
export const FIRM_PHONE_MAX_LENGTH = 30;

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
        return `Firma adı ${FIRM_NAME_MIN_LENGTH} ile ${FIRM_NAME_MAX_LENGTH} karakter arasında olmalıdır.`;
    }
    if (!form.name.trim() || form.name.trim().length > FIRM_PERSON_NAME_MAX_LENGTH) return 'Adınızı yazın.';
    if (!form.lastName.trim() || form.lastName.trim().length > FIRM_PERSON_NAME_MAX_LENGTH) return 'Soyadınızı yazın.';
    if (!EMAIL_PATTERN.test(form.email.trim())) return 'Geçerli bir e-posta adresi yazın.';
    if (form.phoneNumber.trim().length > FIRM_PHONE_MAX_LENGTH) return `Telefon en çok ${FIRM_PHONE_MAX_LENGTH} karakter olabilir.`;
    return '';
}
