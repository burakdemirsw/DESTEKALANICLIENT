import { Component, EventEmitter, HostListener, OnInit, Output } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { MailSettingsService } from '@/app/core/services/mail-settings.service';
import { InboundMailRecord } from '@/app/core/models/mail/mail.models';
import { TranslatePipe } from '@core/i18n/translate.pipe';
import { appLocale } from '@core/i18n/language';
import { describeHttpError } from '@/app/utils/feedback';
import { inboundMailResultLabel, isInboundMailAdded } from '@/app/utils/mail-inbound';

type ResultFilter = 'not-added' | 'all';

/**
 * Mail Ayarları > "Gelen Yanıtlar": posta kutusundan okunan, talep koduyla eşleşen yanıt mailleri ve sonucu
 * (talebe eklendi / eklenmedi ve nedeni). Varsayılan olarak yalnız eklenmeyenler listelenir. Yalnız okunur.
 */
@Component({
    selector: 'app-inbound-mails-modal',
    imports: [DatePipe, FormsModule, RouterLink, TranslatePipe],
    templateUrl: './inbound-mails-modal.html',
    styleUrl: './inbound-mails-modal.scss',
})
export class InboundMailsModal implements OnInit {
    @Output() closed = new EventEmitter<void>();

    loading = false;
    error: string | null = null;
    resultFilter: ResultFilter = 'not-added';

    items: InboundMailRecord[] = [];
    filterText = '';
    filteredItems: InboundMailRecord[] = [];
    pagedItems: InboundMailRecord[] = [];
    currentPage = 1;
    pageSize = 10;
    totalPages = 1;
    totalPagesArray: number[] = [];

    readonly resultLabel = inboundMailResultLabel;
    readonly isAdded = isInboundMailAdded;

    constructor(private mailService: MailSettingsService) {}

    ngOnInit(): void {
        this.load();
    }

    @HostListener('document:keydown.escape')
    close(): void {
        this.closed.emit();
    }

    async load(): Promise<void> {
        this.loading = true;
        this.error = null;
        try {
            const response = await this.mailService.getInboundMails();
            this.items = this.extractArray<InboundMailRecord>(response);
        } catch (err) {
            this.items = [];
            this.error = describeHttpError(err);
        } finally {
            this.loading = false;
            this.applyFilterAndPaging();
        }
    }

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
        const locale = appLocale();
        const search = this.filterText.trim().toLocaleLowerCase(locale);
        this.filteredItems = this.items.filter(item => {
            if (this.resultFilter === 'not-added' && isInboundMailAdded(item.result)) return false;
            if (!search) return true;
            return [item.fromAddress, item.subject, item.requestCode, item.requestNo, item.note, inboundMailResultLabel(item.result)]
                .some(value => (value ?? '').toLocaleLowerCase(locale).includes(search));
        });

        this.totalPages = Math.max(1, Math.ceil(this.filteredItems.length / this.pageSize));
        if (this.currentPage > this.totalPages) this.currentPage = this.totalPages;
        this.totalPagesArray = Array.from({ length: this.totalPages }, (_, index) => index + 1);
        const start = (this.currentPage - 1) * this.pageSize;
        this.pagedItems = this.filteredItems.slice(start, start + this.pageSize);
    }

    private extractArray<T>(response: unknown): T[] {
        if (Array.isArray(response)) return response as T[];

        if (response && typeof response === 'object') {
            const r = response as { $values?: unknown; data?: unknown; items?: unknown; result?: unknown };
            if (Array.isArray(r.$values)) return r.$values as T[];
            if (Array.isArray(r.data)) return r.data as T[];
            if (r.data !== undefined && r.data !== null) return [r.data as T];
            if (Array.isArray(r.items)) return r.items as T[];
            if (Array.isArray(r.result)) return r.result as T[];
            if (r.result !== undefined && r.result !== null) return [r.result as T];
        }

        return [];
    }
}
