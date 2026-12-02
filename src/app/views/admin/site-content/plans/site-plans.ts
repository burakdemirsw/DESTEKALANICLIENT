import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RowActions } from '@app/components/row-actions/row-actions';
import { SiteContentService } from '@core/services/site-content.service';
import { PlanAdmin } from '@core/models/site-content/site-content.models';
import { TranslatePipe } from '@core/i18n/translate.pipe';
import { t } from '@core/i18n/translate';
import { formatPlanLimit, SITE_PLAN_NOT_FOR_SALE } from '@/app/utils/site-content';
import { apiErrorMessage, formatPlanPrice, SiteListState } from '../site-content-admin';
import { SitePlanModal } from './site-plan-modal';

/**
 * Tanıtım Sitesi > Planlar ve Fiyatlar: planlar sabittir (eklenmez, silinmez), yalnız düzenlenir. Liste kısa olduğu
 * için bir kez alınır; arama ve sayfalama tarayıcıda yapılır.
 */
@Component({
  selector: 'app-site-plans-tab',
  imports: [FormsModule, RowActions, TranslatePipe, SitePlanModal],
  templateUrl: './site-plans.html',
  styleUrl: './site-plans.scss',
})
export class SitePlansTab implements OnInit {
  @Input() initialQuery = '';
  @Input() initialPage = 1;
  @Output() stateChange = new EventEmitter<SiteListState>();

  loading = false;
  loadError = '';
  items: PlanAdmin[] = [];

  // DataTable
  filterText = '';
  filteredItems: PlanAdmin[] = [];
  pagedItems: PlanAdmin[] = [];
  currentPage = 1;
  pageSize = 10;
  totalPages = 1;
  totalPagesArray: number[] = [];

  // Düzenlenen plan (modal açık)
  editing: PlanAdmin | null = null;

  constructor(private siteContentService: SiteContentService) {}

  async ngOnInit(): Promise<void> {
    this.filterText = this.initialQuery;
    this.currentPage = this.initialPage;
    await this.load();
  }

  async load(): Promise<void> {
    this.loading = true;
    this.loadError = '';
    try {
      const plans = await this.siteContentService.getAdminPlans();
      this.items = [...plans].sort((a, b) => a.orderIndex - b.orderIndex);
    } catch (err) {
      this.items = [];
      this.loadError = apiErrorMessage(err, t('Planlar yüklenemedi.'));
    } finally {
      this.loading = false;
      this.applyFilterAndPaging();
    }
  }

  applyFilterAndPaging(): void {
    const query = this.filterText.trim().toLocaleLowerCase('tr-TR');
    this.filteredItems = query
      ? this.items.filter(plan =>
          [plan.name, plan.nameEn, plan.key].some(value => (value ?? '').toLocaleLowerCase('tr-TR').includes(query)))
      : [...this.items];
    this.totalPages = Math.max(1, Math.ceil(this.filteredItems.length / this.pageSize));
    // Adresteki sayfa artık yoksa ilk sayfa açılır
    if (this.currentPage > this.totalPages) this.currentPage = 1;
    this.totalPagesArray = Array.from({ length: this.totalPages }, (_, i) => i + 1);
    const start = (this.currentPage - 1) * this.pageSize;
    this.pagedItems = this.filteredItems.slice(start, start + this.pageSize);
    this.stateChange.emit({ query: this.filterText, page: this.currentPage });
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

  priceText(value: number | null): string {
    return formatPlanPrice(value);
  }

  limitText(value: number | null, unit = ''): string {
    return formatPlanLimit(value, unit);
  }

  isNotForSale(plan: PlanAdmin): boolean {
    return plan.key === SITE_PLAN_NOT_FOR_SALE;
  }

  /** Düzenlenen plandan başka "Önerilen" işaretli plan (modalda not olarak yazar) */
  otherFeaturedName(plan: PlanAdmin): string | null {
    return this.items.find(item => item.isFeatured && item.id !== plan.id)?.name ?? null;
  }

  openEdit(plan: PlanAdmin): void {
    this.editing = plan;
  }

  closeEdit(): void {
    this.editing = null;
  }

  async onSaved(): Promise<void> {
    this.editing = null;
    await this.load();
  }
}
