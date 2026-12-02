import { Component, OnDestroy, OnInit } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { UsersService } from '@core/services/users.service';
import { AuthStateService } from '@core/services/auth-state.service';
import { describeHttpError } from '@/app/utils/feedback';
import { LogoComponent } from '@/app/components/logo/logo.component';
import { t } from '@core/i18n/translate';
import { TranslatePipe } from '@core/i18n/translate.pipe';

// API: AppErrors.UserMailAlreadyConfirmed (bağlantı eskiyse, ör. adres girişteki kodla onaylandıysa) ve
// AppErrors.UserMailConfirmTokenInvalid (bağlantı geçersiz / süresi dolmuş; API'nin metni yerine sayfanınki gösterilir)
const MAIL_ALREADY_CONFIRMED_ERROR = 'USER_002';
const MAIL_CONFIRM_TOKEN_INVALID_ERROR = 'USER_003';

// Başarıdan sonra kendiliğinden geçilen sayfa için bekleme
const REDIRECT_DELAY_MS = 3000;

// Onay mailindeki bağlantının açtığı sayfa. API ucu girişsizdir: bağlantı oturum açık olmayan bir tarayıcıda da
// çalışır. Onaydan sonra oturum varsa profile, yoksa giriş sayfasına geçilir.
@Component({
    selector: 'app-confirm-mail',
    imports: [RouterLink, LogoComponent, TranslatePipe],
    templateUrl: './confirm-mail.html',
    styleUrl: './confirm-mail.scss'
})
export class ConfirmMailPage implements OnInit, OnDestroy {
    status: 'loading' | 'success' | 'already' | 'error' = 'loading';
    errorMessage = t('E-posta onaylama bağlantısı geçersiz veya süresi dolmuş. Profilinizden yeni bir onay maili isteyin.');
    currentYear = new Date().getFullYear();
    readonly signedIn: boolean;

    private redirectTimer: ReturnType<typeof setTimeout> | null = null;

    constructor(
        private route: ActivatedRoute,
        private router: Router,
        private usersService: UsersService,
        authStateService: AuthStateService
    ) {
        this.signedIn = !!authStateService.profile?.userId;
    }

    get nextLink(): string {
        return this.signedIn ? '/users/profile' : '/auth/sign-in';
    }

    ngOnInit(): void {
        const userId = this.route.snapshot.queryParamMap.get('userId');
        const token = this.route.snapshot.queryParamMap.get('token');

        if (!userId || !token) {
            this.status = 'error';
            this.errorMessage = t('Bağlantı eksik. E-postadaki bağlantıyı tam olarak açın ya da yeni bir onay maili isteyin.');
            return;
        }

        this.confirmEmail(userId, token);
    }

    ngOnDestroy(): void {
        if (this.redirectTimer) clearTimeout(this.redirectTimer);
    }

    private async confirmEmail(userId: string, token: string): Promise<void> {
        try {
            await this.usersService.confirmMail(userId, token);
            this.status = 'success';
            this.redirectTimer = setTimeout(() => this.router.navigateByUrl(this.nextLink), REDIRECT_DELAY_MS);
        } catch (error: unknown) {
            const errorCode = (error as { error?: { errorCode?: string | null } } | null)?.error?.errorCode;
            if (errorCode === MAIL_ALREADY_CONFIRMED_ERROR) {
                this.status = 'already';
                return;
            }
            this.status = 'error';
            if (errorCode !== MAIL_CONFIRM_TOKEN_INVALID_ERROR) {
                this.errorMessage = describeHttpError(error) || this.errorMessage;
            }
        }
    }
}
