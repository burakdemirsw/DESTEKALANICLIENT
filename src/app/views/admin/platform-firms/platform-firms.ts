import { Component, HostListener, OnInit } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { RowActions } from '@app/components/row-actions/row-actions';
import { ConfirmModal } from '@app/components/confirm-modal';
import { PlanUsage } from '@app/components/plan-usage/plan-usage';
import { PlatformTenantsService } from '@core/services/platform-tenants.service';
import { UrlQueryStateService } from '@core/services/url-query-state.service';
import { PlatformPlanOption, PlatformTenant } from '@core/models/tenant-plan/tenant-plan.models';
import { describeHttpError, showToast } from '@/app/utils/feedback';
import { planDisplayName } from '@/app/utils/tenant-plan';
import { pickLanguage } from '@/app/utils/site-content';
import { TranslatePipe } from '@core/i18n/translate.pipe';
import { t } from '@core/i18n/translate';

interface PlanForm {
    planId: string;
    // yyyy-MM-dd (input type="date"); boş = dönem bitişi yok
    planEndDate: string;
}

/**
 * Platform yönetimi > Abone Firmalar (A11; yalnız Platform Yöneticisi, yetkiyi API verir): uygulamaya abone firmalar,
 * planları, kullanımları ve talep hareketleri. Ödeme şimdilik havale olduğu için plan buradan elle verilir; Sınırsız
 * plan yalnız ürün sahibinin firmasına verilir, ürün sahibinin firması engellenmez (API de reddeder).
 * Firma sayısı az olduğu için liste bir kez alınır, arama ve sayfalama tarayıcıda yapılır.
 */
@Component({
    selector: 'app-platform-firms-page',
    imports: [DatePipe, FormsModule, RowActions, ConfirmModal, PlanUsage, TranslatePipe],
    templateUrl: './platform-firms.html',
    styleUrl: './platform-firms.scss',
})
export class PlatformFirmsPage implements OnInit {
    loading = false;
    loadError = '';
    items: PlatformTenant[] = [];
    plans: PlatformPlanOption[] = [];

    // DataTable
    filterText = '';
    filteredItems: PlatformTenant[] = [];
    pagedItems: PlatformTenant[] = [];
    currentPage = 1;
    pageSize = 10;
    totalPages = 1;
    totalPagesArray: number[] = [];

    // Plan değiştirme
    planTarget: PlatformTenant | null = null;
    planForm: PlanForm = { planId: '', planEndDate: '' };
    savingPlan = false;
    planError = '';

    // Engelle / engeli kaldır onayı
    blockTarget: PlatformTenant | null = null;
    blocking = false;

    constructor(
        private service: PlatformTenantsService,
        private urlState: UrlQueryStateService,
        private route: ActivatedRoute,
    ) {}

    async ngOnInit(): Promise<void> {
        this.filterText = this.urlState.read(this.route, 'q');
        const page = Number(this.urlState.read(this.route, 'page'));
        this.currentPage = Number.isInteger(page) && page > 0 ? page : 1;
        await this.load();
    }

    async load(): Promise<void> {
        this.loading = true;
        this.loadError = '';
        try {
            [this.items, this.plans] = await Promise.all([this.service.getAll(), this.service.getPlans()]);
        } catch (err) {
            this.items = [];
            this.loadError = describeHttpError(err) || t('Firmalar yüklenemedi.');
        } finally {
            this.loading = false;
            this.applyFilterAndPaging();
        }
    }

    applyFilterAndPaging(): void {
        const query = this.filterText.trim().toLocaleLowerCase();
        this.filteredItems = query
            ? this.items.filter(item =>
                  [item.name, item.slug, item.managerEmail ?? ''].some(value => value.toLocaleLowerCase().includes(query)))
            : [...this.items];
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

    planName(item: PlatformTenant): string {
        return planDisplayName(item.usage);
    }

    optionName(option: PlatformPlanOption): string {
        return pickLanguage(option.name, option.nameEn);
    }

    // Sınırsız plan yalnız ürün sahibinin firmasına verilir
    planOptionsFor(item: PlatformTenant): PlatformPlanOption[] {
        return this.plans.filter(option => option.isForSale || item.isOwner);
    }

    // ── Plan değiştirme ──

    openPlan(item: PlatformTenant): void {
        this.planTarget = item;
        this.planForm = { planId: item.planId ?? '', planEndDate: item.usage.planEndDate?.slice(0, 10) ?? '' };
        this.planError = '';
    }

    closePlan(): void {
        if (!this.savingPlan) this.planTarget = null;
    }

    get planFormError(): string {
        if (!this.planForm.planId) return t('Plan seçin.');
        if (this.planForm.planEndDate && Number.isNaN(Date.parse(this.planForm.planEndDate))) return t('Geçerli bir tarih girin.');
        return '';
    }

    async savePlan(): Promise<void> {
        const target = this.planTarget;
        if (!target || this.savingPlan || this.planFormError) return;
        this.savingPlan = true;
        this.planError = '';
        try {
            await this.service.setPlan(target.id, {
                planId: this.planForm.planId,
                planEndDate: this.planForm.planEndDate || null,
            });
            this.planTarget = null;
            showToast('success', t('{firm} firmasının planı güncellendi.', { firm: target.name }));
            await this.load();
        } catch (err) {
            this.planError = describeHttpError(err) || t('Plan kaydedilemedi.');
        } finally {
            this.savingPlan = false;
        }
    }

    // ── Engelle / engeli kaldır ──

    askBlock(item: PlatformTenant): void {
        this.blockTarget = item;
    }

    cancelBlock(): void {
        if (!this.blocking) this.blockTarget = null;
    }

    get blockTitle(): string {
        return this.blockTarget?.isBlocked ? t('Engeli Kaldır') : t('Firmayı Engelle');
    }

    get blockMessage(): string {
        const target = this.blockTarget;
        if (!target) return '';
        return target.isBlocked
            ? t('{firm} firmasının kullanıcıları yeniden giriş yapabilecek, zamanlı görevleri çalışacak.', { firm: target.name })
            : t('{firm} firmasının hiçbir kullanıcısı (müşterileri dahil) giriş yapamayacak, zamanlı görevleri ve e-postaları duracak. Veriler silinmez.', { firm: target.name });
    }

    async confirmBlock(): Promise<void> {
        const target = this.blockTarget;
        if (!target || this.blocking) return;
        this.blocking = true;
        try {
            await this.service.setBlocked(target.id, { isBlocked: !target.isBlocked });
            this.blockTarget = null;
            showToast('success', target.isBlocked ? t('Firmanın engeli kaldırıldı.') : t('Firma engellendi.'));
            await this.load();
        } catch (err) {
            showToast('error', describeHttpError(err) || t('İşlem tamamlanamadı.'));
        } finally {
            this.blocking = false;
        }
    }

    @HostListener('document:keydown.escape')
    onEscape(): void {
        this.closePlan();
    }
}
