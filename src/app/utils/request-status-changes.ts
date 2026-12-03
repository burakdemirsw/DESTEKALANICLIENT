// "Taleplerinizde Ne Değişti" penceresi kendiliğinden ne zaman sorulur: girişten sonra bir kez, oturum açık kaldıysa
// günün ilk Anasayfa açılışında. Diğer açılışlarda istek atılmaz.
import { AuthResponse } from '@core/models/auth/auth.models';
import { toDateKey } from '@/app/utils/support-request.utils';

// Anasayfa'daki düğmenin gösterdiği dönem (gün; API en çok 30 kabul eder)
export const STATUS_CHANGES_DAYS = 7;

const CHECKED_KEY = 'da-status-changes-checked';

// Giriş zamanı yalnız girişte değişir (token yenileme değiştirmez)
function checkKey(profile: AuthResponse): string {
    return `${profile.userId}|${profile.lastLoginDate}|${toDateKey(new Date())}`;
}

export function shouldCheckStatusChanges(profile: AuthResponse | null): boolean {
    return !!profile && localStorage.getItem(CHECKED_KEY) !== checkKey(profile);
}

export function markStatusChangesChecked(profile: AuthResponse): void {
    localStorage.setItem(CHECKED_KEY, checkKey(profile));
}
