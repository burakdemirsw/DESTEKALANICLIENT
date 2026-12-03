import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { t } from '@core/i18n/translate';
import { TranslatePipe } from '@core/i18n/translate.pipe';
import { describeHttpError, showToast } from '@/app/utils/feedback';
import {
  SITE_CONTACT_LIMITS,
  SITE_CONTACT_MIN_MESSAGE,
  SITE_CONTACT_TOPICS,
  SITE_PHONE,
  isValidSiteContactEmail,
  normalizeSiteContactTopic,
} from '@/app/utils/site-contact';
import { SiteContactRequest } from '@core/models/site/site.models';
import { SeoService } from '@core/services/seo.service';
import { SiteContactService } from '@core/services/site-contact.service';
import { SitePageHead } from '../../components/site-page-head/site-page-head';

/**
 * İletişim / demo talebi (/iletisim). Form oturum istemeyen SiteContact ucuna gider; mesaj destek ekibine
 * e-postayla iletilir. Konu adresteki `konu` param'ından seçili gelir (demo, fiyat, diger).
 */
@Component({
  selector: 'app-site-contact',
  imports: [FormsModule, SitePageHead, TranslatePipe],
  templateUrl: './contact.html',
})
export class ContactPage {
  readonly limits = SITE_CONTACT_LIMITS;
  readonly minMessage = SITE_CONTACT_MIN_MESSAGE;
  readonly topics = SITE_CONTACT_TOPICS;
  readonly phone = SITE_PHONE;

  form: SiteContactRequest = this.emptyForm();
  isSending = false;
  isSent = false;
  errorMessage = '';
  /** Gönder'e basıldıktan sonra eksik alanların uyarısı gösterilir */
  submitted = false;

  readonly nextSteps = [
    { title: 'Formu gönderin', text: 'Ekibinizi ve neye ihtiyaç duyduğunuzu kısaca yazın.' },
    { title: 'Size dönelim', text: 'Mesajınız destek ekibimize ulaşır; e-posta ya da telefonla dönüş yaparız.' },
    { title: 'Birlikte inceleyelim', text: 'Ürünü kendi senaryonuz üzerinden gösterelim, sorularınızı yanıtlayalım.' },
  ];

  private readonly contactService = inject(SiteContactService);

  constructor() {
    inject(SeoService).apply({
      title: t('İletişim ve demo talebi'),
      description: t(
        'Destek talebi yönetim sistemi için demo isteyin, fiyat teklifi alın ya da sorunuzu yazın; ekibimiz size dönüş yapsın.',
      ),
    });
    this.form.topic = normalizeSiteContactTopic(inject(ActivatedRoute).snapshot.queryParamMap.get('konu'));
  }

  get isEmailValid(): boolean {
    return isValidSiteContactEmail(this.form.email);
  }

  get isMessageValid(): boolean {
    return this.form.message.trim().length >= this.minMessage;
  }

  get isValid(): boolean {
    return !!this.form.fullName.trim() && !!this.form.companyName.trim() && this.isEmailValid && this.isMessageValid;
  }

  async send(): Promise<void> {
    this.submitted = true;
    this.errorMessage = '';
    if (!this.isValid || this.isSending) {
      return;
    }

    this.isSending = true;
    try {
      await this.contactService.send({
        ...this.form,
        fullName: this.form.fullName.trim(),
        companyName: this.form.companyName.trim(),
        email: this.form.email.trim(),
        phone: this.form.phone.trim(),
        message: this.form.message.trim(),
      });
      this.isSent = true;
    } catch (err) {
      this.errorMessage = describeHttpError(err) || t('Mesajınız gönderilemedi. Lütfen biraz sonra yeniden deneyin.');
      showToast('error', this.errorMessage);
    } finally {
      this.isSending = false;
    }
  }

  /** Gönderildikten sonra yeni bir mesaj için form boş açılır (konu korunur) */
  reset(): void {
    const topic = this.form.topic;
    this.form = { ...this.emptyForm(), topic };
    this.submitted = false;
    this.isSent = false;
    this.errorMessage = '';
  }

  private emptyForm(): SiteContactRequest {
    return {
      fullName: '',
      companyName: '',
      email: '',
      phone: '',
      topic: normalizeSiteContactTopic(null),
      message: '',
      website: '',
    };
  }
}
