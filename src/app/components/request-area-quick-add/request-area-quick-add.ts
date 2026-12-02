import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RequestApplicationAreasService } from '@core/services/request-application-areas.service';
import { RequestApplicationAreaResponse } from '@core/models/request-application-area/request-application-area.models';
import { findAreaByName, nextAreaOrder, REQUEST_AREA_NAME_MAX_LENGTH } from '@/app/utils/request-application-area';
import { describeHttpError, showToast } from '@/app/utils/feedback';
import { t } from '@core/i18n/translate';
import { TranslatePipe } from '@core/i18n/translate.pipe';

// Yeni talep formunda yöneticinin, seçili uygulamada olmayan hata alanını yerinde eklemesi ("Yeni hata alanı ekle").
// Yalnız ad sorulur; alan uygulamanın sonuna eklenir, açıklama / sıra Hata Alanları ekranından değiştirilir. Eklenen
// alan (created) ile bildirilir, çağıran listesine katıp seçer. Yalnız yöneticiye gösterilir; yetkiyi API verir.
@Component({
    selector: 'app-request-area-quick-add',
    imports: [FormsModule, TranslatePipe],
    templateUrl: './request-area-quick-add.html',
    styleUrl: './request-area-quick-add.scss',
})
export class RequestAreaQuickAdd implements OnChanges {
    @Input({ required: true }) applicationId = '';
    /** Tüm alanlar (pasifler dahil); aynı adlı alan uyarısı ve sıra için. */
    @Input() areas: RequestApplicationAreaResponse[] = [];
    @Input() disabled = false;
    @Output() created = new EventEmitter<RequestApplicationAreaResponse>();

    readonly maxNameLength = REQUEST_AREA_NAME_MAX_LENGTH;

    open = false;
    name = '';
    saving = false;
    saveError = '';

    constructor(private areasService: RequestApplicationAreasService) {}

    // Uygulama değişince yarım kalan ekleme kapanır (ad başka uygulamaya eklenmesin)
    ngOnChanges(changes: SimpleChanges): void {
        const application = changes['applicationId'];
        if (application && !application.firstChange) this.close();
    }

    get nameError(): string {
        const name = this.name.trim();
        if (name.length > REQUEST_AREA_NAME_MAX_LENGTH) return t('En çok {count} karakter olabilir.', { count: REQUEST_AREA_NAME_MAX_LENGTH });
        const existing = findAreaByName(this.areas, this.applicationId, name);
        if (!existing) return '';
        return existing.isBlocked
            ? t('Bu adla pasif bir hata alanı var; Hata Alanları ekranından aktif yapabilirsiniz.')
            : t('Bu adla bir hata alanı zaten var; listeden seçebilirsiniz.');
    }

    get canSave(): boolean {
        return !!this.name.trim() && !this.nameError && !this.saving && !this.disabled;
    }

    start(): void {
        this.name = '';
        this.saveError = '';
        this.open = true;
    }

    close(): void {
        if (this.saving) return;
        this.open = false;
        this.name = '';
        this.saveError = '';
    }

    // Esc yalnız eklemeyi kapatır; yeni talep penceresine ulaşmaz
    onEscape(event: Event): void {
        event.stopPropagation();
        this.close();
    }

    // Enter dıştaki talep formunu göndermez, alanı ekler
    async save(event?: Event): Promise<void> {
        event?.preventDefault();
        if (!this.canSave) return;

        const applicationId = this.applicationId;
        const name = this.name.trim();
        this.saving = true;
        this.saveError = '';
        try {
            const response = await this.areasService.create({
                applicationId,
                name,
                description: null,
                order: nextAreaOrder(this.areas, applicationId),
            });
            // API eklenen alanı döner; dönmezse listeden adıyla bulunur
            const area = response?.data?.id
                ? response.data
                : findAreaByName(await this.areasService.getAll(), applicationId, name);
            this.saving = false;
            this.close();
            showToast('success', t('Hata alanı eklendi.'));
            if (area) this.created.emit(area);
        } catch (err) {
            this.saveError = describeHttpError(err) || t('Hata alanı eklenemedi.');
        } finally {
            this.saving = false;
        }
    }
}
