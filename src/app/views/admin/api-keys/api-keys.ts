import { Component, HostListener, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { RowActions } from '@app/components/row-actions/row-actions';
import { ConfirmModal } from '@app/components/confirm-modal';
import { ApiKeysService } from '@core/services/api-keys.service';
import { ClipboardService } from '@core/services/clipboard.service';
import { SupportRoleService } from '@core/services/support-role.service';
import { UrlQueryStateService } from '@core/services/url-query-state.service';
import { ApiKeyCandidateResponse, ApiKeyResponse, CreatedApiKeyResponse } from '@core/models/api-key/api-key.models';
import { API_KEY_NAME_MAX_LENGTH, API_MAX_DAILY_LIMIT, API_MAX_MINUTE_LIMIT } from '@/app/utils/api-key';
import { describeHttpError, showToast } from '@/app/utils/feedback';
import { formatDateTime } from '@/app/utils/support-request.utils';
import { t } from '@core/i18n/translate';
import { appLocale } from '@core/i18n/language';
import { TranslatePipe } from '@core/i18n/translate.pipe';

/**
 * API Anahtarları: talepleri kendi sistemine çekecek firmanın key + secret'ı. Firma yöneticisi tüm şirketler ya da tek bir
 * müşteri şirketi için, şirket kullanıcısı yalnız kendi şirketi için anahtar açar. Secret yalnız açılınca gösterilir.
 */
@Component({
    selector: 'app-api-keys-page',
    imports: [FormsModule, RouterLink, RowActions, ConfirmModal, TranslatePipe],
    templateUrl: './api-keys.html',
    styleUrl: './api-keys.scss',
})
export class ApiKeysPage implements OnInit {
    readonly maxNameLength = API_KEY_NAME_MAX_LENGTH;
    readonly maxMinuteLimit = API_MAX_MINUTE_LIMIT;
    readonly maxDailyLimit = API_MAX_DAILY_LIMIT;
    readonly formatDateTime = formatDateTime;

    isFirmAdmin = false;
    loading = false;
    loadError = '';
    items: ApiKeyResponse[] = [];

    // DataTable
    filterText = '';
    filteredItems: ApiKeyResponse[] = [];
    pagedItems: ApiKeyResponse[] = [];
    currentPage = 1;
    pageSize = 10;
    totalPages = 1;
    totalPagesArray: number[] = [];

    // Yeni anahtar; oluşunca aynı pencere key + secret'ı gösterir
    showModal = false;
    form = { name: '', scope: '', targetUserId: '' };
    candidates: ApiKeyCandidateResponse[] = [];
    companies: ApiKeyCandidateResponse[] = [];
    saving = false;
    modalError = '';
    created: CreatedApiKeyResponse | null = null;

    // İstek sınırı (yalnız firma yöneticisi); sayı alanı boşaltılınca değer null olur
    limitTarget: ApiKeyResponse | null = null;
    limitForm: { minuteLimit: number | null; dailyLimit: number | null } = { minuteLimit: null, dailyLimit: null };
    limitSaving = false;

    deleteTarget: ApiKeyResponse | null = null;
    deleting = false;

    constructor(
        private service: ApiKeysService,
        private clipboardService: ClipboardService,
        private supportRoleService: SupportRoleService,
        private urlState: UrlQueryStateService,
        private route: ActivatedRoute,
    ) {}

    async ngOnInit(): Promise<void> {
        this.filterText = this.urlState.read(this.route, 'q');
        const page = Number(this.urlState.read(this.route, 'page'));
        this.currentPage = Number.isInteger(page) && page > 0 ? page : 1;
        this.isFirmAdmin = (await this.supportRoleService.getCurrentRoles()).isFirmAdmin;
        await this.load();
    }

    async load(): Promise<void> {
        this.loading = true;
        this.loadError = '';
        try {
            this.items = await this.service.getAll();
        } catch (err) {
            this.items = [];
            this.loadError = describeHttpError(err) || t('API anahtarları yüklenemedi.');
        } finally {
            this.loading = false;
            this.applyFilterAndPaging();
        }
    }

    applyFilterAndPaging(): void {
        const query = this.filterText.trim().toLocaleLowerCase('tr-TR');
        this.filteredItems = this.items.filter(item =>
            [item.name, item.keyId, item.companyName, item.userName].some(value => value?.toLocaleLowerCase('tr-TR').includes(query)),
        );
        this.totalPages = Math.max(1, Math.ceil(this.filteredItems.length / this.pageSize));
        // Adresteki sayfa artık yoksa ilk sayfa açılır
        if (this.currentPage > this.totalPages) this.currentPage = 1;
        this.totalPagesArray = Array.from({ length: this.totalPages }, (_, i) => i + 1);
        const start = (this.currentPage - 1) * this.pageSize;
        this.pagedItems = this.filteredItems.slice(start, start + this.pageSize);
        this.urlState.write(this.route, {
            q: this.filterText.trim(),
            page: this.currentPage > 1 ? this.currentPage : null,
        });
    }

    onFilterChange(): void {
        this.currentPage = 1;
        this.applyFilterAndPaging();
    }

    setPage(page: number): void {
        if (page < 1 || page > this.totalPages || page === this.currentPage) return;
        this.currentPage = page;
        this.applyFilterAndPaging();
    }

    // Seçilen şirketin kullanıcıları
    get scopeUsers(): ApiKeyCandidateResponse[] {
        return this.candidates.filter(candidate => candidate.companyId === this.form.scope);
    }

    get canSave(): boolean {
        return !this.saving && !!this.form.name.trim();
    }

    async openCreate(): Promise<void> {
        this.form = { name: '', scope: '', targetUserId: '' };
        this.modalError = '';
        this.created = null;
        this.showModal = true;
        if (!this.isFirmAdmin) return;
        try {
            this.candidates = await this.service.getCandidates();
            this.companies = this.candidates.filter(
                (candidate, index, all) => all.findIndex(other => other.companyId === candidate.companyId) === index,
            );
        } catch (err) {
            this.modalError = describeHttpError(err) || t('Müşteri şirketleri yüklenemedi.');
        }
    }

    onScopeChange(): void {
        this.form.targetUserId = this.scopeUsers[0]?.userId ?? '';
    }

    async create(): Promise<void> {
        if (!this.canSave) return;
        this.saving = true;
        this.modalError = '';
        try {
            this.created = await this.service.create({
                name: this.form.name.trim(),
                targetUserId: this.form.targetUserId || null,
            });
            await this.load();
        } catch (err) {
            this.modalError = describeHttpError(err) || t('API anahtarı oluşturulamadı.');
        } finally {
            this.saving = false;
        }
    }

    closeModal(): void {
        if (this.saving) return;
        this.showModal = false;
        this.created = null;
    }

    limitText(item: ApiKeyResponse): string {
        const daily = item.dailyLimit
            ? t('{count} / gün', { count: item.dailyLimit.toLocaleString(appLocale()) })
            : t('günlük sınırsız');
        return `${t('{count} / dk', { count: item.minuteLimit })} · ${daily}`;
    }

    openLimits(item: ApiKeyResponse): void {
        this.limitForm = { minuteLimit: item.minuteLimit, dailyLimit: item.dailyLimit };
        this.limitTarget = item;
    }

    closeLimits(): void {
        if (!this.limitSaving) this.limitTarget = null;
    }

    limitError(value: number | null, min: number, max: number): string {
        return value !== null && Number.isInteger(value) && value >= min && value <= max
            ? ''
            : t('{min} ile {max} arasında bir tam sayı yazın.', { min, max: max.toLocaleString(appLocale()) });
    }

    async saveLimits(): Promise<void> {
        const target = this.limitTarget;
        const { minuteLimit, dailyLimit } = this.limitForm;
        if (!target || this.limitSaving || minuteLimit === null || dailyLimit === null) return;
        if (this.limitError(minuteLimit, 1, this.maxMinuteLimit) || this.limitError(dailyLimit, 0, this.maxDailyLimit)) return;
        this.limitSaving = true;
        try {
            await this.service.updateLimits(target.id, { minuteLimit, dailyLimit });
            this.limitTarget = null;
            showToast('success', t('İstek sınırı kaydedildi.'));
            await this.load();
        } catch (err) {
            showToast('error', describeHttpError(err) || t('İstek sınırı kaydedilemedi.'));
        } finally {
            this.limitSaving = false;
        }
    }

    async copy(text: string): Promise<void> {
        try {
            await this.clipboardService.copyText(text);
            showToast('success', t('Kopyalandı.'));
        } catch {
            showToast('error', t('Kopyalanamadı.'));
        }
    }

    async confirmDelete(): Promise<void> {
        const target = this.deleteTarget;
        if (!target || this.deleting) return;
        this.deleting = true;
        try {
            await this.service.delete(target.id);
            this.deleteTarget = null;
            showToast('success', t('API anahtarı silindi.'));
            await this.load();
        } catch (err) {
            showToast('error', describeHttpError(err) || t('API anahtarı silinemedi.'));
        } finally {
            this.deleting = false;
        }
    }

    // Secret bir daha gösterilmez: ekrandayken Esc pencereyi kapatmaz
    @HostListener('document:keydown.escape')
    onEscape(): void {
        if (this.showModal && !this.created) this.closeModal();
        this.closeLimits();
    }
}
