import { Injectable } from '@angular/core';
import { HttpClientService } from './http-client.service';
import { CustomerSummaryResponse } from '../models/customer-summary/customer-summary.models';

// Firmanın müşteri özeti; uç yalnız firma yöneticisine açıktır (temsilciye ve şirket kullanıcısına 403)
@Injectable({
    providedIn: 'root',
})
export class CustomerSummaryService {
    private static readonly CONTROLLER = 'CustomerSummary';

    constructor(private http: HttpClientService) {}

    async get(): Promise<CustomerSummaryResponse | null> {
        const response = await this.http.get<CustomerSummaryResponse>({ controller: CustomerSummaryService.CONTROLLER });
        return response?.data ?? null;
    }
}
