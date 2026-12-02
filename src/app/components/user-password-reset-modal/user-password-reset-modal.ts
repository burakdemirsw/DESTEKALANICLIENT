import { AfterViewInit, Component, ElementRef, EventEmitter, HostListener, Input, Output, ViewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TranslatePipe } from '@core/i18n/translate.pipe';
import { t } from '@core/i18n/translate';
import { UsersService } from '@core/services/users.service';
import { UserResponse } from '@core/models/user/user.models';
import { describeHttpError, showToast } from '@/app/utils/feedback';
import { PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH, describeNewPasswordError } from '@/app/utils/password-policy';

// Destek yöneticisinin bir kullanıcıya yeni şifre verdiği pencere (mevcut şifre sorulmaz). Şifre kullanıcıya
// e-postayla gitmez; yönetici kendisi iletir. Kullanıcının açık oturumları kapanır. Yetkiyi API verir (yalnız yönetici).
@Component({
    selector: 'app-user-password-reset-modal',
    imports: [FormsModule, TranslatePipe],
    templateUrl: './user-password-reset-modal.html',
    styleUrl: './user-password-reset-modal.scss',
})
export class UserPasswordResetModal implements AfterViewInit {
    @Input({ required: true }) user!: UserResponse;
    @Output() closed = new EventEmitter<void>();

    @ViewChild('passwordInput') private passwordInput?: ElementRef<HTMLInputElement>;

    readonly minLength = PASSWORD_MIN_LENGTH;
    readonly maxLength = PASSWORD_MAX_LENGTH;

    newPassword = '';
    confirmPassword = '';
    showPassword = false;
    saving = false;
    errorMessage = '';

    constructor(private usersService: UsersService) {}

    ngAfterViewInit(): void {
        setTimeout(() => this.passwordInput?.nativeElement.focus());
    }

    get userName(): string {
        return `${this.user.name ?? ''} ${this.user.lastName ?? ''}`.trim() || (this.user.email ?? '');
    }

    get newPasswordError(): string {
        return describeNewPasswordError(this.newPassword);
    }

    get confirmPasswordError(): string {
        if (!this.confirmPassword) return t('Yeni şifreyi tekrar girin.');
        return this.confirmPassword === this.newPassword ? '' : t('Şifreler birbiriyle aynı değil.');
    }

    get isValid(): boolean {
        return !this.newPasswordError && !this.confirmPasswordError;
    }

    @HostListener('document:keydown.escape')
    close(): void {
        if (!this.saving) this.closed.emit();
    }

    async submit(): Promise<void> {
        if (this.saving || !this.isValid) return;
        this.saving = true;
        this.errorMessage = '';
        try {
            await this.usersService.resetPassword(this.user.id, { newPassword: this.newPassword });
            showToast('success', t('{name} için yeni şifre kaydedildi.', { name: this.userName }));
            this.closed.emit();
        } catch (err) {
            this.errorMessage = describeHttpError(err) || t('Şifre değiştirilemedi. Lütfen tekrar deneyin.');
        } finally {
            this.saving = false;
        }
    }
}
