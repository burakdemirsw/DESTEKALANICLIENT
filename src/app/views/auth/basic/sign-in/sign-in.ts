import { credits, currentYear } from '@/app/constants';
import { Component, OnDestroy } from '@angular/core';
import { RouterLink, Router, ActivatedRoute } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { UserService } from '@/app/core/services/user.service';
import { UserMenuService } from '@/app/core/services/user-menu.service';
import { AuthStateService } from '@/app/core/services/auth-state.service';
import { OwnAccountPromptService } from '@/app/core/services/own-account-prompt.service';
import { LoginRequest, AuthResponse } from '@/app/core/models/auth/auth.models';
import { PasswordStrengthBar } from '@app/components/password-strength-bar';
import { showToast } from '@/app/utils/feedback';
import { PASSWORD_MAX_LENGTH, describeNewPasswordError } from '@/app/utils/password-policy';
import {
    LOGIN_CODE_PATTERN,
    LOGIN_CODE_RESEND_SECONDS,
    LoginStep,
    SignInNavigationState,
    apiErrorMessage,
    loginStepFromError,
} from '@/app/utils/login-steps';
import { adoptAccountLanguage } from '@/app/core/i18n/language';
import { t } from '@core/i18n/translate';
import { TranslatePipe } from '@core/i18n/translate.pipe';

// Giriş üç adımlıdır (bkz. utils/login-steps.ts): e-posta + şifre; e-postası doğrulanmamışsa e-postaya gelen kod;
// şifresi kurala uymuyorsa yeni şifre. Her adımda aynı giriş isteği eksik alan eklenerek tekrarlanır.
@Component({
    selector: 'app-sign-in',
    imports: [RouterLink, FormsModule, PasswordStrengthBar, TranslatePipe],
    templateUrl: './sign-in.html',
    styleUrls: ['./sign-in.scss', '../reset-pw/reset-pw.scss']
})
export class SignIn implements OnDestroy {
    currentYear = currentYear;
    credits = credits;

    readonly maxLength = PASSWORD_MAX_LENGTH;

    step: LoginStep = 'credentials';
    email = '';
    password = '';
    mailCode = '';
    newPassword = '';
    confirmPassword = '';
    rememberMe = false;
    loading = false;
    submitted = false;
    errorMessage = '';
    infoMessage = '';
    showPassword = false;
    resendSeconds = 0;

    private resendTimer: ReturnType<typeof setInterval> | null = null;

    constructor(private userService: UserService, private userMenuService: UserMenuService, private authState: AuthStateService, private ownAccountPrompt: OwnAccountPromptService, private router: Router, private route: ActivatedRoute) {
        // Kayıttan gelen kullanıcı: e-posta dolu gelir, ilk girişte kodla doğrulayacağı yazılır
        const state = (history.state ?? {}) as SignInNavigationState;
        if (state.registeredEmail) {
            this.email = state.registeredEmail;
            this.infoMessage = state.mailVerified
                ? t('Hesabınız oluşturuldu. Şifrenizle giriş yapın.')
                : t('Hesabınız oluşturuldu. Şifrenizle giriş yapın; e-postanıza gelecek kodla adresinizi doğrulayacaksınız.');
        }
    }

    ngOnDestroy(): void {
        this.stopResendTimer();
    }

    get mailCodeError(): string {
        const code = this.mailCode.trim();
        if (!code) return t('Doğrulama kodu zorunludur.');
        return LOGIN_CODE_PATTERN.test(code) ? '' : t('Kod 6 haneli bir sayı olmalıdır.');
    }

    get newPasswordError(): string {
        return describeNewPasswordError(this.newPassword, this.password);
    }

    get confirmPasswordError(): string {
        if (!this.confirmPassword) return t('Yeni şifreyi tekrar girin.');
        return this.confirmPassword === this.newPassword ? '' : t('Şifreler birbiriyle aynı değil.');
    }

    onSubmit(): void {
        if (this.loading) return;
        this.submitted = true;
        if (this.step === 'mail-code' && this.mailCodeError) return;
        if (this.step === 'new-password' && (this.newPasswordError || this.confirmPasswordError)) return;
        this.doLogin(this.buildRequest());
    }

    /** Aynı adrese yeni kod ister: kodsuz giriş isteği API'ye kodu yeniden gönderttirir (60 sn'de bir). */
    async resendCode(): Promise<void> {
        if (this.loading || this.resendSeconds > 0) return;
        this.mailCode = '';
        this.submitted = false;
        await this.doLogin({ email: this.email, password: this.password }, true);
    }

    backToCredentials(): void {
        if (this.loading) return;
        this.step = 'credentials';
        this.mailCode = '';
        this.newPassword = '';
        this.confirmPassword = '';
        this.submitted = false;
        this.errorMessage = '';
        this.infoMessage = '';
        this.stopResendTimer();
    }

    private buildRequest(): LoginRequest {
        const request: LoginRequest = { email: this.email, password: this.password };
        if (this.step === 'mail-code') request.mailCode = this.mailCode.trim();
        if (this.step === 'new-password') request.newPassword = this.newPassword;
        return request;
    }

    private async doLogin(loginRequest: LoginRequest, resending = false): Promise<void> {
        this.loading = true;
        this.errorMessage = '';
        try {
            const apiResponse = await this.userService.login(loginRequest);
            const data: AuthResponse | null = apiResponse?.data ?? null;

            if (!data || !data.accessToken) {
                this.errorMessage = t('Giriş başarısız. Geçersiz yanıt.');
                return;
            }

            this.stopResendTimer();

            // Token'ları kaydet
            localStorage.setItem('accessToken', data.accessToken);
            if (data.refreshToken) {
                localStorage.setItem('refreshToken', data.refreshToken);
            }

            // Tüm auth verisini kaydet
            this.authState.setProfile(data);

            // Şirketin ortak e-postasıyla girildiyse panel açılınca kendi hesabını eklemesi sorulur
            this.ownAccountPrompt.markLogin(loginRequest.email);

            // Kullanıcı menülerini yükle
            await this.userMenuService.loadUserMenus();

            // returnUrl varsa oraya, yoksa dashboard'a yönlendir. Hesabın dili bu cihazdakinden farklıysa (cihazda dil
            // seçilmemişse) sayfa o dilde yeniden yüklenerek açılır.
            const returnUrl = this.route.snapshot.queryParams['returnUrl'] || '/dashboard';
            if (adoptAccountLanguage(data.language)) {
                window.location.assign(returnUrl);
                return;
            }
            this.router.navigateByUrl(returnUrl);
        } catch (err) {
            const nextStep = loginStepFromError(err);
            if (nextStep) {
                this.enterStep(nextStep, apiErrorMessage(err), resending);
            } else {
                this.errorMessage = apiErrorMessage(err) || t('Giriş başarısız. Lütfen bilgilerinizi kontrol edin.');
            }
        } finally {
            this.loading = false;
        }
    }

    private enterStep(nextStep: LoginStep, message: string, resending: boolean): void {
        const enteringCodeStep = nextStep === 'mail-code' && (this.step !== 'mail-code' || resending);

        this.step = nextStep;
        this.submitted = false;
        this.infoMessage = message;

        if (nextStep === 'mail-code' && enteringCodeStep) {
            this.mailCode = '';
            this.startResendTimer();
            if (resending) showToast('success', t('Yeni doğrulama kodu gönderildi.'));
        }
        if (nextStep === 'new-password') {
            this.newPassword = '';
            this.confirmPassword = '';
            this.stopResendTimer();
        }
    }

    private startResendTimer(): void {
        this.stopResendTimer();
        this.resendSeconds = LOGIN_CODE_RESEND_SECONDS;
        this.resendTimer = setInterval(() => {
            this.resendSeconds = Math.max(0, this.resendSeconds - 1);
            if (this.resendSeconds === 0) this.stopResendTimer();
        }, 1000);
    }

    private stopResendTimer(): void {
        if (this.resendTimer) {
            clearInterval(this.resendTimer);
            this.resendTimer = null;
        }
    }
}
