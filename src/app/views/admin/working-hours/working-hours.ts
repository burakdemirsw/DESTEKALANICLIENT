import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { WorkingHoursService } from '@core/services/working-hours.service';
import { WorkingHourDay } from '@core/models/working-hour/working-hour.models';
import { describeHttpError, showToast } from '@/app/utils/feedback';
import { workingDayName } from '@/app/utils/working-hours';
import { TranslatePipe } from '@core/i18n/translate.pipe';
import { t } from '@core/i18n/translate';

interface WorkingDayForm extends WorkingHourDay {
    name: string;
}

// Kapalı günün saati boş bırakılmışsa API'ye bu değerler gider (kapalı günde kullanılmaz)
const FALLBACK_START = '09:00';
const FALLBACK_END = '18:00';

/**
 * Mesai Saatleri: destek ekibinin haftalık çalışma saatleri (günde tek aralık). Mesai dışında açılan talepte müşteriye
 * ilk çalışma saati bildirilir; kural API'dedir (WorkingHoursPolicy). Yalnız yönetici (yetkiyi API verir).
 */
@Component({
    selector: 'app-working-hours-page',
    imports: [FormsModule, TranslatePipe],
    templateUrl: './working-hours.html',
    styleUrl: './working-hours.scss',
})
export class WorkingHoursPage implements OnInit {
    loading = true;
    loadError = '';
    saving = false;
    // false: mesai henüz kaydedilmedi, günler API'nin önerdiği varsayılandır
    isDefined = false;
    days: WorkingDayForm[] = [];

    constructor(private workingHoursService: WorkingHoursService) {}

    async ngOnInit(): Promise<void> {
        await this.load();
    }

    async load(): Promise<void> {
        this.loading = true;
        this.loadError = '';
        try {
            const response = await this.workingHoursService.get();
            this.apply(response?.data ?? null);
        } catch (err) {
            this.days = [];
            this.loadError = describeHttpError(err) || t('Mesai saatleri yüklenemedi.');
        } finally {
            this.loading = false;
        }
    }

    // Açık günde iki saat de dolu ve bitiş başlangıçtan sonra olmalı ("HH:mm" metin olarak karşılaştırılabilir)
    dayError(day: WorkingDayForm): string {
        if (!day.isOpen) return '';
        if (!day.startTime || !day.endTime) return t('Başlangıç ve bitiş saatini girin.');
        if (day.startTime >= day.endTime) return t('Bitiş saati başlangıç saatinden sonra olmalıdır.');
        return '';
    }

    get hasOpenDay(): boolean {
        return this.days.some(day => day.isOpen);
    }

    get canSave(): boolean {
        return !this.saving && this.days.length === 7 && this.hasOpenDay && this.days.every(day => !this.dayError(day));
    }

    async save(): Promise<void> {
        if (!this.canSave) return;

        this.saving = true;
        try {
            const response = await this.workingHoursService.save({
                days: this.days.map(day => ({
                    dayOfWeek: day.dayOfWeek,
                    isOpen: day.isOpen,
                    startTime: day.startTime || FALLBACK_START,
                    endTime: day.endTime || FALLBACK_END,
                })),
            });
            this.apply(response?.data ?? null);
            showToast('success', t('Mesai saatleri kaydedildi.'));
        } catch (err) {
            showToast('error', describeHttpError(err) || t('Mesai saatleri kaydedilemedi.'));
        } finally {
            this.saving = false;
        }
    }

    private apply(data: { isDefined: boolean; days: WorkingHourDay[] } | null): void {
        this.isDefined = !!data?.isDefined;
        this.days = (data?.days ?? []).map(day => ({ ...day, name: workingDayName(day.dayOfWeek) }));
    }
}
