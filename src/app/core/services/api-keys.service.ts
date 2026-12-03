import { Injectable } from '@angular/core';
import { HttpClientService } from './http-client.service';
import {
    ApiKeyCandidateResponse,
    ApiKeyResponse,
    CreateApiKeyRequest,
    CreatedApiKeyResponse,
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

    async delete(id: string): Promise<void> {
        await this.http.post<unknown>({ controller: 'ApiKeys', action: `delete/${id}` }, {});
    }
}
