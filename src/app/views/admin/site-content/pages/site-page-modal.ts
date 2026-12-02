import { Component, EventEmitter, HostListener, Input, OnInit, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { SiteContentService } from '@core/services/site-content.service';
import { SitePageAdmin, UpdateSitePageRequest } from '@core/models/site-content/site-content.models';
import { TranslatePipe } from '@core/i18n/translate.pipe';
import { t } from '@core/i18n/translate';
import { showToast } from '@/app/utils/feedback';
import { describePageError, SITE_CONTENT_LIMITS, SITE_TEXT_PLACEHOLDERS } from '@/app/utils/site-content';
import { SiteMarkup } from '@/app/views/site/components/site-markup/site-markup';
import { apiErrorMessage } from '../site-content-admin';

type PageLanguage = 'tr' | 'en';

interface PageLanguageFields {
  title: string;
  description: string;
  body: string;
}

interface PageForm {
  tr: PageLanguageFields;
  en: PageLanguageFields;
  isPublished: boolean;
}

/**
 * Sayfa metni düzenleme penceresi: Türkçe / İngilizce ayrı yazılır, seçili dilin metni yanda önizlenir
 * (`app-site-markup`; HTML basılmaz). Güncelleme ucu tüm alanları birlikte alır; doğrulama `describePageError`.
 */
@Component({
  selector: 'app-site-page-modal',
  imports: [FormsModule, TranslatePipe, SiteMarkup],
  templateUrl: './site-page-modal.html',
  styleUrl: './site-page-modal.scss',
})
export class SitePageModal implements OnInit {
  @Input({ required: true }) page!: SitePageAdmin;
  @Output() closed = new EventEmitter<void>();
  @Output() saved = new EventEmitter<void>();

  readonly limits = SITE_CONTENT_LIMITS;
  readonly placeholders = SITE_TEXT_PLACEHOLDERS;
  // Yazım kuralları: utils/site-markup.ts'teki biçimin özeti (örnekler de seçili dilde gösterilir)
  readonly markupRules: ReadonlyArray<{ syntax: string; meaning: string }> = [
    { syntax: t('## Başlık'), meaning: t('Bölüm başlığı') },
    { syntax: t('### Alt başlık'), meaning: t('Alt başlık') },
    { syntax: t('- madde'), meaning: t('Madde listesi; art arda yazılan satırlar tek liste olur') },
    { syntax: t('Düz satırlar'), meaning: t('Paragraf; boş satır yeni paragraf başlatır') },
    { syntax: t('**kalın**'), meaning: t('Kalın yazı') },
    { syntax: t('[metin](/iletisim)'), meaning: t('Site içi bağlantı; ?konu=demo gibi sorgu da yazılabilir') },
    {
      syntax: t('[metin](https://…)'),
      meaning: t('Dış bağlantı, yeni sekmede açılır; mailto: da yazılabilir. Başka adres türü düz metin kalır'),
    },
  ];

  form!: PageForm;
  language: PageLanguage = 'tr';
  showHelp = false;
  saving = false;

  constructor(private siteContentService: SiteContentService) {}

  ngOnInit(): void {
    const page = this.page;
    this.form = {
      tr: { title: page.title ?? '', description: page.description ?? '', body: page.body ?? '' },
      en: { title: page.titleEn ?? '', description: page.descriptionEn ?? '', body: page.bodyEn ?? '' },
      isPublished: page.isPublished,
    };
  }

  get fields(): PageLanguageFields {
    return this.form[this.language];
  }

  /** İngilizce metin boşsa sitede Türkçesi gösterilir; önizleme de onu gösterir */
  get previewFallsBack(): boolean {
    return this.language === 'en' && !this.form.en.body.trim();
  }

  get previewText(): string {
    return this.previewFallsBack ? this.form.tr.body : this.fields.body;
  }

  setLanguage(language: PageLanguage): void {
    this.language = language;
  }

  get formError(): string | null {
    return describePageError(this.buildRequest());
  }

  close(): void {
    if (!this.saving) this.closed.emit();
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.close();
  }

  async save(): Promise<void> {
    if (this.saving || this.formError) return;
    this.saving = true;
    try {
      await this.siteContentService.updatePage(this.page.id, this.buildRequest());
      showToast('success', t('Sayfa metni kaydedildi.'));
      this.saved.emit();
    } catch (err) {
      showToast('error', apiErrorMessage(err, t('Sayfa metni kaydedilemedi.')));
    } finally {
      this.saving = false;
    }
  }

  private buildRequest(): UpdateSitePageRequest {
    const { tr, en } = this.form;
    return {
      title: tr.title.trim(),
      titleEn: en.title.trim() || null,
      description: tr.description.trim() || null,
      descriptionEn: en.description.trim() || null,
      body: tr.body.trim() || null,
      bodyEn: en.body.trim() || null,
      isPublished: this.form.isPublished,
    };
  }
}
