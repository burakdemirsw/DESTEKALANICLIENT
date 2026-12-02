import { Component, EventEmitter, HostListener, Input, OnInit, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CompanyContactsService } from '@core/services/company-contacts.service';
import { CompanyContactResponse } from '@core/models/company-contact/company-contact.models';
import { ContactTypeOptionResponse } from '@core/models/contact-type/contact-type.models';
import { describeHttpError, showToast } from '@/app/utils/feedback';
import { t } from '@core/i18n/translate';
import { TranslatePipe } from '@core/i18n/translate.pipe';

export interface CompanyOption {
    id: string;
    name: string;
}

// Tip seçeneği: yönetici tüm tipleri verir (ContactTypeResponse, pasifler dahil), şirket kullanıcısı yalnız etkinleri
export type CompanyContactTypeOption = ContactTypeOptionResponse & { isBlocked?: boolean };

// API'deki sınırlarla aynı (CompanyContactService)
const MAX_VALUE_LENGTH = 250;
const MAX_DESCRIPTION_LENGTH = 500;

// Şirket iletişim bilgisi ekleme / düzenleme penceresi. Şirket İletişim Bilgileri sayfası ve talep detayındaki panel
// kullanır. [contact] verilirse düzenler; verilmezse ekler: [companyId] verilmişse o şirkete (talep detayı), verilmemişse
// [companies] listesinden seçilen şirkete. Kaydedince toast gösterir ve (saved) yayar; X / Esc / Vazgeç kapatır.
@Component({
    selector: 'app-company-contact-modal',
    imports: [FormsModule, TranslatePipe],
    templateUrl: './company-contact-modal.html',
    styleUrl: './company-contact-modal.scss',
})
export class CompanyContactModal implements OnInit {
    @Input() contact: CompanyContactResponse | null = null;
    @Input() companyId = '';
    @Input() companyName = '';
    @Input() companies: CompanyOption[] = [];
    // Şirket listeden seçilirken başta seçili gelen şirket (örn. listede süzülen şirket)
    @Input() initialCompanyId = '';
    @Input() contactTypes: CompanyContactTypeOption[] = [];
    // Seçilebilecek tip yokken alanın altındaki metin (şirket kullanıcısı İletişim Tipleri sayfasını açamaz)
    @Input() emptyTypesText = 'Aktif iletişim tipi yok; önce İletişim Tipleri sayfasından bir tip ekleyin.';
    @Output() saved = new EventEmitter<void>();
    @Output() cancelled = new EventEmitter<void>();

    readonly maxValueLength = MAX_VALUE_LENGTH;
    readonly maxDescriptionLength = MAX_DESCRIPTION_LENGTH;

    selectedCompanyId = '';
    contactTypeId = '';
    value = '';
    description = '';
    saving = false;
    error = '';

    constructor(private service: CompanyContactsService) {}

    ngOnInit(): void {
        if (this.contact) {
            this.selectedCompanyId = this.contact.companyId;
            this.contactTypeId = this.contact.contactTypeId;
            this.value = this.contact.value;
            this.description = this.contact.description ?? '';
        } else {
            this.selectedCompanyId = this.companyId || this.initialCompanyId;
            this.contactTypeId = this.typeOptions[0]?.id ?? '';
        }
    }

    get isEdit(): boolean {
        return !!this.contact;
    }

    // Yeni kayıtta şirket sabit değilse listeden seçilir
    get showCompanySelect(): boolean {
        return !this.isEdit && !this.companyId;
    }

    get fixedCompanyName(): string {
        return this.contact?.companyName || this.companyName;
    }

    // Pasif tip seçilemez; düzenlenen kaydın tipi pasifse listede kalır
    get typeOptions(): CompanyContactTypeOption[] {
        return this.contactTypes.filter(type => !type.isBlocked || type.id === this.contact?.contactTypeId);
    }

    get valueError(): string {
        const length = this.value.trim().length;
        if (!length) return t('Bilgi zorunludur.');
        if (length > MAX_VALUE_LENGTH) return t('En çok {count} karakter olabilir.', { count: MAX_VALUE_LENGTH });
        return '';
    }

    get descriptionError(): string {
        return this.description.trim().length > MAX_DESCRIPTION_LENGTH ? t('En çok {count} karakter olabilir.', { count: MAX_DESCRIPTION_LENGTH }) : '';
    }

    get canSave(): boolean {
        return !this.saving && !!this.selectedCompanyId && !!this.contactTypeId && !this.valueError && !this.descriptionError;
    }

    async save(): Promise<void> {
        if (!this.canSave) return;
        this.saving = true;
        this.error = '';
        const body = {
            contactTypeId: this.contactTypeId,
            value: this.value.trim(),
            description: this.description.trim() || null,
        };
        try {
            if (this.contact) {
                await this.service.update(this.contact.id, body);
            } else {
                await this.service.create(this.selectedCompanyId, body);
            }
            showToast('success', this.isEdit ? t('İletişim bilgisi güncellendi.') : t('İletişim bilgisi eklendi.'));
            this.saved.emit();
        } catch (err) {
            this.error = describeHttpError(err) || t('İletişim bilgisi kaydedilemedi.');
        } finally {
            this.saving = false;
        }
    }

    @HostListener('document:keydown.escape')
    cancel(): void {
        if (!this.saving) this.cancelled.emit();
    }
}
