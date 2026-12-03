import { Injectable } from '@angular/core';
import { HttpClientService } from './http-client.service';
import {
    CreateUserRequestRequest,
    CreateUserRequestWithFilesResponse,
    UpdateUserRequestRequest,
    CreateUserRequestMessageRequest,
    UpdateUserRequestMessageRequest,
    UserRequestAdminPagedRequest,
    UserRequestPagedRequest,
    UserRequestResponse,
    UserRequestMessageResponse,
    UserRequestStatusSummaryReportRequest,
    UserRequestStatusSummaryReportResponse,
} from '../models/user-request/user-request.models';
import {
    ConfirmResolutionRequest,
    MarkMessagesReadResponse,
    ReopenUserRequestRequest,
    UserRequestHistoryResponse,
} from '../models/user-request/user-request-activity.models';
import { RequestStatusChangesResponse } from '../models/user-request/user-request-status-change.models';
import { UserRequestMentionCandidate } from '../models/user-request/user-request-mention.models';
import { CustomerReminderResponse, UserRequestRemindersResponse } from '../models/user-request/user-request-reminder.models';
import { UserRequestChecklistItemResponse } from '../models/user-request/user-request-checklist.models';
import { RequestContactOptionsResponse } from '../models/company-contact/company-contact.models';
import { StatusInfoMailResponse } from '../models/support-agent/support-agent.models';
import { ApiResponse } from '../models/api-response.model';
import { AdminPaginationRequest, buildPaginationRequest, buildAdminPaginationRequest, PagedResult } from '../models/pagination.model';

@Injectable({
    providedIn: 'root',
})
export class UserRequestsService {
    constructor(private http: HttpClientService) {}

    // ── UserRequests ──
    getPaged(req?: UserRequestPagedRequest): Promise<ApiResponse<PagedResult<UserRequestResponse>>> {
        return this.http.post<PagedResult<UserRequestResponse>>(
            { controller: 'UserRequests', action: 'paged' },
            buildPaginationRequest(req),
        );
    }

    // Aynı süzgeçle her durumdaki talep sayısı (durum sekmelerindeki adetler). statusIds içindeki '' = Tümü.
    // Her durum için tek kayıtlık sayfa istenip totalCount okunur; alınamayan durumun adedi null döner.
    async getStatusCounts(req: UserRequestPagedRequest, statusIds: string[]): Promise<Record<string, number | null>> {
        const counts = await Promise.all(
            statusIds.map(statusId =>
                this.getPaged({ ...req, pageNumber: 1, pageSize: 1, statusId: statusId || undefined })
                    .then(response => response?.data?.totalCount ?? null)
                    .catch(() => null),
            ),
        );
        return Object.fromEntries(statusIds.map((statusId, i) => [statusId, counts[i]]));
    }

    // onlyMine: true ise yalnız giriş yapan yöneticiye düşen talepler gelir ("Bana Düşenler").
    adminGetPaged(req?: AdminPaginationRequest & Pick<UserRequestAdminPagedRequest, 'onlyMine'>): Promise<ApiResponse<PagedResult<UserRequestResponse>>> {
        const body: UserRequestAdminPagedRequest = { ...buildAdminPaginationRequest(req), onlyMine: req?.onlyMine ?? false };
        return this.http.post<PagedResult<UserRequestResponse>>(
            { controller: 'UserRequests', action: 'admin-paged' },
            body,
        );
    }

    getById(id: string): Promise<ApiResponse<UserRequestResponse>> {
        return this.http.get<UserRequestResponse>({ controller: 'UserRequests', action: id });
    }

    getByUser(userId: string): Promise<ApiResponse<any[]>> {
        return this.http.get<any[]>({ controller: 'UserRequests', action: `by-user/${userId}` });
    }

    getByAssignedUser(assignedUserId: string): Promise<ApiResponse<UserRequestResponse[]>> {
        return this.http.get<UserRequestResponse[]>({ controller: 'UserRequests', action: `by-assigned-user/${assignedUserId}` });
    }

    // Sayfalı listeyi en çok maxItems kayda kadar sayfa sayfa toplar (CSV dışa aktarım, anasayfa özeti).
    // stopWhen verilirse her sayfadan sonra sorulur; true dönerse kalan sayfalar istenmez.
    getAllPaged(
        req: UserRequestPagedRequest,
        maxItems: number,
        stopWhen?: (items: UserRequestResponse[]) => boolean,
    ): Promise<{ items: UserRequestResponse[]; totalCount: number }> {
        return this.collectPages(page => this.getPaged({ ...req, ...page }), maxItems, stopWhen);
    }

    adminGetAllPaged(
        req: AdminPaginationRequest,
        maxItems: number,
        stopWhen?: (items: UserRequestResponse[]) => boolean,
    ): Promise<{ items: UserRequestResponse[]; totalCount: number }> {
        return this.collectPages(page => this.adminGetPaged({ ...req, ...page }), maxItems, stopWhen);
    }

    private async collectPages(
        fetchPage: (page: { pageNumber: number; pageSize: number }) => Promise<ApiResponse<PagedResult<UserRequestResponse>>>,
        maxItems: number,
        stopWhen?: (items: UserRequestResponse[]) => boolean,
    ): Promise<{ items: UserRequestResponse[]; totalCount: number }> {
        const pageSize = Math.min(200, maxItems);
        const items: UserRequestResponse[] = [];
        let totalCount = 0;

        for (let pageNumber = 1; items.length < maxItems; pageNumber++) {
            const paged = (await fetchPage({ pageNumber, pageSize }))?.data;
            const pageItems = paged?.items ?? [];
            totalCount = paged?.totalCount ?? items.length + pageItems.length;
            items.push(...pageItems);

            const lastPage = paged?.totalPages ?? pageNumber;
            if (!pageItems.length || pageNumber >= lastPage || items.length >= totalCount || stopWhen?.(items)) break;
        }
        return { items: items.slice(0, maxItems), totalCount };
    }

    getByStatus(statusId: string): Promise<ApiResponse<any[]>> {
        return this.http.get<any[]>({ controller: 'UserRequests', action: `by-status/${statusId}` });
    }

    // Yeni talep formunun iletişim seçenekleri: giriş yapanın kendi şirketinin, bir yönteme bağlı tiplerdeki bilgileri
    // targetCompanyId: yönetici başka şirket adına talep açarken o şirketin bilgileri (şirket kullanıcısında API yok sayar)
    async getContactOptions(targetCompanyId?: string): Promise<RequestContactOptionsResponse | null> {
        const response = await this.http.get<RequestContactOptionsResponse>({
            controller: 'UserRequests',
            action: 'contact-options',
            queryString: targetCompanyId ? `targetCompanyId=${encodeURIComponent(targetCompanyId)}` : undefined,
        });
        return response?.data ?? null;
    }

    create(request: CreateUserRequestRequest): Promise<ApiResponse<any>> {
        return this.http.post<any>({ controller: 'UserRequests' }, request);
    }

    // Talebi dosyalarıyla birlikte tek istekte açar. Sunucu dosyaları talebi açmadan önce denetler; biri geçersizse
    // (exe, içeriği uzantısıyla uyuşmayan dosya, 5 MB üstü) talep açılmaz ve istek hata döner. failedFiles yalnız
    // denetimden geçip sunucuda kaydedilemeyen dosyaları içerir (talep açılmıştır, dosya detaydan yeniden eklenebilir).
    async createWithAttachments(
        request: CreateUserRequestRequest,
        files: File[],
    ): Promise<{ id: string | null; failedFiles: string[] }> {
        if (!files.length) {
            const response = await this.create(request);
            return { id: response?.data?.id ?? response?.data?.Id ?? null, failedFiles: [] };
        }

        const formData = new FormData();
        if (request.targetCompanyId) {
            formData.append('targetCompanyId', request.targetCompanyId);
        }
        if (request.applicationId) {
            formData.append('applicationId', request.applicationId);
        }
        if (request.applicationAreaId) {
            formData.append('applicationAreaId', request.applicationAreaId);
        }
        formData.append('categoryId', request.categoryId);
        formData.append('subject', request.subject);
        formData.append('description', request.description);
        if (request.priorityId) {
            formData.append('priorityId', request.priorityId);
        }
        if (request.pageUrl) {
            formData.append('pageUrl', request.pageUrl);
        }
        if (request.requestDate) {
            formData.append('requestDate', request.requestDate);
        }
        // İletişim tercihi: JSON uçtaki contact nesnesinin düz alanları (API: CreateUserRequestWithFilesFormRequest)
        const contact = request.contact;
        if (contact) {
            formData.append('contactMethod', String(contact.method));
            if (contact.companyContactId) formData.append('companyContactId', contact.companyContactId);
            if (contact.contactTypeId) formData.append('contactTypeId', contact.contactTypeId);
            if (contact.value) formData.append('contactValue', contact.value);
            formData.append('saveContact', String(contact.saveToCompany));
        }
        // Kontrol listesi maddeleri: her madde ayrı "checklistItems" alanı (API: List<string>)
        (request.checklistItems ?? []).forEach(item => formData.append('checklistItems', item));
        files.forEach(file => formData.append('files', file, file.name));

        const response = await this.http.post<CreateUserRequestWithFilesResponse>(
            { controller: 'UserRequests', action: 'with-files' },
            formData,
        );
        return { id: response?.data?.request?.id ?? null, failedFiles: response?.data?.failedFiles ?? [] };
    }

    update(id: string, request: UpdateUserRequestRequest): Promise<ApiResponse<any>> {
        return this.http.post<any>({ controller: 'UserRequests', action: `update/${id}` }, request);
    }

    // Talebi verilen kullanıcıya atar (listelerdeki "Üstlen"). Ayrı atama ucu yok.
    async assign(id: string, assignedUserId: string): Promise<void> {
        const current = await this.getCurrent(id);
        await this.update(id, this.toUpdateBody(current, { assignedUserId }));
    }

    // Talebin durumunu değiştirir (listedeki toplu durum değiştirme). Ayrı durum ucu yok; talep detayındaki hızlı durum
    // değişikliğiyle aynı uç kullanılır. Talep zaten o durumdaysa istek atılmaz, false döner.
    async setStatus(id: string, statusId: string): Promise<boolean> {
        const current = await this.getCurrent(id);
        if (current.statusId === statusId) return false;
        await this.update(id, this.toUpdateBody(current, { statusId }));
        return true;
    }

    // Güncelleme ucu tüm alanları istediği için talep önce sunucudan yeniden okunur; listede eski kalan bir alan
    // başkasının değişikliğini ezmez.
    private async getCurrent(id: string): Promise<UserRequestResponse> {
        const current = (await this.getById(id))?.data;
        if (!current) throw new Error('Talep bulunamadı.');
        return current;
    }

    private toUpdateBody(current: UserRequestResponse, override: Partial<UpdateUserRequestRequest>): UpdateUserRequestRequest {
        return {
            assignedUserId: current.assignedUserId || null,
            applicationId: current.applicationId || null,
            applicationAreaId: current.applicationAreaId || null,
            categoryId: current.categoryId,
            statusId: current.statusId,
            priorityId: current.priorityId,
            subject: current.subject ?? '',
            description: current.description ?? '',
            isBlocked: current.isBlocked ?? false,
            ...override,
        };
    }

    close(id: string): Promise<ApiResponse<any>> {
        return this.http.post<any>({ controller: 'UserRequests', action: `close/${id}` }, {});
    }

    delete(id: string): Promise<ApiResponse<any>> {
        return this.http.post<any>({ controller: 'UserRequests', action: `delete/${id}` }, {});
    }

    getStatusSummaryReport(request: UserRequestStatusSummaryReportRequest): Promise<ApiResponse<UserRequestStatusSummaryReportResponse>> {
        return this.http.post<UserRequestStatusSummaryReportResponse>(
            { controller: 'UserRequests', action: 'status-summary-report' },
            request,
        );
    }

    // ── Messages ──
    getMessages(requestId: string): Promise<ApiResponse<UserRequestMessageResponse[]>> {
        return this.http.get<UserRequestMessageResponse[]>({ controller: 'UserRequests', action: `${requestId}/messages` });
    }

    // Talepte @ ile anılabilecek kişiler (talebi görebilenler). Anılan kişiyi sunucu mesaj metninden bulur ve bildirir.
    getMentionCandidates(requestId: string): Promise<ApiResponse<UserRequestMentionCandidate[]>> {
        return this.http.get<UserRequestMentionCandidate[]>({ controller: 'UserRequests', action: `${requestId}/mention-candidates` });
    }

    // Mesajın metnini düzenler (yalnız destek yöneticisi). Mesaja "düzenlendi" bilgisi ve zamanı yazılır.
    updateMessage(messageId: string, request: UpdateUserRequestMessageRequest): Promise<ApiResponse<UserRequestMessageResponse>> {
        return this.http.post<UserRequestMessageResponse>({ controller: 'UserRequests', action: `messages/${messageId}/update` }, request);
    }

    createMessage(request: CreateUserRequestMessageRequest): Promise<ApiResponse<any>> {
        return this.http.post<any>({ controller: 'UserRequests', action: 'messages' }, request);
    }

    // Mesajı dosyalarıyla (en çok 5) tek istekte gönderir. Sunucu ilk dosyayı mesajın eki yapar, diğerlerini mesajın
    // ardından ayrı ek mesajları olarak kaydeder; dosyalardan biri geçersizse hiçbiri kaydedilmez. İlk dosya "file"
    // alanıyla gider, böylece tek dosya bekleyen eski API sürümü de ilk dosyayı kaydeder.
    createMessageWithFile(request: {
        requestId: string;
        senderUserId: string;
        message?: string;
        file?: File;
        files?: File[];
        isInternal?: boolean;
    }): Promise<ApiResponse<any>> {
        const formData = new FormData();
        formData.append('requestId', request.requestId);
        formData.append('senderUserId', request.senderUserId);
        if (request.isInternal) {
            formData.append('isInternal', 'true');
        }

        if (request.message) {
            formData.append('message', request.message);
        }

        const [firstFile, ...otherFiles] = [...(request.file ? [request.file] : []), ...(request.files ?? [])];
        if (firstFile) {
            formData.append('file', firstFile, firstFile.name);
        }
        otherFiles.forEach(file => formData.append('files', file, file.name));

        return this.http.post<any>({ controller: 'UserRequests', action: 'messages/with-file' }, formData);
    }

    // Mesajın dosya ekini yetkili uçtan indirir; ekler herkese açık bir adreste durmaz, yalnız talebi görebilen
    // kullanıcı indirebilir.
    downloadMessageFile(messageId: string): Promise<Blob> {
        return this.http.getBlob({ controller: 'UserRequests', action: `messages/${messageId}/file` });
    }

    // ── Talep hareketleri (geçmiş, okundu, çözüm onayı, yeniden açma) ──
    getHistory(requestId: string): Promise<ApiResponse<UserRequestHistoryResponse[]>> {
        return this.http.get<UserRequestHistoryResponse[]>({ controller: 'UserRequests', action: `${requestId}/history` });
    }

    // Talep sahibine giden yanıt hatırlatmaları ve sıradaki planlı işlem (yalnız destek yöneticisi)
    getReminders(requestId: string): Promise<ApiResponse<UserRequestRemindersResponse>> {
        return this.http.get<UserRequestRemindersResponse>({ controller: 'UserRequests', action: `${requestId}/reminders` });
    }

    // Şirket kullanıcısı geciken talebini destek ekibine hatırlatır (e-posta + zil); günlük sınırı API uygular
    getCustomerReminder(requestId: string): Promise<ApiResponse<CustomerReminderResponse>> {
        return this.http.get<CustomerReminderResponse>({ controller: 'UserRequests', action: `${requestId}/customer-reminder` });
    }

    sendCustomerReminder(requestId: string): Promise<ApiResponse<CustomerReminderResponse>> {
        return this.http.post<CustomerReminderResponse>({ controller: 'UserRequests', action: `${requestId}/customer-reminder` }, {});
    }

    // Talep sahibine talebin güncel durumunu yeniden bildirir: bilgilendirme e-postası + zil (yalnız destek yöneticisi;
    // listedeki toplu "Bilgilendirme Maili Gönder"). Talep sahibinin adresi yoksa mailQueued false döner.
    async sendStatusInfo(requestId: string): Promise<boolean> {
        const response = await this.http.post<StatusInfoMailResponse>({ controller: 'UserRequests', action: `${requestId}/notify-status` }, {});
        return !!response?.data?.mailQueued;
    }

    // ── Kontrol listesi (talepteki birden çok iş / sorun) ──
    getChecklist(requestId: string): Promise<ApiResponse<UserRequestChecklistItemResponse[]>> {
        return this.http.get<UserRequestChecklistItemResponse[]>({ controller: 'UserRequests', action: `${requestId}/checklist` });
    }

    addChecklistItem(requestId: string, text: string): Promise<ApiResponse<UserRequestChecklistItemResponse>> {
        return this.http.post<UserRequestChecklistItemResponse>({ controller: 'UserRequests', action: `${requestId}/checklist` }, { text });
    }

    updateChecklistItem(itemId: string, text: string): Promise<ApiResponse<UserRequestChecklistItemResponse>> {
        return this.http.post<UserRequestChecklistItemResponse>({ controller: 'UserRequests', action: `checklist/update/${itemId}` }, { text });
    }

    // Yalnız destek yöneticisi
    setChecklistItemCompleted(itemId: string, isCompleted: boolean): Promise<ApiResponse<UserRequestChecklistItemResponse>> {
        return this.http.post<UserRequestChecklistItemResponse>(
            { controller: 'UserRequests', action: `checklist/set-completed/${itemId}` },
            { isCompleted },
        );
    }

    deleteChecklistItem(itemId: string): Promise<ApiResponse<unknown>> {
        return this.http.post<unknown>({ controller: 'UserRequests', action: `checklist/delete/${itemId}` }, {});
    }

    // Karşı taraftan gelen okunmamış mesajları okundu yapar
    markMessagesRead(requestId: string): Promise<ApiResponse<MarkMessagesReadResponse>> {
        return this.http.post<MarkMessagesReadResponse>({ controller: 'UserRequests', action: `${requestId}/messages/mark-read` }, {});
    }

    // Talep sahibi tarafının çözüm onayı: talep kapanır, puan (1-5) ve yorum kaydedilir
    confirmResolution(requestId: string, request: ConfirmResolutionRequest): Promise<ApiResponse<unknown>> {
        return this.http.post<unknown>({ controller: 'UserRequests', action: `${requestId}/confirm-resolution` }, request);
    }

    // Giriş yapanın kendi taleplerindeki durum değişiklikleri. days verilmezse son baktığı andan beri, verilirse son o kadar gün.
    async getMyStatusChanges(days?: number): Promise<RequestStatusChangesResponse> {
        const response = await this.http.get<RequestStatusChangesResponse>({
            controller: 'UserRequests',
            action: 'my-status-changes',
            queryString: days ? `days=${days}` : undefined,
        });
        return { items: response?.data?.items ?? [], checkedDate: response?.data?.checkedDate ?? '' };
    }

    // Bu ana kadarki değişiklikler görüldü: girişteki pencerede yeniden çıkmaz
    async markMyStatusChangesSeen(checkedDate: string): Promise<void> {
        await this.http.post<unknown>({ controller: 'UserRequests', action: 'my-status-changes/seen' }, { checkedDate });
    }

    reopen(requestId: string, request: ReopenUserRequestRequest): Promise<ApiResponse<unknown>> {
        return this.http.post<unknown>({ controller: 'UserRequests', action: `${requestId}/reopen` }, request);
    }
}
