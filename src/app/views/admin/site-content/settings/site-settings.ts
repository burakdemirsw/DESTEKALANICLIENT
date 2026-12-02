import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { SiteContentService } from '@core/services/site-content.service';
import { TranslatePipe } from '@core/i18n/translate.pipe';
import { t } from '@core/i18n/translate';
import { showToast } from '@/app/utils/feedback';
import { formatDateTime } from '@/app/utils/support-request.utils';
import { parseAgentRecipients } from '@/app/utils/support-agent-task';
import { describeRecipientsError } from '@/app/utils/site-content';
import { apiErrorMessage } from '../site-content-admin';

/** Tanıtım Sitesi > Ayarlar: iletişim formu mesajlarının gideceği adresler. */
@Component({
  selector: 'app-site-settings-tab',
  imports: [FormsModule, TranslatePipe],
  templateUrl: './site-settings.html',
  styleUrl: './site-settings.scss',
})
export class SiteSettingsTab implements OnInit {
  loading = false;
  loadError = '';
  saving = false;
  recipients = '';
  updatedDate: string | null = null;
  // Son kaydedilen hâl: değişiklik yoksa Kaydet pasif
  private savedRecipients = '';

  constructor(private siteContentService: SiteContentService) {}

  async ngOnInit(): Promise<void> {
    await this.load();
  }

  async load(): Promise<void> {
    this.loading = true;
    this.loadError = '';
    try {
      const settings = await this.siteContentService.getSettings();
      this.recipients = settings.contactRecipients ?? '';
      this.savedRecipients = this.recipients;
      this.updatedDate = settings.updatedDate ?? null;
    } catch (err) {
      this.loadError = apiErrorMessage(err, t('Site ayarları yüklenemedi.'));
    } finally {
      this.loading = false;
    }
  }

  get recipientsError(): string | null {
    return describeRecipientsError(this.recipients);
  }

  get isDirty(): boolean {
    return this.recipients.trim() !== this.savedRecipients.trim();
  }

  formatDate(value: string | null): string {
    return formatDateTime(value);
  }

  async save(): Promise<void> {
    if (this.saving || !this.isDirty || this.recipientsError) return;
    this.saving = true;
    // Tekrarlanan adres atılır; adresler virgülle birleşir
    const normalized = parseAgentRecipients(this.recipients).addresses.join(', ');
    try {
      await this.siteContentService.updateSettings({ contactRecipients: normalized || null });
      this.recipients = normalized;
      this.savedRecipients = normalized;
      this.updatedDate = new Date().toISOString();
      showToast('success', t('Site ayarları kaydedildi.'));
    } catch (err) {
      showToast('error', apiErrorMessage(err, t('Site ayarları kaydedilemedi.')));
    } finally {
      this.saving = false;
    }
  }
}
