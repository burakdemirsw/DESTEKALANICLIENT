import { Injectable } from '@angular/core';
import { HttpClientService } from './http-client.service';
import { UserRequestsService } from './user-requests.service';
import { UserMenuService } from './user-menu.service';
import { AuthStateService } from './auth-state.service';
import { ApiResponse } from '../models/api-response.model';
import {
    RequestReportData,
    RequestReportFilter,
    SupportPerformanceReportRequest,
    SupportPerformanceReportResponse,
} from '../models/support-report/support-report.models';
import { UserRequestPagedRequest, UserRequestResponse } from '../models/user-request/user-request.models';

// Rapor ekranları en çok bu kadar talep üzerinden hesaplanır; dönemde daha fazla talep varsa ekranda belirtilir
export const REPORT_MAX_REQUESTS = 20000;
const REPORT_PAGE_SIZE = 200;
const REPORT_PARALLEL_PAGES = 4;

// Destek raporları: yönetici tüm şirketleri, şirket kullanıcısı kendi şirketini görür.
@Injectable({ providedIn: 'root' })
export class SupportReportsService {
    constructor(
        private http: HttpClientService,
        private userRequestsService: UserRequestsService,
        private userMenuService: UserMenuService,
        private authStateService: AuthStateService,
    ) {}

    getPerformance(request: SupportPerformanceReportRequest): Promise<ApiResponse<SupportPerformanceReportResponse>> {
        return this.http.post<SupportPerformanceReportResponse>({ controller: 'SupportReports', action: 'performance' }, request);
    }

    // Rapor ekranlarının verisi: dönemde açılan talepler (talep listesi ucu; kapsamı API token'daki kullanıcıya göre
    // verir). İlk sayfadan toplam öğrenilir, kalan sayfalar dörder dörder birlikte istenir.
    async getRequestsForReport(
        filter: RequestReportFilter,
        maxItems = REPORT_MAX_REQUESTS,
    ): Promise<RequestReportData<UserRequestResponse>> {
        // Eskiden yeniye: istek sürerken açılan talep son sayfaya düşer, önceki sayfalar kaymaz
        const base: UserRequestPagedRequest = {
            userId: this.userMenuService.getUserIdFromToken() ?? '',
            companyId: this.authStateService.profile?.companyId ?? '',
            startDate: filter.startDate,
            endDate: filter.endDate,
            filterCompanyId: filter.companyId || undefined,
            applicationId: filter.applicationId || undefined,
            sortBy: 'createdDate',
            sortDescending: false,
            pageSize: REPORT_PAGE_SIZE,
        };

        const first = (await this.userRequestsService.getPaged({ ...base, pageNumber: 1 }))?.data;
        const items: UserRequestResponse[] = [...(first?.items ?? [])];
        const lastPage = Math.min(first?.totalPages ?? 1, Math.ceil(maxItems / REPORT_PAGE_SIZE));

        const pages = Array.from({ length: Math.max(0, lastPage - 1) }, (_, index) => index + 2);
        for (let index = 0; index < pages.length; index += REPORT_PARALLEL_PAGES) {
            const responses = await Promise.all(
                pages.slice(index, index + REPORT_PARALLEL_PAGES).map(pageNumber => this.userRequestsService.getPaged({ ...base, pageNumber })),
            );
            responses.forEach(response => items.push(...(response?.data?.items ?? [])));
        }

        // Sayfalar arasında kayıt kayarsa aynı talep iki kez gelebilir; tekrarlar atılır
        const unique = [...new Map(items.map(item => [item.id, item])).values()].slice(0, maxItems);
        return { items: unique, totalCount: Math.max(first?.totalCount ?? 0, unique.length) };
    }
}
