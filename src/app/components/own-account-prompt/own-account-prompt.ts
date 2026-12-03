import { Component, HostListener, OnDestroy, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { OwnAccountPromptService, normalizeEmail } from '@core/services/own-account-prompt.service';
import { UsersService } from '@core/services/users.service';
import { CreateOwnAccountRequest } from '@core/models/user/user.models';
import { describeHttpError, showToast } from '@/app/utils/feedback';
import { describeNewPasswordError } from '@/app/utils/password-policy';
import { splitAtPlaceholder } from '@/app/utils/string-utils';
import { TranslatePipe } from '@core/i18n/translate.pipe';
import { t } from '@core/i18n/translate';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const CODE_PATTERN = /^\d{6}$/;
// API aynı adrese 60 saniyeden sık kod göndermez; düğme de o kadar bekler
const RESEND_WAIT_SECONDS = 60;

interface OwnAccountForm {
    name: string;
    lastName: string;
    email: string;
    password: string;
    gender: string;
}

type PromptStep = 'form' | 'code';

// Şirketin ortak e-postasıyla giriş yapılınca açılır: kişi kendi e-postasıyla şirketine kullanıcı ekler. E-postanın
// kişiye ait olduğu 6 haneli kodla doğrulanır: önce bilgiler girilip kod istenir, sonra adrese gelen kod girilince
// kullanıcı açılır (giriş yapanın şirketine, e-postası onaylı). "Daha Sonra" yalnız bu girişte kapatır.
@Component({
    selector: 'app-own-account-prompt',
    imports: [FormsModule, TranslatePipe],
    templateUrl: './own-account-prompt.html',
    styleUrl: './own-account-prompt.scss',
})
export class OwnAccountPrompt implements OnInit, OnDestroy {
    visible = false;
    step: PromptStep = 'form';
    sending = false;
    saving = false;
    showPassword = false;
    companyEmail = '';
    codeSentTo = '';
    code = '';
    resendSeconds = 0;
    errorMessage = '';
    form: OwnAccountForm = { name: '', lastName: '', email: '', password: '', gender: 'Erkek' };

    // Açıklamalar tek çeviri anahtarıdır; e-posta adresi şablonda arada kalın basılır
    readonly introText = splitAtPlaceholder(t('Şirketinizin ortak e-posta adresiyle {email} giriş yaptınız. Taleplerinizi kendi adınıza açıp takip edebilmeniz için kendi e-posta adresinizle şirketinize kullanıcı ekleyin. Adresin size ait olduğunu doğrulamak için bu adrese bir kod göndereceğiz.'), '{email}');
    readonly codeSentText = splitAtPlaceholder(t('{email} adresine 6 haneli bir doğrulama kodu gönderdik. Kod 10 dakika geçerlidir; gelen kutunuzda göremezseniz istenmeyen (spam) klasörüne bakın.'), '{email}');

    private resendTimer: ReturnType<typeof setInterval> | null = null;

    constructor(
        private promptService: OwnAccountPromptService,
        private usersService: UsersService,
    ) {}

    async ngOnInit(): Promise<void> {
        const companyEmail = await this.promptService.consumeCompanyEmailLogin();
        if (companyEmail) {
            this.companyEmail = companyEmail;
            this.visible = true;
        } else {
            this.promptService.active = false;
        }
    }

    ngOnDestroy(): void {
        this.stopResendTimer();
    }

    get busy(): boolean {
        return this.sending || this.saving;
    }

    get nameError(): string {
        return this.form.name.trim() ? '' : t('Ad zorunludur.');
    }

    get lastNameError(): string {
        return this.form.lastName.trim() ? '' : t('Soyad zorunludur.');
    }

    get emailError(): string {
        const email = this.form.email.trim();
        if (!email) return t('E-posta zorunludur.');
        if (!EMAIL_PATTERN.test(email)) return t('Geçerli bir e-posta adresi girin.');
        if (normalizeEmail(email) === normalizeEmail(this.companyEmail)) {
            return t('Şirket e-postası yerine kendi e-posta adresinizi girin.');
        }
        return '';
    }

    get passwordError(): string {
        return describeNewPasswordError(this.form.password);
    }

    get isFormValid(): boolean {
        return !this.nameError && !this.lastNameError && !this.emailError && !this.passwordError;
    }

    get codeError(): string {
        const code = this.code.trim();
        if (!code) return t('Doğrulama kodu zorunludur.');
        return CODE_PATTERN.test(code) ? '' : t('Kod 6 haneli bir sayı olmalıdır.');
    }

    @HostListener('document:keydown.escape')
    dismiss(): void {
        if (!this.visible || this.busy) return;
        this.hide();
    }

    /** Enter: ilk adımda kod gönderir, ikinci adımda hesabı ekler. */
    submit(): void {
        if (this.step === 'form') {
            this.requestCode();
        } else {
            this.save();
        }
    }

    /** Kod ister: ilk adımda kod adımına geçer, kod adımında aynı adrese yeni kod gönderir. */
    async requestCode(): Promise<void> {
        if (this.busy) return;
        // Bekleme yalnız aynı adrese yeniden göndermede; ilk adımda e-posta değişmiş olabilir (API adres başına sınırlar)
        if (this.step === 'code' && this.resendSeconds > 0) return;
        if (this.step === 'form' && !this.isFormValid) return;

        const email = this.step === 'form' ? this.form.email.trim() : this.codeSentTo;
        this.sending = true;
        this.errorMessage = '';
        try {
            await this.usersService.sendOwnAccountCode({ email });
            if (this.step === 'code') {
                showToast('success', t('Yeni doğrulama kodu gönderildi.'));
            }
            this.codeSentTo = email;
            this.code = '';
            this.step = 'code';
            this.startResendTimer();
        } catch (err) {
            this.errorMessage = describeHttpError(err) || t('Doğrulama kodu gönderilemedi. Lütfen tekrar deneyin.');
        } finally {
            this.sending = false;
        }
    }

    /** E-postayı değiştirmek için ilk adıma döner; yeni adrese yeniden kod istenir. */
    backToForm(): void {
        if (this.busy) return;
        this.step = 'form';
        this.code = '';
        this.errorMessage = '';
    }

    async save(): Promise<void> {
        if (this.step !== 'code' || this.codeError || this.busy) return;
        this.saving = true;
        this.errorMessage = '';
        try {
            const request: CreateOwnAccountRequest = {
                name: this.form.name.trim(),
                lastName: this.form.lastName.trim(),
                email: this.codeSentTo,
                password: this.form.password,
                gender: this.form.gender,
                code: this.code.trim(),
            };
            await this.usersService.createOwnAccount(request);
            this.hide();
            showToast('success', t('Hesabınız eklendi. Bundan sonra kendi e-postanızla giriş yapabilirsiniz.'));
        } catch (err) {
            this.errorMessage = describeHttpError(err) || t('Hesabınız eklenemedi. Lütfen tekrar deneyin.');
        } finally {
            this.saving = false;
        }
    }

    private hide(): void {
        this.visible = false;
        this.promptService.active = false;
        this.stopResendTimer();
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
