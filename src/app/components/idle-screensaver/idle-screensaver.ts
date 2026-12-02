import { Component, OnDestroy, OnInit, effect, inject, signal } from '@angular/core';
import { IdleService } from '@core/services/idle.service';
import { BrandShowcase } from '@app/components/brand-showcase/brand-showcase';
import { BRAND_SCREEN_FADE_MS, IDLE_SCREENSAVER_MS } from '@/app/utils/brand-showcase';
import { TranslatePipe } from '@core/i18n/translate.pipe';

// Ekran bir süre hareketsiz kalınca marka ekranını ekran koruyucu olarak açar; ilk harekette (fare, tuş, dokunma)
// kapanır. Ana yerleşimde (MainLayout) durur: yalnız oturum açıkken çalışır.
@Component({
  selector: 'app-idle-screensaver',
  imports: [BrandShowcase, TranslatePipe],
  templateUrl: './idle-screensaver.html',
})
export class IdleScreensaver implements OnInit, OnDestroy {
  private readonly idle = inject(IdleService);

  readonly visible = signal(false);
  readonly fadingOut = signal(false);

  private hideTimer: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    effect(() => {
      if (this.idle.isIdle()) {
        this.show();
      } else if (this.visible()) {
        this.hide();
      }
    });
  }

  ngOnInit(): void {
    this.idle.start(IDLE_SCREENSAVER_MS);
    document.addEventListener('keydown', this.swallowWakeKey, true);
  }

  ngOnDestroy(): void {
    this.idle.stop();
    document.removeEventListener('keydown', this.swallowWakeKey, true);
    this.clearHideTimer();
  }

  // Ekran koruyucuyu kapatan tuş alttaki sayfaya geçmez (örn. Enter yarım kalan formu göndermesin)
  private readonly swallowWakeKey = (event: KeyboardEvent): void => {
    if (!this.visible()) return;
    event.preventDefault();
    event.stopPropagation();
  };

  private show(): void {
    this.clearHideTimer();
    this.fadingOut.set(false);
    this.visible.set(true);
  }

  private hide(): void {
    if (this.fadingOut()) return;
    this.fadingOut.set(true);
    this.hideTimer = setTimeout(() => {
      this.hideTimer = null;
      this.visible.set(false);
      this.fadingOut.set(false);
    }, BRAND_SCREEN_FADE_MS);
  }

  private clearHideTimer(): void {
    if (this.hideTimer) {
      clearTimeout(this.hideTimer);
      this.hideTimer = null;
    }
  }
}
