import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { credits, currentYear } from '@/app/constants';
import { PasswordStrengthBar } from '@app/components/password-strength-bar';
import { FirmSignupService } from '@core/services/firm-signup.service';
import { describeNewPasswordError } from '@/app/utils/password-policy';
import { SignInNavigationState, apiErrorMessage } from '@/app/utils/login-steps';
import {
    FIRM_NAME_MAX_LENGTH,
    FIRM_PERSON_NAME_MAX_LENGTH,
    FIRM_PHONE_MAX_LENGTH,
    FirmSignupForm,
    describeFirmSignupError,
} from '@/app/utils/firm-signup';
import { t } from '@core/i18n/translate';
import { TranslatePipe } from '@core/i18n/translate.pipe';

/**
 * Firma kaydı (/auth/firm-sign-up): ürünü kendi müşterilerine destek vermek için kullanacak firma. Firma, firmanın
 * şirketi ve firma yöneticisi açılır; token verilmez, kullanıcı giriş sayfasına geçer ve ilk girişte e-postasını kodla
 * doğrular. İlk girişten sonra Anasayfa kurulum sihirbazını açar. Müşteri kaydı ayrıdır (/auth/sign-up).
 */
@Component({
    selector: 'app-firm-sign-up',
    imports: [RouterLink, FormsModule, PasswordStrengthBar, TranslatePipe],
    templateUrl: './firm-sign-up.html',
    styleUrls: ['../sign-up/sign-up.scss', './firm-sign-up.scss'],
})
export class FirmSignUp {
    readonly currentYear = currentYear;
    readonly credits = credits;
    readonly firmNameMax = FIRM_NAME_MAX_LENGTH;
    readonly personNameMax = FIRM_PERSON_NAME_MAX_LENGTH;
    readonly phoneMax = FIRM_PHONE_MAX_LENGTH;

    form: FirmSignupForm = { firmName: '', name: '', lastName: '', email: '', phoneNumber: '' };
    password = '';
    // Tuzak alan: ekranda görünmez, insan doldurmaz
    website = '';
    agreeTerms = false;
    showPassword = false;
    submitted = false;
    loading = false;
    errorMessage = '';

    constructor(
        private firmSignupService: FirmSignupService,
        private router: Router,
    ) {}

    get formError(): string {
        return describeFirmSignupError(this.form);
    }

    get passwordError(): string {
        return describeNewPasswordError(this.password);
    }

    async onSubmit(): Promise<void> {
        if (this.loading) return;
        this.submitted = true;
        this.errorMessage = '';
        if (this.formError || this.passwordError || !this.agreeTerms) return;

        this.loading = true;
        try {
            const email = this.form.email.trim();
            await this.firmSignupService.signup({
                firmName: this.form.firmName.trim(),
                name: this.form.name.trim(),
                lastName: this.form.lastName.trim(),
                email,
                phoneNumber: this.form.phoneNumber.trim() || null,
                password: this.password,
                website: this.website || null,
            });
            const state: SignInNavigationState = { registeredEmail: email };
            this.router.navigate(['/auth/sign-in'], { state });
        } catch (err) {
            this.errorMessage = apiErrorMessage(err) || t('Firma kaydı yapılamadı. Bilgilerinizi kontrol edip tekrar deneyin.');
        } finally {
            this.loading = false;
        }
    }
}
