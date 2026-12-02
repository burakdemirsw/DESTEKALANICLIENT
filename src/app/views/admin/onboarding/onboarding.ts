import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { TenantSettingsService } from '@core/services/tenant-settings.service';
import { RequestStatusesService } from '@core/services/request-statuses.service';
import { RequestApplicationsService } from '@core/services/request-applications.service';
import { RequestCategoriesService } from '@core/services/request-categories.service';
import { WorkingHoursService } from '@core/services/working-hours.service';
import { PagedResult, buildPaginationRequest } from '@core/models/pagination.model';
import { RequestStatusResponse } from '@core/models/request-status/request-status.models';
import { RequestApplicationResponse } from '@core/models/request-application/request-application.models';
import { RequestCategoryResponse } from '@core/models/request-category/request-category.models';
import { TenantRequestFormSettings } from '@core/models/tenant-setting/tenant-setting.models';
import { REQUEST_CONTACT_METHODS } from '@/app/utils/request-contact-method';
import { describeHttpError, showToast } from '@/app/utils/feedback';
import { TranslatePipe } from '@core/i18n/translate.pipe';
import { t } from '@core/i18n/translate';
import {
    ONBOARDING_DEFAULT_COLOR,
    ONBOARDING_NAME_MAX_LENGTH,
    ONBOARDING_STEPS,
    OnboardingStepKey,
    SUGGESTED_CATEGORIES,
    WORKING_HOURS_PRESETS,
    WorkingHoursPresetKey,
    hasName,
    workingDaysForPreset,
} from '@/app/utils/onboarding';

// Tanımların hepsi tek sayfada (yeni firmada birkaç kayıt vardır)
const listPage = () => buildPaginationRequest({ pageNumber: 1, pageSize: 200 });

/**
 * Kurulum sihirbazı (/admin/onboarding; menüde gizli, yalnız firma yöneticisi): yeni firmanın talep durumları,
 * uygulamaları / kategorileri, iletişim sorusu ve mesai saatleri. Her adım "İleri"de var olan uçlarla hemen kaydedilir;
 * sihirbaz yalnız bu ekranların kısa yoludur, ayrıntılar kendi ekranlarında değişir. Bitirince (ya da "Sonra
 * tamamlarım"da) API'ye kurulum bitti yazılır, Anasayfa bir daha önermez.
 */
@Component({
    selector: 'app-onboarding-page',
    imports: [FormsModule, RouterLink, TranslatePipe],
    templateUrl: './onboarding.html',
    styleUrl: './onboarding.scss',
})
export class OnboardingPage implements OnInit {
    readonly steps = ONBOARDING_STEPS;
    readonly presets = WORKING_HOURS_PRESETS;
    readonly nameMax = ONBOARDING_NAME_MAX_LENGTH;
    readonly contactMethods = REQUEST_CONTACT_METHODS;

    loading = true;
    loadError = '';
    saving = false;
    stepIndex = 0;
    firmName = '';

    // Talep durumları: sistem durumları hep açıktır, diğerleri seçilir
    statuses: RequestStatusResponse[] = [];
    statusActive: Record<string, boolean> = {};
    newStatusName = '';

    // Uygulamalar ve kategoriler: var olanlar listelenir, yeni adlar eklenir
    applications: RequestApplicationResponse[] = [];
    newApplications: string[] = [];
    applicationInput = '';
    categories: RequestCategoryResponse[] = [];
    selectedSuggestions: Record<string, boolean> = {};
    newCategories: string[] = [];
    categoryInput = '';

    // İletişim ve mesai
    contact: TenantRequestFormSettings = { contactPhoneEnabled: true, contactRemoteEnabled: true };
    workingHoursDefined = false;
    workingPreset: WorkingHoursPresetKey = 'weekdays';

    constructor(
        private router: Router,
        private tenantSettingsService: TenantSettingsService,
        private statusesService: RequestStatusesService,
        private applicationsService: RequestApplicationsService,
        private categoriesService: RequestCategoriesService,
        private workingHoursService: WorkingHoursService,
    ) {}

    async ngOnInit(): Promise<void> {
        await this.load();
    }

    get step(): OnboardingStepKey {
        return this.steps[this.stepIndex].key;
    }

    // Öneriler kullanıcının dilinde gösterilir ve o adla eklenir (kategori adı firmanın verisidir)
    get suggestions(): string[] {
        const existing = this.categories.map(category => category.name);
        return SUGGESTED_CATEGORIES.map(name => t(name)).filter(name => !hasName(existing, name));
    }

    contactKey(value: number): keyof TenantRequestFormSettings {
        return value === 1 ? 'contactPhoneEnabled' : 'contactRemoteEnabled';
    }

    async load(): Promise<void> {
        this.loading = true;
        this.loadError = '';
        try {
            // Önce durum: bitmemiş firmada API başlangıç kayıtlarını (durumlar, öncelikler) tamamlar
            const onboarding = await this.tenantSettingsService.getOnboarding();
            this.firmName = onboarding?.firmName ?? '';

            const [statusRes, appRes, categoryRes, contactRes, hoursRes] = await Promise.all([
                this.statusesService.getPaged(listPage()),
                this.applicationsService.getPaged(listPage()),
                this.categoriesService.getPaged(listPage()),
                this.tenantSettingsService.getRequestForm(),
                this.workingHoursService.get(),
            ]);
            this.statuses = PagedResult.from<RequestStatusResponse>(statusRes).items.sort((a, b) => a.order - b.order);
            this.statusActive = Object.fromEntries(this.statuses.map(status => [status.id, !status.isBlocked]));
            this.applications = PagedResult.from<RequestApplicationResponse>(appRes).items;
            this.categories = PagedResult.from<RequestCategoryResponse>(categoryRes).items;
            if (contactRes?.data) this.contact = { ...contactRes.data };
            this.workingHoursDefined = !!hoursRes?.data?.isDefined;
            if (this.workingHoursDefined) this.workingPreset = 'none';
        } catch (err) {
            this.loadError = describeHttpError(err) || t('Kurulum bilgileri yüklenemedi.');
        } finally {
            this.loading = false;
        }
    }

    // ── Gezinme ──
    back(): void {
        if (this.stepIndex > 0 && !this.saving) this.stepIndex--;
    }

    async next(): Promise<void> {
        if (this.saving) return;
        this.saving = true;
        try {
            await this.saveStep(this.step);
            if (this.stepIndex < this.steps.length - 1) this.stepIndex++;
        } catch (err) {
            showToast('error', describeHttpError(err) || t('Kaydedilemedi. Tekrar deneyin.'));
        } finally {
            this.saving = false;
        }
    }

    // Kurulum bitti (ya da sonraya bırakıldı): Anasayfa bir daha önermez
    async finish(target: string = '/dashboard'): Promise<void> {
        if (this.saving) return;
        this.saving = true;
        try {
            await this.tenantSettingsService.completeOnboarding();
            this.router.navigateByUrl(target);
        } catch (err) {
            showToast('error', describeHttpError(err) || t('Kurulum kaydedilemedi.'));
        } finally {
            this.saving = false;
        }
    }

    // ── Listeye ad ekleme ──
    addStatus(): void {
        const name = this.newStatusName.trim();
        if (!name || hasName(this.statuses.map(status => status.name), name)) return;
        this.saving = true;
        const order = Math.max(0, ...this.statuses.map(status => status.order)) + 1;
        this.statusesService
            .create({ name, description: '', order, colorCode: ONBOARDING_DEFAULT_COLOR, notifyRequester: false })
            .then(response => {
                if (response?.data) {
                    this.statuses = [...this.statuses, response.data];
                    this.statusActive[response.data.id] = true;
                }
                this.newStatusName = '';
            })
            .catch(err => showToast('error', describeHttpError(err) || t('Durum eklenemedi.')))
            .finally(() => (this.saving = false));
    }

    addApplication(): void {
        const name = this.applicationInput.trim();
        if (name && !hasName([...this.applications.map(app => app.applicationName), ...this.newApplications], name)) {
            this.newApplications = [...this.newApplications, name];
        }
        this.applicationInput = '';
    }

    removeApplication(name: string): void {
        this.newApplications = this.newApplications.filter(item => item !== name);
    }

    addCategory(): void {
        const name = this.categoryInput.trim();
        this.categoryInput = '';
        if (!name || hasName([...this.categories.map(category => category.name), ...this.newCategories], name)) return;
        // Önerilerden biri yazıldıysa o seçilir
        const suggestion = this.suggestions.find(item => hasName([item], name));
        if (suggestion) this.selectedSuggestions[suggestion] = true;
        else this.newCategories = [...this.newCategories, name];
    }

    removeCategory(name: string): void {
        this.newCategories = this.newCategories.filter(item => item !== name);
    }

    // Enter alanı ekler, formu göndermez
    onEnter(event: Event, add: () => void): void {
        event.preventDefault();
        add();
    }

    // ── Adımların kaydı ──
    private async saveStep(step: OnboardingStepKey): Promise<void> {
        if (step === 'statuses') await this.saveStatuses();
        else if (step === 'definitions') await this.saveDefinitions();
        else if (step === 'contact') await this.saveContactAndHours();
    }

    // Yalnız değişen (sistem dışı) durumlar güncellenir; en az bir etkin durum kalmalıdır
    private async saveStatuses(): Promise<void> {
        const changed = this.statuses.filter(status => !status.systemKey && this.statusActive[status.id] === status.isBlocked);
        for (const status of changed) {
            const isBlocked = !this.statusActive[status.id];
            await this.statusesService.update(status.id, {
                name: status.name,
                description: status.description ?? '',
                order: status.order,
                colorCode: status.colorCode ?? null,
                isBlocked,
                notifyRequester: status.notifyRequester ?? false,
            });
            status.isBlocked = isBlocked;
        }
    }

    private async saveDefinitions(): Promise<void> {
        for (const name of this.newApplications) {
            const response = await this.applicationsService.create({ applicationName: name, description: '' });
            if (response?.data) this.applications = [...this.applications, response.data];
            this.newApplications = this.newApplications.filter(item => item !== name);
        }

        const categoryNames = [...this.suggestions.filter(name => this.selectedSuggestions[name]), ...this.newCategories];
        let order = Math.max(0, ...this.categories.map(category => category.order));
        for (const name of categoryNames) {
            const response = await this.categoriesService.create({
                name,
                description: '',
                order: ++order,
                colorCode: ONBOARDING_DEFAULT_COLOR,
                applicationId: null,
            });
            if (response?.data) this.categories = [...this.categories, response.data];
            this.newCategories = this.newCategories.filter(item => item !== name);
            delete this.selectedSuggestions[name];
        }
    }

    private async saveContactAndHours(): Promise<void> {
        await this.tenantSettingsService.updateRequestForm({ ...this.contact });
        const days = workingDaysForPreset(this.workingPreset);
        if (days) {
            await this.workingHoursService.save({ days });
            this.workingHoursDefined = true;
            this.workingPreset = 'none';
        }
    }
}
