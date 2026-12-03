import { Component, OnDestroy, OnInit } from '@angular/core';
import { ActivatedRoute, Params, RouterLink } from '@angular/router';
import { Title } from '@angular/platform-browser';
import { ImageLightbox, LightboxImage } from '@app/components/image-lightbox/image-lightbox';
import { LinkedText } from '@app/components/linked-text/linked-text';
import { UserRequestShareService } from '@core/services/user-request-share.service';
import {
    SharedUserRequestMessageResponse,
    SharedUserRequestResponse,
} from '@core/models/user-request/user-request-share.models';
import { formatShareRemaining, isRequestShareToken, sharedFileUrl } from '@/app/utils/request-share-link';
import { formatDateTime, REQUEST_LIST_ALL_STATUSES } from '@/app/utils/support-request.utils';
import { TranslatePipe } from '@core/i18n/translate.pipe';

type SharedRequestState = 'loading' | 'ready' | 'expired' | 'error';

// Süreli önizleme bağlantısı (/p/{kod}): giriş yapmadan talebin ve yazışmasının salt okunur görünümü. Süresi dolmuş,
// kaldırılmış ya da yanlış bağlantı ayırt edilmeden "artık geçerli değil" yazar. Kalan süre geri sayar; süre sayfa
// açıkken dolarsa talep kapanır. "Giriş Yap" Destek Taleplerim'i bu talep aranmış hâlde açar (oturum yoksa AuthGuard
// önce giriş sayfasına gönderir).
@Component({
    selector: 'app-shared-request',
    imports: [ImageLightbox, LinkedText, RouterLink, TranslatePipe],
    templateUrl: './shared-request.html',
    styleUrl: './shared-request.scss',
})
export class SharedRequestPage implements OnInit, OnDestroy {
    readonly formatDateTime = formatDateTime;

    state: SharedRequestState = 'loading';
    request: SharedUserRequestResponse | null = null;

    images: LightboxImage[] = [];
    previewImageId: string | null = null;

    // Boşsa geri sayım gösterilmez
    remainingText = '';
    signInQuery: Params = {};

    private token = '';
    private countdownTimer?: ReturnType<typeof setInterval>;
    private destroyed = false;

    constructor(
        private route: ActivatedRoute,
        private title: Title,
        private shareService: UserRequestShareService,
    ) {}

    ngOnInit(): void {
        this.load();
    }

    ngOnDestroy(): void {
        this.destroyed = true;
        this.stopCountdown();
    }

    async load(): Promise<void> {
        const token = this.route.snapshot.paramMap.get('token');
        if (!isRequestShareToken(token)) {
            this.state = 'expired';
            return;
        }

        this.token = token;
        this.state = 'loading';
        try {
            this.request = await this.shareService.getShared(token);
            if (!this.request) {
                this.state = 'expired';
                return;
            }
            this.images = this.request.messages
                .filter(message => this.isImage(message))
                .map(message => ({ id: message.id, url: this.fileUrl(message), name: message.fileName ?? '' }));
            this.title.setTitle(`${this.request.requestNo} | ${this.request.firmName || 'Destek Alanı'}`);
            this.signInQuery = { q: this.request.requestNo, durum: REQUEST_LIST_ALL_STATUSES };
            this.state = 'ready';
            this.startCountdown(new Date(this.request.expiresDate).getTime());
        } catch (err) {
            this.state = (err as { status?: number } | null)?.status === 404 ? 'expired' : 'error';
        }
    }

    // SVG resim olarak gösterilmez (içinde betik olabilir); dosya olarak indirilir
    isImage(message: SharedUserRequestMessageResponse): boolean {
        const type = (message.fileType ?? '').toLowerCase();
        return !!message.fileName && type.startsWith('image/') && !type.includes('svg');
    }

    fileUrl(message: SharedUserRequestMessageResponse): string {
        return sharedFileUrl(this.token, message.id);
    }

    // Cihazın saati ileriyse süre baştan dolmuş görünür; API talebi verdiği için sayfa kapatılmaz, yalnız sayaç çıkmaz
    private startCountdown(expiresAt: number): void {
        this.stopCountdown();
        if (this.destroyed || !(expiresAt > Date.now())) return;

        const tick = () => {
            const remaining = expiresAt - Date.now();
            if (remaining > 0) {
                this.remainingText = formatShareRemaining(remaining);
                return;
            }
            this.stopCountdown();
            this.previewImageId = null;
            this.state = 'expired';
        };
        tick();
        this.countdownTimer = setInterval(tick, 1000);
    }

    private stopCountdown(): void {
        clearInterval(this.countdownTimer);
        this.remainingText = '';
    }
}
