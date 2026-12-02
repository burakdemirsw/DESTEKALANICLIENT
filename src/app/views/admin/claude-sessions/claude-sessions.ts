import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { PageTitle } from '@app/components/page-title';
import { RowActions } from '@app/components/row-actions/row-actions';
import { ClaudeSendModal } from '@app/components/claude-send-modal/claude-send-modal';
import { ClaudeLinksModal } from '@app/components/claude-links-modal/claude-links-modal';
import { ClaudeSessionsService } from '@core/services/claude-sessions.service';
import { ClaudeOption, ClaudeSessionResponse } from '@core/models/claude-session/claude-session.models';
import { CLAUDE_STATUS_TEXT } from '@/app/utils/claude-session';
import { formatDateTime } from '@/app/utils/support-request.utils';
import { describeHttpError } from '@/app/utils/feedback';
import { TranslatePipe } from '@core/i18n/translate.pipe';
import { t } from '@core/i18n/translate';

// Listedeki durumlar ve köprünün durumu bu aralıkla yenilenir
const REFRESH_INTERVAL_MS = 10000;

// Claude Oturumları: yöneticinin Claude Code'a gönderdiği talepler. Oturumu yalnız açan yönetici görür; Claude
// yöneticinin bilgisayarındaki köprü programında çalışır (köprü kapalıysa "çevrimdışı" görünür).
@Component({
    selector: 'app-claude-sessions-page',
    imports: [FormsModule, RouterModule, PageTitle, RowActions, ClaudeSendModal, ClaudeLinksModal, TranslatePipe],
    templateUrl: './claude-sessions.html',
})
export class ClaudeSessionsPage implements OnInit, OnDestroy {
    readonly statusText = CLAUDE_STATUS_TEXT;

    items: ClaudeSessionResponse[] = [];
    loading = false;
    loadError = '';
    workerOnline: boolean | null = null;
    showSendModal = false;
    showLinksModal = false;

    filterText = '';
    filteredItems: ClaudeSessionResponse[] = [];
    pagedItems: ClaudeSessionResponse[] = [];
    currentPage = 1;
    pageSize = 10;
    totalPages = 1;
    totalPagesArray: number[] = [];

    private projects: ClaudeOption[] = [];
    private models: ClaudeOption[] = [];
    private refreshTimer: ReturnType<typeof setInterval> | null = null;

    constructor(private claudeSessionsService: ClaudeSessionsService, private router: Router) {}

    ngOnInit(): void {
        this.load(true);
        this.refreshTimer = setInterval(() => this.load(false), REFRESH_INTERVAL_MS);
    }

    ngOnDestroy(): void {
        if (this.refreshTimer) clearInterval(this.refreshTimer);
    }

    async load(showSpinner: boolean): Promise<void> {
        if (showSpinner) this.loading = true;
        try {
            const [sessions, worker] = await Promise.all([
                this.claudeSessionsService.getSessions(),
                this.claudeSessionsService.getWorker(),
            ]);
            this.items = this.extractArray<ClaudeSessionResponse>(sessions.data);
            this.workerOnline = !!worker.data?.online;
            this.projects = worker.data?.projects ?? [];
            this.models = worker.data?.models ?? [];
            this.loadError = '';
            this.applyFilterAndPaging();
        } catch (err) {
            // Arka plandaki yenileme hatası listeyi silmez
            if (showSpinner) this.loadError = describeHttpError(err) || t('Oturumlar yüklenemedi.');
        } finally {
            this.loading = false;
        }
    }

    onFilterChange(): void {
        this.currentPage = 1;
        this.applyFilterAndPaging();
    }

    setPage(page: number): void {
        if (page < 1 || page > this.totalPages) return;
        this.currentPage = page;
        this.applyFilterAndPaging();
    }

    applyFilterAndPaging(): void {
        const term = this.filterText.trim().toLocaleLowerCase('tr-TR');
        this.filteredItems = term
            ? this.items.filter(item =>
                [item.title, item.requestNo, this.projectName(item), this.modelName(item)]
                    .some(value => (value ?? '').toLocaleLowerCase('tr-TR').includes(term)))
            : this.items;

        this.totalPages = Math.max(1, Math.ceil(this.filteredItems.length / this.pageSize));
        this.currentPage = Math.min(this.currentPage, this.totalPages);
        this.totalPagesArray = Array.from({ length: this.totalPages }, (_, index) => index + 1);
        const start = (this.currentPage - 1) * this.pageSize;
        this.pagedItems = this.filteredItems.slice(start, start + this.pageSize);
    }

    projectName(item: ClaudeSessionResponse): string {
        return this.projects.find(project => project.id === item.projectKey)?.name ?? item.projectKey;
    }

    modelName(item: ClaudeSessionResponse): string {
        return this.models.find(model => model.id === item.model)?.name ?? item.model;
    }

    formatDate(value: string): string {
        return formatDateTime(value);
    }

    onCreated(session: ClaudeSessionResponse): void {
        this.showSendModal = false;
        this.router.navigate(['/admin/claude-sessions', session.id]);
    }

    private extractArray<T>(response: unknown): T[] {
        if (Array.isArray(response)) return response as T[];

        if (response && typeof response === 'object') {
            const r = response as { $values?: unknown; data?: unknown; items?: unknown; result?: unknown };

            if (Array.isArray(r.$values)) return r.$values as T[];
            if (Array.isArray(r.data)) return r.data as T[];
            if (r.data !== undefined) return [r.data as T];
            if (Array.isArray(r.items)) return r.items as T[];
            if (Array.isArray(r.result)) return r.result as T[];
            if (r.result !== undefined) return [r.result as T];
        }

        return [];
    }
}
