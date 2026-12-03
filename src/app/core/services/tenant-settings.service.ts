import { Injectable } from '@angular/core';
import { HttpClientService } from './http-client.service';
import { ApiResponse } from '../models/api-response.model';
import {
    TenantOnboardingResponse,
    TenantLocaleSettings,
    TenantNotificationSettings,
    TenantRequestFormSettings,
    UpdateTenantLocaleSettingsRequest,
    UpdateTenantNotificationSettingsRequest,
    UpdateTenantRequestFormSettingsRequest,
} from '../models/tenant-setting/tenant-setting.models';
import { TenantPlanUsage } from '../models/tenant-plan/tenant-plan.models';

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

    // Dil ve saat dilimi (A8)
    getLocale(): Promise<ApiResponse<TenantLocaleSettings>> {
        return this.http.get<TenantLocaleSettings>({ controller: TenantSettingsService.CONTROLLER, action: 'locale' });
    }

    updateLocale(request: UpdateTenantLocaleSettingsRequest): Promise<ApiResponse<TenantLocaleSettings>> {
        return this.http.post<TenantLocaleSettings>({ controller: TenantSettingsService.CONTROLLER, action: 'locale' }, request);
    }

    // E-posta bildirimleri (mesai dışında destek ekibine e-posta)
    getNotifications(): Promise<ApiResponse<TenantNotificationSettings>> {
        return this.http.get<TenantNotificationSettings>({ controller: TenantSettingsService.CONTROLLER, action: 'notifications' });
    }

    updateNotifications(request: UpdateTenantNotificationSettingsRequest): Promise<ApiResponse<TenantNotificationSettings>> {
        return this.http.post<TenantNotificationSettings>(
            { controller: TenantSettingsService.CONTROLLER, action: 'notifications' },
            request,
        );
    }

    // Plan ve Kullanım: planın sınırları ve firmanın kullanımı (planı platform yöneticisi değiştirir)
    async getPlan(): Promise<TenantPlanUsage | null> {
        const response = await this.http.get<TenantPlanUsage>({ controller: TenantSettingsService.CONTROLLER, action: 'plan' });
        return response?.data ?? null;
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
