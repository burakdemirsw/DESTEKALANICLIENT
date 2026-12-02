import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { PageTitle } from '@app/components/page-title';
import { RequestStatusesService } from '@/app/core/services/request-statuses.service';
import {
    RequestStatusResponse,
    CreateRequestStatusRequest,
    UpdateRequestStatusRequest,
    REQUEST_STATUS_REMINDER_MAX_DAYS,
} from '@/app/core/models/request-status/request-status.models';
import { AuthStateService } from '@core/services/auth-state.service';
import { RowActions } from '@app/components/row-actions/row-actions';
import { describeHttpError, showToast } from '@/app/utils/feedback';
import { ConfirmModal } from '@app/components/confirm-modal';
import { TranslatePipe } from '@core/i18n/translate.pipe';
import { t } from '@core/i18n/translate';

// Ekle / düzenle penceresinin alanları. Hatırlatma ve otomatik tamamlama anahtarla açılır; kapalıysa API'ye 0 gider.
interface RequestStatusForm {
    name: string;
    description: string;
    order: number;
    colorCode: string;
    isBlocked: boolean;
    notifyRequester: boolean;
    reminderEnabled: boolean;
    reminderAfterDays: number | null;
    autoCloseEnabled: boolean;
    autoCloseAfterDays: number | null;
}

// Anahtar açılınca önerilen süreler (gün)
const DEFAULT_REMINDER_DAYS = 2;
const DEFAULT_AUTO_CLOSE_DAYS = 3;

function emptyForm(): RequestStatusForm {
    return {
        name: '',
        description: '',
        order: 0,
        colorCode: '#64748b',
        isBlocked: false,
        notifyRequester: false,
        reminderEnabled: false,
        reminderAfterDays: DEFAULT_REMINDER_DAYS,
        autoCloseEnabled: true,
        autoCloseAfterDays: DEFAULT_AUTO_CLOSE_DAYS,
    };
}

@Component({
    selector: 'app-request-statuses-page',
    imports: [CommonModule, FormsModule, PageTitle, RowActions, ConfirmModal, TranslatePipe],
    templateUrl: './request-statuses.html',
    styleUrl: './request-statuses.scss',
})
export class RequestStatusesPage implements OnInit {
    statuses: RequestStatusResponse[] = [];
    loading = false;
    showModal = false;
    editMode = false;
    selectedStatus: RequestStatusResponse | null = null;

    // Server-side pagination
    searchTerm = '';
    currentPage = 1;
    pageSize = 10;
    totalCount = 0;
    totalPages = 1;
    totalPagesArray: number[] = [];

    form: RequestStatusForm = emptyForm();
    saving = false;
    readonly reminderMaxDays = REQUEST_STATUS_REMINDER_MAX_DAYS;

    constructor(private statusService: RequestStatusesService, private authStateService: AuthStateService) {}

    ngOnInit(): void {
        this.loadStatuses();
    }

    async loadStatuses(): Promise<void> {
        this.loading = true;
        try {
            const response = await this.statusService.getPaged({ companyId: this.authStateService.profile?.companyId ?? '', pageNumber: this.currentPage, pageSize: this.pageSize, searchTerm: this.searchTerm });
            const paged = response?.data;
            this.statuses = (paged?.items ?? []).sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
            this.totalCount = paged?.totalCount ?? this.statuses.length;
            this.totalPages = paged?.totalPages ?? Math.max(1, Math.ceil(this.totalCount / this.pageSize));
            this.totalPagesArray = Array.from({ length: this.totalPages }, (_, i) => i + 1);
        } catch (err) {
            console.error('RequestStatuses load error:', err);
        } finally {
            this.loading = false;
        }
    }

    onSearchChange(): void {
        this.currentPage = 1;
        this.loadStatuses();
    }

    setPage(page: number): void {
        if (page < 1 || page > this.totalPages) return;
        this.currentPage = page;
        this.loadStatuses();
    }

    private extractArray(response: any): any[] {
        if (Array.isArray(response)) return response;
        if (response?.$values) return response.$values;
        if (response?.data) return Array.isArray(response.data) ? response.data : [response.data];
        if (response?.items) return response.items;
        if (response?.result) return Array.isArray(response.result) ? response.result : [response.result];
        return [];
    }

    openCreate(): void {
        this.editMode = false;
        this.selectedStatus = null;
        this.form = emptyForm();
        this.showModal = true;
    }

    openEdit(status: RequestStatusResponse): void {
        this.editMode = true;
        this.selectedStatus = status;
        const reminderDays = status.reminderAfterDays ?? null;
        const autoCloseDays = status.autoCloseAfterDays ?? null;
        this.form = {
            name: status.name,
            description: status.description,
            order: status.order ?? 0,
            colorCode: status.colorCode ?? '#64748b',
            isBlocked: status.isBlocked ?? false,
            notifyRequester: status.notifyRequester ?? false,
            reminderEnabled: !!reminderDays,
            reminderAfterDays: reminderDays || DEFAULT_REMINDER_DAYS,
            // Hatırlatma kapalı durumda anahtar açılınca otomatik tamamlama önerilen süreyle gelir
            autoCloseEnabled: reminderDays ? !!autoCloseDays : true,
            autoCloseAfterDays: autoCloseDays || DEFAULT_AUTO_CLOSE_DAYS,
        };
        this.showModal = true;
    }

    // Tablodaki "Hatırlatma" kolonu: "2 gün · 3 gün sonra tamamlanır"
    reminderLabel(status: RequestStatusResponse): string {
        if (!status.reminderAfterDays) return '';
        return status.autoCloseAfterDays
            ? t('{days} gün · {closeDays} gün sonra tamamlanır', { days: status.reminderAfterDays, closeDays: status.autoCloseAfterDays })
            : t('{days} gün', { days: status.reminderAfterDays });
    }

    get reminderDaysError(): string {
        return this.form.reminderEnabled ? this.daysError(this.form.reminderAfterDays) : '';
    }

    get autoCloseDaysError(): string {
        return this.form.reminderEnabled && this.form.autoCloseEnabled ? this.daysError(this.form.autoCloseAfterDays) : '';
    }

    get canSave(): boolean {
        return !this.saving && !this.reminderDaysError && !this.autoCloseDaysError;
    }

    private daysError(value: number | null): string {
        const days = Number(value);
        if (value === null || !Number.isInteger(days) || days < 1 || days > this.reminderMaxDays) {
            return t('1 ile {max} arasında tam gün girin.', { max: this.reminderMaxDays });
        }
        return '';
    }

    // Kapalı anahtar 0 olarak gider (API'de kapalı demektir)
    private reminderPayload(): { reminderAfterDays: number; autoCloseAfterDays: number } {
        const reminderAfterDays = this.form.reminderEnabled ? Number(this.form.reminderAfterDays) : 0;
        const autoCloseAfterDays = this.form.reminderEnabled && this.form.autoCloseEnabled ? Number(this.form.autoCloseAfterDays) : 0;
        return { reminderAfterDays, autoCloseAfterDays };
    }

    async save(): Promise<void> {
        if (!this.canSave) return;
        this.saving = true;
        try {
            if (this.editMode && this.selectedStatus) {
                const req: UpdateRequestStatusRequest = {
                    name: this.form.name,
                    description: this.form.description,
                    order: Number(this.form.order) || 0,
                    colorCode: this.form.colorCode,
                    isBlocked: this.form.isBlocked,
                    notifyRequester: this.form.notifyRequester,
                    ...this.reminderPayload(),
                };
                await this.statusService.update(this.selectedStatus.id, req);
            } else {
                const req: CreateRequestStatusRequest = {
                    name: this.form.name,
                    description: this.form.description,
                    order: Number(this.form.order) || 0,
                    colorCode: this.form.colorCode,
                    notifyRequester: this.form.notifyRequester,
                    ...this.reminderPayload(),
                };
                await this.statusService.create(req);
            }
            this.showModal = false;
            await this.loadStatuses();
        } catch (err) {
            console.error('Save error:', err);
            const httpError = err as { status?: number; error?: unknown } | null;
            if (httpError?.status === 400 && JSON.stringify(httpError.error)?.includes('No route matches')) {
                this.showModal = false;
                await this.loadStatuses();
                return;
            }
            showToast('error', describeHttpError(err) || t('Kaydedilemedi.'));
        } finally {
            this.saving = false;
        }
    }

    // Silme onayı sayfa içi modalda sorulur (tarayıcının confirm penceresi yerine)
    pendingDelete: RequestStatusResponse | null = null;
    deleting = false;

    deleteStatus(status: RequestStatusResponse): void {
        this.pendingDelete = status;
    }

    cancelDelete(): void {
        if (!this.deleting) this.pendingDelete = null;
    }

    async confirmDelete(): Promise<void> {
        const status = this.pendingDelete;
        if (!status || this.deleting) return;

        this.deleting = true;
        try {
            await this.statusService.delete(status.id);
            this.pendingDelete = null;
            showToast('success', t('Durum silindi.'));
            await this.loadStatuses();
        } catch (err) {
            console.error('Delete error:', err);
            showToast('error', describeHttpError(err) || t('Durum silinemedi.'));
        } finally {
            this.deleting = false;
        }
    }

    closeModal(): void {
        this.showModal = false;
    }
}
