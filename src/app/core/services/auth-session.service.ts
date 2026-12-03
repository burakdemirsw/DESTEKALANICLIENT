import { Injectable } from '@angular/core';
import { HttpBackend, HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse } from '../models/api-response.model';
import { AuthResponse } from '../models/auth/auth.models';

const ACCESS_TOKEN_KEY = 'accessToken';
const REFRESH_TOKEN_KEY = 'refreshToken';

// Süresi bu kadar saniye içinde dolacak token beklenmeden yenilenir (saat farkı, istek süresi)
const EXPIRY_MARGIN_SECONDS = 30;

/**
 * Oturum token'ları. Erişim token'ı kısa ömürlüdür (API: 30 dk); süresi dolunca (ya da istek 401 alınca) yenileme
 * token'ıyla `Auth/refresh-token`'dan yenisi alınır. Yenileme token'ı her kullanımda değişir: aynı anda gelen
 * istekler tek bir yenilemeyi bekler. İstekler interceptor'lardan geçmez (HttpBackend): 401 döngüsü olmaz.
 */
@Injectable({ providedIn: 'root' })
export class AuthSessionService {
    private readonly http: HttpClient;
    private refreshing: Promise<boolean> | null = null;

    constructor(backend: HttpBackend) {
        this.http = new HttpClient(backend);
    }

    get accessToken(): string | null {
        return localStorage.getItem(ACCESS_TOKEN_KEY);
    }

    get hasRefreshToken(): boolean {
        return !!localStorage.getItem(REFRESH_TOKEN_KEY);
    }

    /** Bu cihazın oturumunu tanıtır; her yenilemede değişir, saklanmaz. */
    get refreshToken(): string | null {
        return localStorage.getItem(REFRESH_TOKEN_KEY);
    }

    saveTokens(data: Pick<AuthResponse, 'accessToken' | 'refreshToken'>): void {
        if (data.accessToken) localStorage.setItem(ACCESS_TOKEN_KEY, data.accessToken);
        if (data.refreshToken) localStorage.setItem(REFRESH_TOKEN_KEY, data.refreshToken);
    }

    /** Token'ın süresi dolmuş (ya da dolmak üzere) mi; JWT biçiminde değilse dolmamış sayılır. */
    isExpired(token: string | null = this.accessToken): boolean {
        if (!token) return true;
        const exp = readExp(token);
        return exp !== null && exp - EXPIRY_MARGIN_SECONDS <= Date.now() / 1000;
    }

    /** Geçerli erişim token'ı; süresi dolduysa önce yenilenir. Oturum yoksa ya da yenilenemezse null. */
    async getValidAccessToken(): Promise<string | null> {
        const token = this.accessToken;
        if (token && !this.isExpired(token)) return token;
        return (await this.refresh()) ? this.accessToken : null;
    }

    /** Yenileme token'ıyla yeni token alır; aynı anda çağrılırsa tek istek gider. Başarısızsa false. */
    refresh(): Promise<boolean> {
        if (!this.refreshing) {
            this.refreshing = this.doRefresh().finally(() => (this.refreshing = null));
        }
        return this.refreshing;
    }

    /** Çıkış: bu cihazın oturumu API'de kapatılır (yanıt beklenmez), token'lar silinir. */
    endSession(): void {
        const refreshToken = localStorage.getItem(REFRESH_TOKEN_KEY);
        if (refreshToken) {
            this.http.post(this.url('logout'), { refreshToken }).subscribe({ error: () => undefined });
        }
        localStorage.removeItem(ACCESS_TOKEN_KEY);
        localStorage.removeItem(REFRESH_TOKEN_KEY);
    }

    private async doRefresh(): Promise<boolean> {
        const refreshToken = localStorage.getItem(REFRESH_TOKEN_KEY);
        if (!refreshToken) return false;

        try {
            const response = await firstValueFrom(
                this.http.post<ApiResponse<AuthResponse>>(this.url('refresh-token'), { refreshToken })
            );
            const data = response?.data;
            if (!data?.accessToken || !data.refreshToken) return false;
            this.saveTokens(data);
            return true;
        } catch (err: unknown) {
            // Oturum bitti (401): yenileme token'ı artık geçmez. Ağ hatasında token silinmez, sonra yeniden denenir.
            const status = (err as { status?: number })?.status;
            if (status === 401) localStorage.removeItem(REFRESH_TOKEN_KEY);
            return false;
        }
    }

    private url(action: string): string {
        return `${environment.apiBaseUrl}/Auth/${action}`;
    }
}

/** JWT'nin `exp` alanı (saniye); okunamazsa null. */
function readExp(token: string): number | null {
    const part = token.split('.')[1];
    if (!part) return null;
    try {
        const json = atob(part.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(part.length / 4) * 4, '='));
        const exp = (JSON.parse(json) as { exp?: unknown }).exp;
        return typeof exp === 'number' ? exp : null;
    } catch {
        return null;
    }
}
