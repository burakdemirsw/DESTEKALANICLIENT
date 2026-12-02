import { Injectable } from '@angular/core';
import { HttpClientService } from './http-client.service';
import { ApiResponse } from '../models/api-response.model';
import {
    TenantOnboardingResponse,
    TenantRequestFormSettings,
    UpdateTenantRequestFormSettingsRequest,
} from '../models/tenant-setting/tenant-setting.models';

// Firma Ayarları; uçlar yalnız firma yöneticisine açıktır (yetkiyi API verir). Talep formu bu ayarı okumaz:
// kapatılan yöntem `UserRequests/contact-options`'ta hiç dönmez.
@Injectable({
    providedIn: 'root',
})
export class TenantSettingsService {
    private static readonly CONTROLLER = 'TenantSettings';

    constructor(private http: HttpClientService) {}

    getRequestForm(): Promise<ApiResponse<TenantRequestFormSettings>> {
        return this.http.get<TenantRequestFormSettings>({ controller: TenantSettingsService.CONTROLLER, action: 'request-form' });
    }

    updateRequestForm(request: UpdateTenantRequestFormSettingsRequest): Promise<ApiResponse<TenantRequestFormSettings>> {
        return this.http.post<TenantRequestFormSettings>(
            { controller: TenantSettingsService.CONTROLLER, action: 'request-form' },
            request,
        );
    }

    // Kurulum sihirbazı (yeni firma). Bitmemişse API firmanın başlangıç kayıtlarını da tamamlar.
    async getOnboarding(): Promise<TenantOnboardingResponse | null> {
        const response = await this.http.get<TenantOnboardingResponse>({ controller: TenantSettingsService.CONTROLLER, action: 'onboarding' });
        return response?.data ?? null;
    }

    completeOnboarding(): Promise<ApiResponse<object>> {
        return this.http.post<object>({ controller: TenantSettingsService.CONTROLLER, action: 'onboarding/complete' }, {});
    }
}
