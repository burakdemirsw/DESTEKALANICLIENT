import { Component, OnInit, OnDestroy, HostListener, ElementRef, Injector, ViewChild, afterNextRender, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import Swal from 'sweetalert2';
import { UserRequestsService } from '@/app/core/services/user-requests.service';
import { RequestCategoriesService } from '@/app/core/services/request-categories.service';
import { RequestPrioritiesService } from '@/app/core/services/request-priorities.service';
import { RequestStatusesService } from '@/app/core/services/request-statuses.service';
import { RequestApplicationsService } from '@/app/core/services/request-applications.service';
import { CompanyRequestSettingsService } from '@/app/core/services/company-request-settings.service';
import { WorkingHoursService } from '@/app/core/services/working-hours.service';
import { UserMenuService } from '@/app/core/services/user-menu.service';
import { RequestDraftService } from '@/app/core/services/request-draft.service';
import { SupportRoleService } from '@/app/core/services/support-role.service';
import { RequestActivityNotifierService } from '@/app/core/services/request-activity-notifier.service';
import { ClipboardService } from '@/app/core/services/clipboard.service';
import { Subscription } from 'rxjs';
import { UrlQueryStateService } from '@core/services/url-query-state.service';
import { AuthStateService } from '@core/services/auth-state.service';
import { CompaniesService } from '@core/services/companies.service';
import { PagedResult } from '@core/models/pagination.model';
import { Company } from '@core/models/customer/company.models';
import {
    UserRequest,
    UserRequestResponse,
    CreateUserRequestRequest,
    UserRequestPagedRequest,
} from '@/app/core/models/user-request/user-request.models';
import { RequestCategoryResponse } from '@/app/core/models/request-category/request-category.models';
import { RequestPriorityResponse } from '@/app/core/models/request-priority/request-priority.models';
import { RequestStatusResponse } from '@/app/core/models/request-status/request-status.models';
import { RequestApplicationResponse } from '@/app/core/models/request-application/request-application.models';
import { RequestApplicationAreaResponse } from '@/app/core/models/request-application-area/request-application-area.models';
import { RequestApplicationAreasService } from '@/app/core/services/request-application-areas.service';
import { areasForApplication, isAreaOfApplication } from '@/app/utils/request-application-area';
import {
    ATTACHMENT_ACCEPT,
    ATTACHMENT_RULES_TEXT,
    getClipboardFiles,
    getDroppedFiles,
    isFileDrag,
    MAX_REQUEST_ATTACHMENTS,
    mergeAttachments,
    replaceAttachment,
} from '@/app/utils/request-attachment';
import { AnnotatedImage, AnnotationShape, isAnnotatableImage } from '@/app/utils/image-annotation';
import {
    findStatusIdByName,
    formatDateTime,
    fullName,
    getRelativeTimeLabel,
    isRequestClosed,
    parseDateKey,
    REQUEST_LIST_ALL_STATUSES,
    REQUEST_LIST_DEFAULT_STATUS_NAME,
    requestOpenedDate,
} from '@/app/utils/support-request.utils';
import { normalizeRequestPageUrl, REQUEST_PAGE_URL_MAX_LENGTH } from '@/app/utils/request-page-url';
import { CHECKLIST_MAX_ITEMS, CHECKLIST_MAX_TEXT_LENGTH, normalizeChecklistTexts } from '@/app/utils/request-checklist';
import { outsideHoursCreatedNotice, outsideHoursFormNotice } from '@/app/utils/working-hours';
import { remainingQuotaNotice } from '@/app/utils/daily-request-limit';
import { isDailyQuotaFull, isQuotaError, RequestSchedule, scheduleError, suggestedSchedule, toScheduleDate } from '@/app/utils/request-schedule';
import { REQUEST_SUBJECT_MAX_LENGTH, requestSubjectHasLink } from '@/app/utils/request-subject';
import { csvDateStamp, downloadCsv } from '@/app/utils/csv-export';
import { centerInHorizontalStrip, isPhoneViewport } from '@/app/utils/viewport';
import { requestShareUrl } from '@/app/utils/request-short-link';
import { RowActions } from '@app/components/row-actions/row-actions';
import { ConfirmModal } from '@app/components/confirm-modal';
import { RequestShareModal } from '@app/components/request-share-modal/request-share-modal';
import { RequestEditModal } from '@app/components/request-edit-modal/request-edit-modal';
import { RequestContactPicker } from '@app/components/request-contact-picker/request-contact-picker';
import { AttachmentTiles } from '@app/components/attachment-tiles/attachment-tiles';
import { ImageAnnotator } from '@app/components/image-annotator/image-annotator';
import { RequestAreaQuickAdd } from '@app/components/request-area-quick-add/request-area-quick-add';
import { GuidedTourStart } from '@app/components/guided-tour/guided-tour-start';
import { RequestSchedulePicker } from '@app/components/request-schedule-picker/request-schedule-picker';
import { DailyRequestQuotaResponse } from '@core/models/company-request-setting/company-request-setting.models';
import { UserRequestDraftResponse } from '@core/models/user-request/user-request-draft.models';
import { RequestContactOptionsResponse } from '@/app/core/models/company-contact/company-contact.models';
import {
    availableContactMethods,
    emptyContactChoice,
    isContactChoiceComplete,
    RequestContactChoiceForm,
    toContactChoiceRequest,
} from '@/app/utils/request-contact-method';
import { appLocale } from '@core/i18n/language';
import { t } from '@core/i18n/translate';
import { TranslatePipe } from '@core/i18n/translate.pipe';

type SortDirection = 'desc' | 'asc';

// Listenin adres çubuğundaki parametreleri (sayfa yenilenince / bağlantı paylaşılınca aynı liste açılır)
const LIST_QUERY = {
    search: 'q',
    application: 'uygulama',
    area: 'alan',
    category: 'kategori',
    priority: 'oncelik',
    status: 'durum',
    company: 'sirket',
    startDate: 'baslangic',
    endDate: 'bitis',
    page: 'sayfa',
    sort: 'siralama',
} as const;

interface ListFilters {
    searchTerm: string;
    applicationId: string;
    // Seçili uygulamanın hata alanı (uygulama seçilmeden seçilmez)
    areaId: string;
    categoryId: string;
    priorityId: string;
    statusId: string;
    // Yalnız yönetici seçer (şirket kullanıcısı zaten kendi şirketini görür)
    companyId: string;
    // Açılış tarihi aralığı, yyyy-MM-dd
    startDate: string;
    endDate: string;
}

interface CompanyOption {
    id: string;
    name: string;
}

// Yeni talep formunu dolu açan parametreler (Anasayfa, "Benzer yeni talep aç"); form açılınca adresten silinir.
const NEW_REQUEST_QUERY = {
    open: 'yeni',
    application: 'yeniUygulama',
    category: 'yeniKategori',
    subject: 'yeniKonu',
    related: 'ilgili',
} as const;

// Taslaklar'dan "Devam Et" ile açılan taslak; form açılınca adresten silinir.
const DRAFT_QUERY = 'taslak';

interface CreateForm {
    applicationId: string;
    // Uygulamanın hata alanı (isteğe bağlı)
    applicationAreaId: string;
    categoryId: string;
    subject: string;
    description: string;
    // Sorunun yaşandığı sayfanın adresi (isteğe bağlı)
    pageUrl: string;
    // Kontrol listesi maddeleri (isteğe bağlı; talepte birden çok iş varsa)
    checklistItems: string[];
}

interface CreatePrefill {
    applicationId?: string;
    categoryId?: string;
    subject?: string;
    relatedRequestNo?: string;
}

@Component({
    selector: 'app-user-requests-page',
    imports: [
        CommonModule, FormsModule, RouterModule, RowActions, ConfirmModal, RequestEditModal, RequestContactPicker, AttachmentTiles,
        ImageAnnotator, RequestAreaQuickAdd, GuidedTourStart, RequestShareModal, RequestSchedulePicker, TranslatePipe,
    ],
    templateUrl: './user-requests.html',
    styleUrl: './user-requests.scss',
})
export class UserRequestsPage implements OnInit, OnDestroy {
    private static readonly MIN_DESCRIPTION_LENGTH = 20;
    private static readonly LIST_PAGE_SIZE = 20;
    private static readonly SEARCH_DELAY_MS = 400;
    private static readonly DRAFT_DELAY_MS = 600;
    private static readonly SIMILAR_DELAY_MS = 500;
    private static readonly CSV_MAX_ROWS = 5000;

    readonly attachmentAccept = ATTACHMENT_ACCEPT;

    // Süreli önizleme bağlantısı açılan talep (destek personeli)
    shareTarget: UserRequest | null = null;
    readonly attachmentRulesText = ATTACHMENT_RULES_TEXT;
    readonly maxAttachments = MAX_REQUEST_ATTACHMENTS;
    readonly minDescriptionLength = UserRequestsPage.MIN_DESCRIPTION_LENGTH;
    readonly pageUrlMaxLength = REQUEST_PAGE_URL_MAX_LENGTH;
    readonly checklistMaxTextLength = CHECKLIST_MAX_TEXT_LENGTH;
    readonly maxChecklistItems = CHECKLIST_MAX_ITEMS;
    readonly subjectMaxLength = REQUEST_SUBJECT_MAX_LENGTH;

    private searchTimer: ReturnType<typeof setTimeout> | null = null;
    private draftTimer: ReturnType<typeof setTimeout> | null = null;
    private similarTimer: ReturnType<typeof setTimeout> | null = null;
    private similarRequestSeq = 0;
    private loadSeq = 0;
    private activitySubscription: Subscription | null = null;
    private activityRefreshTimer: ReturnType<typeof setTimeout> | null = null;
    private readonly injector = inject(Injector);
    // Durum sekmeleri şeridi (telefonda yana kayar)
    @ViewChild('statusTabs') private statusTabsRef?: ElementRef<HTMLElement>;

    // Destek personeli (firma yöneticisi ya da temsilci): tüm şirketlerin talepleri, düzenleme, toplu işlemler
    isAdmin = false;
    // Firma yöneticisi: talep silme, hata alanı ekleme (tanım). Temsilciye gösterilmez; yetkiyi API verir
    isFirmAdmin = false;

    currentUserId = '';
    requests: UserRequest[] = [];
    categories: RequestCategoryResponse[] = [];
    applications: RequestApplicationResponse[] = [];
    // Yeni talepte seçilebilecek uygulamalar (Şirket Talep Ayarları): şirket kullanıcısında şirketine tanımlı olanlar,
    // yöneticide tümü. null: bilinmiyor (uç alınamadı), seçim sınırlanmaz; yetkiyi yine API verir.
    allowedApplicationIds: ReadonlySet<string> | null = null;
    // Uygulamaların hata alanları (pasifler dahil; yeni talepte yalnız aktifler listelenir)
    areas: RequestApplicationAreaResponse[] = [];
    priorities: RequestPriorityResponse[] = [];
    statuses: RequestStatusResponse[] = [];
    loading = true; // seçim listeleri yüklenirken "Talep bulunamadı" görünmesin
    loadError = false;
    exporting = false;
    // Telefonda filtreler kapalı açılır (liste ekranın altında kalmasın); düğmede uygulanan filtre sayısı görünür
    showFilters = !isPhoneViewport();
    currentPage = 1;
    pageSize = UserRequestsPage.LIST_PAGE_SIZE;
    totalCount = 0;
    totalPages = 1;
    totalPagesArray: number[] = [];
    sortDirection: SortDirection = 'desc';
    filters: ListFilters = this.emptyFilters('');
    companies: CompanyOption[] = [];

    // Durum sekmelerindeki adetler (anahtar: durum id, '' = Tümü); alınamayan adet null, sekmede gösterilmez
    statusCounts: Record<string, number | null> = {};
    private countsSeq = 0;
    private countsKey: string | null = null;

    // Yeni talep formu
    showModal = false;
    saveAttempted = false;
    saving = false;
    form: CreateForm = this.emptyForm();
    // Talep açanın seçtiği aciliyet (öncelik); varsayılan öncelikle açılır
    createPriorityId = '';
    // Yalnız yönetici: talebin açılacağı şirket ('' = kendi şirketi). Talep o şirketin talebi olur (şirketin
    // kullanıcıları görür), sahibi açan yönetici kalır; yetkiyi API verir.
    createTargetCompanyId = '';
    private contactOptionsSeq = 0;
    attachmentFiles: File[] = [];
    attachmentErrors: string[] = [];
    // attachmentFiles'ın açıklamaya yapıştırılanları (açıklamanın üstünde gösterilir) ve onların hata metinleri
    descriptionFiles: File[] = [];
    descriptionErrors: string[] = [];
    // Çizim penceresinde açık resim; çizilmiş eklerin çizimsiz hâli ve çizimleri (yeniden açılınca düzenlenebilsin diye)
    annotating: { file: File; source: File; shapes: AnnotationShape[] } | null = null;
    annotationError = '';
    readonly annotations = new WeakMap<File, { source: File; shapes: AnnotationShape[] }>();
    dragActive = false;
    draftRestoredAt = '';
    // Taslaklar'dan açılan taslak: form kapanınca aynı taslak güncellenir, talep açılınca silinir
    draftId = '';
    // Formda değişiklik yapıldı (dokunulmadan kapatılan form taslaklara kaydedilmez)
    private formDirty = false;
    similarRequests: UserRequestResponse[] = [];
    // "Sizinle nasıl iletişim kuralım?": şirketin yönteme bağlı bilgileri; alınamazsa (null) alan gösterilmez
    contactOptions: RequestContactOptionsResponse | null = null;
    contactChoice: RequestContactChoiceForm = emptyContactChoice();
    // Kontrol listesine eklenmek üzere yazılan madde (Enter / Ekle ile form.checklistItems'a geçer)
    newChecklistText = '';

    // Mesai dışındaysa yeni talep formunun üstünde gösterilir (Mesai Saatleri; yönetici görmez)
    outsideHoursNotice = '';

    // Şirketin bugünkü talep hakkı; dolduysa müşteri talebi ileri bir tarihe girer
    dailyQuota: DailyRequestQuotaResponse | null = null;
    schedule: RequestSchedule = { date: '', time: '' };

    // Satır işlemleri (yalnız yönetici): üstlenme, düzenleme, kapatma / silme onayı
    assigningId: string | null = null;
    editingRequest: UserRequest | null = null;
    pendingAction: { kind: 'close' | 'delete'; request: UserRequest } | null = null;
    actionBusy = false;

    // Toplu durum değiştirme (yalnız yönetici). Seçim ekrandaki sayfanın talepleridir; liste değişince ekranda
    // kalmayan talepler seçimden düşer.
    selectedIds = new Set<string>();
    showBulkStatus = false;
    bulkStatusId = '';
    bulkBusy = false;
    bulkDone = 0;
    bulkTotal = 0;
    // Toplu bilgilendirme maili (yalnız yönetici): seçili taleplerin sahiplerine talebin güncel durumu bildirilir
    showBulkMail = false;

    constructor(
        private route: ActivatedRoute,
        private router: Router,
        private requestService: UserRequestsService,
        private categoryService: RequestCategoriesService,
        private priorityService: RequestPrioritiesService,
        private statusService: RequestStatusesService,
        private requestApplicationsService: RequestApplicationsService,
        private userMenuService: UserMenuService,
        private draftService: RequestDraftService,
        private urlQueryState: UrlQueryStateService,
        private authStateService: AuthStateService,
        private supportRoleService: SupportRoleService,
        private activityNotifier: RequestActivityNotifierService,
        private companiesService: CompaniesService,
        private areasService: RequestApplicationAreasService,
        private clipboardService: ClipboardService,
        private companyRequestSettingsService: CompanyRequestSettingsService,
        private workingHoursService: WorkingHoursService,
    ) {}

    async ngOnInit(): Promise<void> {
        this.currentUserId = this.userMenuService.getUserIdFromToken() ?? '';
        // Şirket listesi yalnız yöneticide yüklenir; adresteki şirket bu listeye göre doğrulanır
        const rolesReady = this.supportRoleService.getCurrentRoles().then(async roles => {
            this.isAdmin = roles.isAdmin;
            this.isFirmAdmin = roles.isFirmAdmin;
            if (roles.isAdmin) await this.loadCompanies();
        });

        // Başka biri yanıt yazınca / talep açınca liste sessizce yenilenir (art arda olaylar tek yenilemede toplanır)
        this.activitySubscription = this.activityNotifier.changes$.subscribe(() => {
            if (this.activityRefreshTimer) clearTimeout(this.activityRefreshTimer);
            this.activityRefreshTimer = setTimeout(() => {
                this.activityRefreshTimer = null;
                this.loadRequests(true);
            }, 1500);
        });

        // Yalnız yeni talep formunda kullanılır; listeyi bekletmez
        this.loadContactOptions();
        await Promise.all([
            rolesReady, this.loadApplications(), this.loadAllowedApplications(), this.loadAreas(), this.loadCategories(), this.loadPriorities(), this.loadStatuses(),
        ]);

        this.readListQuery();
        this.scrollActiveTabIntoView();
        const prefill = this.readNewRequestQuery();
        const draftId = this.urlQueryState.read(this.route, DRAFT_QUERY);
        // Sekme kapandığı için formda kalan yazılar taslaklara geçer
        void this.saveFormToDrafts();
        await this.loadRequests();

        if (prefill) {
            this.openCreate(prefill);
        } else if (draftId) {
            await this.openDraft(draftId);
        }
    }

    ngOnDestroy(): void {
        this.activitySubscription?.unsubscribe();
        if (this.activityRefreshTimer) clearTimeout(this.activityRefreshTimer);
        this.clearTimer('searchTimer');
        this.clearTimer('similarTimer');
        this.clearTimer('draftTimer');
        // Form açıkken sayfadan çıkıldı
        if (this.showModal && !this.saving) this.leaveForm();
    }

    @HostListener('document:keydown.escape')
    onEscape(): void {
        // Çizim penceresi açıksa Esc yalnız onu kapatır (pencerenin kendi dinleyicisi; bu dinleyici ondan önce çalışır).
        if (this.showModal && !this.saving && !this.annotating) this.closeModal();
    }

    // Talebin kısa bağlantısı (/t/{kod}; kodu yoksa detay adresi) panoya kopyalanır (detay sayfasındaki "Bağlantıyı
    // Kopyala" ile aynı adres); herkese açık
    async copyRequestLink(request: UserRequest): Promise<void> {
        const url = requestShareUrl(window.location.origin, request.id, request.shortCode);
        try {
            await this.clipboardService.copyText(url);
            this.toast('success', t('Talep bağlantısı kopyalandı.'));
        } catch {
            this.toast('error', t('Kopyalanamadı.'));
        }
    }

    // ── Satır işlemleri (yalnız yöneticiye gösterilir, yetkiyi API verir) ──
    canAssignToMe(request: UserRequest): boolean {
        return !!this.currentUserId && request.assignedUserId !== this.currentUserId && !this.isClosed(request);
    }

    // "Üstlen": talebi giriş yapan yöneticiye atar.
    async assignToMe(request: UserRequest): Promise<void> {
        if (!this.currentUserId || this.assigningId) return;
        this.assigningId = request.id;
        try {
            await this.requestService.assign(request.id, this.currentUserId);
            this.toast('success', t('Talep üstlenildi.'));
            await this.loadRequests(true);
        } catch (err) {
            this.toast('error', this.describeError(err) || t('Talep üstlenilemedi.'));
        } finally {
            this.assigningId = null;
        }
    }

    openEdit(request: UserRequest): void {
        this.editingRequest = request;
    }

    async onEditSaved(): Promise<void> {
        this.editingRequest = null;
        await this.loadRequests(true);
    }

    closeRequest(request: UserRequest): void {
        this.pendingAction = { kind: 'close', request };
    }

    deleteRequest(request: UserRequest): void {
        this.pendingAction = { kind: 'delete', request };
    }

    cancelPendingAction(): void {
        if (!this.actionBusy) this.pendingAction = null;
    }

    get pendingActionMessage(): string {
        const action = this.pendingAction;
        if (!action) return '';
        const subject = action.request.subject || action.request.requestNo || t('Talep');
        return action.kind === 'close'
            ? t('“{subject}” talebi kapatılacak ve durumu Tamamlandı olacak.', { subject })
            : t('“{subject}” talebi ve tüm mesajları kalıcı olarak silinecek. Bu işlem geri alınamaz.', { subject });
    }

    async confirmPendingAction(): Promise<void> {
        const action = this.pendingAction;
        if (!action || this.actionBusy) return;

        this.actionBusy = true;
        try {
            if (action.kind === 'close') {
                await this.requestService.close(action.request.id);
                this.toast('success', t('Talep kapatıldı.'));
            } else {
                await this.requestService.delete(action.request.id);
                this.toast('success', t('Talep silindi.'));
            }
            this.pendingAction = null;
            await this.loadRequests(true);
        } catch (err) {
            this.toast('error', this.describeError(err) || t('İşlem yapılamadı.'));
        } finally {
            this.actionBusy = false;
        }
    }

    // ── Toplu durum değiştirme (yalnız yöneticiye gösterilir, yetkiyi API verir) ──
    isSelected(item: UserRequest): boolean {
        return this.selectedIds.has(item.id);
    }

    toggleSelected(item: UserRequest): void {
        const next = new Set(this.selectedIds);
        if (!next.delete(item.id)) next.add(item.id);
        this.selectedIds = next;
    }

    get allPageSelected(): boolean {
        return this.requests.length > 0 && this.requests.every(item => this.selectedIds.has(item.id));
    }

    // Başlıktaki kutu: sayfadakilerin hepsi seçiliyse seçimi kaldırır, değilse hepsini seçer
    toggleSelectPage(): void {
        this.selectedIds = this.allPageSelected ? new Set() : new Set(this.requests.map(item => item.id));
    }

    clearSelection(): void {
        this.selectedIds = new Set();
    }

    private pruneSelection(): void {
        if (!this.selectedIds.size) return;
        const visible = new Set(this.requests.map(item => item.id));
        this.selectedIds = new Set([...this.selectedIds].filter(id => visible.has(id)));
    }

    // Pasif durum seçilemez
    get bulkStatusOptions(): RequestStatusResponse[] {
        return this.statuses.filter(status => !status.isBlocked);
    }

    // Seçilen durumda talep sahibine e-posta gidiyorsa (Talep Durumları) pencerede yazar
    get bulkStatusNotifies(): boolean {
        return !!this.statuses.find(status => status.id === this.bulkStatusId)?.notifyRequester;
    }

    openBulkStatus(): void {
        if (!this.selectedIds.size) return;
        this.bulkStatusId = '';
        this.showBulkStatus = true;
    }

    cancelBulkStatus(): void {
        if (!this.bulkBusy) this.showBulkStatus = false;
    }

    // Talepler sırayla, talep detayındaki durum değişikliğiyle aynı uçla güncellenir; her talep tek tek değiştirilmiş gibi
    // geçmiş ve bildirim üretir. Zaten o durumda olan talebe istek atılmaz. Değiştirilemeyenler seçili kalır.
    async confirmBulkStatus(): Promise<void> {
        const statusId = this.bulkStatusId;
        if (!statusId || this.bulkBusy || !this.selectedIds.size) return;

        const targets = this.requests.filter(item => this.selectedIds.has(item.id));
        const failed: UserRequest[] = [];
        let changed = 0;
        let firstError: unknown = null;

        this.bulkBusy = true;
        this.bulkDone = 0;
        this.bulkTotal = targets.length;
        try {
            for (const item of targets) {
                try {
                    if (await this.requestService.setStatus(item.id, statusId)) changed++;
                } catch (err) {
                    failed.push(item);
                    firstError ??= err;
                }
                this.bulkDone++;
            }
        } finally {
            this.bulkBusy = false;
        }

        this.showBulkStatus = false;
        this.selectedIds = new Set(failed.map(item => item.id));
        this.reportBulkStatus(this.getStatusName(statusId), changed, targets.length - changed - failed.length, failed, firstError);
        await this.loadRequests(true);
    }

    private reportBulkStatus(statusName: string, changed: number, unchanged: number, failed: UserRequest[], error: unknown): void {
        const unchangedText = unchanged ? t('{count} talep zaten bu durumdaydı.', { count: unchanged }) : '';
        if (!failed.length) {
            this.toast(
                'success',
                changed ? t('{count} talebin durumu “{status}” yapıldı.', { count: changed, status: statusName }) : t('Seçili talepler zaten bu durumdaydı.'),
                changed ? unchangedText : '',
            );
            return;
        }

        const failedNos = failed.map(item => item.requestNo || item.subject || t('Talep')).join(', ');
        this.toast(
            changed || unchanged ? 'warning' : 'error',
            t('{count} talebin durumu değiştirilemedi.', { count: failed.length }),
            [
                changed ? t('{count} talebin durumu “{status}” yapıldı.', { count: changed, status: statusName }) : '',
                unchangedText,
                t('Değiştirilemeyenler seçili bırakıldı: {list}.', { list: failedNos }),
                this.describeError(error),
            ].filter(Boolean).join(' '),
        );
    }

    // ── Toplu bilgilendirme maili (yalnız yöneticiye gösterilir, yetkiyi API verir) ──
    // Durum sekmesiyle süzülüp seçilen taleplerin sahiplerine talebin güncel durumu (ve destek ekibinin son yanıtı)
    // e-postayla yeniden bildirilir; örn. Cevaplandı'da bekleyenlere hatırlatma. Talebin durumu değişmez.
    openBulkMail(): void {
        if (this.selectedIds.size) this.showBulkMail = true;
    }

    cancelBulkMail(): void {
        if (!this.bulkBusy) this.showBulkMail = false;
    }

    async confirmBulkMail(): Promise<void> {
        if (this.bulkBusy || !this.selectedIds.size) return;

        const targets = this.requests.filter(item => this.selectedIds.has(item.id));
        const failed: UserRequest[] = [];
        let sent = 0;
        let noAddress = 0;
        let firstError: unknown = null;

        this.bulkBusy = true;
        this.bulkDone = 0;
        this.bulkTotal = targets.length;
        try {
            for (const item of targets) {
                try {
                    if (await this.requestService.sendStatusInfo(item.id)) sent++;
                    else noAddress++;
                } catch (err) {
                    failed.push(item);
                    firstError ??= err;
                }
                this.bulkDone++;
            }
        } finally {
            this.bulkBusy = false;
        }

        this.showBulkMail = false;
        this.selectedIds = new Set(failed.map(item => item.id));

        const noAddressText = noAddress ? t('{count} talebin sahibinin e-posta adresi olmadığı için gönderilemedi.', { count: noAddress }) : '';
        if (!failed.length) {
            this.toast(sent ? 'success' : 'warning', sent ? t('{count} talep için bilgilendirme e-postası gönderildi.', { count: sent }) : t('E-posta gönderilemedi.'), noAddressText);
            return;
        }
        this.toast(
            sent ? 'warning' : 'error',
            t('{count} talep için e-posta gönderilemedi.', { count: failed.length }),
            [
                sent ? t('{count} talep için gönderildi.', { count: sent }) : '',
                noAddressText,
                t('Gönderilemeyenler seçili bırakıldı: {list}.', { list: failed.map(item => item.requestNo || item.subject || t('Talep')).join(', ') }),
                this.describeError(firstError),
            ].filter(Boolean).join(' '),
        );
    }

    // ── Adres çubuğu ──
    // Adresten gelen değerler doğrulanır: seçim listesinde olmayan id, sayı olmayan sayfa yok sayılır.
    private readListQuery(): void {
        const read = (key: string) => this.urlQueryState.read(this.route, key);
        const pick = (value: string, list: { id: string }[]) => (list.some(item => item.id === value) ? value : '');

        const dateKey = (value: string) => (parseDateKey(value) ? value : '');
        const startDate = dateKey(read(LIST_QUERY.startDate));
        const endDate = dateKey(read(LIST_QUERY.endDate));

        // Hata alanı yalnız kendi uygulamasıyla geçerlidir; adreste uygulama yoksa alanın uygulaması seçilir
        let applicationId = pick(read(LIST_QUERY.application), this.applications);
        const area = this.areas.find(item => item.id === read(LIST_QUERY.area));
        if (area && !applicationId && this.applications.some(item => item.id === area.applicationId)) {
            applicationId = area.applicationId;
        }

        this.filters = {
            searchTerm: read(LIST_QUERY.search),
            applicationId,
            areaId: area && area.applicationId === applicationId ? area.id : '',
            categoryId: pick(read(LIST_QUERY.category), this.categories),
            priorityId: pick(read(LIST_QUERY.priority), this.priorities),
            statusId: this.readStatusQuery(read(LIST_QUERY.status)),
            // Şirket listesi yalnız yöneticide dolu; şirket kullanıcısında adresteki şirket yok sayılır
            companyId: pick(read(LIST_QUERY.company), this.companies),
            startDate,
            // Bitiş başlangıçtan önceyse aralık geçersizdir; yalnız başlangıç kullanılır
            endDate: startDate && endDate && endDate < startDate ? '' : endDate,
        };

        const page = Number(read(LIST_QUERY.page));
        this.currentPage = Number.isInteger(page) && page > 1 ? page : 1;
        this.sortDirection = read(LIST_QUERY.sort) === 'eski' ? 'asc' : 'desc';
    }

    // durum=tumu → Tümü; tanımlı bir durumun id'si → o sekme; yoksa ya da geçersizse varsayılan ("Yeni") sekme.
    private readStatusQuery(value: string): string {
        if (value === REQUEST_LIST_ALL_STATUSES) return '';
        return this.statuses.some(status => status.id === value) ? value : this.defaultStatusId;
    }

    // Varsayılan sekme adrese yazılmaz; Tümü varsayılan değilse durum=tumu yazılır.
    private statusQueryValue(): string | null {
        const statusId = this.filters.statusId;
        if (statusId === this.defaultStatusId) return null;
        return statusId || REQUEST_LIST_ALL_STATUSES;
    }

    private readNewRequestQuery(): CreatePrefill | null {
        const read = (key: string) => this.urlQueryState.read(this.route, key);
        if (read(NEW_REQUEST_QUERY.open) !== '1') return null;

        const applicationId = read(NEW_REQUEST_QUERY.application);
        const categoryId = read(NEW_REQUEST_QUERY.category);
        return {
            applicationId: this.applications.some(item => item.id === applicationId) ? applicationId : '',
            categoryId: this.categories.some(item => item.id === categoryId) ? categoryId : '',
            subject: read(NEW_REQUEST_QUERY.subject).slice(0, REQUEST_SUBJECT_MAX_LENGTH),
            relatedRequestNo: read(NEW_REQUEST_QUERY.related).slice(0, 50),
        };
    }

    // Yalnız liste durumu yazılır; yeni talep parametreleri böylece adresten düşer.
    private writeListQuery(): void {
        this.urlQueryState.write(this.route, {
            [LIST_QUERY.search]: this.filters.searchTerm,
            [LIST_QUERY.application]: this.filters.applicationId,
            [LIST_QUERY.area]: this.filters.areaId,
            [LIST_QUERY.category]: this.filters.categoryId,
            [LIST_QUERY.priority]: this.filters.priorityId,
            [LIST_QUERY.status]: this.statusQueryValue(),
            [LIST_QUERY.company]: this.filters.companyId,
            [LIST_QUERY.startDate]: this.filters.startDate,
            [LIST_QUERY.endDate]: this.filters.endDate,
            [LIST_QUERY.page]: this.currentPage > 1 ? this.currentPage : null,
            [LIST_QUERY.sort]: this.sortDirection === 'asc' ? 'eski' : null,
        });
    }

    // ── Liste ──
    private buildListRequest(): UserRequestPagedRequest {
        return {
            userId: this.currentUserId,
            companyId: this.authStateService.profile?.companyId ?? '',
            pageNumber: this.currentPage,
            pageSize: this.pageSize,
            searchTerm: this.filters.searchTerm.trim() || undefined,
            applicationId: this.filters.applicationId || undefined,
            applicationAreaId: this.filters.areaId || undefined,
            categoryId: this.filters.categoryId || undefined,
            priorityId: this.filters.priorityId || undefined,
            statusId: this.filters.statusId || undefined,
            filterCompanyId: this.filters.companyId || undefined,
            startDate: this.filters.startDate || undefined,
            endDate: this.filters.endDate || undefined,
            sortBy: 'createdDate',
            sortDescending: this.sortDirection === 'desc',
        };
    }

    // silent: arka planda yenileme (yükleniyor yazısı gösterilmez, hata olursa eldeki liste kalır).
    // Kayıt değiştiği için yapılır; sekme adetleri de yeniden sayılır.
    async loadRequests(silent = false): Promise<void> {
        this.loadStatusCounts(silent);
        const seq = ++this.loadSeq;
        if (!silent) {
            this.loading = true;
            this.loadError = false;
        }
        try {
            const response = await this.requestService.getPaged(this.buildListRequest());
            if (seq !== this.loadSeq) return;

            const paged = response?.data;
            this.requests = paged?.items ?? [];
            this.pruneSelection();
            this.totalCount = paged?.totalCount ?? this.requests.length;
            this.totalPages = Math.max(1, paged?.totalPages ?? Math.ceil(this.totalCount / this.pageSize));

            // Adresteki sayfa artık yoksa ilk sayfa açılır
            if (this.currentPage > this.totalPages) {
                this.currentPage = 1;
                await this.loadRequests();
                return;
            }
            this.buildPagesArray();
            this.writeListQuery();
        } catch {
            if (seq !== this.loadSeq || silent) return;
            this.requests = [];
            this.clearSelection();
            this.loadError = true;
        } finally {
            if (seq === this.loadSeq) this.loading = false;
        }
    }

    // Adetler durum dışındaki süzgeçlere (arama, uygulama, hata alanı, kategori, öncelik, şirket, tarih) bağlıdır: sekme,
    // sayfa ya da sıralama değişince yeniden sayılmaz; yalnız bu süzgeçler değişince ya da force ile (kayıt değişti) sayılır.
    private async loadStatusCounts(force = false): Promise<void> {
        const request: UserRequestPagedRequest = { ...this.buildListRequest(), statusId: undefined };
        const key = JSON.stringify([
            request.searchTerm, request.applicationId, request.applicationAreaId, request.categoryId, request.priorityId,
            request.filterCompanyId, request.startDate, request.endDate,
        ]);
        if (!force && key === this.countsKey) return;
        this.countsKey = key;

        const seq = ++this.countsSeq;
        const counts = await this.requestService.getStatusCounts(request, ['', ...this.statuses.map(status => status.id)]);
        if (seq !== this.countsSeq) return;

        this.statusCounts = counts;
        // Alınamayan adet varsa sonraki yüklemede yeniden denenir
        if (Object.values(counts).some(count => count === null)) this.countsKey = null;
    }

    async onFilterChange(): Promise<void> {
        this.clearTimer('searchTimer');
        this.currentPage = 1;
        await this.loadRequests();
    }

    // Arama yazılırken 400 ms duraksamadan sonra aranır; Enter hemen arar.
    onSearchInput(): void {
        this.clearTimer('searchTimer');
        this.searchTimer = setTimeout(() => {
            this.searchTimer = null;
            this.onFilterChange();
        }, UserRequestsPage.SEARCH_DELAY_MS);
    }

    async setStatusFilter(statusId: string): Promise<void> {
        if (this.filters.statusId === statusId) return;
        this.filters.statusId = statusId;
        this.scrollActiveTabIntoView();
        await this.onFilterChange();
    }

    // Telefonda yana kayan sekme şeridinde seçili sekme ortaya gelir (adresten açılan sekme ekranın dışında kalmasın).
    // Sekme sınıfı bir sonraki çizimde değiştiği için ölçüm o çizimden sonra yapılır.
    private scrollActiveTabIntoView(): void {
        afterNextRender(() => {
            const strip = this.statusTabsRef?.nativeElement;
            const activeTab = strip?.querySelector<HTMLElement>('.sa-tab.active');
            if (strip && activeTab) centerInHorizontalStrip(strip, activeTab);
        }, { injector: this.injector });
    }

    // Uygulama değişince başka uygulamanın hata alanı süzgeçten kalkar
    async onApplicationFilterChange(): Promise<void> {
        if (!isAreaOfApplication(this.areas, this.filters.areaId, this.filters.applicationId)) this.filters.areaId = '';
        await this.onFilterChange();
    }

    // Filtrede seçili uygulamanın hata alanları; eski talepler de arandığı için pasifler de listelenir
    get filterAreas(): RequestApplicationAreaResponse[] {
        return areasForApplication(this.areas, this.filters.applicationId, this.filters.areaId, true);
    }

    // Tarih seçilince aranır; bitiş başlangıçtan önceyse aranmaz, alanın altında neden yazar.
    async onDateChange(): Promise<void> {
        if (this.dateRangeInvalid) return;
        await this.onFilterChange();
    }

    // Şirket filtresi yalnız yöneticide ve şirket listesi alınabildiyse gösterilir
    get showCompanyFilter(): boolean {
        return this.isAdmin && this.companies.length > 0;
    }

    get dateRangeInvalid(): boolean {
        const { startDate, endDate } = this.filters;
        return !!(startDate && endDate && endDate < startDate);
    }

    // Temizle sayfayı açılış hâline döndürür: arama ve filtreler boşalır, "Yeni" sekmesine dönülür.
    async clearFilters(): Promise<void> {
        this.filters = this.emptyFilters(this.defaultStatusId);
        this.scrollActiveTabIntoView();
        await this.onFilterChange();
    }

    // Filtre alanındaki dolu süzgeç sayısı (durum sekmeleri hariç); filtreler kapalıyken düğmede gösterilir
    get activeFilterCount(): number {
        const f = this.filters;
        return [f.searchTerm.trim(), f.applicationId, f.areaId, f.categoryId, f.priorityId, f.companyId, f.startDate, f.endDate]
            .filter(Boolean).length;
    }

    get hasActiveFilters(): boolean {
        const f = this.filters;
        return !!(
            f.searchTerm.trim() || f.applicationId || f.areaId || f.categoryId || f.priorityId || f.companyId ||
            f.startDate || f.endDate || f.statusId !== this.defaultStatusId
        );
    }

    private emptyFilters(statusId: string): ListFilters {
        return {
            searchTerm: '', applicationId: '', areaId: '', categoryId: '', priorityId: '', statusId, companyId: '', startDate: '', endDate: '',
        };
    }

    // Liste "Yeni" sekmesiyle açılır; durum tanımlarında "Yeni" yoksa Tümü ile.
    private get defaultStatusId(): string {
        return findStatusIdByName(this.statuses, REQUEST_LIST_DEFAULT_STATUS_NAME);
    }

    toggleFilters(): void {
        this.showFilters = !this.showFilters;
    }

    async toggleDateSort(): Promise<void> {
        this.sortDirection = this.sortDirection === 'desc' ? 'asc' : 'desc';
        await this.onFilterChange();
    }

    setPage(page: number): void {
        if (page < 1 || page > this.totalPages || page === this.currentPage) return;
        this.currentPage = page;
        this.loadRequests();
    }

    private buildPagesArray(): void {
        const maxVisible = 7;
        if (this.totalPages <= maxVisible) {
            this.totalPagesArray = Array.from({ length: this.totalPages }, (_, i) => i + 1);
            return;
        }

        let start = Math.max(1, this.currentPage - 3);
        let end = Math.min(this.totalPages, this.currentPage + 3);
        if (start === 1) end = Math.min(this.totalPages, maxVisible);
        if (end === this.totalPages) start = Math.max(1, this.totalPages - maxVisible + 1);

        this.totalPagesArray = Array.from({ length: end - start + 1 }, (_, i) => start + i);
    }

    // ── CSV (Excel) ──
    // Süzülmüş listenin tamamı (en çok 5000 talep) indirilir.
    async exportCsv(): Promise<void> {
        if (this.exporting) return;
        this.exporting = true;
        try {
            const { items, totalCount } = await this.requestService.getAllPaged(
                { ...this.buildListRequest(), pageNumber: 1 },
                UserRequestsPage.CSV_MAX_ROWS,
            );
            if (!items.length) {
                this.toast('info', t('Aktarılacak talep yok.'));
                return;
            }

            downloadCsv(
                `${t('talepler')}-${csvDateStamp()}`,
                ['Talep No', 'Konu', 'Uygulama', 'Hata Alanı', 'Kategori', 'Öncelik', 'Durum', 'Talep Sahibi', 'Atanan Kişi', 'Oluşturma', 'Kapanış']
                    .map(header => t(header)),
                items.map(item => [
                    item.requestNo,
                    item.subject,
                    item.applicationName,
                    item.applicationAreaName ?? '',
                    item.categoryName || this.getCategoryName(item.categoryId),
                    item.priorityName || this.getPriorityName(item.priorityId),
                    item.statusName || this.getStatusName(item.statusId),
                    this.getOwnerName(item),
                    item.assignedUserId ? this.getAssignedName(item) : '',
                    formatDateTime(requestOpenedDate(item)),
                    item.closedDate ? formatDateTime(item.closedDate) : '',
                ]),
            );
            if (totalCount > items.length) {
                this.toast('info', t('İlk {count} talep aktarıldı (toplam {total}).', { count: items.length, total: totalCount }));
            }
        } catch {
            this.toast('error', t('Liste indirilemedi.'));
        } finally {
            this.exporting = false;
        }
    }

    // ── Seçim listeleri ──
    private async loadCategories(): Promise<void> {
        try {
            const response = await this.categoryService.getPaged({ companyId: this.companyId, pageNumber: 1, pageSize: 1000 });
            this.categories = response?.data?.items ?? [];
        } catch {
            this.categories = [];
        }
    }

    private async loadPriorities(): Promise<void> {
        try {
            const response = await this.priorityService.getPaged({ companyId: this.companyId, pageNumber: 1, pageSize: 1000 });
            this.priorities = response?.data?.items ?? [];
        } catch {
            this.priorities = [];
        }
    }

    private async loadStatuses(): Promise<void> {
        try {
            const response = await this.statusService.getPaged({ companyId: this.companyId, pageNumber: 1, pageSize: 1000 });
            this.statuses = response?.data?.items ?? [];
        } catch {
            this.statuses = [];
        }
    }

    private async loadApplications(): Promise<void> {
        try {
            const response = await this.requestApplicationsService.getPaged({ companyId: this.companyId, pageNumber: 1, pageSize: 1000 });
            this.applications = response?.data?.items ?? [];
        } catch {
            this.applications = [];
        }
    }

    // Alınamazsa (eski API vb.) seçim sınırlanmaz; şirkete tanımlı olmayan uygulamayı API reddeder
    private async loadAllowedApplications(): Promise<void> {
        try {
            const response = await this.companyRequestSettingsService.getMyApplications();
            this.allowedApplicationIds = new Set((response?.data ?? []).map(application => application.id));
        } catch {
            this.allowedApplicationIds = null;
        }
    }

    // Alınamazsa hata alanı seçimi boş kalır; talep yine açılır
    private async loadAreas(): Promise<void> {
        this.areas = await this.areasService.getAll();
    }

    // Yalnız yönetici: şirket filtresinin seçenekleri. Alınamazsa şirket filtresi gösterilmez, liste yine açılır.
    private async loadCompanies(): Promise<void> {
        try {
            const response = await this.companiesService.getPaged({ companyId: this.companyId, pageNumber: 1, pageSize: 1000, sortBy: 'name' });
            this.companies = PagedResult.from<Company>(response).items.map(company => ({ id: company.id, name: company.name }));
        } catch {
            this.companies = [];
        }
    }

    // Hiçbir tip bir yönteme bağlı değilse ya da hata olursa iletişim alanı gösterilmez; talep yine açılabilir.
    // Yönetici başka şirket seçtiyse o şirketin bilgileri gelir.
    private async loadContactOptions(): Promise<void> {
        const seq = ++this.contactOptionsSeq;
        try {
            const options = await this.requestService.getContactOptions(this.createTargetCompanyId || undefined);
            if (seq !== this.contactOptionsSeq) return;
            this.contactOptions = availableContactMethods(options).length ? options : null;
        } catch {
            if (seq === this.contactOptionsSeq) this.contactOptions = null;
        }
    }

    // Şirket değişince iletişim seçimi o şirketin bilgilerinden yeniden yapılır
    onTargetCompanyChange(): void {
        this.contactChoice = emptyContactChoice();
        this.contactOptions = null;
        void this.loadContactOptions();
    }

    get targetCompanyName(): string {
        return this.companies.find(company => company.id === this.createTargetCompanyId)?.name ?? '';
    }

    private get companyId(): string {
        return this.authStateService.profile?.companyId ?? '';
    }

    // ── Görünüm yardımcıları ──
    getCategoryName(id: string): string {
        return this.categories.find(c => c.id === id)?.name ?? '-';
    }

    getPriorityName(id: string): string {
        return this.priorities.find(p => p.id === id)?.name ?? '-';
    }

    getStatusName(id: string): string {
        return this.statuses.find(s => s.id === id)?.name ?? '-';
    }

    getOwnerName(item: UserRequest): string {
        return fullName(item.userName, item.userLastName) || '-';
    }

    getAssignedName(item: UserRequest): string {
        return fullName(item.assignedUserName, item.assignedUserLastName) || '-';
    }

    isClosed(item: UserRequest): boolean {
        return isRequestClosed(item);
    }

    openedDate(item: UserRequest): string {
        return requestOpenedDate(item);
    }

    // İleri tarihli talebin tarihi henüz gelmedi; geçen süre yerine etiket yazar
    openedLabel(item: UserRequest): string {
        return item.isScheduled ? t('İleri tarihli') : getRelativeTimeLabel(requestOpenedDate(item));
    }

    formatDate(dateStr?: string | null): string {
        return formatDateTime(dateStr);
    }

    // ── Yeni talep formu ──
    private emptyForm(): CreateForm {
        return { applicationId: '', applicationAreaId: '', categoryId: '', subject: '', description: '', pageUrl: '', checklistItems: [] };
    }

    // Taslaktan devam: taslak yalnız sahibine gelir; silinmişse form açılmaz
    private async openDraft(id: string): Promise<void> {
        try {
            const draft = (await this.draftService.getDrafts()).find(item => item.id === id);
            if (draft) this.openCreate(undefined, draft);
            else this.toast('warning', t('Taslak bulunamadı; silinmiş olabilir.'));
        } catch (err) {
            this.toast('error', t('Taslak açılamadı.') + ' ' + this.describeError(err));
        }
    }

    openCreate(prefill?: CreatePrefill, savedDraft?: UserRequestDraftResponse): void {
        this.saveAttempted = false;
        this.clearAttachments();
        this.similarRequests = [];
        this.draftRestoredAt = '';
        this.draftId = '';
        this.formDirty = false;
        this.contactChoice = emptyContactChoice();
        this.newChecklistText = '';

        this.createPriorityId = this.defaultPriorityId;
        // Her yeni talep yöneticinin kendi şirketiyle açılır; önceki seçim başka şirketse seçenekler yeniden alınır
        if (this.createTargetCompanyId) {
            this.createTargetCompanyId = '';
            void this.loadContactOptions();
        }

        if (prefill) {
            this.form = {
                applicationId: prefill.applicationId ?? '',
                applicationAreaId: '',
                categoryId: prefill.applicationId ? (prefill.categoryId ?? '') : '',
                subject: prefill.subject ?? '',
                description: prefill.relatedRequestNo ? `${t('İlgili talep: {no}', { no: prefill.relatedRequestNo })}\n\n` : '',
                pageUrl: '',
                checklistItems: [],
            };
        } else {
            // Seçilen taslak; yoksa taslaklara kaydedilemediği için bu cihazda kalan form
            const unsaved = savedDraft ? null : this.draftService.loadUnsaved(this.currentUserId);
            const draft = savedDraft ?? unsaved;
            this.draftId = draft?.id ?? '';
            this.form = draft
                ? {
                    applicationId: this.applications.find(a => a.id === draft.applicationId)?.id ?? '',
                    applicationAreaId: draft.applicationAreaId ?? '',
                    categoryId: this.categories.find(c => c.id === draft.categoryId)?.id ?? '',
                    subject: draft.subject,
                    description: draft.description,
                    pageUrl: draft.pageUrl ?? '',
                    checklistItems: draft.checklistItems ?? [],
                }
                : this.emptyForm();
            this.draftRestoredAt = savedDraft || unsaved ? formatDateTime(savedDraft?.updatedDate ?? unsaved?.savedAt) : '';
        }

        // Seçili kategori seçili uygulamaya ait değilse (bağı sonradan değişmiş) temizlenir
        if (this.form.categoryId && !this.isCategoryAllowed(this.form.categoryId)) {
            this.form.categoryId = '';
        }
        // Taslaktaki hata alanı silinmiş, pasife alınmış ya da başka uygulamaya aitse temizlenir
        if (!this.createAreas.some(area => area.id === this.form.applicationAreaId && !area.isBlocked)) {
            this.form.applicationAreaId = '';
        }

        this.showModal = true;
        this.findSimilarRequests();
        void this.loadOutsideHoursNotice();
        void this.loadDailyQuota();
    }

    // Hak alınamazsa tarih sorulmaz; sınırı yine API uygular
    private async loadDailyQuota(): Promise<void> {
        this.dailyQuota = null;
        if (this.isAdmin) return;
        const quota = await this.companyRequestSettingsService.getMyDailyQuota().catch(() => null);
        this.schedule = suggestedSchedule(quota);
        this.dailyQuota = quota;
    }

    // Günlük hak dolu: talep ileri bir tarihe girilir
    get needsSchedule(): boolean {
        return !this.isAdmin && isDailyQuotaFull(this.dailyQuota);
    }

    // Not gelmezse gösterilmez; talep açmayı engellemez
    private async loadOutsideHoursNotice(): Promise<void> {
        this.outsideHoursNotice = '';
        try {
            this.outsideHoursNotice = outsideHoursFormNotice(await this.workingHoursService.getStatus());
        } catch {
            this.outsideHoursNotice = '';
        }
    }

    // Talep açıldıktan sonra müşteriye: mesai dışındaysa ilk çalışma saati, şirketin sınırı varsa bugün kalan hakkı.
    // Biri gelmezse o bilgi yazılmaz (talep zaten açılmıştır).
    private async createdNotices(scheduledDate: string | null | undefined): Promise<string> {
        if (this.isAdmin) return '';
        if (scheduledDate) return t('Talebiniz {date} tarihinde destek ekibine iletilecek.', { date: formatDateTime(scheduledDate) });
        const [status, quota] = await Promise.all([
            this.workingHoursService.getStatus().catch(() => null),
            this.companyRequestSettingsService.getMyDailyQuota().catch(() => null),
        ]);
        return [outsideHoursCreatedNotice(status), remainingQuotaNotice(quota)].filter(Boolean).join(' ');
    }

    closeModal(): void {
        if (this.saving) return;
        this.clearTimer('draftTimer');
        this.clearTimer('similarTimer');
        this.leaveForm();
        this.showModal = false;
        this.saveAttempted = false;
        this.dragActive = false;
    }

    // Gönderilmeden çıkılan form taslaklara kaydedilir; dokunulmadıysa kaydedilmez
    private leaveForm(): void {
        if (!this.formDirty && !this.newChecklistText.trim()) return;
        this.saveDraftNow();
        void this.saveFormToDrafts(this.attachmentFiles.length > 0);
    }

    // Kaydedilemezse form bu cihazda kalır, Yeni Talep açılınca geri yüklenir
    private async saveFormToDrafts(hadFiles = false): Promise<void> {
        try {
            if (!(await this.draftService.saveToDrafts(this.currentUserId))) return;
            this.toast('success', t('Talebiniz taslaklara kaydedildi.'), hadFiles ? t('Dosya ekleri taslakta saklanmaz.') : '');
        } catch {
            this.toast('warning', t('Talebiniz taslaklara kaydedilemedi; bu cihazda saklanıyor.'));
        }
    }

    clearDraft(): void {
        this.draftService.clear(this.currentUserId);
        this.formDirty = false;
        this.form = this.emptyForm();
        this.newChecklistText = '';
        this.draftRestoredAt = '';
        this.similarRequests = [];
        this.saveAttempted = false;
    }

    // Formdaki her değişiklikte taslak kısa bir beklemeyle saklanır.
    onFormChange(): void {
        this.formDirty = true;
        this.clearTimer('draftTimer');
        this.draftTimer = setTimeout(() => {
            this.draftTimer = null;
            this.saveDraftNow();
        }, UserRequestsPage.DRAFT_DELAY_MS);
    }

    onApplicationChange(): void {
        if (!this.form.applicationId || !this.isCategoryAllowed(this.form.categoryId)) this.form.categoryId = '';
        if (!isAreaOfApplication(this.areas, this.form.applicationAreaId, this.form.applicationId)) this.form.applicationAreaId = '';
        this.onFormChange();
    }

    // Seçili uygulamanın aktif hata alanları (isteğe bağlı seçim)
    get createAreas(): RequestApplicationAreaResponse[] {
        return areasForApplication(this.areas, this.form.applicationId);
    }

    // Yönetici formda hata alanı ekledi: listelere katılır; uygulama bu arada değişmediyse talepte seçilir
    onAreaCreated(area: RequestApplicationAreaResponse): void {
        this.areas = [...this.areas.filter(item => item.id !== area.id), area];
        if (area.applicationId !== this.form.applicationId) return;
        this.form.applicationAreaId = area.id;
        this.onFormChange();
    }

    get selectedAreaHint(): string {
        return this.areas.find(area => area.id === this.form.applicationAreaId)?.description?.trim() ?? '';
    }

    // Uygulamaya bağlı kategori yalnız o uygulamada, bağı olmayan kategori her uygulamada seçilir
    private isCategoryAllowed(categoryId: string): boolean {
        const category = this.categories.find(c => c.id === categoryId);
        return !!category && (!category.applicationId || category.applicationId === this.form.applicationId);
    }

    onSubjectChange(): void {
        this.onFormChange();
        this.clearTimer('similarTimer');
        this.similarTimer = setTimeout(() => {
            this.similarTimer = null;
            this.findSimilarRequests();
        }, UserRequestsPage.SIMILAR_DELAY_MS);
    }

    // ── Kontrol listesi (yeni talep formu) ──
    get canAddChecklistItem(): boolean {
        return this.form.checklistItems.length < this.maxChecklistItems;
    }

    // Enter form gönderimini değil madde eklemeyi tetikler
    addChecklistItem(event?: Event): void {
        event?.preventDefault();
        const [text] = normalizeChecklistTexts([this.newChecklistText]);
        if (!text || !this.canAddChecklistItem) return;
        this.form.checklistItems = [...this.form.checklistItems, text.slice(0, this.checklistMaxTextLength)];
        this.newChecklistText = '';
        this.onFormChange();
    }

    removeChecklistItem(index: number): void {
        this.form.checklistItems = this.form.checklistItems.filter((_, i) => i !== index);
        this.onFormChange();
    }

    private saveDraftNow(): void {
        if (!this.showModal) return;
        // Yazılıp eklenmemiş madde de taslağa girer
        const checklistItems = normalizeChecklistTexts([...this.form.checklistItems, this.newChecklistText]).slice(0, this.maxChecklistItems);
        this.draftService.save(this.currentUserId, { ...this.form, checklistItems, id: this.draftId });
    }

    // Konu yazılırken aynı konuda açık talep varsa gösterilir (mükerrer talebi azaltmak için).
    private async findSimilarRequests(): Promise<void> {
        const subject = this.form.subject.trim();
        const seq = ++this.similarRequestSeq;
        if (subject.length < 4) {
            this.similarRequests = [];
            return;
        }
        try {
            const response = await this.requestService.getPaged({
                userId: this.currentUserId,
                companyId: this.companyId,
                pageNumber: 1,
                pageSize: 10,
                searchTerm: subject,
            });
            if (seq !== this.similarRequestSeq) return;
            this.similarRequests = (response?.data?.items ?? []).filter(item => !isRequestClosed(item)).slice(0, 3);
        } catch {
            if (seq === this.similarRequestSeq) this.similarRequests = [];
        }
    }

    get selectedCategoryHint(): string {
        return this.categories.find(c => c.id === this.form.categoryId)?.description?.trim() ?? '';
    }

    get activeCategories(): RequestCategoryResponse[] {
        return this.categories.filter(c =>
            (!c.isBlocked || c.id === this.form.categoryId) &&
            (!c.applicationId || c.applicationId === this.form.applicationId));
    }

    // Aciliyet seçimi: aktif öncelikler (önceliklerde hedef süre varsa yanında yazar)
    get activePriorities(): RequestPriorityResponse[] {
        return this.priorities.filter(p => !p.isBlocked || p.id === this.createPriorityId);
    }

    get defaultPriorityId(): string {
        return this.priorities.find(p => p.isDefault && !p.isBlocked)?.id ?? '';
    }

    priorityLabel(priority: RequestPriorityResponse): string {
        const hours = priority.targetHours;
        if (!hours) return priority.name;
        const target = hours % 24 === 0 ? t('{count} gün', { count: hours / 24 }) : t('{count} saat', { count: hours });
        return t('{name} (hedef {target})', { name: priority.name, target });
    }

    // Listede sıradaki yanıtın kimden beklendiği (API son mesaj bilgisini göndermezse boş)
    waitingLabel(item: UserRequest): string {
        if (this.isClosed(item) || typeof item.lastMessageFromManager !== 'boolean') return '';
        if (this.isAdmin) return item.lastMessageFromManager ? '' : t('Yanıt bekliyor');
        return item.lastMessageFromManager ? t('Yanıtınız bekleniyor') : '';
    }

    // Yeni talep formundaki uygulamalar: şirkete tanımlı (Şirket Talep Ayarları) ve aktif olanlar
    get activeApplications(): RequestApplicationResponse[] {
        const allowed = this.allowedApplicationIds;
        return this.applications.filter(a =>
            (!allowed || allowed.has(a.id)) && (!a.isBlocked || a.id === this.form.applicationId));
    }

    // Şirkete hiç uygulama tanımlanmamış: formda uygulama seçilemez, kullanıcıya nedeni yazılır
    get hasNoAllowedApplication(): boolean {
        return !!this.allowedApplicationIds && this.applications.length > 0 && this.activeApplications.length === 0;
    }

    get descriptionLength(): number {
        return this.form.description.trim().length;
    }

    get subjectLength(): number {
        return this.form.subject.trim().length;
    }

    // Konunun hata metni; hata yoksa ''. Bağlantı ve uzunluk uyarısı kaydetmeyi beklemeden, yazarken gösterilir.
    get subjectError(): string {
        if (requestSubjectHasLink(this.form.subject)) {
            return t('Konuya bağlantı (web adresi) yazmayın. Bağlantıyı aşağıdaki "Sorunun Yaşandığı Sayfa" alanına yapıştırın, konuya yalnız sorunu yazın.');
        }
        if (this.subjectLength > REQUEST_SUBJECT_MAX_LENGTH) {
            return t('Konu en çok {count} karakter olabilir; ayrıntıları açıklamaya yazın.', { count: REQUEST_SUBJECT_MAX_LENGTH });
        }
        return this.saveAttempted && !this.subjectLength ? t('Konu zorunludur.') : '';
    }

    canSelectCategory(): boolean {
        return !!this.form.applicationId;
    }

    canEnterSubject(): boolean {
        return this.canSelectCategory() && !!this.form.categoryId;
    }

    canEnterDescription(): boolean {
        return this.canEnterSubject() && !!this.form.subject.trim();
    }

    isCreateFormValid(): boolean {
        return !!(
            this.currentUserId &&
            this.form.applicationId &&
            this.form.categoryId &&
            this.subjectLength &&
            this.subjectLength <= REQUEST_SUBJECT_MAX_LENGTH &&
            !requestSubjectHasLink(this.form.subject) &&
            this.descriptionLength >= UserRequestsPage.MIN_DESCRIPTION_LENGTH &&
            !this.isPageUrlInvalid() &&
            isContactChoiceComplete(this.contactChoice) &&
            !(this.needsSchedule && scheduleError(this.schedule))
        );
    }

    // Sayfa bağlantısı isteğe bağlıdır; yazıldıysa http / https adresi olmalıdır
    isPageUrlInvalid(): boolean {
        return normalizeRequestPageUrl(this.form.pageUrl) === null;
    }

    // Kontrol listesi isteğe bağlıdır, hata gösterilmez
    shouldShowErrorFor(field: Exclude<keyof CreateForm, 'checklistItems'>): boolean {
        if (!this.saveAttempted) return false;
        if (field === 'description') return this.descriptionLength < UserRequestsPage.MIN_DESCRIPTION_LENGTH;
        if (field === 'pageUrl') return this.isPageUrlInvalid();
        return !this.form[field].trim();
    }

    // ── Dosya eki ──
    onAttachmentSelected(event: Event): void {
        const input = event.target as HTMLInputElement;
        this.addAttachments(Array.from(input.files ?? []), 'list');
        input.value = '';
    }

    // Açıklamaya yapıştırılan ekran görüntüsü / dosya açıklamanın üstünde kutucuk olarak gösterilir.
    onPaste(event: ClipboardEvent): void {
        const files = getClipboardFiles(event);
        if (!files.length) return;
        event.preventDefault();
        this.addAttachments(files, 'description');
    }

    onDragOver(event: DragEvent): void {
        if (!isFileDrag(event) || this.saving) return;
        event.preventDefault();
        this.dragActive = true;
    }

    onDragLeave(event: DragEvent): void {
        const container = event.currentTarget as HTMLElement | null;
        if (container && event.relatedTarget instanceof Node && container.contains(event.relatedTarget)) return;
        this.dragActive = false;
    }

    onDrop(event: DragEvent): void {
        if (!isFileDrag(event)) return;
        event.preventDefault();
        this.dragActive = false;
        const files = getDroppedFiles(event);
        if (files.length) this.addAttachments(files, 'list');
    }

    // Eklenen dosyaların hepsi attachmentFiles'tadır ve birlikte gönderilir (sınır da ortaktır); açıklamaya
    // yapıştırılanlar ayrıca descriptionFiles'ta tutulur, açıklamanın üstünde gösterilir, Dosya Ekleri listesinde
    // tekrar görünmez. Geçersiz dosyaların nedenleri, dosyanın eklendiği alanın altında dosya adıyla yazar
    // (bkz. mergeAttachments).
    private addAttachments(files: File[], target: 'description' | 'list'): void {
        const { files: next, errors } = mergeAttachments(this.attachmentFiles, files);
        if (target === 'description') {
            this.descriptionFiles = [...this.descriptionFiles, ...next.slice(this.attachmentFiles.length)];
        }
        this.attachmentFiles = next;
        this.descriptionErrors = target === 'description' ? errors : [];
        this.attachmentErrors = target === 'list' ? errors : [];
    }

    isDescriptionFile(file: File): boolean {
        return this.descriptionFiles.includes(file);
    }

    // ── Yapıştırılan resmin üzerine çizim ──
    get hasAnnotatableDescriptionImage(): boolean {
        return this.descriptionFiles.some(isAnnotatableImage);
    }

    // Daha önce çizilmiş resim çizimsiz hâli ve çizimleriyle açılır; eski çizimler de silinip düzenlenebilir.
    openAnnotator(file: File): void {
        if (this.saving) return;
        const previous = this.annotations.get(file);
        this.annotationError = '';
        this.annotating = { file, source: previous?.source ?? file, shapes: previous?.shapes ?? [] };
    }

    // Çizimli resim ekte (ve açıklamanın üstündeki kutucukta) eski resmin yerine geçer. Dosya kurallara uymazsa
    // (örn. 5 MB'ı geçerse) pencere açık kalır, nedeni pencerede yazar.
    onAnnotationSaved(result: AnnotatedImage): void {
        const current = this.annotating;
        const index = current ? this.attachmentFiles.indexOf(current.file) : -1;
        if (!current || index < 0) {
            this.annotating = null;
            return;
        }

        const { files, error } = replaceAttachment(this.attachmentFiles, index, result.file);
        if (error !== null) {
            this.annotationError = error;
            return;
        }
        const replaced = files[index];
        this.attachmentFiles = files;
        this.descriptionFiles = this.descriptionFiles.map(f => (f === current.file ? replaced : f));
        if (result.shapes.length) this.annotations.set(replaced, { source: current.source, shapes: result.shapes });
        this.annotating = null;
    }

    closeAnnotator(): void {
        this.annotating = null;
    }

    removeAttachment(file: File): void {
        this.attachmentFiles = this.attachmentFiles.filter(f => f !== file);
        this.descriptionFiles = this.descriptionFiles.filter(f => f !== file);
        this.attachmentErrors = [];
        this.descriptionErrors = [];
    }

    clearAttachments(): void {
        this.attachmentFiles = [];
        this.descriptionFiles = [];
        this.attachmentErrors = [];
        this.descriptionErrors = [];
    }

    formatFileSize(bytes: number): string {
        if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
        return `${(bytes / (1024 * 1024)).toLocaleString(appLocale(), { minimumFractionDigits: 1, maximumFractionDigits: 1 })} MB`;
    }

    async save(): Promise<void> {
        if (this.saving) return;
        this.saveAttempted = true;
        if (!this.isCreateFormValid()) return;

        const req: CreateUserRequestRequest = {
            priorityId: this.createPriorityId || null,
            userId: this.currentUserId,
            applicationId: this.form.applicationId,
            applicationAreaId: this.form.applicationAreaId || null,
            categoryId: this.form.categoryId,
            subject: this.form.subject.trim(),
            description: this.form.description.trim(),
            pageUrl: normalizeRequestPageUrl(this.form.pageUrl) || null,
            contact: toContactChoiceRequest(this.contactChoice),
            targetCompanyId: this.isAdmin && this.createTargetCompanyId ? this.createTargetCompanyId : null,
            // Yazılıp eklenmemiş madde de kaybolmasın diye listeye katılır
            checklistItems: normalizeChecklistTexts([...this.form.checklistItems, this.newChecklistText])
                .slice(0, this.maxChecklistItems)
                .map(text => text.slice(0, this.checklistMaxTextLength)),
            requestDate: this.needsSchedule ? toScheduleDate(this.schedule)?.toISOString() ?? null : null,
        };

        this.saving = true;
        try {
            const { id, failedFiles } = await this.requestService.createWithAttachments(req, this.attachmentFiles);
            // Yeni bilgi şirkete eklendiyse sonraki talepte listede görünsün
            if (req.contact?.saveToCompany) this.loadContactOptions();
            this.clearTimer('draftTimer');
            this.draftService.clear(this.currentUserId);
            // Talep açıldı; taslağı kalırsa Taslaklar'dan silinebilir
            if (this.draftId) this.draftService.deleteDraft(this.draftId).catch(() => undefined);
            this.showModal = false;
            this.saveAttempted = false;
            this.newChecklistText = '';
            this.clearAttachments();

            const notices = await this.createdNotices(req.requestDate);
            if (failedFiles.length) {
                this.toast('warning', t('Talep açıldı ama şu dosyalar kaydedilemedi: {files}. Detay sayfasından tekrar ekleyebilirsiniz.', { files: failedFiles.join(', ') }), notices);
            } else {
                this.toast('success', t('Talebiniz oluşturuldu.'), notices);
            }

            if (id) {
                await this.router.navigate(['/admin/user-requests', id]);
            } else {
                await this.loadRequests(true);
            }
        } catch (err) {
            // Hak form açıkken doldu (ya da seçilen günün hakkı doldu): tarih alanı yeni öneriyle gelir
            if (isQuotaError(err)) await this.loadDailyQuota();
            this.toast('error', t('Talep oluşturulamadı.') + ' ' + this.describeError(err));
        } finally {
            this.saving = false;
        }
    }

    private clearTimer(name: 'searchTimer' | 'draftTimer' | 'similarTimer'): void {
        const timer = this[name];
        if (timer) clearTimeout(timer);
        this[name] = null;
    }

    // Ek metin (mesai dışı / kalan hak) varsa okunabilsin diye toast daha uzun kalır
    private toast(icon: 'success' | 'error' | 'info' | 'warning', title: string, text = ''): void {
        const timer = text ? 8000 : icon === 'error' || icon === 'warning' ? 4500 : 2500;
        Swal.fire({ toast: true, position: 'top-end', icon, title, text: text || undefined, showConfirmButton: false, timer });
    }

    private describeError(err: unknown): string {
        const httpError = err as { status?: number; error?: { message?: string; title?: string } } | null;
        if (httpError?.status === 0) return t('Sunucuya bağlanılamadı.');
        return httpError?.error?.message || httpError?.error?.title || '';
    }
}
