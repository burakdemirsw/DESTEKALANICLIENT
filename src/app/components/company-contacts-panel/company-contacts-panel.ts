import { Component, Input, OnChanges, SimpleChanges } from '@angular/core';
import { RouterModule } from '@angular/router';
import { CompanyContactsService } from '@core/services/company-contacts.service';
import { ContactTypesService } from '@core/services/contact-types.service';
import { CompanyContactResponse } from '@core/models/company-contact/company-contact.models';
import { ContactTypeResponse } from '@core/models/contact-type/contact-type.models';
import { RowActions } from '@app/components/row-actions/row-actions';
import { ConfirmModal } from '@app/components/confirm-modal';
import { CompanyContactModal } from '@app/components/company-contact-modal/company-contact-modal';
import { describeHttpError, showToast } from '@/app/utils/feedback';

// Bir şirketin iletişim bilgileri paneli (AnyDesk No, Telefon No vb.): listeler, ekler, düzenler, siler.
// Talep detayında yalnız destek yöneticisine gösterilir (API uçları da yalnız yöneticiye açıktır).
@Component({
    selector: 'app-company-contacts-panel',
    imports: [RouterModule, RowActions, ConfirmModal, CompanyContactModal],
    templateUrl: './company-contacts-panel.html',
    styleUrl: './company-contacts-panel.scss',
})
export class CompanyContactsPanel implements OnChanges {
    @Input({ required: true }) companyId = '';
    @Input() companyName = '';

    contacts: CompanyContactResponse[] = [];
    contactTypes: ContactTypeResponse[] = [];
    loading = false;
    loadError = '';

    // Ekle / düzenle penceresi: editing null ise yeni kayıt
    showModal = false;
    editing: CompanyContactResponse | null = null;

    deleteTarget: CompanyContactResponse | null = null;
    deleting = false;

    // Aynı anda iki yükleme sürerse yalnız sonuncunun sonucu yazılır
    private loadVersion = 0;

    constructor(
        private service: CompanyContactsService,
        private contactTypesService: ContactTypesService,
    ) {}

    ngOnChanges(changes: SimpleChanges): void {
        if (changes['companyId'] && this.companyId) this.load();
    }

    async load(): Promise<void> {
        const version = ++this.loadVersion;
        this.loading = true;
        this.loadError = '';
        try {
            const [contacts, types] = await Promise.all([
                this.service.getByCompany(this.companyId),
                this.contactTypesService.getAll(),
            ]);
            if (version !== this.loadVersion) return;
            this.contacts = contacts;
            this.contactTypes = types;
        } catch (err) {
            if (version !== this.loadVersion) return;
            this.contacts = [];
            this.loadError = describeHttpError(err) || 'İletişim bilgileri yüklenemedi.';
        } finally {
            if (version === this.loadVersion) this.loading = false;
        }
    }

    openCreate(): void {
        this.editing = null;
        this.showModal = true;
    }

    openEdit(contact: CompanyContactResponse): void {
        this.editing = contact;
        this.showModal = true;
    }

    closeModal(): void {
        this.showModal = false;
        this.editing = null;
    }

    async onSaved(): Promise<void> {
        this.closeModal();
        await this.load();
    }

    askDelete(contact: CompanyContactResponse): void {
        this.deleteTarget = contact;
    }

    cancelDelete(): void {
        if (!this.deleting) this.deleteTarget = null;
    }

    async confirmDelete(): Promise<void> {
        const target = this.deleteTarget;
        if (!target || this.deleting) return;
        this.deleting = true;
        try {
            await this.service.delete(target.id);
            this.deleteTarget = null;
            showToast('success', 'İletişim bilgisi silindi.');
            await this.load();
        } catch (err) {
            showToast('error', describeHttpError(err) || 'İletişim bilgisi silinemedi.');
        } finally {
            this.deleting = false;
        }
    }
}
