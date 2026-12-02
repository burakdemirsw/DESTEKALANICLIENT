// Şifre kuralı (tek yer): 8–128 karakter; en az bir büyük harf, bir küçük harf ve bir rakam. Yeni şifre belirlenen her
// yerde uygulanır (kayıt, kullanıcı ekleme, kendi hesabını ekleme, profilde değiştirme, Şifremi Unuttum, yöneticinin
// sıfırlaması); girişte de: şifresi kurala uymayan kullanıcı yeni şifre belirlemeden giremez. API'deki karşılığı:
// Application/Helpers/PasswordPolicy.cs (kural birlikte güncellenir).
import { t, TranslateParams } from '@core/i18n/translate';
import { appLocale } from '@core/i18n/language';

export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MAX_LENGTH = 128;

export interface PasswordRuleCheck {
    label: string;
    ok: boolean;
}

// Kuralın maddeleri; ekranda işaretli liste olarak gösterilir (bkz. PasswordStrengthBar). Harf denetimi Türkçe
// harfleri de tanır (API'de char.IsUpper / IsLower / IsDigit). Etiket çeviri anahtarıdır: checkPasswordRules çevirir.
const PASSWORD_RULES: { label: string; params?: TranslateParams; test: (password: string) => boolean }[] = [
    { label: 'En az {count} karakter', params: { count: PASSWORD_MIN_LENGTH }, test: p => p.length >= PASSWORD_MIN_LENGTH },
    { label: 'Büyük harf', test: p => /\p{Lu}/u.test(p) },
    { label: 'Küçük harf', test: p => /\p{Ll}/u.test(p) },
    { label: 'Rakam', test: p => /\p{Nd}/u.test(p) },
];

export function checkPasswordRules(password: string): PasswordRuleCheck[] {
    return PASSWORD_RULES.map(rule => ({ label: t(rule.label, rule.params), ok: rule.test(password) }));
}

export function isPasswordValid(password: string): boolean {
    return !!password.trim() && password.length <= PASSWORD_MAX_LENGTH && PASSWORD_RULES.every(rule => rule.test(password));
}

/**
 * Yeni şifre kurala uymuyorsa kullanıcıya gösterilecek metin, uyuyorsa boş metin. Mevcut şifre verilirse (profil,
 * girişte şifre yenileme) yeni şifrenin ondan farklı olması da istenir.
 */
export function describeNewPasswordError(newPassword: string, currentPassword = ''): string {
    if (!newPassword.trim()) return t('Şifre zorunludur.');
    if (newPassword.length > PASSWORD_MAX_LENGTH) return t('Şifre en çok {max} karakter olabilir.', { max: PASSWORD_MAX_LENGTH });
    const missing = checkPasswordRules(newPassword).filter(rule => !rule.ok).map(rule => rule.label.toLocaleLowerCase(appLocale()));
    if (missing.length) return t('Şifrede eksik: {items}.', { items: missing.join(', ') });
    if (currentPassword && newPassword === currentPassword) return t('Yeni şifre mevcut şifrenizle aynı olamaz.');
    return '';
}
