import { Component, EventEmitter, HostListener, Input, OnChanges, Output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { RequestRatingModal } from '@app/components/request-rating-modal/request-rating-modal';
import { RequestStatusChangeResponse, RequestStatusChangesResponse } from '@core/models/user-request/user-request-status-change.models';
import { AuthStateService } from '@core/services/auth-state.service';
import { UserRequestsService } from '@core/services/user-requests.service';
import { describeHttpError, showToast } from '@/app/utils/feedback';
import { markStatusChangesChecked, shouldCheckStatusChanges, STATUS_CHANGES_DAYS } from '@/app/utils/request-status-changes';
import { formatDateTime } from '@/app/utils/support-request.utils';
import { t } from '@core/i18n/translate';
import { TranslatePipe } from '@core/i18n/translate.pipe';

// Müşterinin kendi taleplerindeki durum değişiklikleri penceresi. autoCheck açılınca girişten beri bir kez sorulur ve
// yalnız değişiklik varsa açılır; openRecent (Anasayfa'daki düğme) son günleri isteyince gösterir.
@Component({
    selector: 'app-request-status-changes',
    imports: [RouterLink, RequestRatingModal, TranslatePipe],
    templateUrl: './request-status-changes.html',
    styleUrl: './request-status-changes.scss',
})
export class RequestStatusChanges implements OnChanges {
    @Input() autoCheck = false;
    @Output() rated = new EventEmitter<void>();
    /** Girişteki soru bitti: değişiklik yok ya da pencere kapatıldı */
    @Output() settled = new EventEmitter<void>();

    readonly days = STATUS_CHANGES_DAYS;
    readonly formatDateTime = formatDateTime;

    items: RequestStatusChangeResponse[] = [];
    visible = false;
    // Düğmeyle açıldı (son günler); değilse girişteki pencere (son bakıştan beri)
    recent = false;
    loading = false;
    ratingTarget: RequestStatusChangeResponse | null = null;

    constructor(
        private readonly requestsService: UserRequestsService,
        private readonly authState: AuthStateService,
    ) {}

    ngOnChanges(): void {
        if (this.autoCheck) this.checkSinceLastVisit();
    }

    async openRecent(): Promise<void> {
        if (this.loading) return;
        this.loading = true;
        try {
            this.show(await this.requestsService.getMyStatusChanges(this.days), true);
        } catch (err) {
            showToast('error', describeHttpError(err) || t('Değişiklikler alınamadı.'));
        } finally {
            this.loading = false;
        }
    }

    onRated(): void {
        if (this.ratingTarget) this.ratingTarget.canRate = false;
        this.ratingTarget = null;
        this.rated.emit();
    }

    // Değerlendirme penceresi açıkken Esc yalnız onu kapatır
    @HostListener('document:keydown.escape')
    close(): void {
        if (!this.visible || this.ratingTarget) return;
        this.visible = false;
        this.settled.emit();
    }

    private async checkSinceLastVisit(): Promise<void> {
        const profile = this.authState.profile;
        if (this.loading) return;
        if (!profile || !shouldCheckStatusChanges(profile)) {
            this.settled.emit();
            return;
        }
        this.loading = true;
        try {
            const changes = await this.requestsService.getMyStatusChanges();
            markStatusChangesChecked(profile);
            if (changes.items.length) this.show(changes, false);
        } catch {
            // Kullanıcı istemedi: hata gösterilmez, Anasayfa yeniden açılınca bir daha sorulur
        } finally {
            this.loading = false;
            if (!this.visible) this.settled.emit();
        }
    }

    private show(changes: RequestStatusChangesResponse, recent: boolean): void {
        this.items = changes.items;
        this.recent = recent;
        this.visible = true;
        // İşaretlenemezse aynı değişiklikler sonraki girişte yeniden görünür
        if (changes.items.length) this.requestsService.markMyStatusChangesSeen(changes.checkedDate).catch(() => undefined);
    }
}
