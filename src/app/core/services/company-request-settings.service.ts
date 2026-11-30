import { Injectable } from '@angular/core';
import { HttpClientService } from './http-client.service';
import { ApiResponse } from '../models/api-response.model';
import {
    CompanyPriorityLevelResponse,
    CompanyRequestSettingResponse,
    CreateCompanyPriorityLevelRequest,
    UpdateCompanyPriorityLevelRequest,
    UpdateCompanyRequestSettingRequest,
} from '../models/company-request-setting/company-request-setting.models';
import { RequestApplicationResponse } from '../models/request-application/request-application.models';

// Şirketlerin talep açabileceği uygulamalar ve öncelik seviyeleri. `my-applications` dışındaki uçlar yalnız
// yöneticidir (yetkiyi API verir).
@Injectable({
    providedIn: 'root',
})
export class CompanyRequestSettingsService {
    private static readonly CONTROLLER = 'CompanyRequestSettings';

    constructor(private http: HttpClientService) {}

    // Tüm şirketler (pasifler dahil), öncelik seviyesi ve eşleşen uygulamalarıyla
    getAll(): Promise<ApiResponse<CompanyRequestSettingResponse[]>> {
        return this.http.get<CompanyRequestSettingResponse[]>({ controller: CompanyRequestSettingsService.CONTROLLER });
    }

    // Tüm alanlar birlikte yazılır: gönderilmeyen eşleştirme silinir, priorityLevelId null ise öncelik kalkar
    update(companyId: string, request: UpdateCompanyRequestSettingRequest): Promise<ApiResponse<object>> {
        return this.http.post<object>(
            { controller: CompanyRequestSettingsService.CONTROLLER, action: `update/${companyId}` },
            request,
        );
    }

    // Giriş yapanın yeni talepte seçebileceği aktif uygulamalar
    getMyApplications(): Promise<ApiResponse<RequestApplicationResponse[]>> {
        return this.http.get<RequestApplicationResponse[]>({
            controller: CompanyRequestSettingsService.CONTROLLER,
            action: 'my-applications',
        });
    }

    // ── Öncelik seviyeleri ──
    getPriorityLevels(): Promise<ApiResponse<CompanyPriorityLevelResponse[]>> {
        return this.http.get<CompanyPriorityLevelResponse[]>({
            controller: CompanyRequestSettingsService.CONTROLLER,
            action: 'priority-levels',
        });
    }

    createPriorityLevel(request: CreateCompanyPriorityLevelRequest): Promise<ApiResponse<CompanyPriorityLevelResponse>> {
        return this.http.post<CompanyPriorityLevelResponse>(
            { controller: CompanyRequestSettingsService.CONTROLLER, action: 'priority-levels' },
            request,
        );
    }

    updatePriorityLevel(id: string, request: UpdateCompanyPriorityLevelRequest): Promise<ApiResponse<object>> {
        return this.http.post<object>(
            { controller: CompanyRequestSettingsService.CONTROLLER, action: `priority-levels/update/${id}` },
            request,
        );
    }

    // Silinen seviyedeki şirketlerde öncelik boşalır
    deletePriorityLevel(id: string): Promise<ApiResponse<object>> {
        return this.http.post<object>(
            { controller: CompanyRequestSettingsService.CONTROLLER, action: `priority-levels/delete/${id}` },
            {},
        );
    }
}
