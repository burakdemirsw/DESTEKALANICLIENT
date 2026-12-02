import { Component, OnInit, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@core/i18n/translate.pipe';
import { SiteLegalLink } from '@core/models/site-content/site-content.models';
import { SiteContentService } from '@core/services/site-content.service';
import { pickLanguage } from '@/app/utils/site-content';
import { SiteCta } from '../../components/site-cta/site-cta';
import { SiteTextPage } from '../../components/site-text-page/site-text-page';

/**
 * Güvenlik (/guvenlik). Metin veritabanındadır (Tanıtım Sitesi > Sayfa Metinleri, anahtar "guvenlik"). YALNIZ üründe
 * çalışan ve doğrulanabilen önlemler yazılır; sertifika, "uçtan uca şifreleme", barındırma yeri, yedekleme sıklığı gibi
 * doğrulanmamış bilgi yazılmaz. Altına yayındaki yasal metinlerin bağlantıları eklenir.
 */
@Component({
  selector: 'app-site-security',
  imports: [RouterLink, SiteTextPage, SiteCta, TranslatePipe],
  templateUrl: './security.html',
})
export class SecurityPage implements OnInit {
  private readonly siteContent = inject(SiteContentService);

  legalLinks: SiteLegalLink[] = [];

  async ngOnInit(): Promise<void> {
    this.legalLinks = await this.siteContent.getLegalLinks();
  }

  titleOf(link: SiteLegalLink): string {
    return pickLanguage(link.title, link.titleEn);
  }
}
