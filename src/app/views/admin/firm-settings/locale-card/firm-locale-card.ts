import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TenantSettingsService } from '@core/services/tenant-settings.service';
import { TenantLocaleSettings } from '@core/models/tenant-setting/tenant-setting.models';
import { APP_LANGUAGES } from '@core/i18n/language';
import { describeHttpError, showToast } from '@/app/utils/feedback';
import { DEFAULT_TIME_ZONE, TimeZoneOption, timeZoneOptions } from '@/app/utils/time-zones';
import { TranslatePipe } from '@core/i18n/translate.pipe';
import { t } from '@core/i18n/translate';

/**
 * Firma Ayarları > Dil ve Saat Dilimi (A8): firmanın varsayılan dili (dil seçmemiş kullanıcılar ve onlara giden
 * e-postalar) ve saat dilimi (mesai, günlük talep sınırının günü, raporların günleri, zamanlı görev saati). Kullanıcının
 * kendi dili ayrıca üst çubuktan seçilir; ekranda saatler herkesin kendi tarayıcısının saatiyle görünür.
 */
@Component({
    selector: 'app-firm-locale-card',
    imports: [FormsModule, TranslatePipe],
    templateUrl: './firm-locale-card.html',
    styleUrl: '../firm-settings.scss',
})
export class FirmLocaleCard implements OnInit {
    readonly languages = APP_LANGUAGES;
    timeZones: TimeZoneOption[] = timeZoneOptions();

    loading = true;
    loadError = '';
    saving = false;
    form: TenantLocaleSettings = { defaultLanguage: 'tr', timeZoneId: DEFAULT_TIME_ZONE };
    private saved: TenantLocaleSettings = { ...this.form };

    constructor(private tenantSettingsService: TenantSettingsService) {}

    async ngOnInit(): Promise<void> {
        await this.load();
    }

    async load(): Promise<void> {
        this.loading = true;
        this.loadError = '';
        try {
            const response = await this.tenantSettingsService.getLocale();
            if (!response?.data) throw new Error('Boş yanıt');
            this.apply(response.data);
        } catch (err) {
            this.loadError = describeHttpError(err) || t('Dil ve saat dilimi yüklenemedi.');
        } finally {
            this.loading = false;
        }
    }

    get isDirty(): boolean {
        return this.form.defaultLanguage !== this.saved.defaultLanguage || this.form.timeZoneId !== this.saved.timeZoneId;
    }

    async save(): Promise<void> {
        if (this.saving || !this.isDirty || !this.form.timeZoneId) return;
        this.saving = true;
        try {
            const response = await this.tenantSettingsService.updateLocale({ ...this.form });
            this.apply(response?.data ?? this.form);
            showToast('success', t('Dil ve saat dilimi kaydedildi.'));
        } catch (err) {
            showToast('error', describeHttpError(err) || t('Dil ve saat dilimi kaydedilemedi.'));
        } finally {
            this.saving = false;
        }
    }

    private apply(settings: TenantLocaleSettings): void {
        this.form = { defaultLanguage: settings.defaultLanguage, timeZoneId: settings.timeZoneId };
        this.saved = { ...this.form };
        // Kayıtlı ad tarayıcının listesinde yoksa seçili görünsün diye listeye eklenir
        this.timeZones = timeZoneOptions(settings.timeZoneId);
    }
}
