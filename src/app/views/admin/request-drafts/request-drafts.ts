import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { RowActions } from '@app/components/row-actions/row-actions';
import { ConfirmModal } from '@app/components/confirm-modal';
import { RequestApplicationsService } from '@core/services/request-applications.service';
import { RequestDraftService } from '@core/services/request-draft.service';
import { AuthStateService } from '@core/services/auth-state.service';
import { UserMenuService } from '@core/services/user-menu.service';
import { UserRequestDraftResponse } from '@core/models/user-request/user-request-draft.models';
import { describeHttpError, showToast } from '@/app/utils/feedback';
import { formatDateTime, getRelativeTimeLabel } from '@/app/utils/support-request.utils';
import { TranslatePipe } from '@core/i18n/translate.pipe';
import { t } from '@core/i18n/translate';

// Taslaklar: gönderilmeden çıkılan yeni talep formları. Herkes yalnız kendi taslaklarını görür.
@Component({
    selector: 'app-request-drafts-page',
    imports: [FormsModule, RouterLink, RowActions, ConfirmModal, TranslatePipe],
    templateUrl: './request-drafts.html',
})
export class RequestDraftsPage implements OnInit {
    readonly formatDate = formatDateTime;
    readonly relativeTime = getRelativeTimeLabel;

    loading = true;
    loadError = '';
    items: UserRequestDraftResponse[] = [];
    private applicationNames = new Map<string, string>();

    filterText = '';
    filteredItems: UserRequestDraftResponse[] = [];
    pagedItems: UserRequestDraftResponse[] = [];
    currentPage = 1;
    pageSize = 10;
    totalPages = 1;
    totalPagesArray: number[] = [];

    deleteTarget: UserRequestDraftResponse | null = null;
    deleting = false;

    constructor(
        private draftService: RequestDraftService,
        private applicationsService: RequestApplicationsService,
        private authStateService: AuthStateService,
        private userMenuService: UserMenuService,
    ) {}

    ngOnInit(): void {
        this.load();
    }

    async load(): Promise<void> {
        this.loading = true;
        this.loadError = '';
        try {
            // Sekme kapandığı için formda kalan yazılar da taslaklara geçer
            await this.draftService.saveToDrafts(this.userMenuService.getUserIdFromToken() ?? '').catch(() => false);
            const [items] = await Promise.all([this.draftService.getDrafts(), this.loadApplicationNames()]);
            this.items = items;
        } catch (err) {
            this.items = [];
            this.loadError = describeHttpError(err) || t('Taslaklar yüklenemedi.');
        } finally {
            this.loading = false;
            this.applyFilterAndPaging();
        }
    }

    // Uygulama adları gelmezse kolon boş kalır
    private async loadApplicationNames(): Promise<void> {
        try {
            const response = await this.applicationsService.getPaged({
                companyId: this.authStateService.profile?.companyId ?? '', pageNumber: 1, pageSize: 1000,
            });
            this.applicationNames = new Map((response?.data?.items ?? []).map(item => [item.id, item.applicationName ?? '']));
        } catch {
            this.applicationNames.clear();
        }
    }

    applicationName(item: UserRequestDraftResponse): string {
        return this.applicationNames.get(item.applicationId ?? '') ?? '';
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
        const term = this.filterText.trim().toLocaleLowerCase('tr');
        this.filteredItems = term
            ? this.items.filter(item => `${item.subject} ${item.description} ${this.applicationName(item)}`.toLocaleLowerCase('tr').includes(term))
            : this.items;
        this.totalPages = Math.max(1, Math.ceil(this.filteredItems.length / this.pageSize));
        this.currentPage = Math.min(this.currentPage, this.totalPages);
        this.totalPagesArray = Array.from({ length: this.totalPages }, (_, i) => i + 1);
        const start = (this.currentPage - 1) * this.pageSize;
        this.pagedItems = this.filteredItems.slice(start, start + this.pageSize);
    }

    async confirmDelete(): Promise<void> {
        const target = this.deleteTarget;
        if (!target || this.deleting) return;
        this.deleting = true;
        try {
            await this.draftService.deleteDraft(target.id);
            this.items = this.items.filter(item => item.id !== target.id);
            this.applyFilterAndPaging();
            this.deleteTarget = null;
            showToast('success', t('Taslak silindi.'));
        } catch (err) {
            showToast('error', describeHttpError(err) || t('Taslak silinemedi.'));
        } finally {
            this.deleting = false;
        }
    }
}
