import { credits, currentYear } from '@/app/constants';
import { Component } from '@angular/core';
import { RouterLink, Router, ActivatedRoute } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { UserService } from '@/app/core/services/user.service';
import { UserMenuService } from '@/app/core/services/user-menu.service';
import { AuthStateService } from '@/app/core/services/auth-state.service';
import { OwnAccountPromptService } from '@/app/core/services/own-account-prompt.service';
import { LoginRequest, AuthResponse } from '@/app/core/models/auth/auth.models';
import { PasswordStrengthBar } from '@app/components/password-strength-bar';
import { PASSWORD_MAX_LENGTH, describeNewPasswordError } from '@/app/utils/password-policy';
import { LoginStep, SignInNavigationState, apiErrorMessage, loginStepFromError } from '@/app/utils/login-steps';
import { adoptAccountLanguage } from '@/app/core/i18n/language';
import { t } from '@core/i18n/translate';
import { TranslatePipe } from '@core/i18n/translate.pipe';

// Giriş e-posta + şifreyledir; şifresi kurala uymuyorsa yeni şifre adımı açılır ve aynı giriş isteği yeni şifre
// eklenerek tekrarlanır (bkz. utils/login-steps.ts). E-posta doğrulaması sorulmaz.
@Component({
    selector: 'app-sign-in',
    imports: [RouterLink, FormsModule, PasswordStrengthBar, TranslatePipe],
    templateUrl: './sign-in.html',
    styleUrls: ['./sign-in.scss', '../reset-pw/reset-pw.scss']
})
export class SignIn {
    currentYear = currentYear;
    credits = credits;

    readonly maxLength = PASSWORD_MAX_LENGTH;

    step: LoginStep = 'credentials';
    email = '';
    password = '';
    newPassword = '';
    confirmPassword = '';
    rememberMe = false;
    loading = false;
    submitted = false;
    errorMessage = '';
    infoMessage = '';
    showPassword = false;

    constructor(private userService: UserService, private userMenuService: UserMenuService, private authState: AuthStateService, private ownAccountPrompt: OwnAccountPromptService, private router: Router, private route: ActivatedRoute) {
        // Kayıttan gelen kullanıcı: e-posta dolu gelir
        const state = (history.state ?? {}) as SignInNavigationState;
        if (state.registeredEmail) {
            this.email = state.registeredEmail;
            this.infoMessage = t('Hesabınız oluşturuldu. Şifrenizle giriş yapın.');
        }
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
        if (this.step === 'new-password' && (this.newPasswordError || this.confirmPasswordError)) return;
        this.doLogin(this.buildRequest());
    }

    backToCredentials(): void {
        if (this.loading) return;
        this.step = 'credentials';
        this.newPassword = '';
        this.confirmPassword = '';
        this.submitted = false;
        this.errorMessage = '';
        this.infoMessage = '';
    }

    private buildRequest(): LoginRequest {
        const request: LoginRequest = { email: this.email, password: this.password };
        if (this.step === 'new-password') request.newPassword = this.newPassword;
        return request;
    }

    private async doLogin(loginRequest: LoginRequest): Promise<void> {
        this.loading = true;
        this.errorMessage = '';
        try {
            const apiResponse = await this.userService.login(loginRequest);
            const data: AuthResponse | null = apiResponse?.data ?? null;

            if (!data || !data.accessToken) {
                this.errorMessage = t('Giriş başarısız. Geçersiz yanıt.');
                return;
            }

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
                this.enterStep(nextStep, apiErrorMessage(err));
            } else {
                this.errorMessage = apiErrorMessage(err) || t('Giriş başarısız. Lütfen bilgilerinizi kontrol edin.');
            }
        } finally {
            this.loading = false;
        }
    }

    private enterStep(nextStep: LoginStep, message: string): void {
        this.step = nextStep;
        this.submitted = false;
        this.infoMessage = message;
        this.newPassword = '';
        this.confirmPassword = '';
    }
}
