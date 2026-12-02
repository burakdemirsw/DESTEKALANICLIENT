import { appLocale } from '@core/i18n/language';
import { t } from '@core/i18n/translate';
import { TenantPlanUsage } from '@core/models/tenant-plan/tenant-plan.models';
import { pickLanguage } from './site-content';

/**
 * Firmanın plan sınırları (A9): personel, müşteri şirketi, depolama. Sınır kuralı API'deki IPlanLimitService ile
 * aynıdır: null = uygulanmaz, 0 = sınırsız; sınır yalnız yeni kayıtta uygulanır.
 */
export type PlanMeterKey = 'staff' | 'companies' | 'storage';

export interface PlanMeter {
    key: PlanMeterKey;
    label: string;
    icon: string;
    /** "3 / 5", "1,2 GB / 10 GB", "12 (sınırsız)" */
    valueText: string;
    /** 0–100; sınır yoksa null (çubuk çizilmez) */
    percent: number | null;
    /** Sınıra ulaşıldı: yeni kayıt eklenemez */
    full: boolean;
}

const BYTES_PER_GB = 1024 * 1024 * 1024;

// Plan sınırının ekrandaki adı ve simgesi (sabitlere t() yazılmaz; kullanılırken çevrilir)
const METER_LABELS: Record<PlanMeterKey, { label: string; icon: string }> = {
    staff: { label: 'Destek personeli', icon: 'fa-solid fa-user-tie' },
    companies: { label: 'Müşteri şirketi', icon: 'fa-solid fa-building' },
    storage: { label: 'Dosya depolama', icon: 'fa-solid fa-hard-drive' },
};

export function planDisplayName(usage: Pick<TenantPlanUsage, 'planName' | 'planNameEn'>): string {
    return pickLanguage(usage.planName, usage.planNameEn) || t('Plan seçilmedi');
}

/** Bayt → "850 KB", "1,2 GB" (seçili dilin sayı biçimiyle). */
export function formatBytes(bytes: number): string {
    const units = ['B', 'KB', 'MB', 'GB', 'TB'];
    let value = Math.max(0, bytes);
    let unit = 0;
    while (value >= 1024 && unit < units.length - 1) {
        value /= 1024;
        unit++;
    }
    const digits = unit === 0 || value >= 100 ? 0 : 1;
    return `${value.toLocaleString(appLocale(), { maximumFractionDigits: digits })} ${units[unit]}`;
}

export function planMeters(usage: TenantPlanUsage): PlanMeter[] {
    return [
        countMeter('staff', usage.staffCount, usage.staffLimit),
        countMeter('companies', usage.companyCount, usage.companyLimit),
        storageMeter(usage.storageBytes, usage.storageLimitGb),
    ];
}

function countMeter(key: PlanMeterKey, count: number, limit: number | null): PlanMeter {
    const used = count.toLocaleString(appLocale());
    return meter(key, count, limit, limit && limit > 0 ? `${used} / ${limit.toLocaleString(appLocale())}` : used);
}

function storageMeter(bytes: number, limitGb: number | null): PlanMeter {
    const used = formatBytes(bytes);
    const text = limitGb && limitGb > 0 ? `${used} / ${formatBytes(limitGb * BYTES_PER_GB)}` : used;
    return meter('storage', bytes / BYTES_PER_GB, limitGb, text);
}

// full: sınıra ulaşıldı (sayıda bir kayıt daha eklenemez, depolamada alan doldu)
function meter(key: PlanMeterKey, used: number, limit: number | null, valueText: string): PlanMeter {
    const info = METER_LABELS[key];
    const label = t(info.label);
    if (limit === null || limit === undefined) {
        return { key, label, icon: info.icon, valueText: `${valueText} · ${t('sınır yok')}`, percent: null, full: false };
    }
    if (limit === 0) {
        return { key, label, icon: info.icon, valueText: `${valueText} · ${t('sınırsız')}`, percent: null, full: false };
    }
    const percent = Math.min(100, Math.round((used / limit) * 100));
    return { key, label, icon: info.icon, valueText, percent, full: used >= limit };
}
