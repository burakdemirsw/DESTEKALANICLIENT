import { Injectable } from '@angular/core';
import { HttpClientService } from './http-client.service';
import { ApiResponse } from '../models/api-response.model';
import { buildPaginationRequest, PagedResult } from '../models/pagination.model';
import {
    CreateRequestApplicationAreaRequest,
    RequestApplicationAreaPagedRequest,
    RequestApplicationAreaResponse,
    UpdateRequestApplicationAreaRequest,
} from '../models/request-application-area/request-application-area.models';

// Talep uygulamalarının hata alanları. Okuma şirket kullanıcısına da açıktır; yazma uçları yalnız yöneticidir (API).
@Injectable({
    providedIn: 'root',
})
export class RequestApplicationAreasService {
    private static readonly ALL_PAGE_SIZE = 1000;

    constructor(private http: HttpClientService) {}

    getPaged(req?: Partial<RequestApplicationAreaPagedRequest>): Promise<ApiResponse<PagedResult<RequestApplicationAreaResponse>>> {
        return this.http.post<PagedResult<RequestApplicationAreaResponse>>(
            { controller: 'RequestApplicationAreas', action: 'paged' },
            { ...buildPaginationRequest(req), applicationId: req?.applicationId || undefined },
        );
    }

    // Seçim listeleri için tüm alanlar (pasifler dahil; sayfa kendi süzer). Hata olursa boş liste döner.
    async getAll(): Promise<RequestApplicationAreaResponse[]> {
        try {
            const response = await this.getPaged({ pageNumber: 1, pageSize: RequestApplicationAreasService.ALL_PAGE_SIZE });
            return response?.data?.items ?? [];
        } catch {
            return [];
        }
    }

    getById(id: string): Promise<ApiResponse<RequestApplicationAreaResponse>> {
        return this.http.get<RequestApplicationAreaResponse>({ controller: 'RequestApplicationAreas', action: id });
    }

    create(request: CreateRequestApplicationAreaRequest): Promise<ApiResponse<RequestApplicationAreaResponse>> {
        return this.http.post<RequestApplicationAreaResponse>({ controller: 'RequestApplicationAreas' }, request);
    }

    update(id: string, request: UpdateRequestApplicationAreaRequest): Promise<ApiResponse<object>> {
        return this.http.post<object>({ controller: 'RequestApplicationAreas', action: `update/${id}` }, request);
    }

    delete(id: string): Promise<ApiResponse<object>> {
        return this.http.post<object>({ controller: 'RequestApplicationAreas', action: `delete/${id}` }, {});
    }
}
