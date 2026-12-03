import { Injectable } from '@angular/core';
import { CHECKLIST_MAX_ITEMS } from '@/app/utils/request-checklist';
import { SaveUserRequestDraftRequest, UserRequestDraftResponse } from '../models/user-request/user-request-draft.models';
import { HttpClientService } from './http-client.service';

export interface RequestDraft {
    // Taslaklar'dan açıldıysa taslağın id'si; yeni formda boştur
    id?: string;
    applicationId: string;
    // Uygulamanın hata alanı (isteğe bağlı; eski taslaklarda yoktur)
    applicationAreaId?: string;
    categoryId: string;
    subject: string;
    description: string;
    // Sorunun yaşandığı sayfanın adresi (isteğe bağlı; eski taslaklarda yoktur)
    pageUrl?: string;
    // Kontrol listesi maddeleri (isteğe bağlı; eski taslaklarda yoktur)
    checklistItems?: string[];
    savedAt: string;
}

const DRAFT_KEY_PREFIX = 'supportRequestDraft:';

// Yeni talep formunun taslağı. Yazılırken tarayıcıda tutulur (load / save / clear; sekme kapansa da kaybolmaz), form
// gönderilmeden kapanınca Taslaklar'a kaydedilir (saveToDrafts) ve tarayıcıdaki kopya silinir. Dosya eki saklanmaz.
@Injectable({ providedIn: 'root' })
export class RequestDraftService {
    private savingToDrafts = false;

    constructor(private http: HttpClientService) {}

    // ── Taslaklar (hesapta) ──
    async getDrafts(): Promise<UserRequestDraftResponse[]> {
        const response = await this.http.get<UserRequestDraftResponse[]>({ controller: 'UserRequestDrafts' });
        return response?.data ?? [];
    }

    async deleteDraft(id: string): Promise<void> {
        await this.http.post<unknown>({ controller: 'UserRequestDrafts', action: `delete/${id}` }, {});
    }

    // Tarayıcıda kalan formu Taslaklar'a kaydeder; kaydedilecek bir şey yoksa false. Kaydedilemezse hata fırlatır ve form
    // tarayıcıda kalır (yeni talep formu sonraki açılışta onu geri yükler).
    async saveToDrafts(userId: string): Promise<boolean> {
        const draft = this.load(userId);
        if (!draft || this.savingToDrafts) return false;

        const stored = localStorage.getItem(DRAFT_KEY_PREFIX + userId);
        const request: SaveUserRequestDraftRequest = {
            id: draft.id || null,
            applicationId: draft.applicationId || null,
            applicationAreaId: draft.applicationAreaId || null,
            categoryId: draft.categoryId || null,
            subject: draft.subject,
            description: draft.description,
            pageUrl: draft.pageUrl ?? '',
            checklistItems: draft.checklistItems ?? [],
        };
        this.savingToDrafts = true;
        try {
            await this.http.post<UserRequestDraftResponse>({ controller: 'UserRequestDrafts' }, request);
            // Bu arada yeni bir form yazılmaya başlandıysa onun kopyası silinmez
            if (localStorage.getItem(DRAFT_KEY_PREFIX + userId) === stored) this.clear(userId);
            return true;
        } finally {
            this.savingToDrafts = false;
        }
    }

    // Kaydedilmemiş form: Taslaklar'a kaydedilemediği için tarayıcıda kalan
    loadUnsaved(userId: string): RequestDraft | null {
        return this.savingToDrafts ? null : this.load(userId);
    }

    // ── Tarayıcıdaki kopya ──
    load(userId: string): RequestDraft | null {
        if (!userId) return null;
        try {
            const raw = localStorage.getItem(DRAFT_KEY_PREFIX + userId);
            if (!raw) return null;
            const draft = JSON.parse(raw) as Partial<RequestDraft>;
            const result: RequestDraft = {
                id: typeof draft.id === 'string' ? draft.id : '',
                applicationId: typeof draft.applicationId === 'string' ? draft.applicationId : '',
                applicationAreaId: typeof draft.applicationAreaId === 'string' ? draft.applicationAreaId : '',
                categoryId: typeof draft.categoryId === 'string' ? draft.categoryId : '',
                subject: typeof draft.subject === 'string' ? draft.subject : '',
                description: typeof draft.description === 'string' ? draft.description : '',
                pageUrl: typeof draft.pageUrl === 'string' ? draft.pageUrl : '',
                checklistItems: Array.isArray(draft.checklistItems)
                    ? draft.checklistItems.filter((item): item is string => typeof item === 'string').slice(0, CHECKLIST_MAX_ITEMS)
                    : [],
                savedAt: typeof draft.savedAt === 'string' ? draft.savedAt : '',
            };
            return this.hasContent(result) ? result : null;
        } catch {
            return null;
        }
    }

    save(userId: string, draft: Omit<RequestDraft, 'savedAt'>): void {
        if (!userId) return;
        const value: RequestDraft = { ...draft, savedAt: new Date().toISOString() };
        try {
            if (this.hasContent(value)) {
                localStorage.setItem(DRAFT_KEY_PREFIX + userId, JSON.stringify(value));
            } else {
                localStorage.removeItem(DRAFT_KEY_PREFIX + userId);
            }
        } catch {
            // Tarayıcı depolaması dolu / kapalıysa taslak saklanmaz; form çalışmaya devam eder.
        }
    }

    clear(userId: string): void {
        if (!userId) return;
        try {
            localStorage.removeItem(DRAFT_KEY_PREFIX + userId);
        } catch {
            // yok sayılır
        }
    }

    // Yalnız uygulama seçilmiş boş form taslak sayılmaz
    private hasContent(draft: Pick<RequestDraft, 'subject' | 'description' | 'pageUrl' | 'checklistItems'>): boolean {
        return !!(draft.subject.trim() || draft.description.trim() || draft.pageUrl?.trim() || draft.checklistItems?.length);
    }
}
