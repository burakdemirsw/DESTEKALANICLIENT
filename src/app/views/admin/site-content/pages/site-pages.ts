import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { RowActions } from '@app/components/row-actions/row-actions';
import { SiteContentService } from '@core/services/site-content.service';
import { SitePageAdmin } from '@core/models/site-content/site-content.models';
import { TranslatePipe } from '@core/i18n/translate.pipe';
import { t } from '@core/i18n/translate';
import { formatDateTime } from '@/app/utils/support-request.utils';
import { apiErrorMessage, SiteListState } from '../site-content-admin';
import { SitePageModal } from './site-page-modal';

/** Sitede sabit adresli sayfalar; geri kalanı yasal metindir (/yasal/{anahtar}) */
const FIXED_PAGE_PATHS: Readonly<Record<string, string>> = {
  hakkimizda: '/hakkimizda',
  guvenlik: '/guvenlik',
};

/**
 * Tanıtım Sitesi > Sayfa Metinleri: Hakkımızda, Güvenlik ve yasal metinler. Sayfalar sabittir (eklenmez, silinmez),
 * yalnız metinleri düzenlenir. Liste kısa olduğu için bir kez alınır; arama ve sayfalama tarayıcıda yapılır.
 */
@Component({
  selector: 'app-site-pages-tab',
  imports: [FormsModule, RouterLink, RowActions, TranslatePipe, SitePageModal],
  templateUrl: './site-pages.html',
  styleUrl: './site-pages.scss',
})
export class SitePagesTab implements OnInit {
  @Input() initialQuery = '';
  @Input() initialPage = 1;
  @Output() stateChange = new EventEmitter<SiteListState>();

  loading = false;
  loadError = '';
  items: SitePageAdmin[] = [];

  // DataTable
  filterText = '';
  filteredItems: SitePageAdmin[] = [];
  pagedItems: SitePageAdmin[] = [];
  currentPage = 1;
  pageSize = 10;
  totalPages = 1;
  totalPagesArray: number[] = [];

  // Düzenlenen sayfa (modal açık)
  editing: SitePageAdmin | null = null;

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
      const pages = await this.siteContentService.getAdminPages();
      this.items = [...pages].sort((a, b) => a.orderIndex - b.orderIndex);
    } catch (err) {
      this.items = [];
      this.loadError = apiErrorMessage(err, t('Sayfa metinleri yüklenemedi.'));
    } finally {
      this.loading = false;
      this.applyFilterAndPaging();
    }
  }

  applyFilterAndPaging(): void {
    const query = this.filterText.trim().toLocaleLowerCase('tr-TR');
    this.filteredItems = query
      ? this.items.filter(page =>
          [page.title, page.titleEn, page.key].some(value => (value ?? '').toLocaleLowerCase('tr-TR').includes(query)))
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

  /** Sayfanın sitedeki adresi (metin döner: her değişiklik denetiminde yeni dizi üretilmesin) */
  sitePath(page: SitePageAdmin): string {
    return FIXED_PAGE_PATHS[page.key] ?? `/yasal/${page.key}`;
  }

  formatDate(value: string | null): string {
    return formatDateTime(value);
  }

  openEdit(page: SitePageAdmin): void {
    this.editing = page;
  }

  closeEdit(): void {
    this.editing = null;
  }

  async onSaved(): Promise<void> {
    this.editing = null;
    await this.load();
  }
}
