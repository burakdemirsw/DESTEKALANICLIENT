import { Component, EventEmitter, HostListener, Input, OnInit, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { SiteContentService } from '@core/services/site-content.service';
import { PlanAdmin, UpdatePlanRequest } from '@core/models/site-content/site-content.models';
import { TranslatePipe } from '@core/i18n/translate.pipe';
import { t } from '@core/i18n/translate';
import { showToast } from '@/app/utils/feedback';
import {
  describePlanError,
  PLAN_CURRENCY_SYMBOL,
  SITE_CONTENT_LIMITS,
  SITE_PLAN_NOT_FOR_SALE,
  SITE_PLAN_UNLIMITED,
  splitLines,
} from '@/app/utils/site-content';
import { apiErrorMessage } from '../site-content-admin';

/** Sınır seçimi: açıklanmadı (null), sınırsız (0) ya da sayı */
type PlanLimitMode = 'none' | 'unlimited' | 'number';
type PlanLimitKey = 'agentLimit' | 'companyLimit' | 'storageLimitGb';

interface PlanLimitField {
  mode: PlanLimitMode;
  value: number | null;
}

interface PlanForm {
  name: string;
  nameEn: string;
  tagline: string;
  taglineEn: string;
  // Her satır bir madde (splitLines)
  featuresText: string;
  featuresEnText: string;
  monthlyPrice: number | null;
  yearlyMonthlyPrice: number | null;
  isFree: boolean;
  isFeatured: boolean;
  isPublic: boolean;
  limits: Record<PlanLimitKey, PlanLimitField>;
  orderIndex: number | null;
}

function toLimitField(value: number | null): PlanLimitField {
  if (value === null || value === undefined) return { mode: 'none', value: null };
  if (value === SITE_PLAN_UNLIMITED) return { mode: 'unlimited', value: null };
  return { mode: 'number', value };
}

function fromLimitField(field: PlanLimitField): number | null {
  if (field.mode === 'none') return null;
  if (field.mode === 'unlimited') return SITE_PLAN_UNLIMITED;
  return field.value;
}

/**
 * Plan düzenleme penceresi. Güncelleme ucu tüm alanları birlikte alır; doğrulama `describePlanError` (son karar
 * API'nin). "sinirsiz" plan satılmaz: sitede gösterilemez.
 */
@Component({
  selector: 'app-site-plan-modal',
  imports: [FormsModule, TranslatePipe],
  templateUrl: './site-plan-modal.html',
  styleUrl: './site-plan-modal.scss',
})
export class SitePlanModal implements OnInit {
  @Input({ required: true }) plan!: PlanAdmin;
  /** Bu plandan başka "Önerilen" işaretli plan varsa adı */
  @Input() otherFeaturedName: string | null = null;
  @Output() closed = new EventEmitter<void>();
  @Output() saved = new EventEmitter<void>();

  readonly limits = SITE_CONTENT_LIMITS;
  readonly currencySymbol = PLAN_CURRENCY_SYMBOL;
  readonly limitFields: ReadonlyArray<{ key: PlanLimitKey; label: string }> = [
    { key: 'agentLimit', label: t('Destek ekibi kullanıcısı') },
    { key: 'companyLimit', label: t('Müşteri şirket') },
    { key: 'storageLimitGb', label: t('Dosya alanı (GB)') },
  ];

  form!: PlanForm;
  saving = false;

  constructor(private siteContentService: SiteContentService) {}

  ngOnInit(): void {
    const plan = this.plan;
    this.form = {
      name: plan.name ?? '',
      nameEn: plan.nameEn ?? '',
      tagline: plan.tagline ?? '',
      taglineEn: plan.taglineEn ?? '',
      featuresText: (plan.features ?? []).join('\n'),
      featuresEnText: (plan.featuresEn ?? []).join('\n'),
      monthlyPrice: plan.isFree ? null : plan.monthlyPrice,
      yearlyMonthlyPrice: plan.isFree ? null : plan.yearlyMonthlyPrice,
      isFree: plan.isFree,
      isFeatured: plan.isFeatured,
      isPublic: this.notForSale ? false : plan.isPublic,
      limits: {
        agentLimit: toLimitField(plan.agentLimit),
        companyLimit: toLimitField(plan.companyLimit),
        storageLimitGb: toLimitField(plan.storageLimitGb),
      },
      orderIndex: plan.orderIndex,
    };
  }

  get notForSale(): boolean {
    return this.plan.key === SITE_PLAN_NOT_FOR_SALE;
  }

  featureCount(text: string): number {
    return splitLines(text).length;
  }

  onFreeChange(isFree: boolean): void {
    if (isFree) {
      this.form.monthlyPrice = null;
      this.form.yearlyMonthlyPrice = null;
    }
  }

  onLimitModeChange(key: PlanLimitKey): void {
    if (this.form.limits[key].mode !== 'number') this.form.limits[key].value = null;
  }

  /** Formdaki ilk sorun; geçerliyse null */
  get formError(): string | null {
    const order = this.form.orderIndex;
    if (order === null || !Number.isInteger(order) || order < 0) {
      return t('Sıra 0 veya daha büyük bir tam sayı olmalıdır.');
    }
    for (const field of this.limitFields) {
      const limit = this.form.limits[field.key];
      if (limit.mode === 'number' && (limit.value === null || !Number.isInteger(limit.value) || limit.value < 1)) {
        return t('{label}: 1 veya daha büyük bir tam sayı girin.', { label: field.label });
      }
    }
    return describePlanError(this.buildRequest(), this.plan.key);
  }

  close(): void {
    if (!this.saving) this.closed.emit();
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.close();
  }

  async save(): Promise<void> {
    if (this.saving || this.formError) return;
    this.saving = true;
    try {
      await this.siteContentService.updatePlan(this.plan.id, this.buildRequest());
      showToast('success', t('Plan kaydedildi.'));
      this.saved.emit();
    } catch (err) {
      showToast('error', apiErrorMessage(err, t('Plan kaydedilemedi.')));
    } finally {
      this.saving = false;
    }
  }

  private buildRequest(): UpdatePlanRequest {
    const form = this.form;
    return {
      name: form.name.trim(),
      nameEn: form.nameEn.trim() || null,
      tagline: form.tagline.trim() || null,
      taglineEn: form.taglineEn.trim() || null,
      monthlyPrice: form.isFree ? null : form.monthlyPrice,
      yearlyMonthlyPrice: form.isFree ? null : form.yearlyMonthlyPrice,
      isFree: form.isFree,
      isFeatured: form.isFeatured,
      isPublic: this.notForSale ? false : form.isPublic,
      features: splitLines(form.featuresText),
      featuresEn: splitLines(form.featuresEnText),
      agentLimit: fromLimitField(form.limits.agentLimit),
      companyLimit: fromLimitField(form.limits.companyLimit),
      storageLimitGb: fromLimitField(form.limits.storageLimitGb),
      orderIndex: form.orderIndex ?? 0,
    };
  }
}
