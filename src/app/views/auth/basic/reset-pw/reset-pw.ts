import { credits, currentYear } from '@/app/constants';
import { Component, OnDestroy } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { UserService } from '@core/services/user.service';
import { describeHttpError, showToast } from '@/app/utils/feedback';
import { PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH, describeNewPasswordError } from '@/app/utils/password-policy';
import { t } from '@core/i18n/translate';
import { TranslatePipe } from '@core/i18n/translate.pipe';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const CODE_PATTERN = /^\d{6}$/;
// API aynı adrese 60 saniyeden sık kod göndermez; düğme de o kadar bekler
const RESEND_WAIT_SECONDS = 60;

type ResetStep = 'email' | 'code';

// Şifremi Unuttum: önce e-posta girilip 6 haneli kod istenir, sonra adrese gelen kod ve yeni şifre girilir. Adres
// kayıtlı değilse API yine başarılı döner (kod gitmez); bu yüzden metinler "kayıtlıysa" der. Şifre değişince
// kullanıcının açık oturumları kapanır, giriş sayfasına dönülür.
@Component({
    selector: 'app-reset-pw',
    imports: [RouterLink, FormsModule, TranslatePipe],
    templateUrl: './reset-pw.html',
    styleUrls: ['../sign-in/sign-in.scss', './reset-pw.scss'],
})
export class ResetPw implements OnDestroy {
    currentYear = currentYear;
    credits = credits;

    readonly minLength = PASSWORD_MIN_LENGTH;
    readonly maxLength = PASSWORD_MAX_LENGTH;

    step: ResetStep = 'email';
    email = '';
    codeSentTo = '';
    code = '';
    newPassword = '';
    confirmPassword = '';
    showPassword = false;
    sending = false;
    saving = false;
    submitted = false;
    resendSeconds = 0;
    errorMessage = '';

    private resendTimer: ReturnType<typeof setInterval> | null = null;

    constructor(private userService: UserService, private router: Router) {}

    ngOnDestroy(): void {
        this.stopResendTimer();
    }

    get busy(): boolean {
        return this.sending || this.saving;
    }

    get emailError(): string {
        const email = this.email.trim();
        if (!email) return t('E-posta zorunludur.');
        return EMAIL_PATTERN.test(email) ? '' : t('Geçerli bir e-posta adresi girin.');
    }

    get codeError(): string {
        const code = this.code.trim();
        if (!code) return t('Doğrulama kodu zorunludur.');
        return CODE_PATTERN.test(code) ? '' : t('Kod 6 haneli bir sayı olmalıdır.');
    }

    get newPasswordError(): string {
        return describeNewPasswordError(this.newPassword);
    }

    get confirmPasswordError(): string {
        if (!this.confirmPassword) return t('Yeni şifreyi tekrar girin.');
        return this.confirmPassword === this.newPassword ? '' : t('Şifreler birbiriyle aynı değil.');
    }

    /** Enter: ilk adımda kod gönderir, ikinci adımda şifreyi değiştirir. */
    submit(): void {
        this.submitted = true;
        if (this.step === 'email') {
            this.requestCode();
        } else {
            this.save();
        }
    }

    /** Kod ister: ilk adımda kod adımına geçer, kod adımında aynı adrese yeni kod gönderir. */
    async requestCode(): Promise<void> {
        if (this.busy) return;
        if (this.step === 'code' && this.resendSeconds > 0) return;
        if (this.step === 'email' && this.emailError) return;

        const email = this.step === 'email' ? this.email.trim() : this.codeSentTo;
        this.sending = true;
        this.errorMessage = '';
        try {
            await this.userService.forgotPassword({ email });
            if (this.step === 'code') {
                showToast('success', t('Yeni doğrulama kodu gönderildi.'));
            }
            this.codeSentTo = email;
            this.code = '';
            this.step = 'code';
            this.submitted = false;
            this.startResendTimer();
        } catch (err) {
            this.errorMessage = describeHttpError(err) || t('Doğrulama kodu gönderilemedi. Lütfen tekrar deneyin.');
        } finally {
            this.sending = false;
        }
    }

    /** E-postayı değiştirmek için ilk adıma döner. */
    backToEmail(): void {
        if (this.busy) return;
        this.step = 'email';
        this.code = '';
        this.submitted = false;
        this.errorMessage = '';
    }

    async save(): Promise<void> {
        if (this.step !== 'code' || this.busy) return;
        if (this.codeError || this.newPasswordError || this.confirmPasswordError) return;

        this.saving = true;
        this.errorMessage = '';
        try {
            await this.userService.resetPasswordWithCode({
                email: this.codeSentTo,
                code: this.code.trim(),
                newPassword: this.newPassword,
            });
            this.stopResendTimer();
            showToast('success', t('Şifreniz değiştirildi. Yeni şifrenizle giriş yapabilirsiniz.'));
            await this.router.navigate(['/auth/sign-in']);
        } catch (err) {
            this.errorMessage = describeHttpError(err) || t('Şifre değiştirilemedi. Lütfen tekrar deneyin.');
        } finally {
            this.saving = false;
        }
    }

    private startResendTimer(): void {
        this.stopResendTimer();
        this.resendSeconds = RESEND_WAIT_SECONDS;
        this.resendTimer = setInterval(() => {
            this.resendSeconds--;
            if (this.resendSeconds <= 0) this.stopResendTimer();
        }, 1000);
    }

    private stopResendTimer(): void {
        if (this.resendTimer) {
            clearInterval(this.resendTimer);
            this.resendTimer = null;
        }
        this.resendSeconds = 0;
    }
}
