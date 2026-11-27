import { Injectable } from '@angular/core';
import { AuthStateService } from './auth-state.service';
import { CompaniesService } from './companies.service';

// Şirketin kayıtlı e-postasıyla (ortak hesapla) giriş yapıldı mı? Giriş sayfası giriş e-postasını bırakır, panel açılınca
// popup bir kez sorar. E-posta yalnız bellekte durur (sayfa yenilenince soru tekrar sorulmaz, yalnız girişte sorulur).
@Injectable({ providedIn: 'root' })
export class OwnAccountPromptService {
    private pendingLoginEmail: string | null = null;

    constructor(
        private authState: AuthStateService,
        private companiesService: CompaniesService,
    ) {}

    /** Başarılı girişten hemen sonra, girilen e-postayla çağrılır. */
    markLogin(email: string): void {
        this.pendingLoginEmail = email;
    }

    /**
     * Bekleyen girişi tüketir: giriş e-postası şirketin kayıtlı e-postasıysa şirket e-postasını, değilse null döner.
     * Şirket okunamazsa da null döner; popup girişi engellemez.
     */
    async consumeCompanyEmailLogin(): Promise<string | null> {
        const loginEmail = normalizeEmail(this.pendingLoginEmail);
        this.pendingLoginEmail = null;

        const companyId = this.authState.profile?.companyId;
        if (!loginEmail || !companyId) return null;

        try {
            const response = await this.companiesService.getById(companyId);
            const companyEmail = response.data?.email?.trim() ?? '';
            return normalizeEmail(companyEmail) === loginEmail ? companyEmail : null;
        } catch {
            return null;
        }
    }
}

export function normalizeEmail(email: string | null | undefined): string {
    return (email ?? '').trim().toLowerCase();
}
