import { Component, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { RowActions } from '@app/components/row-actions/row-actions';
import { ConfirmModal } from '@app/components/confirm-modal';
import { CompanyContactModal, CompanyOption } from '@app/components/company-contact-modal/company-contact-modal';
import { CompanyContactsService } from '@core/services/company-contacts.service';
import { ContactTypesService } from '@core/services/contact-types.service';
import { CompaniesService } from '@core/services/companies.service';
import { AuthStateService } from '@core/services/auth-state.service';
import { UrlQueryStateService } from '@core/services/url-query-state.service';
import { CompanyContactResponse } from '@core/models/company-contact/company-contact.models';
import { ContactTypeResponse } from '@core/models/contact-type/contact-type.models';
import { Company } from '@core/models/customer/company.models';
import { PagedResult } from '@core/models/pagination.model';
import { describeHttpError, showToast } from '@/app/utils/feedback';
import { TranslatePipe } from '@core/i18n/translate.pipe';
import { t } from '@core/i18n/translate';

const SEARCH_DEBOUNCE_MS = 400;

// Şirketlerin iletişim bilgileri (AnyDesk No, Telefon No vb.): şirkete / tipe göre süzülür, eklenir, düzenlenir,
// silinir. Aynı bilgiler talep detayındaki İletişim Bilgileri panelinden de girilir. Yalnız yönetici.
@Component({
    selector: 'app-company-contacts-page',
    imports: [CommonModule, FormsModule, RouterModule, RowActions, ConfirmModal, CompanyContactModal, TranslatePipe],
    templateUrl: './company-contacts.html',
    styleUrl: './company-contacts.scss',
})
export class CompanyContactsPage implements OnInit, OnDestroy {
    companies: CompanyOption[] = [];
    contactTypes: ContactTypeResponse[] = [];
    loading = false;
    loadError = '';

    // Filtreler (adres çubuğunda q, sirket, tip, page)
    filterText = '';
    companyFilter = '';
    typeFilter = '';

    // DataTable (sunucu taraflı sayfalama)
    filteredItems: CompanyContactResponse[] = [];
    pagedItems: CompanyContactResponse[] = [];
    currentPage = 1;
    pageSize = 10;
    totalPages = 1;
    totalCount = 0;
    totalPagesArray: number[] = [];
    private searchTimer: ReturnType<typeof setTimeout> | null = null;

    // Ekle / düzenle penceresi: editing null ise yeni kayıt
    showModal = false;
    editing: CompanyContactResponse | null = null;

    deleteTarget: CompanyContactResponse | null = null;
    deleting = false;

    constructor(
        private service: CompanyContactsService,
        private contactTypesService: ContactTypesService,
        private companiesService: CompaniesService,
        private authStateService: AuthStateService,
        private urlState: UrlQueryStateService,
        private route: ActivatedRoute,
    ) {}

    async ngOnInit(): Promise<void> {
        await this.loadLookups();
        this.readStateFromUrl();
        await this.applyFilterAndPaging();
    }

    ngOnDestroy(): void {
        if (this.searchTimer) clearTimeout(this.searchTimer);
    }

    get hasFilter(): boolean {
        return !!(this.filterText.trim() || this.companyFilter || this.typeFilter);
    }

    async loadLookups(): Promise<void> {
        const [companies, types] = await Promise.allSettled([
            this.companiesService.getPaged({
                companyId: this.authStateService.profile?.companyId ?? '',
                pageNumber: 1,
                pageSize: 1000,
                sortBy: 'name',
            }),
            this.contactTypesService.getAll(),
        ]);
        // Seçim listeleri gelmezse liste yine açılır; ilgili filtre boş kalır
        this.companies = companies.status === 'fulfilled'
            ? PagedResult.from<Company>(companies.value).items.map(company => ({ id: company.id, name: company.name }))
            : [];
        this.contactTypes = types.status === 'fulfilled' ? types.value : [];
    }

    /** Sunucudan geçerli filtre ve sayfayı ister. */
    async applyFilterAndPaging(): Promise<void> {
        this.loading = true;
        this.loadError = '';
        this.writeStateToUrl();
        try {
            const response = await this.service.getPaged({
                companyId: this.companyFilter || null,
                contactTypeId: this.typeFilter || null,
                pageNumber: this.currentPage,
                pageSize: this.pageSize,
                searchTerm: this.filterText.trim() || undefined,
            });
            const paged = PagedResult.from<CompanyContactResponse>(response);
            this.filteredItems = paged.items;
            this.pagedItems = paged.items;
            this.totalCount = paged.totalCount;
            this.totalPages = Math.max(1, paged.totalPages || Math.ceil(this.totalCount / this.pageSize));

            // Adresteki sayfa artık yoksa ilk sayfa açılır
            if (this.currentPage > this.totalPages && this.totalCount > 0) {
                this.currentPage = 1;
                return this.applyFilterAndPaging();
            }
            this.buildPagesArray();
        } catch (err) {
            this.filteredItems = [];
            this.pagedItems = [];
            this.totalCount = 0;
            this.totalPages = 1;
            this.totalPagesArray = [];
            this.loadError = describeHttpError(err) || t('İletişim bilgileri yüklenemedi.');
        } finally {
            this.loading = false;
        }
    }

    /** Arama yazılırken 400 ms duraksamadan sonra arar. */
    onFilterChange(): void {
        if (this.searchTimer) clearTimeout(this.searchTimer);
        this.searchTimer = setTimeout(() => {
            this.currentPage = 1;
            this.applyFilterAndPaging();
        }, SEARCH_DEBOUNCE_MS);
    }

    onSelectFilterChange(): void {
        this.currentPage = 1;
        this.applyFilterAndPaging();
    }

    clearFilters(): void {
        if (this.searchTimer) clearTimeout(this.searchTimer);
        this.filterText = '';
        this.companyFilter = '';
        this.typeFilter = '';
        this.currentPage = 1;
        this.applyFilterAndPaging();
    }

    setPage(page: number): void {
        if (page < 1 || page > this.totalPages || page === this.currentPage) return;
        this.currentPage = page;
        this.applyFilterAndPaging();
    }

    openCreate(): void {
        this.editing = null;
        this.showModal = true;
    }

    openEdit(item: CompanyContactResponse): void {
        this.editing = item;
        this.showModal = true;
    }

    closeModal(): void {
        this.showModal = false;
        this.editing = null;
    }

    async onSaved(): Promise<void> {
        this.closeModal();
        await this.applyFilterAndPaging();
    }

    askDelete(item: CompanyContactResponse): void {
        this.deleteTarget = item;
    }

    cancelDelete(): void {
        if (!this.deleting) this.deleteTarget = null;
    }

    async confirmDelete(): Promise<void> {
        const target = this.deleteTarget;
        if (!target || this.deleting) return;
        this.deleting = true;
        try {
            await this.service.delete(target.id);
            this.deleteTarget = null;
            showToast('success', t('İletişim bilgisi silindi.'));
            await this.applyFilterAndPaging();
        } catch (err) {
            showToast('error', describeHttpError(err) || t('İletişim bilgisi silinemedi.'));
        } finally {
            this.deleting = false;
        }
    }

    private buildPagesArray(): void {
        const maxVisible = 7;
        if (this.totalPages <= maxVisible) {
            this.totalPagesArray = Array.from({ length: this.totalPages }, (_, i) => i + 1);
            return;
        }
        let start = Math.max(1, this.currentPage - 3);
        let end = Math.min(this.totalPages, this.currentPage + 3);
        if (start === 1) end = Math.min(this.totalPages, maxVisible);
        if (end === this.totalPages) start = Math.max(1, this.totalPages - maxVisible + 1);
        this.totalPagesArray = Array.from({ length: end - start + 1 }, (_, i) => start + i);
    }

    // Adresteki şirket / tip seçim listesinde yoksa yok sayılır
    private readStateFromUrl(): void {
        this.filterText = this.urlState.read(this.route, 'q');
        const company = this.urlState.read(this.route, 'sirket');
        this.companyFilter = this.companies.some(c => c.id === company) ? company : '';
        const type = this.urlState.read(this.route, 'tip');
        this.typeFilter = this.contactTypes.some(t => t.id === type) ? type : '';
        const page = Number(this.urlState.read(this.route, 'page'));
        this.currentPage = Number.isInteger(page) && page > 0 ? page : 1;
    }

    private writeStateToUrl(): void {
        this.urlState.write(this.route, {
            q: this.filterText,
            sirket: this.companyFilter,
            tip: this.typeFilter,
            page: this.currentPage > 1 ? this.currentPage : null,
        });
    }
}
