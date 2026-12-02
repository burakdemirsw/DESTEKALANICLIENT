import { Injectable } from '@angular/core';
import { HttpClientService } from './http-client.service';
import { ApiResponse } from '../models/api-response.model';
import {
    PlatformPlanOption,
    PlatformTenant,
    UpdateTenantBlockRequest,
    UpdateTenantPlanRequest,
} from '../models/tenant-plan/tenant-plan.models';

// Platform yönetimi > Abone Firmalar (A11): uçlar yalnız Platform Yöneticisine açıktır (yetkiyi API verir).
@Injectable({
    providedIn: 'root',
})
export class PlatformTenantsService {
    private static readonly CONTROLLER = 'PlatformTenants';

    constructor(private http: HttpClientService) {}

    async getAll(): Promise<PlatformTenant[]> {
        const response = await this.http.get<PlatformTenant[]>({ controller: PlatformTenantsService.CONTROLLER });
        return Array.isArray(response?.data) ? response.data : [];
    }

    async getPlans(): Promise<PlatformPlanOption[]> {
        const response = await this.http.get<PlatformPlanOption[]>({ controller: PlatformTenantsService.CONTROLLER, action: 'plans' });
        return Array.isArray(response?.data) ? response.data : [];
    }

    setPlan(tenantId: string, request: UpdateTenantPlanRequest): Promise<ApiResponse<object>> {
        return this.http.post<object>({ controller: PlatformTenantsService.CONTROLLER, action: `${tenantId}/plan` }, request);
    }

    setBlocked(tenantId: string, request: UpdateTenantBlockRequest): Promise<ApiResponse<object>> {
        return this.http.post<object>({ controller: PlatformTenantsService.CONTROLLER, action: `${tenantId}/block` }, request);
    }
}
