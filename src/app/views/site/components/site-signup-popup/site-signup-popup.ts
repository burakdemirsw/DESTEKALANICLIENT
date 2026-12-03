import { ChangeDetectorRef, Component, ElementRef, HostListener, OnDestroy, OnInit, ViewChild, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SITE_PHONE } from '@/app/utils/site-contact';
import { isPhoneViewport } from '@/app/utils/viewport';
import { TranslatePipe } from '@core/i18n/translate.pipe';
import { SiteSignupPopupContent } from '@core/models/site/site.models';
import { AuthStateService } from '@core/services/auth-state.service';
import { SITE_PRIMARY_CTA } from '../../content/site-nav.content';
import { LEAVE_POPUP, LEAVE_POPUP_GAP_MS, WELCOME_POPUP, WELCOME_POPUP_DELAY_MS } from '../../content/signup-popups.content';

const SEEN_KEY_PREFIX = 'siteSignupPopup.';

/**
 * Anasayfadaki kayıt pencereleri: biri sayfada biraz vakit geçirince, diğeri fare sayfadan çıkarken açılır. Her biri
 * günde bir kez gösterilir; oturumu açık olana gösterilmez. Telefonda sayfayı kilitlemeden alttan açılır.
 */
@Component({
  selector: 'app-site-signup-popup',
  imports: [RouterLink, TranslatePipe],
  templateUrl: './site-signup-popup.html',
})
export class SiteSignupPopup implements OnInit, OnDestroy {
  @ViewChild('dialog', { static: true }) private dialog!: ElementRef<HTMLDialogElement>;

  readonly cta = SITE_PRIMARY_CTA;
  readonly phone = SITE_PHONE;
  popup: SiteSignupPopupContent | null = null;

  private readonly changeDetector = inject(ChangeDetectorRef);
  private readonly isSignedIn = !!inject(AuthStateService).profile;
  private welcomeTimer: ReturnType<typeof setTimeout> | null = null;
  /** Sayfanın açıldığı ya da son pencerenin kapandığı an */
  private quietSince = Date.now();

  ngOnInit(): void {
    this.welcomeTimer = setTimeout(() => this.open(WELCOME_POPUP), WELCOME_POPUP_DELAY_MS);
  }

  ngOnDestroy(): void {
    if (this.welcomeTimer) {
      clearTimeout(this.welcomeTimer);
    }
  }

  @HostListener('document:mouseleave', ['$event'])
  onMouseLeave(event: MouseEvent): void {
    if (event.clientY <= 0 && Date.now() - this.quietSince >= LEAVE_POPUP_GAP_MS) {
      this.open(LEAVE_POPUP);
    }
  }

  /** İçerik pencereyi tam kapladığı için dialog'un kendisine gelen tık, dışına (arka plana) tıktır */
  onDialogClick(event: Event): void {
    if (event.target === this.dialog.nativeElement) {
      this.close();
    }
  }

  close(): void {
    this.dialog.nativeElement.close();
  }

  /** X, Esc ya da dışarı tıklama */
  onClosed(): void {
    this.popup = null;
    this.quietSince = Date.now();
  }

  private open(popup: SiteSignupPopupContent): void {
    if (this.isSignedIn || this.popup || this.wasSeenToday(popup.key)) {
      return;
    }
    this.popup = popup;
    this.markSeen(popup.key);
    // Odak başlığa gidebilsin diye içerik pencere açılmadan çizilir
    this.changeDetector.detectChanges();
    const dialog = this.dialog.nativeElement;
    if (isPhoneViewport()) {
      dialog.show();
    } else {
      dialog.showModal();
    }
  }

  // Depolama kapalıysa (gizli sekme, tarayıcı ayarı) pencere yine açılır, yalnız hatırlanmaz
  private wasSeenToday(key: string): boolean {
    try {
      return localStorage.getItem(SEEN_KEY_PREFIX + key) === new Date().toDateString();
    } catch {
      return false;
    }
  }

  private markSeen(key: string): void {
    try {
      localStorage.setItem(SEEN_KEY_PREFIX + key, new Date().toDateString());
    } catch {
      // yazılamadı: bir sonraki açılışta yeniden gösterilir
    }
  }
}
