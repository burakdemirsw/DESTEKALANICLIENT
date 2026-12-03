import { Component, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Params, Router, RouterLink } from '@angular/router';
import { WelcomeSplash } from '@app/components/welcome-splash/welcome-splash';
import { RequestRatingModal } from '@app/components/request-rating-modal/request-rating-modal';
import { PushNotificationPrompt } from '@app/components/push-notification-prompt/push-notification-prompt';
import { RequestStatusChanges } from '@app/components/request-status-changes/request-status-changes';
import { GuidedTourStart } from '@app/components/guided-tour/guided-tour-start';
import { UserRequestsService } from '@core/services/user-requests.service';
import { UserMenuService } from '@core/services/user-menu.service';
import { AuthStateService } from '@core/services/auth-state.service';
import { SupportRoleService } from '@core/services/support-role.service';
import { RequestStatusesService } from '@core/services/request-statuses.service';
import { RequestApplicationsService } from '@core/services/request-applications.service';
import { ReleaseNotesService } from '@core/services/release-notes.service';
import { UrlQueryStateService } from '@core/services/url-query-state.service';
import { SupportReportsService } from '@core/services/support-reports.service';
import { RequestActivityNotifierService } from '@core/services/request-activity-notifier.service';
import { SupportPerformanceReportResponse } from '@core/models/support-report/support-report.models';
import { CompanyRequestSettingsService } from '@core/services/company-request-settings.service';
import { DailyRequestQuotaResponse } from '@core/models/company-request-setting/company-request-setting.models';
import { CustomerSummaryService } from '@core/services/customer-summary.service';
import { OwnAccountPromptService } from '@core/services/own-account-prompt.service';
import { TenantSettingsService } from '@core/services/tenant-settings.service';
import { CustomerSummaryResponse } from '@core/models/customer-summary/customer-summary.models';
import { Subscription } from 'rxjs';
import { TranslatePipe } from '@core/i18n/translate.pipe';
import { t } from '@core/i18n/translate';
import { appLocale } from '@core/i18n/language';
import { UserRequestResponse } from '@core/models/user-request/user-request.models';
import { RequestStatusResponse } from '@core/models/request-status/request-status.models';
import { RequestApplicationResponse } from '@core/models/request-application/request-application.models';
import { ReleaseNote } from '@core/models/release-note/release-note.models';
import {
    formatDateTime,
    fullName,
    getDurationLabel,
    getRelativeTimeLabel,
    isRequestCompleted,
    parseDateKey,
    REQUEST_LIST_ALL_STATUSES,
    requestCompletedDate,
    requestOpenedDate,
    toDateKey,
    toTime,
} from '@/app/utils/support-request.utils';
import {
    BreakdownItem,
    ChartBucket,
    DateRange,
    MAX_CUSTOM_RANGE_DAYS,
    PRESET_RANGES,
    RangeKey,
    buildBreakdown,
    buildChartBuckets,
    customRange,
    greetingFor,
    isInRange,
    oldestOpenRequests,
    openRequests,
    presetRange,
    previousRange,
    requestsAwaitingRating,
} from './dashboard-stats';

interface StatusCard {
    title: string;
    count: number;
    share: number;
    isSolved: boolean;
    statusId: string | null;
}

interface WorkCard {
    label: string;
    value: number | null;
    note?: string;
    link?: string[];
    query?: Params;
    // Uyarı (örn. talep hakkı doldu): değer ve not kırmızı yazılır
    danger?: boolean;
}

interface BreakdownPanel {
    title: string;
    items: BreakdownItem[];
    // Satıra tıklanınca Talepler listesi bu parametreyle süzülür; yoksa satır bağlantı değildir
    queryKey?: string;
}

const DEFAULT_RANGE: RangeKey = '7';
const MAX_LOADED_REQUESTS = 1000;
// Değerlendirme panelinde birden gösterilen talep; puanlandıkça sıradakiler gelir
const MAX_RATING_ROWS = 3;
const AUTO_REFRESH_MS = 2 * 60 * 1000;
// API'nin durum özeti en çok 62 günü kapsar
const SUMMARY_API_MAX_DAYS = 62;
const LIST_URL = ['/admin/user-requests'];
const CUSTOMERS_URL = ['/admin/companies'];
// Kurulumu bitmemiş yeni firmanın yöneticisi oturum başına bir kez sihirbaza götürülür
const ONBOARDING_OFFERED_KEY = 'da-onboarding-offered';

@Component({
    selector: 'app-dashboard-1',
    imports: [CommonModule, FormsModule, RouterLink, WelcomeSplash, GuidedTourStart, RequestRatingModal, RequestStatusChanges, PushNotificationPrompt, TranslatePipe],
    templateUrl: './dashboard-1.html',
    styleUrl: './dashboard-1.scss',
})
export class Dashboard1 implements OnInit, OnDestroy {
    readonly presetRanges = PRESET_RANGES;
    readonly listUrl = LIST_URL;
    // Talepler listesi "Yeni" sekmesiyle açılır; tüm durumlar isteyen bağlantılar Tümü sekmesini açar
    readonly allStatusesQuery: Params = { durum: REQUEST_LIST_ALL_STATUSES };
    readonly todayKey = toDateKey(new Date());

    private refreshTimer: ReturnType<typeof setInterval> | null = null;
    private activitySubscription: Subscription | null = null;
    private activityRefreshTimer: ReturnType<typeof setTimeout> | null = null;

    // Dönemin performans raporu (ilk yanıt / çözüm süresi, hedef süre, memnuniyet); eski API'de boş kalır
    performance: SupportPerformanceReportResponse | null = null;
    performanceLoading = false;
    private currentUserId = '';

    // Destek personeli (firma yöneticisi ya da temsilci)
    isAdmin = false;
    // Firma yöneticisi: Sürüm Notları paneli (sayfası temsilciye ve şirket kullanıcısına açık değil)
    isFirmAdmin = false;
    rolesLoaded = false;
    greeting = '';
    lastLoginText = '';

    // Dönem
    range: DateRange = presetRange('7');
    customStart = '';
    customEnd = '';
    showCustomRange = false;
    customRangeError = '';

    // Veri
    items: UserRequestResponse[] = [];
    totalRequestCount = 0;
    statuses: RequestStatusResponse[] = [];
    applications: RequestApplicationResponse[] = [];
    myAssignedOpenCount: number | null = null;
    // Şirketin bugünkü talep hakkı (talep açan kullanıcı; sınır tanımlı değilse limit null)
    dailyQuota: DailyRequestQuotaResponse | null = null;
    // Firmanın müşteri sayısı (yalnız firma yöneticisi; şirket kullanıcısı ve temsilci görmez)
    customerSummary: CustomerSummaryResponse | null = null;
    // Yeni firmanın kurulum sihirbazı bitmedi (yalnız firma yöneticisi)
    onboardingPending = false;
    loading = false;
    itemsLoaded = false;
    itemsError = false;
    summaryLoading = false;
    summaryError = false;
    lastUpdated: Date | null = null;

    // Ekranda gösterilen hesaplar
    statusCards: StatusCard[] = [];
    periodTotal = 0;
    previousPeriodTotal: number | null = null;
    workCards: WorkCard[] = [];
    chartBuckets: ChartBucket[] = [];
    chartMax = 1;
    breakdownPanels: BreakdownPanel[] = [];
    adminPanels: BreakdownPanel[] = [];
    oldestOpen: UserRequestResponse[] = [];
    recentRequests: UserRequestResponse[] = [];
    latestReleaseNote: { version: string; date: string; items: string[] } | null = null;

    get showReleaseNote(): boolean {
        return this.isFirmAdmin && !!this.latestReleaseNote;
    }

    // Karşılama ekranı kapandı (ya da bugün gösterilmedi): değişiklikler penceresi ondan sonra açılır
    splashDone = false;
    statusChangesSettled = false;
    private onboardingChecked = false;

    // Bildirim penceresi en son açılır: diğer pencerelerin üstüne gelmez
    get pushPromptReady(): boolean {
        if (!this.splashDone || !this.rolesLoaded || this.ownAccountPrompt.active) return false;
        return this.isAdmin ? this.onboardingChecked : this.statusChangesSettled;
    }

    // Değerlendirme bekleyen talepler (talep açan kullanıcı)
    readonly ratingStars = [1, 2, 3, 4, 5];
    awaitingRating: UserRequestResponse[] = [];
    ratingTarget: { request: UserRequestResponse; rating: number } | null = null;

    get awaitingRatingRows(): UserRequestResponse[] {
        return this.awaitingRating.slice(0, MAX_RATING_ROWS);
    }

    // Hızlı talep (talep açan kullanıcı)
    quickApplicationId = '';
    quickSubject = '';

    constructor(
        private readonly route: ActivatedRoute,
        private readonly router: Router,
        private readonly userRequestsService: UserRequestsService,
        private readonly userMenuService: UserMenuService,
        private readonly authStateService: AuthStateService,
        private readonly supportRoleService: SupportRoleService,
        private readonly statusService: RequestStatusesService,
        private readonly applicationsService: RequestApplicationsService,
        private readonly releaseNotesService: ReleaseNotesService,
        private readonly urlQueryState: UrlQueryStateService,
        private readonly supportReportsService: SupportReportsService,
        private readonly activityNotifier: RequestActivityNotifierService,
        private readonly companyRequestSettingsService: CompanyRequestSettingsService,
        private readonly customerSummaryService: CustomerSummaryService,
        private readonly tenantSettingsService: TenantSettingsService,
        private readonly ownAccountPrompt: OwnAccountPromptService,
    ) {}

    async ngOnInit(): Promise<void> {
        this.currentUserId = this.userMenuService.getUserIdFromToken() ?? '';
        this.buildGreeting();
        this.readRangeQuery();
        this.loadLatestReleaseNote();

        const roles = await this.supportRoleService.getCurrentRoles();
        this.isAdmin = roles.isAdmin;
        this.isFirmAdmin = roles.isFirmAdmin;
        this.rolesLoaded = true;
        if (this.isFirmAdmin) this.checkOnboarding();
        else this.onboardingChecked = true;

        await Promise.all([this.loadStatuses(), this.loadApplications(), this.refreshDashboard()]);
        this.refreshTimer = setInterval(() => {
            if (!document.hidden && !this.loading) this.refreshDashboard(true);
        }, AUTO_REFRESH_MS);

        // Yeni talep / yanıt gelince sayılar sessizce yenilenir (art arda olaylar tek yenilemede toplanır)
        this.activitySubscription = this.activityNotifier.changes$.subscribe(() => {
            if (this.activityRefreshTimer) clearTimeout(this.activityRefreshTimer);
            this.activityRefreshTimer = setTimeout(() => {
                this.activityRefreshTimer = null;
                if (!this.loading) this.refreshDashboard(true);
            }, 2000);
        });
    }

    ngOnDestroy(): void {
        if (this.refreshTimer) clearInterval(this.refreshTimer);
        this.refreshTimer = null;
        this.activitySubscription?.unsubscribe();
        if (this.activityRefreshTimer) clearTimeout(this.activityRefreshTimer);
    }

    get pageTitle(): string {
        return this.isAdmin ? t('Destek Yönetimi') : t('Destek Merkezi');
    }

    get allLoaded(): boolean {
        return this.items.length >= this.totalRequestCount;
    }

    // ── Dönem ──
    private readRangeQuery(): void {
        const key = this.urlQueryState.read(this.route, 'donem');
        if (key === 'ozel') {
            const start = parseDateKey(this.urlQueryState.read(this.route, 'baslangic'));
            const end = parseDateKey(this.urlQueryState.read(this.route, 'bitis'));
            const range = start && end ? customRange(start, end) : null;
            if (range) {
                this.range = range;
                this.customStart = toDateKey(range.start);
                this.customEnd = toDateKey(range.end);
                this.showCustomRange = true;
                return;
            }
        }
        const preset = PRESET_RANGES.find(item => item.key === key)?.key ?? DEFAULT_RANGE;
        this.range = presetRange(preset as Exclude<RangeKey, 'ozel'>);
    }

    private writeRangeQuery(): void {
        const isCustom = this.range.key === 'ozel';
        this.urlQueryState.write(this.route, {
            donem: this.range.key === DEFAULT_RANGE ? null : this.range.key,
            baslangic: isCustom ? this.range.start : null,
            bitis: isCustom ? this.range.end : null,
        });
    }

    async selectPreset(key: Exclude<RangeKey, 'ozel'>): Promise<void> {
        if (this.range.key === key && !this.showCustomRange) return;
        this.showCustomRange = false;
        this.customRangeError = '';
        this.range = presetRange(key);
        await this.onRangeChanged();
    }

    toggleCustomRange(): void {
        this.showCustomRange = !this.showCustomRange;
        if (this.showCustomRange && !this.customStart) {
            this.customStart = toDateKey(this.range.start);
            this.customEnd = toDateKey(this.range.end);
        }
    }

    async applyCustomRange(): Promise<void> {
        const start = parseDateKey(this.customStart);
        const end = parseDateKey(this.customEnd);
        const range = start && end ? customRange(start, end) : null;
        if (!range) {
            this.customRangeError = t('Geçerli bir aralık seçin: başlangıç bitişten önce, bitiş en geç bugün, en çok {days} gün.', { days: MAX_CUSTOM_RANGE_DAYS });
            return;
        }
        this.customRangeError = '';
        this.range = range;
        await this.onRangeChanged();
    }

    private async onRangeChanged(): Promise<void> {
        this.writeRangeQuery();
        this.recompute();
        await this.loadPerformance();
    }

    get rangeLabel(): string {
        if (this.range.key === 'ozel') {
            const format = (date: Date) => date.toLocaleDateString(appLocale());
            return `${format(this.range.start)} - ${format(this.range.end)}`;
        }
        return this.range.key === 'bugun' ? t('Bugün') : t('Son {days} gün', { days: this.range.days });
    }

    // ── Veri yükleme ──
    async refreshDashboard(silent = false): Promise<void> {
        await Promise.all([this.loadItems(silent), this.loadMyAssigned(), this.loadPerformance(silent), this.loadDailyQuota(), this.loadCustomerSummary()]);
        this.lastUpdated = new Date();
    }

    // Yalnız talep açan kullanıcı; gelmezse kart gösterilmez
    private async loadDailyQuota(): Promise<void> {
        if (this.isAdmin) return;
        try {
            this.dailyQuota = await this.companyRequestSettingsService.getMyDailyQuota();
        } catch {
            this.dailyQuota = null;
        }
        this.buildWorkCards();
    }

    // Kurulum bitmediyse Anasayfa'da hatırlatma; ilk açılışta (oturum başına bir kez) sihirbaz açılır
    private async checkOnboarding(): Promise<void> {
        try {
            const onboarding = await this.tenantSettingsService.getOnboarding();
            this.onboardingPending = !!onboarding && !onboarding.completed;
        } catch {
            this.onboardingPending = false;
            this.onboardingChecked = true;
            return;
        }
        if (this.onboardingPending && !sessionStorage.getItem(ONBOARDING_OFFERED_KEY)) {
            sessionStorage.setItem(ONBOARDING_OFFERED_KEY, '1');
            this.router.navigate(['/admin/onboarding']);
        } else {
            this.onboardingChecked = true;
        }
    }

    // Yalnız firma yöneticisi (uç da yalnız ona açık); gelmezse kart gösterilmez
    private async loadCustomerSummary(): Promise<void> {
        if (!this.isFirmAdmin) return;
        try {
            this.customerSummary = await this.customerSummaryService.get();
        } catch {
            this.customerSummary = null;
        }
        this.buildWorkCards();
    }

    private async loadPerformance(silent = false): Promise<void> {
        const range = this.range;
        if (!silent) this.performanceLoading = true;
        try {
            const response = await this.supportReportsService.getPerformance({
                startDate: toDateKey(range.start),
                endDate: toDateKey(range.end),
            });
            if (range === this.range) this.performance = response?.data ?? null;
        } catch {
            if (range === this.range && !silent) this.performance = null;
        } finally {
            this.performanceLoading = false;
        }
    }

    // Yönetici tüm şirketlerin taleplerini, şirket kullanıcısı kendi şirketinin taleplerini görür (kapsamı API token'daki
    // kullanıcıya göre belirler; istekteki userId / companyId dikkate alınmaz). Hesaplar en yeni
    // 1000 talep üzerinden yapılır; daha fazla talep varsa ekranda belirtilir.
    private async loadItems(silent = false): Promise<void> {
        if (!this.currentUserId) return;
        if (!silent) this.loading = true;
        try {
            const sort = { sortBy: 'createdDate', sortDescending: true };
            const result = this.isAdmin
                ? await this.userRequestsService.adminGetAllPaged({ pageNumber: 1, ...sort }, MAX_LOADED_REQUESTS)
                : await this.userRequestsService.getAllPaged({
                    userId: this.currentUserId,
                    companyId: this.authStateService.profile?.companyId ?? '',
                    pageNumber: 1,
                    ...sort,
                }, MAX_LOADED_REQUESTS);
            this.items = [...result.items].sort((left, right) => toTime(requestOpenedDate(right)) - toTime(requestOpenedDate(left)));
            this.totalRequestCount = Math.max(result.totalCount, this.items.length);
            this.itemsLoaded = true;
            this.itemsError = false;
            this.recompute();
        } catch {
            if (!silent) this.itemsError = true;
        } finally {
            this.loading = false;
        }
    }

    // Yüklenen talepler dönemi kapsamıyorsa (1000'den fazla talep) durum özeti API'den alınır; önceki dönemle
    // karşılaştırma için iki katı süre de istenir. Özel aralıkta API kullanılamaz, yüklenen talepler sayılır.
    private async loadSummaryFromApi(): Promise<void> {
        const range = this.range;
        this.summaryLoading = true;
        try {
            const [current, doubled] = await Promise.all([
                this.userRequestsService.getStatusSummaryReport({ userId: this.currentUserId, dayCount: range.days }),
                range.days * 2 <= SUMMARY_API_MAX_DAYS
                    ? this.userRequestsService.getStatusSummaryReport({ userId: this.currentUserId, dayCount: range.days * 2 })
                    : Promise.resolve(null),
            ]);
            if (range !== this.range) return;

            const items = current?.data?.items ?? [];
            this.periodTotal = current?.data?.totalCount ?? items.reduce((sum, item) => sum + item.count, 0);
            const doubledTotal = doubled?.data?.totalCount;
            this.previousPeriodTotal = typeof doubledTotal === 'number' ? Math.max(0, doubledTotal - this.periodTotal) : null;
            this.statusCards = this.sortStatusCards(items.map(item => this.toStatusCard(item.statusName, item.count, this.periodTotal)));
            this.summaryError = false;
        } catch {
            if (range !== this.range) return;
            this.summaryError = true;
            this.statusCards = [];
        } finally {
            this.summaryLoading = false;
        }
    }

    private async loadMyAssigned(): Promise<void> {
        if (!this.isAdmin || !this.currentUserId) return;
        try {
            const response = await this.userRequestsService.getByAssignedUser(this.currentUserId);
            const items = Array.isArray(response?.data) ? response.data : [];
            this.myAssignedOpenCount = items.filter(item => !isRequestCompleted(item)).length;
        } catch {
            this.myAssignedOpenCount = null;
        }
        this.buildWorkCards();
    }

    private async loadStatuses(): Promise<void> {
        try {
            const response = await this.statusService.getPaged({ companyId: this.companyId, pageNumber: 1, pageSize: 1000 });
            this.statuses = response?.data?.items ?? [];
            this.statusCards = this.sortStatusCards(this.statusCards.map(card => ({ ...card, statusId: this.findStatusId(card.title) })));
        } catch {
            this.statuses = [];
        }
    }

    private async loadApplications(): Promise<void> {
        if (this.isAdmin) return;
        try {
            const response = await this.applicationsService.getPaged({ companyId: this.companyId, pageNumber: 1, pageSize: 1000 });
            this.applications = (response?.data?.items ?? []).filter(item => !item.isBlocked);
        } catch {
            this.applications = [];
        }
    }

    private async loadLatestReleaseNote(): Promise<void> {
        const versions = await this.releaseNotesService.getVersions();
        if (!versions.length) return;
        const [note] = await this.releaseNotesService.getNotes([versions[0]]);
        this.latestReleaseNote = note ? this.toReleaseSummary(note) : null;
    }

    private toReleaseSummary(note: ReleaseNote): { version: string; date: string; items: string[] } | null {
        const items = note.sections
            .flatMap(section => section.items.map(item => (section.title ? `${section.title}: ${item}` : item)))
            .slice(0, 4);
        return items.length ? { version: note.version, date: note.date, items } : null;
    }

    private get companyId(): string {
        return this.authStateService.profile?.companyId ?? '';
    }

    // ── Hesaplar ──
    private recompute(): void {
        const inRange = this.items.filter(item => isInRange(requestOpenedDate(item), this.range));

        this.chartBuckets = buildChartBuckets(this.items, this.range);
        this.chartMax = Math.max(1, ...this.chartBuckets.map(bucket => Math.max(bucket.opened, bucket.closed)));

        this.breakdownPanels = [
            {
                title: t('Önceliğe Göre'),
                items: buildBreakdown(inRange, item => item.priorityId, item => item.priorityName),
                queryKey: 'oncelik',
            },
            {
                title: t('Uygulamaya Göre'),
                items: buildBreakdown(inRange, item => item.applicationId, item => item.applicationName),
                queryKey: 'uygulama',
            },
            {
                title: t('Kategoriye Göre'),
                items: buildBreakdown(inRange, item => item.categoryId, item => item.categoryName),
                queryKey: 'kategori',
            },
        ];

        const open = openRequests(this.items);
        this.adminPanels = this.isAdmin
            ? [
                {
                    title: t('Şirkete Göre (dönemde açılan)'),
                    items: buildBreakdown(inRange, item => item.companyDescription, item => item.companyDescription, 8),
                },
                {
                    title: t('Temsilci Yükü (açık talepler)'),
                    items: buildBreakdown(
                        open,
                        item => item.assignedUserId,
                        item => (item.assignedUserId ? fullName(item.assignedUserName, item.assignedUserLastName) : t('Atanmadı')),
                        8,
                    ),
                },
            ]
            : [];

        this.oldestOpen = oldestOpenRequests(this.items);
        this.recentRequests = this.items.slice(0, 5);
        this.awaitingRating = this.isAdmin ? [] : requestsAwaitingRating(this.items, this.currentUserId);

        this.updateStatusCards();
        this.buildWorkCards();
    }

    // Durum kartları grafik ve dağılımlarla aynı taleplerden sayılır (sayılar birbirini tutsun).
    private updateStatusCards(): void {
        if (!this.itemsLoaded) return;
        if (!this.coversRange(this.range) && this.range.key !== 'ozel' && this.range.days <= SUMMARY_API_MAX_DAYS) {
            this.loadSummaryFromApi();
            return;
        }

        const inRange = this.items.filter(item => isInRange(requestOpenedDate(item), this.range));
        this.summaryError = false;
        this.periodTotal = inRange.length;
        this.statusCards = this.sortStatusCards(
            buildBreakdown(inRange, item => item.statusName, item => item.statusName, 50)
                .map(item => this.toStatusCard(item.label, item.count, inRange.length)),
        );

        const previous = previousRange(this.range);
        this.previousPeriodTotal = this.coversRange(previous)
            ? this.items.filter(item => isInRange(requestOpenedDate(item), previous)).length
            : null;
    }

    // Yüklenen talepler bu dönemin tamamını içeriyor mu
    private coversRange(range: DateRange): boolean {
        if (this.allLoaded) return true;
        const oldest = this.items.at(-1);
        return !!oldest && toTime(requestOpenedDate(oldest)) <= range.start.getTime();
    }

    // Kartlar durum tanımındaki sıraya göre dizilir; tanımda olmayanlar sona
    private sortStatusCards(cards: StatusCard[]): StatusCard[] {
        const orderOf = (card: StatusCard) => this.statuses.find(status => status.id === card.statusId)?.order ?? Number.MAX_SAFE_INTEGER;
        return [...cards].sort((left, right) => orderOf(left) - orderOf(right) || right.count - left.count);
    }

    private buildWorkCards(): void {
        const open = openRequests(this.items);
        const today = presetRange('bugun');
        const openedToday = this.items.filter(item => isInRange(requestOpenedDate(item), today)).length;
        const closedToday = this.items.filter(item => isInRange(requestCompletedDate(item), today)).length;

        // Son mesajın kimden geldiği yeni API'de gelir; gelmiyorsa "yanıt bekleyen" kartı gösterilmez
        const hasReplyInfo = open.some(item => typeof item.lastMessageFromManager === 'boolean');
        const awaitingManager = open.filter(item => item.lastMessageFromManager === false).length;
        const awaitingCustomer = open.filter(item => item.lastMessageFromManager === true).length;

        if (this.isAdmin) {
            this.workCards = [
                ...(hasReplyInfo ? [{ label: t('Yanıt bekleyen talep'), value: awaitingManager, note: t('Son mesaj müşteriden') }] : []),
                { label: t('Atanmamış açık talep'), value: open.filter(item => !item.assignedUserId).length },
                { label: t('Bana atanan açık talep'), value: this.myAssignedOpenCount },
                { label: t('Bugün açılan'), value: openedToday },
                { label: t('Bugün kapanan'), value: closedToday },
                ...this.customerCards(),
            ];
            return;
        }

        this.workCards = [
            ...(hasReplyInfo ? [{ label: t('Sizden yanıt bekleyen'), value: awaitingCustomer, note: t('Destek ekibi yanıtladı') }] : []),
            { label: t('Açık taleplerim'), value: open.length },
            { label: t('Bu dönemde açılan'), value: this.items.filter(item => isInRange(requestOpenedDate(item), this.range)).length, note: this.rangeLabel },
            { label: t('Bu dönemde kapanan'), value: this.items.filter(item => isInRange(requestCompletedDate(item), this.range)).length, note: this.rangeLabel },
            ...this.dailyQuotaCards(),
        ];
    }

    // Şirkete günlük talep sınırı tanımlıysa bugün kalan hak; hak dolduysa kırmızı
    private dailyQuotaCards(): WorkCard[] {
        const quota = this.dailyQuota;
        if (!quota || quota.limit === null || quota.remaining === null) return [];
        const exhausted = quota.remaining <= 0;
        return [{
            label: t('Bugün kalan talep hakkı'),
            value: quota.remaining,
            note: exhausted ? t('Hak doldu; talep ileri tarihe girilebilir') : t('Günlük sınır {limit} talep', { limit: quota.limit }),
            danger: exhausted,
        }];
    }

    // Aktif müşteri şirketi sayısı; tıklanınca Müşterilerim açılır
    private customerCards(): WorkCard[] {
        const summary = this.customerSummary;
        if (!summary) return [];
        const passive = summary.customerCount - summary.activeCustomerCount;
        return [{
            label: t('Müşteri sayısı'),
            value: summary.activeCustomerCount,
            note: t('{count} kullanıcı', { count: summary.customerUserCount }) + (passive > 0 ? ` · ${t('{count} pasif şirket', { count: passive })}` : ''),
            link: CUSTOMERS_URL,
        }];
    }

    // ── Performans ──
    // Dakika cinsinden süreyi okunur yazar: "45 dk", "3,5 saat", "2,1 gün"
    formatMinutes(minutes?: number | null): string {
        if (minutes === null || minutes === undefined) return '-';
        if (minutes < 60) return t('{count} dk', { count: Math.max(1, Math.round(minutes)) });
        const hours = minutes / 60;
        if (hours < 24) return t('{count} saat', { count: hours.toLocaleString(appLocale(), { maximumFractionDigits: 1 }) });
        return t('{count} gün', { count: (hours / 24).toLocaleString(appLocale(), { maximumFractionDigits: 1 }) });
    }

    formatRating(value?: number | null): string {
        return value === null || value === undefined ? '-' : value.toLocaleString(appLocale(), { maximumFractionDigits: 1 });
    }

    get withinTargetPercent(): number | null {
        const report = this.performance;
        if (!report?.closedWithTargetCount) return null;
        return Math.round((report.closedWithinTargetCount / report.closedWithTargetCount) * 100);
    }

    private toStatusCard(title: string, count: number, total: number): StatusCard {
        const normalized = this.normalizeText(title);
        return {
            title,
            count,
            share: total > 0 ? Math.round((count / total) * 100) : 0,
            isSolved: normalized.includes('cozul') || normalized.includes('tamam'),
            statusId: this.findStatusId(title),
        };
    }

    private findStatusId(name: string): string | null {
        const normalized = this.normalizeText(name);
        return this.statuses.find(status => this.normalizeText(status.name) === normalized)?.id ?? null;
    }

    private normalizeText(value: string | null | undefined): string {
        return (value || '')
            .trim()
            .toLocaleLowerCase(appLocale())
            .replaceAll('ı', 'i')
            .replaceAll('ş', 's')
            .replaceAll('ğ', 'g')
            .replaceAll('ü', 'u')
            .replaceAll('ö', 'o')
            .replaceAll('ç', 'c');
    }

    // ── Görünüm yardımcıları ──
    get periodDiff(): number | null {
        return this.previousPeriodTotal === null ? null : this.periodTotal - this.previousPeriodTotal;
    }

    get hasChartData(): boolean {
        return this.chartBuckets.some(bucket => bucket.opened > 0 || bucket.closed > 0);
    }

    get chartDense(): boolean {
        return this.chartBuckets.length > 14;
    }

    barHeight(value: number): number {
        if (value <= 0) return 0;
        return Math.max(3, Math.round((value / this.chartMax) * 85));
    }

    breakdownQuery(panel: BreakdownPanel, item: BreakdownItem): Params | null {
        return panel.queryKey && item.key ? { ...this.allStatusesQuery, [panel.queryKey]: item.key } : null;
    }

    statusQuery(card: StatusCard): Params | null {
        return card.statusId ? { durum: card.statusId } : null;
    }

    ownerName(item: UserRequestResponse): string {
        return fullName(item.userName, item.userLastName) || '-';
    }

    formatDate(value?: string | null): string {
        return formatDateTime(value);
    }

    relativeTime(value?: string | null): string {
        return getRelativeTimeLabel(value);
    }

    age(value?: string | null): string {
        const duration = getDurationLabel(value);
        return duration === 'az' ? t('şimdi') : duration;
    }

    get lastUpdatedText(): string {
        return this.lastUpdated
            ? this.lastUpdated.toLocaleTimeString(appLocale(), { hour: '2-digit', minute: '2-digit' })
            : '';
    }

    private buildGreeting(): void {
        const profile = this.authStateService.profile;
        const name = (profile?.name ?? '').trim();
        const firstName = name ? name.charAt(0).toLocaleUpperCase(appLocale()) + name.slice(1).toLocaleLowerCase(appLocale()) : '';
        this.greeting = firstName ? `${greetingFor()}, ${firstName}` : greetingFor();
        this.lastLoginText = profile?.lastLoginDate ? formatDateTime(profile.lastLoginDate) : '';
    }

    // ── Değerlendirme ──
    completedDate(request: UserRequestResponse): string {
        return formatDateTime(requestCompletedDate(request));
    }

    async onRated(): Promise<void> {
        this.ratingTarget = null;
        await this.loadItems(true);
    }

    // ── Hızlı talep ──
    startQuickRequest(): void {
        const queryParams: Params = { yeni: 1 };
        if (this.quickApplicationId) queryParams['yeniUygulama'] = this.quickApplicationId;
        if (this.quickSubject.trim()) queryParams['yeniKonu'] = this.quickSubject.trim();
        this.router.navigate(LIST_URL, { queryParams });
    }
}
