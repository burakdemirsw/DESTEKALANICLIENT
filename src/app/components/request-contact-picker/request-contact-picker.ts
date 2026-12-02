import { Component, EventEmitter, Input, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RequestContactMethod } from '@core/models/contact-type/contact-type.models';
import {
    RequestContactOption,
    RequestContactOptionsResponse,
    RequestContactTypeOption,
} from '@core/models/company-contact/company-contact.models';
import {
    availableContactMethods,
    emptyContactChoice,
    findContactMethod,
    REQUEST_CONTACT_VALUE_MAX_LENGTH,
    RequestContactChoiceForm,
    RequestContactMethodInfo,
} from '@/app/utils/request-contact-method';
import { t } from '@core/i18n/translate';
import { TranslatePipe } from '@core/i18n/translate.pipe';

// Yeni talep formundaki "Sizinle nasıl iletişim kuralım?" alanı: yöntem seçilince şirketin o yönteme bağlı tiplerdeki
// bilgileri (Telefon No, AnyDesk No vb.) listelenir; biri seçilir ya da yenisi yazılır. Seçim [(choice)] ile taşınır,
// geçerliliğe çağıran isContactChoiceComplete ile bakar. Yöntemi olan tip yoksa hiçbir şey gösterilmez.
@Component({
    selector: 'app-request-contact-picker',
    imports: [FormsModule, TranslatePipe],
    templateUrl: './request-contact-picker.html',
    styleUrl: './request-contact-picker.scss',
})
export class RequestContactPicker {
    @Input({ required: true }) options!: RequestContactOptionsResponse;
    @Input() choice: RequestContactChoiceForm = emptyContactChoice();
    @Input() showErrors = false;
    @Input() disabled = false;
    @Output() choiceChange = new EventEmitter<RequestContactChoiceForm>();

    readonly valueMaxLength = REQUEST_CONTACT_VALUE_MAX_LENGTH;

    get methods(): RequestContactMethodInfo[] {
        return availableContactMethods(this.options);
    }

    get selectedMethod(): RequestContactMethodInfo | undefined {
        return findContactMethod(this.choice.method);
    }

    // Seçilen yönteme bağlı tipler ve şirketin bu tiplerdeki bilgileri (API tip sırasıyla gönderir)
    get types(): RequestContactTypeOption[] {
        return this.options.types.filter(type => type.contactMethod === this.choice.method);
    }

    get contacts(): RequestContactOption[] {
        return this.options.contacts.filter(contact => contact.contactMethod === this.choice.method);
    }

    get selectedTypeName(): string {
        return this.types.find(type => type.id === this.choice.contactTypeId)?.name ?? '';
    }

    get valueError(): string {
        if (this.choice.method === null || this.choice.companyContactId) return '';
        if (this.choice.value.trim().length > REQUEST_CONTACT_VALUE_MAX_LENGTH) {
            return t('En çok {count} karakter olabilir.', { count: REQUEST_CONTACT_VALUE_MAX_LENGTH });
        }
        return this.showErrors && !this.choice.value.trim()
            ? this.selectedTypeName
                ? t('Size ulaşacağımız {type} yazın ya da "Fark etmez"i seçin.', { type: this.selectedTypeName })
                : t('Size ulaşacağımız bilgiyi yazın ya da "Fark etmez"i seçin.')
            : '';
    }

    // Yöntem seçilince şirketin ilk kayıtlı bilgisi seçilir; kayıt yoksa yeni bilgi alanı ilk tiple açılır.
    selectMethod(method: RequestContactMethod | null): void {
        if (method === this.choice.method) return;
        if (method === null) {
            this.emit(emptyContactChoice());
            return;
        }
        const contacts = this.options.contacts.filter(contact => contact.contactMethod === method);
        const firstType = this.options.types.find(type => type.contactMethod === method);
        this.emit({
            method,
            companyContactId: contacts[0]?.id ?? '',
            contactTypeId: firstType?.id ?? '',
            value: '',
            saveToCompany: true,
        });
    }

    // '' = "Başka bir bilgi gireceğim"
    selectContact(companyContactId: string): void {
        this.update({ companyContactId });
    }

    update(patch: Partial<RequestContactChoiceForm>): void {
        this.emit({ ...this.choice, ...patch });
    }

    private emit(choice: RequestContactChoiceForm): void {
        this.choice = choice;
        this.choiceChange.emit(choice);
    }
}
