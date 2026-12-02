import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { DatePipe } from '@angular/common';
import { RegisterInvitationService } from '@core/services/register-invitation.service';
import { RegisterInvitationPreview } from '@core/models/register-invitation/register-invitation.models';
import { PasswordStrengthBar } from '@app/components/password-strength-bar';
import { describeHttpError } from '@/app/utils/feedback';
import { PASSWORD_MAX_LENGTH, describeNewPasswordError } from '@/app/utils/password-policy';
import { SignInNavigationState } from '@/app/utils/login-steps';
import { t } from '@core/i18n/translate';
import { TranslatePipe } from '@core/i18n/translate.pipe';

const NAME_MAX_LENGTH = 100;
// Davet kodu 64 karakterlik küçük harf onaltılık metin (API: RegisterInvitationService.NewToken; eskiler 64 karakter)
const TOKEN_PATTERN = /^[0-9a-f]{32,128}$/;

// Davet kabul sayfası (A6, oturumsuz): e-postadaki `/auth/invite?kod=…` bağlantısı. Davet API'den doğrulanır, kişi adını
// ve şifresini yazıp davetin şirketine kaydolur; adres davetle doğrulanmış sayılır, giriş sayfasına geçilir.
@Component({
    selector: 'app-invite',
    imports: [RouterLink, FormsModule, DatePipe, PasswordStrengthBar, TranslatePipe],
    templateUrl: './invite.html',
    styleUrls: ['../sign-in/sign-in.scss', '../reset-pw/reset-pw.scss'],
})
export class InvitePage implements OnInit {
    readonly nameMaxLength = NAME_MAX_LENGTH;
    readonly passwordMaxLength = PASSWORD_MAX_LENGTH;

    loading = true;
    invalidMessage = '';
    preview: RegisterInvitationPreview | null = null;

    name = '';
    lastName = '';
    password = '';
    confirmPassword = '';
    showPassword = false;
    submitted = false;
    saving = false;
    errorMessage = '';

    private token = '';

    constructor(
        private route: ActivatedRoute,
        private router: Router,
        private invitationService: RegisterInvitationService,
    ) {}

    async ngOnInit(): Promise<void> {
        const code = (this.route.snapshot.queryParamMap.get('kod') ?? '').trim().toLowerCase();
        if (!TOKEN_PATTERN.test(code)) {
            this.loading = false;
            this.invalidMessage = t('Davet bağlantısı geçersiz. E-postadaki bağlantıyı eksiksiz açtığınızdan emin olun.');
            return;
        }

        this.token = code;
        try {
            this.preview = await this.invitationService.preview(code);
            if (!this.preview) {
                this.invalidMessage = t('Davet bulunamadı.');
                return;
            }
            this.name = this.preview.name ?? '';
            this.lastName = this.preview.lastName ?? '';
        } catch (err) {
            this.invalidMessage = describeHttpError(err) || t('Davet bulunamadı.');
        } finally {
            this.loading = false;
        }
    }

    get nameError(): string {
        const value = this.name.trim();
        if (!value) return t('Ad zorunludur.');
        return value.length > NAME_MAX_LENGTH ? t('En çok {count} karakter yazılabilir.', { count: NAME_MAX_LENGTH }) : '';
    }

    get lastNameError(): string {
        const value = this.lastName.trim();
        if (!value) return t('Soyad zorunludur.');
        return value.length > NAME_MAX_LENGTH ? t('En çok {count} karakter yazılabilir.', { count: NAME_MAX_LENGTH }) : '';
    }

    get passwordError(): string {
        return describeNewPasswordError(this.password);
    }

    get confirmPasswordError(): string {
        if (!this.confirmPassword) return t('Şifreyi tekrar girin.');
        return this.confirmPassword === this.password ? '' : t('Şifreler birbiriyle aynı değil.');
    }

    async submit(): Promise<void> {
        this.submitted = true;
        if (!this.preview || this.saving) return;
        if (this.nameError || this.lastNameError || this.passwordError || this.confirmPasswordError) return;

        this.saving = true;
        this.errorMessage = '';
        try {
            await this.invitationService.register({
                name: this.name.trim(),
                lastName: this.lastName.trim(),
                email: this.preview.email,
                password: this.password,
                token: this.token,
            });
            const state: SignInNavigationState = { registeredEmail: this.preview.email, mailVerified: true };
            await this.router.navigate(['/auth/sign-in'], { state });
        } catch (err) {
            this.errorMessage = describeHttpError(err) || t('Kayıt tamamlanamadı. Lütfen tekrar deneyin.');
        } finally {
            this.saving = false;
        }
    }
}
