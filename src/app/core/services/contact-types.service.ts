import { Injectable } from '@angular/core';
import { HttpClientService } from './http-client.service';
import { ApiResponse } from '../models/api-response.model';
import { AdminPaginationRequest, PagedResult, buildAdminPaginationRequest } from '../models/pagination.model';
import {
    ContactTypeResponse,
    CreateContactTypeRequest,
    UpdateContactTypeRequest,
} from '../models/contact-type/contact-type.models';

// İletişim tipleri; API uçları yalnız destek yöneticisine açıktır.
@Injectable({ providedIn: 'root' })
export class ContactTypesService {
    constructor(private http: HttpClientService) {}

    getPaged(req?: AdminPaginationRequest): Promise<ApiResponse<PagedResult<ContactTypeResponse>>> {
        return this.http.post<PagedResult<ContactTypeResponse>>(
            { controller: 'ContactTypes', action: 'paged' },
            buildAdminPaginationRequest(req),
        );
    }

    /** Seçim listeleri için tüm tipler (sıraya göre; pasifler dahil, çağıran süzer). */
    async getAll(): Promise<ContactTypeResponse[]> {
        const response = await this.getPaged({ pageNumber: 1, pageSize: 1000 });
        return response?.data?.items ?? [];
    }

    create(request: CreateContactTypeRequest): Promise<ApiResponse<ContactTypeResponse>> {
        return this.http.post<ContactTypeResponse>({ controller: 'ContactTypes' }, request);
    }

    update(id: string, request: UpdateContactTypeRequest): Promise<ApiResponse<object>> {
        return this.http.post<object>({ controller: 'ContactTypes', action: `update/${id}` }, request);
    }

    delete(id: string): Promise<ApiResponse<object>> {
        return this.http.post<object>({ controller: 'ContactTypes', action: `delete/${id}` }, {});
    }
}
