import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { TenantSettingsService } from '@core/services/tenant-settings.service';
import { TenantRequestFormSettings } from '@core/models/tenant-setting/tenant-setting.models';
import { RequestContactMethodInfo, REQUEST_CONTACT_METHODS } from '@/app/utils/request-contact-method';
import { describeHttpError, showToast } from '@/app/utils/feedback';
import { TranslatePipe } from '@core/i18n/translate.pipe';
import { t } from '@core/i18n/translate';

// Talep formu ayarındaki her yöntemin alanı (yöntemlerin adı / simgesi utils/request-contact-method.ts'ten gelir)
interface ContactMethodSetting {
    info: RequestContactMethodInfo;
    key: keyof TenantRequestFormSettings;
}

const CONTACT_METHOD_KEYS: Record<number, keyof TenantRequestFormSettings> = {
    1: 'contactPhoneEnabled',
    2: 'contactRemoteEnabled',
};

/**
 * Firma Ayarları: giriş yapan firmanın kendi ayarları (şimdilik talep formu). Yalnız firma yöneticisi (yetkiyi API
 * verir). Kapatılan iletişim yöntemi yeni talep formunda gösterilmez; ikisi de kapalıysa soru hiç sorulmaz.
 */
@Component({
    selector: 'app-firm-settings-page',
    imports: [FormsModule, RouterLink, TranslatePipe],
    templateUrl: './firm-settings.html',
    styleUrl: './firm-settings.scss',
})
export class FirmSettingsPage implements OnInit {
    loading = true;
    loadError = '';
    saving = false;
    form: TenantRequestFormSettings = { contactPhoneEnabled: true, contactRemoteEnabled: true };
    // Son kaydedilen hâl: değişiklik yoksa Kaydet pasif
    private saved: TenantRequestFormSettings = { ...this.form };

    readonly contactMethods: ContactMethodSetting[] = REQUEST_CONTACT_METHODS
        .filter(info => CONTACT_METHOD_KEYS[info.value])
        .map(info => ({ info, key: CONTACT_METHOD_KEYS[info.value] }));

    constructor(private tenantSettingsService: TenantSettingsService) {}

    async ngOnInit(): Promise<void> {
        await this.load();
    }

    async load(): Promise<void> {
        this.loading = true;
        this.loadError = '';
        try {
            const response = await this.tenantSettingsService.getRequestForm();
            if (!response?.data) throw new Error('Boş yanıt');
            this.apply(response.data);
        } catch (err) {
            this.loadError = describeHttpError(err) || t('Firma ayarları yüklenemedi.');
        } finally {
            this.loading = false;
        }
    }

    get isDirty(): boolean {
        return this.contactMethods.some(method => this.form[method.key] !== this.saved[method.key]);
    }

    get contactQuestionOff(): boolean {
        return this.contactMethods.every(method => !this.form[method.key]);
    }

    async save(): Promise<void> {
        if (this.saving || !this.isDirty) return;
        this.saving = true;
        try {
            const response = await this.tenantSettingsService.updateRequestForm({ ...this.form });
            this.apply(response?.data ?? this.form);
            showToast('success', t('Firma ayarları kaydedildi.'));
        } catch (err) {
            showToast('error', describeHttpError(err) || t('Firma ayarları kaydedilemedi.'));
        } finally {
            this.saving = false;
        }
    }

    private apply(settings: TenantRequestFormSettings): void {
        this.form = { contactPhoneEnabled: settings.contactPhoneEnabled, contactRemoteEnabled: settings.contactRemoteEnabled };
        this.saved = { ...this.form };
    }
}
