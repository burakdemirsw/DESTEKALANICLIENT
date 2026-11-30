import { Injectable } from '@angular/core';
import { HttpClientService } from './http-client.service';
import { ApiResponse } from '../models/api-response.model';
import { AdminPaginationRequest, PagedResult, buildAdminPaginationRequest } from '../models/pagination.model';
import {
    ContactTypeOptionResponse,
    ContactTypeResponse,
    CreateContactTypeRequest,
    UpdateContactTypeRequest,
} from '../models/contact-type/contact-type.models';

// İletişim tipleri; etkin tip listesi (getActive) şirket kullanıcısına da açıktır, diğer uçlar yalnız destek yöneticisi.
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

    /** Yeni iletişim bilgisinde seçilebilecek (pasif olmayan) tipler, sıraya göre; şirket kullanıcısı da çağırabilir. */
    async getActive(): Promise<ContactTypeOptionResponse[]> {
        const response = await this.http.get<ContactTypeOptionResponse[]>({ controller: 'ContactTypes', action: 'active' });
        return response?.data ?? [];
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
