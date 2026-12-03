import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ClipboardService } from '@core/services/clipboard.service';
import { API_DOC_ENDPOINTS, API_DOC_ERRORS, apiDocCurl } from '@/app/utils/api-docs';
import { API_DEFAULT_DAILY_LIMIT, API_DEFAULT_MINUTE_LIMIT } from '@/app/utils/api-key';
import { showToast } from '@/app/utils/feedback';
import { environment } from '@/environments/environment';
import { t } from '@core/i18n/translate';
import { appLocale } from '@core/i18n/language';
import { TranslatePipe } from '@core/i18n/translate.pipe';

/** API Dokümanı: geliştiricilerin talepleri kendi sistemine çekmesi için uçlar ve örnekler (içerik utils/api-docs). */
@Component({
    selector: 'app-api-docs-page',
    imports: [RouterLink, TranslatePipe],
    templateUrl: './api-docs.html',
    styleUrl: './api-docs.scss',
})
export class ApiDocsPage {
    readonly baseUrl = environment.apiBaseUrl;
    readonly endpoints = API_DOC_ENDPOINTS.map(endpoint => ({ ...endpoint, curl: apiDocCurl(environment.apiBaseUrl, endpoint) }));
    readonly errors = API_DOC_ERRORS;
    readonly limits = { minute: API_DEFAULT_MINUTE_LIMIT, day: API_DEFAULT_DAILY_LIMIT.toLocaleString(appLocale()) };

    constructor(private clipboardService: ClipboardService) {}

    async copy(text: string): Promise<void> {
        try {
            await this.clipboardService.copyText(text);
            showToast('success', t('Kopyalandı.'));
        } catch {
            showToast('error', t('Kopyalanamadı.'));
        }
    }
}
