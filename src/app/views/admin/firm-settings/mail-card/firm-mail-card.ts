import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { TenantSettingsService } from '@core/services/tenant-settings.service';
import { TenantNotificationSettings } from '@core/models/tenant-setting/tenant-setting.models';
import { describeHttpError, showToast } from '@/app/utils/feedback';
import { TranslatePipe } from '@core/i18n/translate.pipe';
import { t } from '@core/i18n/translate';

/**
 * Firma Ayarları > E-posta Bildirimleri: mesai saatleri dışında destek ekibine talep e-postası gitsin mi. Kuralı API
 * uygular (zil her durumda gider); mesai saatleri tanımlı değilse ayarın etkisi yoktur.
 */
@Component({
    selector: 'app-firm-mail-card',
    imports: [FormsModule, RouterLink, TranslatePipe],
    templateUrl: './firm-mail-card.html',
    styleUrl: '../firm-settings.scss',
})
export class FirmMailCard implements OnInit {
    loading = true;
    loadError = '';
    saving = false;
    form: TenantNotificationSettings = { staffMailOutsideHoursEnabled: true };
    private saved: TenantNotificationSettings = { ...this.form };

    constructor(private tenantSettingsService: TenantSettingsService) {}

    async ngOnInit(): Promise<void> {
        await this.load();
    }

    async load(): Promise<void> {
        this.loading = true;
        this.loadError = '';
        try {
            const response = await this.tenantSettingsService.getNotifications();
            if (!response?.data) throw new Error('Boş yanıt');
            this.apply(response.data);
        } catch (err) {
            this.loadError = describeHttpError(err) || t('E-posta ayarları yüklenemedi.');
        } finally {
            this.loading = false;
        }
    }

    get isDirty(): boolean {
        return this.form.staffMailOutsideHoursEnabled !== this.saved.staffMailOutsideHoursEnabled;
    }

    async save(): Promise<void> {
        if (this.saving || !this.isDirty) return;
        this.saving = true;
        try {
            const response = await this.tenantSettingsService.updateNotifications({ ...this.form });
            this.apply(response?.data ?? this.form);
            showToast('success', t('E-posta ayarları kaydedildi.'));
        } catch (err) {
            showToast('error', describeHttpError(err) || t('E-posta ayarları kaydedilemedi.'));
        } finally {
            this.saving = false;
        }
    }

    private apply(settings: TenantNotificationSettings): void {
        this.form = { staffMailOutsideHoursEnabled: settings.staffMailOutsideHoursEnabled };
        this.saved = { ...this.form };
    }
}
