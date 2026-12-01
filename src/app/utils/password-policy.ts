// Yeni şifrenin kuralı (tek yer): profilde şifre değiştirme, "Şifremi Unuttum" ve yöneticinin kullanıcıya şifre
// vermesi. API'deki karşılığı: Application/Helpers/PasswordPolicy.cs (iki değer birlikte güncellenir). Kayıt ve
// kullanıcı ekleme formları bu kuralı uygulamaz.
export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MAX_LENGTH = 128;

/**
 * Yeni şifre kurala uymuyorsa kullanıcıya gösterilecek metin, uyuyorsa boş metin. Mevcut şifre verilirse (profil)
 * yeni şifrenin ondan farklı olması da istenir.
 */
export function describeNewPasswordError(newPassword: string, currentPassword = ''): string {
    if (!newPassword.trim()) return 'Yeni şifre zorunludur.';
    if (newPassword.length < PASSWORD_MIN_LENGTH) return `Yeni şifre en az ${PASSWORD_MIN_LENGTH} karakter olmalıdır.`;
    if (newPassword.length > PASSWORD_MAX_LENGTH) return `Yeni şifre en çok ${PASSWORD_MAX_LENGTH} karakter olabilir.`;
    if (currentPassword && newPassword === currentPassword) return 'Yeni şifre mevcut şifrenizle aynı olamaz.';
    return '';
}
