import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { UserRequestLinksService } from '@core/services/user-request-links.service';
import { isRequestShortCode } from '@/app/utils/request-short-link';
import { TranslatePipe } from '@core/i18n/translate.pipe';

type ShortLinkState = 'loading' | 'not-found' | 'error';

// Kısa talep bağlantısı (/t/{kod}): kod talebe çevrilir, talep detayına geçilir (geçmişte bu adres kalmaz). Oturum
// yoksa signedInGuard giriş sayfasına gönderir, girişten sonra buraya dönülür. Talep yoksa ya da kullanıcı
// göremiyorsa ikisi ayırt edilmeden "bulunamadı" yazılır.
@Component({
    selector: 'app-short-link',
    imports: [RouterLink, TranslatePipe],
    templateUrl: './short-link.html',
    styleUrl: './short-link.scss',
})
export class ShortLinkPage implements OnInit {
    state: ShortLinkState = 'loading';

    constructor(
        private route: ActivatedRoute,
        private router: Router,
        private linksService: UserRequestLinksService,
    ) {}

    async ngOnInit(): Promise<void> {
        const code = this.route.snapshot.paramMap.get('code');
        if (!isRequestShortCode(code)) {
            this.state = 'not-found';
            return;
        }

        try {
            const link = await this.linksService.resolve(code);
            if (!link?.requestId) {
                this.state = 'not-found';
                return;
            }
            await this.router.navigate(['/admin/user-requests', link.requestId], { replaceUrl: true });
        } catch (err) {
            const status = (err as { status?: number } | null)?.status;
            this.state = status === 404 ? 'not-found' : 'error';
        }
    }
}
