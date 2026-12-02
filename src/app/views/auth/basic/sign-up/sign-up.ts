import { credits, currentYear } from '@/app/constants';
import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink, Router } from '@angular/router';
import { PasswordStrengthBar } from "@app/components/password-strength-bar";
import { UserService } from '@/app/core/services/user.service';
import { RegisterRequest } from '@/app/core/models/auth/auth.models';
import { describeNewPasswordError } from '@/app/utils/password-policy';
import { SignInNavigationState, apiErrorMessage } from '@/app/utils/login-steps';
import { SITE_PRIMARY_CTA } from '@/app/views/site/content/site-nav.content';

// Müşteri kaydı (açık kayıt; kullanıcının şirketi açılır). Kayıt token vermez: kullanıcı giriş sayfasına geçer,
// ilk girişte e-postasına gelen kodla adresini doğrular (bkz. utils/login-steps.ts).
@Component({
    selector: 'app-sign-up',
    imports: [RouterLink, PasswordStrengthBar, FormsModule],
    templateUrl: './sign-up.html',
    styleUrl: './sign-up.scss'
})
export class SignUp {
    currentYear = currentYear;
    credits = credits;

    // Firma kaydı açılana kadar firma için kullanmak isteyen tanıtım sitesinin demo formuna gider
    readonly firmCta = SITE_PRIMARY_CTA;

    name = '';
    lastName = '';
    email = '';
    password = '';
    agreeTerms = false;
    loading = false;
    submitted = false;
    errorMessage = '';
    successMessage = '';
    showPassword = false;
    termsError = false;

    constructor(private userService: UserService, private router: Router) {}

    get passwordError(): string {
        return describeNewPasswordError(this.password);
    }

    onSubmit() {
        if (this.loading) return;
        this.submitted = true;
        if (!this.agreeTerms) {
            this.termsError = true;
            return;
        }
        this.termsError = false;
        if (this.passwordError) return;

        this.loading = true;
        this.errorMessage = '';
        this.successMessage = '';

        const registerRequest: RegisterRequest = {
            name: this.name,
            lastName: this.lastName,
            email: this.email,
            password: this.password
        };

        this.doRegister(registerRequest);
    }

    async doRegister(registerRequest: RegisterRequest) {
        try {
            await this.userService.register(registerRequest);
            const state: SignInNavigationState = { registeredEmail: registerRequest.email };
            this.router.navigate(['/auth/sign-in'], { state });
        } catch (err) {
            this.errorMessage = apiErrorMessage(err) || 'Kayıt başarısız. Lütfen bilgilerinizi kontrol edin.';
        } finally {
            this.loading = false;
        }
    }
}
