import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { UserResponse, UpdateUserRequest } from '@core/models/user/user.models';
import { UserService } from '@core/services/user.service';
import { describeHttpError, showToast } from '@/app/utils/feedback';
import { t } from '@core/i18n/translate';
import { TranslatePipe } from '@core/i18n/translate.pipe';

// Profilim > Profil Bilgileri: kullanıcının kendi adını, telefonunu, cinsiyetini ve fotoğraf adresini güncellemesi
@Component({
    selector: 'app-settings',
    imports: [FormsModule, TranslatePipe],
    templateUrl: './settings.html',
    styleUrl: './settings.scss',
})
export class Settings implements OnChanges {
    @Input() user: UserResponse | null = null;
    @Output() profileUpdated = new EventEmitter<void>();

    formModel: UpdateUserRequest = {
        name: '',
        lastName: '',
        gender: '',
        isBlocked: false,
        phoneNumber: null,
        photoUrl: null
    };

    saving = false;
    errorMessage = '';

    constructor(private userService: UserService) {}

    ngOnChanges(changes: SimpleChanges): void {
        if (changes['user'] && this.user) {
            this.formModel = {
                name: this.user.name || '',
                lastName: this.user.lastName || '',
                gender: this.user.gender || '',
                isBlocked: this.user.isBlocked,
                phoneNumber: this.user.phoneNumber || null,
                photoUrl: this.user.photoUrl || null
            };
        }
    }

    async onSubmit(): Promise<void> {
        if (!this.user || this.saving) return;
        this.saving = true;
        this.errorMessage = '';
        try {
            const response = await this.userService.updateUser(this.user.id, this.formModel);
            if (response.isSuccess) {
                showToast('success', t('Profil bilgileriniz güncellendi.'));
                this.profileUpdated.emit();
            } else {
                this.errorMessage = t('Profil bilgileri güncellenemedi. Lütfen tekrar deneyin.');
            }
        } catch (err) {
            this.errorMessage = describeHttpError(err) || t('Profil bilgileri güncellenemedi. Lütfen tekrar deneyin.');
        } finally {
            this.saving = false;
        }
    }
}
