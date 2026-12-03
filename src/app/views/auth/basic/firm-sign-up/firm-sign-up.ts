import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { credits, currentYear } from '@/app/constants';
import { PasswordStrengthBar } from '@app/components/password-strength-bar';
import { FirmSignupService } from '@core/services/firm-signup.service';
import { SiteContentService } from '@core/services/site-content.service';
import { SitePlan } from '@core/models/site-content/site-content.models';
import { formatPlanLimit, pickLanguage } from '@/app/utils/site-content';
import { describeNewPasswordError } from '@/app/utils/password-policy';
import { SignInNavigationState, apiErrorMessage } from '@/app/utils/login-steps';
import {
    FIRM_NAME_MAX_LENGTH,
    FIRM_PERSON_NAME_MAX_LENGTH,
    FIRM_PHONE_MAX_LENGTH,
    FIRM_SIGNUP_PLAN_KEY,
    FirmSignupForm,
    describeFirmSignupError,
} from '@/app/utils/firm-signup';
import { t } from '@core/i18n/translate';
import { TranslatePipe } from '@core/i18n/translate.pipe';

/**
 * Firma kaydı (/auth/firm-sign-up): ürünü kendi müşterilerine destek vermek için kullanacak firma. Firma, firmanın
 * şirketi ve firma yöneticisi açılır; token verilmez, kullanıcı giriş sayfasına geçer. İlk girişten sonra Anasayfa
 * kurulum sihirbazını açar. Müşteri kaydı ayrıdır (/auth/sign-up; bağlantısı gizli, adres açık).
 * Formun üstünde firmanın açılacağı plan (Ücretsiz) ve sitede açıklanan sınırları yazar; plan sitede gösterilmiyorsa
 * ya da okunamazsa not çıkmaz.
 */
@Component({
    selector: 'app-firm-sign-up',
    imports: [RouterLink, FormsModule, PasswordStrengthBar, TranslatePipe],
    templateUrl: './firm-sign-up.html',
    styleUrls: ['../sign-in/sign-in.scss', '../reset-pw/reset-pw.scss', './firm-sign-up.scss'],
})
export class FirmSignUp implements OnInit {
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

    /** Firmanın açılacağı planın adı ve sitede açıklanan sınırları; bilinmiyorsa boş (not çıkmaz). */
    startPlanName = '';
    startPlanLimits: string[] = [];

    constructor(
        private firmSignupService: FirmSignupService,
        private siteContentService: SiteContentService,
        private router: Router,
    ) {}

    async ngOnInit(): Promise<void> {
        try {
            const plans = await this.siteContentService.getPlans();
            const plan = plans.find(p => p.key === FIRM_SIGNUP_PLAN_KEY);
            if (plan) this.applyStartPlan(plan);
        } catch {
            // Plan notu bilgi amaçlıdır: okunamazsa kayıt formu yine çalışır
        }
    }

    private applyStartPlan(plan: SitePlan): void {
        this.startPlanName = pickLanguage(plan.name, plan.nameEn);
        const limits: string[] = [];
        if (plan.agentLimit !== null) limits.push(t('Destek personeli: {value}', { value: formatPlanLimit(plan.agentLimit) }));
        if (plan.companyLimit !== null) limits.push(t('Müşteri şirketi: {value}', { value: formatPlanLimit(plan.companyLimit) }));
        if (plan.storageLimitGb !== null) limits.push(t('Dosya alanı: {value}', { value: formatPlanLimit(plan.storageLimitGb, 'GB') }));
        this.startPlanLimits = limits;
    }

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
