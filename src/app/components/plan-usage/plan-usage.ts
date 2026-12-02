import { Component, Input } from '@angular/core';
import { TenantPlanUsage } from '@core/models/tenant-plan/tenant-plan.models';
import { TranslatePipe } from '@core/i18n/translate.pipe';
import { PlanMeter, planMeters } from '@/app/utils/tenant-plan';

/**
 * Planın sınırları ve kullanımı (A9): personel, müşteri şirketi, depolama çubukları. Firma Ayarları'nda tam,
 * platform yönetimindeki firma listesinde `compact` (yalnız çubuklar, küçük) kullanılır.
 */
@Component({
    selector: 'app-plan-usage',
    imports: [TranslatePipe],
    templateUrl: './plan-usage.html',
    styleUrl: './plan-usage.scss',
})
export class PlanUsage {
    @Input() compact = false;

    meters: PlanMeter[] = [];

    @Input({ required: true }) set usage(value: TenantPlanUsage) {
        this.meters = planMeters(value);
    }

    get anyFull(): boolean {
        return this.meters.some(meter => meter.full);
    }
}
