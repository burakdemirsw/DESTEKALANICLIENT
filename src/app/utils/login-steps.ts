// Girişin ek adımı (API: AuthService.LoginAsync). Şifre doğru ama kurala uymuyorsa API AUTH_006 döner (403); giriş
// isteği yeni şifre (newPassword) eklenerek tekrarlanır. Girişte e-posta doğrulaması yoktur (02.12.2026, kullanıcı
// isteği). Hata kodları API'deki AppErrors ile birlikte değişir.
export type LoginStep = 'credentials' | 'new-password';

const STEP_BY_ERROR_CODE: Record<string, LoginStep> = {
    AUTH_006: 'new-password',
};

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
}
