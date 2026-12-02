import { Component, Input } from '@angular/core';
import { DatePipe } from '@angular/common';
import { UserResponse } from '@core/models/user/user.models';
import { TranslatePipe } from '@core/i18n/translate.pipe';

// Profilim sol kartı: kimlik (fotoğraf / baş harfler, ad, e-posta, durum) ve hesap bilgileri
@Component({
    selector: 'app-profile-card',
    imports: [DatePipe, TranslatePipe],
    templateUrl: './profile-card.html',
    styleUrl: './profile-card.scss',
})
export class ProfileCard {
    @Input() user: UserResponse | null = null;

    get fullName(): string {
        return [this.user?.name, this.user?.lastName].filter(Boolean).join(' ');
    }

    get initials(): string {
        const n = this.user?.name?.charAt(0) ?? '';
        const l = this.user?.lastName?.charAt(0) ?? '';
        return (n + l).toLocaleUpperCase('tr-TR') || '?';
    }
}
