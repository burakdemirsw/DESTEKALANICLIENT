import { Component, ViewChild } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { PasswordStrengthBar } from '@app/components/password-strength-bar';
import { UserService } from '@core/services/user.service';
import { PushNotificationsService } from '@core/services/push-notifications.service';
import { describeHttpError, showToast } from '@/app/utils/feedback';
import { PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH, describeNewPasswordError } from '@/app/utils/password-policy';
import { t } from '@core/i18n/translate';
import { TranslatePipe } from '@core/i18n/translate.pipe';

// Profildeki "Şifre" sekmesi: giriş yapan kullanıcı mevcut şifresini doğrulayarak şifresini değiştirir. Kullanıcı
// token'dan alınır; mevcut şifreyi API doğrular. Bu oturum açık kalır (servis yeni token'ı kaydeder), kullanıcının
// diğer cihazlardaki oturumları kapanır.
@Component({
    selector: 'app-change-password',
    imports: [FormsModule, PasswordStrengthBar, TranslatePipe],
    templateUrl: './change-password.html',
    styleUrl: './change-password.scss',
})
export class ChangePassword {
    @ViewChild(NgForm) private form?: NgForm;

    readonly minLength = PASSWORD_MIN_LENGTH;
    readonly maxLength = PASSWORD_MAX_LENGTH;

    currentPassword = '';
    newPassword = '';
    confirmPassword = '';
    showCurrent = false;
    showNew = false;
    saving = false;
    errorMessage = '';

    constructor(private userService: UserService, private pushNotifications: PushNotificationsService) {}

    get currentPasswordError(): string {
        return this.currentPassword ? '' : t('Mevcut şifre zorunludur.');
    }

    get newPasswordError(): string {
        return describeNewPasswordError(this.newPassword, this.currentPassword);
    }

    get confirmPasswordError(): string {
        if (!this.confirmPassword) return t('Yeni şifreyi tekrar girin.');
        return this.confirmPassword === this.newPassword ? '' : t('Şifreler birbiriyle aynı değil.');
    }

    get isValid(): boolean {
        return !this.currentPasswordError && !this.newPasswordError && !this.confirmPasswordError;
    }

    async submit(): Promise<void> {
        if (this.saving || !this.isValid) return;
        this.saving = true;
        this.errorMessage = '';
        try {
            await this.userService.changePassword({
                currentPassword: this.currentPassword,
                newPassword: this.newPassword,
            });
            // Eski oturumla birlikte bu cihazın telefon bildirimi kaydı da silindi: yeni oturuma bağlanır
            this.pushNotifications.sync();
            this.reset();
            showToast('success', t('Şifreniz değiştirildi. Diğer cihazlardaki oturumlarınız kapatıldı.'));
        } catch (err) {
            this.errorMessage = describeHttpError(err) || t('Şifre değiştirilemedi. Lütfen tekrar deneyin.');
        } finally {
            this.saving = false;
        }
    }

    private reset(): void {
        this.showCurrent = false;
        this.showNew = false;
        // Alanları boşaltır ve "dokunuldu" işaretini kaldırır: boş alanlar hata olarak görünmez
        this.form?.resetForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    }
}
