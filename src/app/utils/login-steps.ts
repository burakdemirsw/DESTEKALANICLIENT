// Girişin ek adımları (API: AuthService.LoginAsync). Şifre doğruysa API, e-postası doğrulanmamış kullanıcıya kod
// gönderip AUTH_005, şifresi kurala uymayana AUTH_006 döner (403); giriş isteği eksik alan (mailCode / newPassword)
// eklenerek tekrarlanır. Hata kodları API'deki AppErrors ile birlikte değişir.
export type LoginStep = 'credentials' | 'mail-code' | 'new-password';

const STEP_BY_ERROR_CODE: Record<string, LoginStep> = {
    AUTH_005: 'mail-code',
    AUTH_006: 'new-password',
};

// API aynı adrese 60 saniyeden sık kod göndermez; "Kodu Tekrar Gönder" de o kadar bekler
export const LOGIN_CODE_RESEND_SECONDS = 60;

export const LOGIN_CODE_PATTERN = /^\d{6}$/;

interface ApiErrorBody {
    error?: { errorCode?: string | null; message?: string | null } | null;
}

/** Hata girişin bir sonraki adımını istiyorsa o adım, değilse null. */
export function loginStepFromError(err: unknown): LoginStep | null {
    const code = (err as ApiErrorBody | null)?.error?.errorCode;
    return code ? STEP_BY_ERROR_CODE[code] ?? null : null;
}

/** API'nin hata mesajı (403'te de; describeHttpError 403'ü genel "yetkiniz yok" metnine çevirir). */
export function apiErrorMessage(err: unknown): string {
    return (err as ApiErrorBody | null)?.error?.message ?? '';
}

/** Kayıttan giriş sayfasına geçerken verilen gezinme bilgisi (history.state). */
export interface SignInNavigationState {
    registeredEmail?: string;
    /** Davetle kayıt: adres davetle doğrulandı, girişte kod sorulmaz. */
    mailVerified?: boolean;
}
