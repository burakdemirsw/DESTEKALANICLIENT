import { Component, HostListener, OnDestroy, OnInit, inject } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { Subscription } from 'rxjs';
import { filter } from 'rxjs/operators';
import { appName } from '@/app/constants';
import { TranslatePipe } from '@core/i18n/translate.pipe';
import { AuthStateService } from '@core/services/auth-state.service';
import { SITE_NAV, SITE_PRIMARY_CTA } from '../../content/site-nav.content';
import { LanguageSwitcher } from '@app/components/language-switcher/language-switcher';

/** Tanıtım sitesinin üst menüsü. Telefonda bağlantılar düğmeyle açılan panele iner. */
@Component({
  selector: 'app-site-header',
  imports: [RouterLink, RouterLinkActive, LanguageSwitcher, TranslatePipe],
  templateUrl: './site-header.html',
})
export class SiteHeader implements OnInit, OnDestroy {
  readonly appName = appName;
  readonly nav = SITE_NAV;
  readonly cta = SITE_PRIMARY_CTA;
  /** Oturum açıksa "Giriş Yap" yerine panele giden bağlantı gösterilir */
  readonly isSignedIn = !!inject(AuthStateService).profile;

  menuOpen = false;

  private readonly router = inject(Router);
  private navigationSub: Subscription | null = null;

  ngOnInit(): void {
    this.navigationSub = this.router.events
      .pipe(filter(event => event instanceof NavigationEnd))
      .subscribe(() => this.closeMenu());
  }

  ngOnDestroy(): void {
    this.navigationSub?.unsubscribe();
  }

  toggleMenu(): void {
    this.menuOpen = !this.menuOpen;
  }

  @HostListener('document:keydown.escape')
  closeMenu(): void {
    this.menuOpen = false;
  }
}
