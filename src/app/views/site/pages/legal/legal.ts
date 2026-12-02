import { Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import { map } from 'rxjs';
import { TranslatePipe } from '@core/i18n/translate.pipe';
import { SiteTextPage } from '../../components/site-text-page/site-text-page';

/**
 * Yasal sayfa (/yasal/:slug): Kullanım Koşulları, Gizlilik, KVKK, Çerez. Metinler veritabanındadır (Tanıtım Sitesi >
 * Sayfa Metinleri, tür "Yasal metin"); metni yayında olmayan sayfa "hazırlanıyor" notuyla açılır ve arama motoruna
 * kapalıdır, bilinmeyen adres 404'e düşer. Yasal metin uydurulmaz; metin kullanıcıdan (hukuk danışmanından) gelir.
 */
@Component({
  selector: 'app-site-legal',
  imports: [SiteTextPage, TranslatePipe],
  templateUrl: './legal.html',
})
export class LegalPage {
  readonly slug = toSignal(inject(ActivatedRoute).paramMap.pipe(map(params => params.get('slug') ?? '')), {
    initialValue: '',
  });
}
