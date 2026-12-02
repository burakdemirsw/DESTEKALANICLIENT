import { Component, Input, OnChanges, SimpleChanges } from '@angular/core';
import { RouterModule } from '@angular/router';
import { CompanyContactsService } from '@core/services/company-contacts.service';
import { ContactTypesService } from '@core/services/contact-types.service';
import { CompanyContactResponse } from '@core/models/company-contact/company-contact.models';
import { RowActions } from '@app/components/row-actions/row-actions';
import { ConfirmModal } from '@app/components/confirm-modal';
import {
    CompanyContactModal,
    CompanyContactTypeOption,
} from '@app/components/company-contact-modal/company-contact-modal';
import { describeHttpError, showToast } from '@/app/utils/feedback';
import { t } from '@core/i18n/translate';
import { TranslatePipe } from '@core/i18n/translate.pipe';

// Bir şirketin iletişim bilgileri paneli (AnyDesk No, Telefon No vb.): listeler ve ekler; canManage ise (destek
// yöneticisi) düzenler ve siler. Talep detayında talebin şirketi için gösterilir. Şirket kullanıcısı (canManage false)
// yalnız kendi şirketinin bilgilerini görür ve ekler; başka şirket için API 403 döner.
@Component({
    selector: 'app-company-contacts-panel',
    imports: [RouterModule, RowActions, ConfirmModal, CompanyContactModal, TranslatePipe],
    templateUrl: './company-contacts-panel.html',
    styleUrl: './company-contacts-panel.scss',
})
export class CompanyContactsPanel implements OnChanges {
    @Input({ required: true }) companyId = '';
    @Input() companyName = '';
    // false: şirket kullanıcısı görünümü (düzenle / sil yok, yalnız etkin tipler, şirket kendi Şirket Bilgileri sayfası)
    @Input() canManage = true;

    contacts: CompanyContactResponse[] = [];
    contactTypes: CompanyContactTypeOption[] = [];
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
        // Yetki değişince tip listesi de değişir (yönetici pasifleri de alır); yükleme baştan yapılır
        if ((changes['companyId'] || changes['canManage']) && this.companyId) this.load();
    }

    // Yönetici şirketi Şirketler'den açar; şirket kullanıcısının kendi şirketi Şirket Bilgileri sayfasındadır
    get companyLink(): string[] {
        return this.canManage ? ['/admin/companies', this.companyId] : ['/admin/company-detail'];
    }

    get emptyText(): string {
        return this.canManage
            ? t('Bu şirket için iletişim bilgisi girilmemiş.')
            : t('Henüz iletişim bilgisi girilmemiş. Size ulaşabilmemiz için AnyDesk No, telefon gibi bilgilerinizi ekleyebilirsiniz.');
    }

    get emptyTypesText(): string {
        return this.canManage
            ? t('Aktif iletişim tipi yok; önce İletişim Tipleri sayfasından bir tip ekleyin.')
            : t('Eklenebilecek iletişim tipi tanımlanmamış; lütfen destek ekibine bildirin.');
    }

    async load(): Promise<void> {
        const version = ++this.loadVersion;
        this.loading = true;
        this.loadError = '';
        try {
            // Yönetici düzenlemede kaydın pasif tipini de görmeli; şirket kullanıcısı yalnız ekler, etkin tipler yeter
            const [contacts, types] = await Promise.all([
                this.service.getByCompany(this.companyId),
                this.canManage ? this.contactTypesService.getAll() : this.contactTypesService.getActive(),
            ]);
            if (version !== this.loadVersion) return;
            this.contacts = contacts;
            this.contactTypes = types;
        } catch (err) {
            if (version !== this.loadVersion) return;
            this.contacts = [];
            this.loadError = describeHttpError(err) || t('İletişim bilgileri yüklenemedi.');
        } finally {
            if (version === this.loadVersion) this.loading = false;
        }
    }

    openCreate(): void {
        this.editing = null;
        this.showModal = true;
    }

    openEdit(contact: CompanyContactResponse): void {
        if (!this.canManage) return;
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
        if (!this.canManage) return;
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
            showToast('success', t('İletişim bilgisi silindi.'));
            await this.load();
        } catch (err) {
            showToast('error', describeHttpError(err) || t('İletişim bilgisi silinemedi.'));
        } finally {
            this.deleting = false;
        }
    }
}
