import { Injectable } from '@angular/core';
import { HttpClientService } from './http-client.service';
import { ReportDateRange } from '@/app/utils/report-period';
import {
    ApiKeyCandidateResponse,
    ApiKeyResponse,
    ApiUsageResponse,
    CreateApiKeyRequest,
    CreatedApiKeyResponse,
    UpdateApiLimitsRequest,
} from '../models/api-key/api-key.models';

// Geliştirici API anahtarları. Firma yöneticisi firmanın tüm anahtarlarını, şirket kullanıcısı yalnız kendininkileri görür.
@Injectable({ providedIn: 'root' })
export class ApiKeysService {
    constructor(private http: HttpClientService) {}

    async getAll(): Promise<ApiKeyResponse[]> {
        const response = await this.http.get<ApiKeyResponse[]>({ controller: 'ApiKeys' });
        return response?.data ?? [];
    }

    /** Adına anahtar açılabilecek şirket kullanıcıları (yalnız firma yöneticisi). */
    async getCandidates(): Promise<ApiKeyCandidateResponse[]> {
        const response = await this.http.get<ApiKeyCandidateResponse[]>({ controller: 'ApiKeys', action: 'candidates' });
        return response?.data ?? [];
    }

    async create(request: CreateApiKeyRequest): Promise<CreatedApiKeyResponse | null> {
        const response = await this.http.post<CreatedApiKeyResponse>({ controller: 'ApiKeys' }, request);
        return response?.data ?? null;
    }

    /** Anahtarın şirketinin istek sınırları (yalnız firma yöneticisi). */
    async updateLimits(id: string, request: UpdateApiLimitsRequest): Promise<void> {
        await this.http.post<unknown>({ controller: 'ApiKeys', action: `${id}/limits` }, request);
    }

    /** Anahtarların gün gün kullanımı (yalnız firma yöneticisi). */
    async getUsage({ startDate, endDate }: ReportDateRange): Promise<ApiUsageResponse[]> {
        const queryString = new URLSearchParams({ startDate, endDate }).toString();
        const response = await this.http.get<ApiUsageResponse[]>({ controller: 'ApiUsage', queryString });
        return response?.data ?? [];
    }

    async delete(id: string): Promise<void> {
        await this.http.post<unknown>({ controller: 'ApiKeys', action: `delete/${id}` }, {});
    }
}
