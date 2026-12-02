import { Component, Input, inject } from '@angular/core';
import { APP_LANGUAGES, AppLanguage, currentLanguage, saveLanguage } from '@/app/core/i18n/language';
import { TranslatePipe } from '@/app/core/i18n/translate.pipe';
import { AuthStateService } from '@/app/core/services/auth-state.service';
import { UserService } from '@/app/core/services/user.service';

/**
 * Dil seçici (TR / EN). Seçim bu cihaza, giriş yapılmışsa hesaba da yazılır (e-postalar o dilde gider) ve sayfa
 * yeniden yüklenir: dil sayfa açılırken belirlenir (core/i18n/language.ts). Üst çubukta, giriş sayfalarında ve tanıtım
 * sitesinde kullanılır.
 */
@Component({
  selector: 'app-language-switcher',
  imports: [TranslatePipe],
  templateUrl: './language-switcher.html',
  styleUrl: './language-switcher.scss',
})
export class LanguageSwitcher {
  /** topbar: üst çubuktaki koyu / açık temaya uyar; plain: sayfa içinde */
  @Input() variant: 'topbar' | 'plain' = 'plain';

  private readonly authState = inject(AuthStateService);
  private readonly userService = inject(UserService);

  readonly languages = APP_LANGUAGES;
  readonly current = currentLanguage();
  changing = false;

  async select(language: AppLanguage): Promise<void> {
    if (language === this.current || this.changing) return;
    this.changing = true;

    saveLanguage(language);
    if (this.authState.profile?.userId) {
      // Hesaba yazılamazsa (eski API, bağlantı) dil yine bu cihazda değişir
      try {
        await this.userService.setLanguage(language);
      } catch { /* yok sayılır */ }
    }
    window.location.reload();
  }
}
