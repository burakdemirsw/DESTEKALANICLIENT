import { Component, Input, OnDestroy, OnInit } from '@angular/core';
import { credits } from '@/app/constants';
import { appLocale } from '@core/i18n/language';
import { TranslatePipe } from '@core/i18n/translate.pipe';

export type BrandShowcaseMode = 'welcome' | 'screensaver';

const CLOCK_TICK_MS = 1000;
// Arka planda yükselen ışık noktalarının sayısı; konumları `_brand-showcase.scss`'te bu sayıya göre üretilir
const PARTICLE_COUNT = 18;

// Siyah zeminli tam ekran marka ekranı: firma adı. Girişten sonraki karşılamada (kullanıcı adıyla) ve
// ekran koruyucuda (saatle) kullanılır; ne zaman açılıp kapanacağına kullanan bileşen karar verir.
// Stiller: assets/scss/pages/_brand-showcase.scss
@Component({
  selector: 'app-brand-showcase',
  imports: [TranslatePipe],
  templateUrl: './brand-showcase.html',
})
export class BrandShowcase implements OnInit, OnDestroy {
  @Input() mode: BrandShowcaseMode = 'welcome';
  @Input() fullName = '';
  @Input() lastLogin = '';
  @Input() hint = '';
  @Input() fadingOut = false;
  /** Verilirse altta bu sürede dolan ince bir ilerleme çizgisi gösterilir (karşılamanın kapanmasına kalan süre). */
  @Input() progressMs = 0;

  readonly companyName = credits.name.toLocaleUpperCase('tr-TR');
  readonly particles = Array.from({ length: PARTICLE_COUNT }, (_, i) => i);

  hours = '';
  minutes = '';
  date = '';

  private ticker: ReturnType<typeof setInterval> | null = null;

  ngOnInit(): void {
    if (this.mode !== 'screensaver') return;
    this.updateClock();
    this.ticker = setInterval(() => this.updateClock(), CLOCK_TICK_MS);
  }

  ngOnDestroy(): void {
    if (this.ticker) clearInterval(this.ticker);
  }

  private updateClock(): void {
    const now = new Date();
    this.hours = String(now.getHours()).padStart(2, '0');
    this.minutes = String(now.getMinutes()).padStart(2, '0');
    this.date = now.toLocaleDateString(appLocale(), { day: 'numeric', month: 'long', year: 'numeric', weekday: 'long' });
  }
}
