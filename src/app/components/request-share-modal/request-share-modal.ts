import { Component, EventEmitter, HostListener, Input, OnInit, Output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ConfirmModal } from '@app/components/confirm-modal';
import { ClipboardService } from '@core/services/clipboard.service';
import { UserRequestShareService } from '@core/services/user-request-share.service';
import { UserRequestShareLinkResponse } from '@core/models/user-request/user-request-share.models';
import { DEFAULT_REQUEST_SHARE_HOURS, REQUEST_SHARE_DURATIONS, requestPreviewUrl } from '@/app/utils/request-share-link';
import { describeHttpError, showToast } from '@/app/utils/feedback';
import { formatDateTime } from '@/app/utils/support-request.utils';
import { t } from '@core/i18n/translate';
import { TranslatePipe } from '@core/i18n/translate.pipe';

// Talebin süreli önizleme bağlantısı penceresi (Talepler listesi ve talep detayı, yalnız destek personeli): süre seçilir,
// bağlantı açılıp kopyalanır; süresi dolmamış bağlantılar listelenir ve kaldırılabilir.
@Component({
    selector: 'app-request-share-modal',
    imports: [FormsModule, ConfirmModal, TranslatePipe],
    templateUrl: './request-share-modal.html',
    styleUrl: './request-share-modal.scss',
})
export class RequestShareModal implements OnInit {
    @Input({ required: true }) requestId = '';
    @Input() requestNo = '';
    @Output() closed = new EventEmitter<void>();

    readonly durations = REQUEST_SHARE_DURATIONS;
    readonly formatDateTime = formatDateTime;

    hours = DEFAULT_REQUEST_SHARE_HOURS;
    creating = false;
    createdUrl = '';
    private createdId = '';
    createdExpires = '';

    links: UserRequestShareLinkResponse[] = [];
    loading = false;
    loadError = '';
    removeTarget: UserRequestShareLinkResponse | null = null;
    removing = false;

    constructor(
        private shareService: UserRequestShareService,
        private clipboardService: ClipboardService,
    ) {}

    ngOnInit(): void {
        this.loadLinks();
    }

    async loadLinks(): Promise<void> {
        this.loading = true;
        this.loadError = '';
        try {
            this.links = await this.shareService.getActive(this.requestId);
        } catch (err) {
            this.loadError = describeHttpError(err) || t('Bağlantılar yüklenemedi.');
        } finally {
            this.loading = false;
        }
    }

    async create(): Promise<void> {
        if (this.creating) return;
        this.creating = true;
        try {
            const link = await this.shareService.create(this.requestId, this.hours);
            if (!link) throw new Error();
            this.createdUrl = requestPreviewUrl(window.location.origin, link.token);
            this.createdId = link.id;
            this.createdExpires = link.expiresDate;
            await this.copy();
            await this.loadLinks();
        } catch (err) {
            showToast('error', describeHttpError(err) || t('Önizleme bağlantısı oluşturulamadı.'));
        } finally {
            this.creating = false;
        }
    }

    async copy(): Promise<void> {
        try {
            await this.clipboardService.copyText(this.createdUrl);
            showToast('success', t('Önizleme bağlantısı kopyalandı.'));
        } catch {
            showToast('error', t('Kopyalanamadı.'));
        }
    }

    async confirmRemove(): Promise<void> {
        const target = this.removeTarget;
        if (!target || this.removing) return;
        this.removing = true;
        try {
            await this.shareService.remove(target.id);
            this.removeTarget = null;
            // Az önce oluşturulan kaldırıldıysa geçersiz adres ekranda kalmasın
            if (target.id === this.createdId) this.createdUrl = '';
            showToast('success', t('Önizleme bağlantısı kaldırıldı.'));
            await this.loadLinks();
        } catch (err) {
            showToast('error', describeHttpError(err) || t('Önizleme bağlantısı kaldırılamadı.'));
        } finally {
            this.removing = false;
        }
    }

    // Kaldırma onayı kendi Esc'ini dinler (ConfirmModal)
    @HostListener('document:keydown.escape')
    close(): void {
        if (!this.creating && !this.removeTarget) this.closed.emit();
    }
}
