import { Component, EventEmitter, HostListener, OnInit, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TranslatePipe } from '@core/i18n/translate.pipe';
import { t } from '@core/i18n/translate';
import { ClaudeSessionsService } from '@core/services/claude-sessions.service';
import {
    ClaudeApplicationSetting,
    ClaudeCompanySetting,
    ClaudeOption,
} from '@core/models/claude-session/claude-session.models';
import { describeHttpError, showToast } from '@/app/utils/feedback';

// Claude eşleştirmeleri: hangi talep uygulamasının talepleri hangi projede incelenir ve hangi şirketlerin
// talepleri Claude'a gönderilebilir. İkisi de eşleşmeyen talepte "Claude'a Gönder" görünmez (API de reddeder).
// Kaydetme listelerin tamamını yazar: işaretlenmeyen eşleştirme silinir.
@Component({
    selector: 'app-claude-links-modal',
    imports: [FormsModule, TranslatePipe],
    templateUrl: './claude-links-modal.html',
})
export class ClaudeLinksModal implements OnInit {
    @Output() closed = new EventEmitter<void>();

    loading = true;
    saving = false;
    error = '';
    applications: ClaudeApplicationSetting[] = [];
    companies: ClaudeCompanySetting[] = [];
    projects: ClaudeOption[] = [];
    companyFilter = '';

    constructor(private claudeSessionsService: ClaudeSessionsService) {}

    ngOnInit(): void {
        this.load();
    }

    get filteredCompanies(): ClaudeCompanySetting[] {
        const term = this.companyFilter.trim().toLocaleLowerCase('tr-TR');
        return term ? this.companies.filter(company => company.name.toLocaleLowerCase('tr-TR').includes(term)) : this.companies;
    }

    get enabledCompanyCount(): number {
        return this.companies.filter(company => company.enabled).length;
    }

    // Köprü çevrimdışıyken proje listesi boş gelir; kayıtlı proje yine seçili görünsün
    projectOptions(application: ClaudeApplicationSetting): ClaudeOption[] {
        const current = application.projectKey;
        if (!current || this.projects.some(project => project.id === current)) return this.projects;
        return [...this.projects, { id: current, name: current }];
    }

    async load(): Promise<void> {
        this.loading = true;
        this.error = '';
        try {
            const [settings, worker] = await Promise.all([
                this.claudeSessionsService.getLinks(),
                this.claudeSessionsService.getWorker(),
            ]);
            this.applications = (settings.data?.applications ?? []).map(item => ({ ...item, projectKey: item.projectKey ?? '' }));
            this.companies = settings.data?.companies ?? [];
            this.projects = worker.data?.projects ?? [];
        } catch (err) {
            this.error = describeHttpError(err) || t('Eşleştirmeler yüklenemedi.');
        } finally {
            this.loading = false;
        }
    }

    async save(): Promise<void> {
        if (this.saving || this.loading) return;
        this.saving = true;
        this.error = '';
        try {
            await this.claudeSessionsService.saveLinks({
                applications: this.applications
                    .filter(item => !!item.projectKey)
                    .map(item => ({ applicationId: item.applicationId, projectKey: item.projectKey! })),
                companyIds: this.companies.filter(company => company.enabled).map(company => company.companyId),
            });
            showToast('success', t('Eşleştirmeler kaydedildi.'));
            this.closed.emit();
        } catch (err) {
            this.error = describeHttpError(err) || t('Eşleştirmeler kaydedilemedi.');
        } finally {
            this.saving = false;
        }
    }

    @HostListener('document:keydown.escape')
    close(): void {
        if (!this.saving) this.closed.emit();
    }
}
