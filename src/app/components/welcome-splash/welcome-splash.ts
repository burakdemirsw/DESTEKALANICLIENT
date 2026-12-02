import { Component, OnInit, OnDestroy, Output, EventEmitter, HostListener } from '@angular/core';
import { AuthStateService } from '@core/services/auth-state.service';
import { BrandShowcase } from '@app/components/brand-showcase/brand-showcase';
import { BRAND_SCREEN_FADE_MS, WELCOME_SCREEN_MS } from '@/app/utils/brand-showcase';
import { appLocale } from '@core/i18n/language';
import { TranslatePipe } from '@core/i18n/translate.pipe';

const SPLASH_SHOWN_KEY = 'welcomeSplashShownDate';

@Component({
  selector: 'app-welcome-splash',
  imports: [BrandShowcase, TranslatePipe],
  templateUrl: './welcome-splash.html',
})
export class WelcomeSplash implements OnInit, OnDestroy {
  @Output() dismissed = new EventEmitter<void>();

  readonly autoDismissMs = WELCOME_SCREEN_MS;

  visible = false;
  fadingOut = false;
  fullName = '';
  lastLoginFormatted = '';

  private dismissTimer: ReturnType<typeof setTimeout> | null = null;
  private hideTimer: ReturnType<typeof setTimeout> | null = null;

  constructor(private authState: AuthStateService) {}

  ngOnInit(): void {
    // Don't show if already shown today
    if (this.wasShownToday()) {
      this.dismissed.emit();
      return;
    }

    const profile = this.authState.profile;
    if (!profile) {
      this.dismissed.emit();
      return;
    }

    // Populate data
    this.fullName = `${this.capitalize(profile.name)} ${this.capitalize(profile.surname)}`;
    this.lastLoginFormatted = this.formatDate(profile.lastLoginDate);

    // Show splash
    this.visible = true;

    // Kendiliğinden kapanır; tıklama ya da herhangi bir tuş beklemeden geçer
    this.dismissTimer = setTimeout(() => this.dismiss(), WELCOME_SCREEN_MS);
  }

  @HostListener('document:keydown')
  onKeydown(): void {
    if (this.visible) this.dismiss();
  }

  skip(): void {
    this.dismiss();
  }

  ngOnDestroy(): void {
    if (this.dismissTimer) {
      clearTimeout(this.dismissTimer);
    }
    if (this.hideTimer) {
      clearTimeout(this.hideTimer);
    }
  }

  private dismiss(): void {
    if (this.fadingOut) return;
    if (this.dismissTimer) {
      clearTimeout(this.dismissTimer);
      this.dismissTimer = null;
    }
    this.fadingOut = true;

    // Mark as shown today
    this.markShownToday();

    // Wait for fade-out animation then hide
    this.hideTimer = setTimeout(() => {
      this.visible = false;
      this.dismissed.emit();
    }, BRAND_SCREEN_FADE_MS);
  }

  private wasShownToday(): boolean {
    const stored = localStorage.getItem(SPLASH_SHOWN_KEY);
    if (!stored) return false;
    return stored === this.todayKey();
  }

  private markShownToday(): void {
    localStorage.setItem(SPLASH_SHOWN_KEY, this.todayKey());
  }

  private todayKey(): string {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  private capitalize(str: string): string {
    if (!str) return '';
    return str.charAt(0).toLocaleUpperCase('tr-TR') + str.slice(1).toLocaleLowerCase('tr-TR');
  }

  private formatDate(dateStr: string): string {
    if (!dateStr) return '';
    try {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return dateStr;

      // Seçili dilin biçimi: Türkçede 02.12.2026 14:05
      return d.toLocaleString(appLocale(), { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
    } catch {
      return dateStr;
    }
  }
}
