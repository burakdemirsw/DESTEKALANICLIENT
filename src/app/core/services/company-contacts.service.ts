import { Injectable } from '@angular/core';
import { HttpClientService } from './http-client.service';
import { ApiResponse } from '../models/api-response.model';
import { PagedResult } from '../models/pagination.model';
import {
    CompanyContactPagedRequest,
    CompanyContactResponse,
    CreateCompanyContactRequest,
    UpdateCompanyContactRequest,
} from '../models/company-contact/company-contact.models';

// Şirketlerin iletişim bilgileri (Şirket İletişim Bilgileri ekranı ve talep detayındaki panel). getByCompany ve create
// şirket kullanıcısına kendi şirketi için açıktır (başka şirkette API 403 döner); diğer uçlar yalnız destek yöneticisi.
@Injectable({ providedIn: 'root' })
export class CompanyContactsService {
    constructor(private http: HttpClientService) {}

    getPaged(req: CompanyContactPagedRequest): Promise<ApiResponse<PagedResult<CompanyContactResponse>>> {
        return this.http.post<PagedResult<CompanyContactResponse>>(
            { controller: 'CompanyContacts', action: 'paged' },
            { pageNumber: 1, pageSize: 10, ...req },
        );
    }

    /** Bir şirketin tüm iletişim bilgileri (tip sırasına göre). */
    async getByCompany(companyId: string): Promise<CompanyContactResponse[]> {
        const response = await this.http.get<CompanyContactResponse[]>({
            controller: 'CompanyContacts',
            action: `company/${companyId}`,
        });
        return response?.data ?? [];
    }

    create(companyId: string, request: CreateCompanyContactRequest): Promise<ApiResponse<CompanyContactResponse>> {
        return this.http.post<CompanyContactResponse>(
            { controller: 'CompanyContacts', action: `company/${companyId}` },
            request,
        );
    }

    update(id: string, request: UpdateCompanyContactRequest): Promise<ApiResponse<CompanyContactResponse>> {
        return this.http.post<CompanyContactResponse>({ controller: 'CompanyContacts', action: `update/${id}` }, request);
    }

    delete(id: string): Promise<ApiResponse<object>> {
        return this.http.post<object>({ controller: 'CompanyContacts', action: `delete/${id}` }, {});
    }
}
