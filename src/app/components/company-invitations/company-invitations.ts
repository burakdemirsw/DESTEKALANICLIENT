import { Component, Input, OnChanges, SimpleChanges } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TranslatePipe } from '@core/i18n/translate.pipe';
import { t } from '@core/i18n/translate';
import { RowActions } from '@app/components/row-actions/row-actions';
import { ConfirmModal } from '@app/components/confirm-modal';
import { RegisterInvitationService } from '@core/services/register-invitation.service';
import { RegisterInvitation, RegisterInvitationSendResult, RegisterInvitationStatus } from '@core/models/register-invitation/register-invitation.models';
import { describeHttpError, showToast } from '@/app/utils/feedback';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const NAME_MAX_LENGTH = 100;

// Durumların ekrandaki adı (çevrilir: `{{ statusLabel(x) | t }}`)
const STATUS_LABELS: Record<RegisterInvitationStatus, string> = {
    pending: 'Bekliyor',
    used: 'Kayıt oldu',
    expired: 'Süresi doldu',
    cancelled: 'İptal edildi',
};

// Şirketin kullanıcı davetleri (A6): davet gönderme, liste, yeniden gönderme, iptal. Davet edilen e-postadaki
// bağlantıyla (`/auth/invite`) kendisi kaydolur. Yetkiyi API verir (firma yöneticisi tüm şirketler, şirket kullanıcısı
// kendi şirketi).
@Component({
    selector: 'app-company-invitations',
    imports: [DatePipe, FormsModule, RowActions, ConfirmModal, TranslatePipe],
    templateUrl: './company-invitations.html',
    styleUrl: './company-invitations.scss',
})
export class CompanyInvitations implements OnChanges {
    @Input({ required: true }) companyId!: string;

    items: RegisterInvitation[] = [];
    loading = false;
    loadError = '';

    // Tablo (datatable kuralı)
    filterText = '';
    filteredItems: RegisterInvitation[] = [];
    pagedItems: RegisterInvitation[] = [];
    currentPage = 1;
    pageSize = 10;
    totalPages = 1;
    totalPagesArray: number[] = [];

    // Davet penceresi
    showModal = false;
    form = { name: '', lastName: '', email: '' };
    submitted = false;
    saving = false;
    modalError = '';

    // Satır işlemleri
    busyId = '';
    cancelTarget: RegisterInvitation | null = null;

    readonly nameMaxLength = NAME_MAX_LENGTH;

    constructor(private invitationService: RegisterInvitationService) {}

    ngOnChanges(changes: SimpleChanges): void {
        if (changes['companyId'] && this.companyId) {
            void this.load();
        }
    }

    async load(): Promise<void> {
        this.loading = true;
        this.loadError = '';
        try {
            this.items = await this.invitationService.getByCompany(this.companyId);
        } catch (err) {
            this.items = [];
            this.loadError = describeHttpError(err) || t('Davetler yüklenemedi.');
        } finally {
            this.loading = false;
            this.applyFilterAndPaging();
        }
    }

    statusLabel(status: RegisterInvitationStatus): string {
        return STATUS_LABELS[status] ?? status;
    }

    fullName(item: RegisterInvitation): string {
        return `${item.name ?? ''} ${item.lastName ?? ''}`.trim();
    }

    // ── Tablo ──

    onFilterChange(): void {
        this.currentPage = 1;
        this.applyFilterAndPaging();
    }

    setPage(page: number): void {
        if (page < 1 || page > this.totalPages) return;
        this.currentPage = page;
        this.applyFilterAndPaging();
    }

    applyFilterAndPaging(): void {
        const term = this.filterText.trim().toLocaleLowerCase();
        this.filteredItems = term
            ? this.items.filter(i => `${i.email} ${this.fullName(i)} ${i.invitedByName ?? ''}`.toLocaleLowerCase().includes(term))
            : [...this.items];
        this.totalPages = Math.max(1, Math.ceil(this.filteredItems.length / this.pageSize));
        if (this.currentPage > this.totalPages) this.currentPage = this.totalPages;
        this.totalPagesArray = Array.from({ length: this.totalPages }, (_, i) => i + 1);
        const start = (this.currentPage - 1) * this.pageSize;
        this.pagedItems = this.filteredItems.slice(start, start + this.pageSize);
    }

    // ── Davet gönderme ──

    openModal(): void {
        this.form = { name: '', lastName: '', email: '' };
        this.submitted = false;
        this.modalError = '';
        this.showModal = true;
    }

    closeModal(): void {
        if (this.saving) return;
        this.showModal = false;
    }

    get nameError(): string {
        const value = this.form.name.trim();
        if (!value) return t('Ad zorunludur.');
        return value.length > NAME_MAX_LENGTH ? t('En çok {count} karakter yazılabilir.', { count: NAME_MAX_LENGTH }) : '';
    }

    get lastNameError(): string {
        const value = this.form.lastName.trim();
        if (!value) return t('Soyad zorunludur.');
        return value.length > NAME_MAX_LENGTH ? t('En çok {count} karakter yazılabilir.', { count: NAME_MAX_LENGTH }) : '';
    }

    get emailError(): string {
        const value = this.form.email.trim();
        if (!value) return t('E-posta zorunludur.');
        return EMAIL_PATTERN.test(value) ? '' : t('Geçerli bir e-posta adresi girin.');
    }

    async send(): Promise<void> {
        this.submitted = true;
        if (this.saving || this.nameError || this.lastNameError || this.emailError) return;

        this.saving = true;
        this.modalError = '';
        try {
            const response = await this.invitationService.send({
                name: this.form.name.trim(),
                lastName: this.form.lastName.trim(),
                email: this.form.email.trim(),
                companyId: this.companyId,
            });
            this.showModal = false;
            this.notifySent(response.data ?? null);
            await this.load();
        } catch (err) {
            this.modalError = describeHttpError(err) || t('Davet gönderilemedi.');
        } finally {
            this.saving = false;
        }
    }

    // ── Satır işlemleri ──

    async resend(item: RegisterInvitation): Promise<void> {
        if (this.busyId) return;
        this.busyId = item.id;
        try {
            const response = await this.invitationService.resend(item.id);
            this.notifySent(response.data ?? null);
            await this.load();
        } catch (err) {
            showToast('error', describeHttpError(err) || t('Davet gönderilemedi.'));
        } finally {
            this.busyId = '';
        }
    }

    askCancel(item: RegisterInvitation): void {
        this.cancelTarget = item;
    }

    async confirmCancel(): Promise<void> {
        const target = this.cancelTarget;
        if (!target || this.busyId) return;
        this.busyId = target.id;
        try {
            await this.invitationService.cancel(target.id);
            this.cancelTarget = null;
            showToast('success', t('Davet iptal edildi.'));
            await this.load();
        } catch (err) {
            showToast('error', describeHttpError(err) || t('Davet iptal edilemedi.'));
        } finally {
            this.busyId = '';
        }
    }

    private notifySent(result: RegisterInvitationSendResult | null): void {
        if (result && !result.mailSent) {
            showToast('warning', t('Davet oluşturuldu ama e-posta gönderilemedi. Mail ayarlarını kontrol edip yeniden gönderin.'));
        } else {
            showToast('success', t('Davet e-postası gönderildi.'));
        }
    }
}
