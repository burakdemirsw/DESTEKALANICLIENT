import { Component, OnInit, OnDestroy, AfterViewChecked, ViewChild, ElementRef, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Params, Router, RouterModule } from '@angular/router';
import { Subscription } from 'rxjs';
import Swal from 'sweetalert2';
import { UserRequestsService } from '@/app/core/services/user-requests.service';
import { RequestCategoriesService } from '@/app/core/services/request-categories.service';
import { RequestPrioritiesService } from '@/app/core/services/request-priorities.service';
import { RequestStatusesService } from '@/app/core/services/request-statuses.service';
import { UsersService } from '@/app/core/services/users.service';
import { UserMenuService } from '@/app/core/services/user-menu.service';
import { SupportRoleService } from '@/app/core/services/support-role.service';
import { CannedRepliesService, CannedReply } from '@/app/core/services/canned-replies.service';
import { ClipboardService } from '@/app/core/services/clipboard.service';
import { UserRequestSignalRService } from '@/app/core/services/user-request-signalr.service';
import { UserRequestNotificationsService } from '@/app/core/services/user-request-notifications.service';
import { AuthStateService } from '@core/services/auth-state.service';
import {
    UserRequest,
    UserRequestMessageResponse,
    CreateUserRequestMessageRequest,
    UpdateUserRequestRequest,
} from '@/app/core/models/user-request/user-request.models';
import { UserRequestActivityEvent, UserRequestHistoryResponse } from '@/app/core/models/user-request/user-request-activity.models';
import { UserRequestMentionCandidate } from '@/app/core/models/user-request/user-request-mention.models';
import { RequestCategoryResponse } from '@/app/core/models/request-category/request-category.models';
import { RequestApplicationAreaResponse } from '@/app/core/models/request-application-area/request-application-area.models';
import { RequestApplicationAreasService } from '@/app/core/services/request-application-areas.service';
import { RequestApplicationResponse } from '@/app/core/models/request-application/request-application.models';
import { RequestApplicationsService } from '@/app/core/services/request-applications.service';
import { areasForApplication } from '@/app/utils/request-application-area';
import { RequestPriorityResponse } from '@/app/core/models/request-priority/request-priority.models';
import { RequestStatusResponse } from '@/app/core/models/request-status/request-status.models';
import { User } from '@/app/core/models/user/user.models';
import { ConfirmModal } from '@app/components/confirm-modal';
import { CompanyContactsPanel } from '@app/components/company-contacts-panel/company-contacts-panel';
import { RequestRemindersPanel } from '@app/components/request-reminders-panel/request-reminders-panel';
import { RequestRemindSupport } from '@app/components/request-remind-support/request-remind-support';
import { RequestChecklistPanel } from '@app/components/request-checklist-panel/request-checklist-panel';
import { MentionSuggestions } from '@app/components/mention-suggestions/mention-suggestions';
import { LinkedText } from '@app/components/linked-text/linked-text';
import { ImageLightbox, LightboxImage } from '@app/components/image-lightbox/image-lightbox';
import { AttachmentTiles } from '@app/components/attachment-tiles/attachment-tiles';
import { ImageAnnotator } from '@app/components/image-annotator/image-annotator';
import { ClaudeSendModal } from '@app/components/claude-send-modal/claude-send-modal';
import { ClaudeSessionResponse } from '@core/models/claude-session/claude-session.models';
import { ClaudeSessionsService } from '@core/services/claude-sessions.service';
import { composeClaudeRequestText } from '@/app/utils/claude-session';
import { AnnotatedImage, AnnotationShape, isAnnotatableImage } from '@/app/utils/image-annotation';
import { sanitizeAttachmentFileName } from '@/app/utils/file-security';
import {
    ATTACHMENT_ACCEPT,
    ATTACHMENT_RULES_TEXT,
    describeAttachmentDownloadError,
    getClipboardFiles,
    getDroppedFiles,
    isFileDrag,
    MAX_REQUEST_ATTACHMENTS,
    mergeAttachments,
    replaceAttachment,
    saveAttachmentBlob,
} from '@/app/utils/request-attachment';
import { formatDateTime, fullName, getRelativeTimeLabel, isRequestClosed, toTime } from '@/app/utils/support-request.utils';
import { getRequestActivityText, getRequestActivityTitle } from '@/app/utils/request-activity.utils';
import { showNotificationToast } from '@/app/utils/notification-toast';
import { requestPageUrlHref } from '@/app/utils/request-page-url';
import { isMessageTooSoonError, MessageCooldown } from '@/app/utils/request-message-cooldown';
import { contactLink, findContactMethod, RequestContactMethodInfo } from '@/app/utils/request-contact-method';
import { filterMentionCandidates, findMentionQuery, insertMention } from '@/app/utils/request-mention.utils';
import { TypingEmitter, TypingIndicator } from '@/app/utils/request-typing';
import { outsideHoursDetailNotice } from '@/app/utils/working-hours';
import { RequestShareModal } from '@app/components/request-share-modal/request-share-modal';
import { requestShareUrl } from '@/app/utils/request-short-link';
import { WorkingHoursService } from '@core/services/working-hours.service';
import { t } from '@core/i18n/translate';
import { TranslatePipe } from '@core/i18n/translate.pipe';

// Mesaj ve iç not "ReceiveRequestMessage" ile ayrıca gelir; anlık olaylardan bunlar dışındakiler (durum değişikliği,
// güncelleme, kapatma, yeniden açma, çözüm onayı) talep detayında ayrıca işlenir.
const MESSAGE_ACTIVITY_TYPES = new Set(['message', 'note']);

// Sağ panelden doğrudan değiştirilen alanlar (yalnız yönetici); adları toast'ta çevrilir
type QuickField = 'applicationId' | 'applicationAreaId' | 'categoryId' | 'statusId' | 'priorityId' | 'assignedUserId';

const QUICK_FIELD_LABELS: Record<QuickField, string> = {
    applicationId: 'Uygulama',
    applicationAreaId: 'Hata alanı',
    categoryId: 'Kategori',
    statusId: 'Durum',
    priorityId: 'Öncelik',
    assignedUserId: 'Atanan kişi',
};

// Sağ paneldeki seçim listesinin öğesi
interface QuickOption {
    id: string;
    name: string;
}

// Hazır yanıta bağlı durum: yanıt gönderilince talebin çekilmesi sorulan durum
interface CannedStatusTarget {
    id: string;
    name: string;
    notifyRequester: boolean;
}

// Yanıt akışındaki kayıt: mesaj ya da değişiklik geçmişi satırı (tarihe göre birlikte sıralanır)
type ThreadItem =
    | { kind: 'message'; key: string; date: number; message: UserRequestMessageResponse }
    | { kind: 'history'; key: string; date: number; entry: UserRequestHistoryResponse };

const MAX_RATING_COMMENT_LENGTH = 1000;

@Component({
    selector: 'app-user-request-detail-page',
    imports: [
        CommonModule, FormsModule, RouterModule, ConfirmModal, CompanyContactsPanel, RequestRemindersPanel, RequestRemindSupport, RequestChecklistPanel,
        MentionSuggestions, LinkedText, ImageLightbox, AttachmentTiles, ImageAnnotator, ClaudeSendModal, RequestShareModal, TranslatePipe,
    ],
    templateUrl: './user-request-detail.html',
    styleUrl: './user-request-detail.scss',
})
export class UserRequestDetailPage implements OnInit, AfterViewChecked, OnDestroy {
    private static readonly MIN_REPLY_MESSAGE_LENGTH = 10;
    private static readonly PAGE_URL_LABEL_MAX = 60;
    private incomingMessageSound = new Audio('assets/sounds/incoming-message-sound.mp3');

    @ViewChild('chatBody') private chatBodyRef?: ElementRef<HTMLDivElement>;
    @ViewChild('messageFileInput') private messageFileInputRef?: ElementRef<HTMLInputElement>;
    @ViewChild('replyTextarea') private replyTextareaRef?: ElementRef<HTMLTextAreaElement>;
    private shouldScrollToBottom = false;
    // Kullanıcı akışta yukarı kaymadıkça akış en altta tutulur: sonradan gelen geçmiş kaydı ya da resim son mesajı aşağı itmez.
    private stickToBottom = true;
    private signalRSubscription: Subscription | null = null;
    private activitySubscription: Subscription | null = null;
    private resyncSubscription: Subscription | null = null;
    private messageUpdatedSubscription: Subscription | null = null;
    private messagesReadSubscription: Subscription | null = null;
    private typingSubscription: Subscription | null = null;
    private realtimeRefreshInProgress = false;
    private pendingRealtimeRefresh = false;

    readonly attachmentAccept = ATTACHMENT_ACCEPT;
    readonly attachmentRulesText = ATTACHMENT_RULES_TEXT;
    readonly maxAttachments = MAX_REQUEST_ATTACHMENTS;

    requestId = '';
    currentUserId = '';
    request: UserRequest | null = null;
    messages: UserRequestMessageResponse[] = [];
    history: UserRequestHistoryResponse[] = [];
    threadItems: ThreadItem[] = [];
    categories: RequestCategoryResponse[] = [];
    // Uygulamalar ve hata alanları: yalnız yöneticide yüklenir (sağ panel, Düzenle penceresi)
    applications: RequestApplicationResponse[] = [];
    areas: RequestApplicationAreaResponse[] = [];
    priorities: RequestPriorityResponse[] = [];
    statuses: RequestStatusResponse[] = [];
    users: User[] = [];
    assigneeOptions: User[] = [];
    // Destek personeli (firma yöneticisi ya da temsilci): yanıtlama, düzenleme, iç not, hazır yanıt
    hasAdminRole = false;
    // Firma yöneticisi: Claude'a Gönder (Claude Oturumları temsilciye açık değil); yetkiyi API verir
    hasFirmAdminRole = false;

    // Claude'a Gönder (yalnız firma yöneticisi): talebin metniyle Claude oturumu açılır, sohbet Claude Oturumları'ndadır
    showClaudeModal = false;
    // Talebin şirketi ve uygulaması Claude'a bağlıysa inceleneceği proje; boşsa düğme görünmez
    claudeProjectKey: string | null = null;
    // Talep Claude'a gönderildiyse oturumu: talep bir kez gönderilir, düğme "Gönderildi, Sohbete Git" olur
    claudeSessionId: string | null = null;
    claudeTitle = '';
    claudeText = '';
    isCustomerRole = false;
    // Rol okunmadan role göre değişen paneller (İletişim Bilgileri) çizilmez; yönetici bir an müşteri görünümünü görmez
    rolesLoaded = false;
    loading = false;
    messagesLoading = false;
    messagesLoaded = false;

    // Yanıt kutusu
    newMessage = '';
    attachmentFiles: File[] = [];
    attachmentErrors: string[] = [];
    replyAttempted = false;
    sending = false;
    dragActive = false;
    // Eklenen resmin üzerine gönderilmeden çizim (yeni talep formundaki gibi). annotations: çizimli dosya → çizimsiz
    // hâli ve çizimler; resim yeniden açılınca eski çizimler de düzenlenebilsin diye tutulur.
    annotating: { file: File; source: File; shapes: AnnotationShape[] } | null = null;
    annotationError = '';
    readonly annotations = new WeakMap<File, { source: File; shapes: AnnotationShape[] }>();
    // İç not: yalnız destek yöneticileri görür (her gönderimden sonra kapanır, yanlışlıkla iç not kalmasın)
    composeInternal = false;
    // Şirket kullanıcısı mesajdan sonra yenisini kısa bir süre gönderemez (sınırı API uygular; burada geri sayım)
    readonly messageCooldown = new MessageCooldown();

    // "Yazıyor" bilgisi: talebi o an açık tutan diğer kişilere gider, kayda geçmez. İç not yazılırken gönderilmez
    // (şirket kullanıcısı iç notu görmez, yazıldığını da görmemeli).
    readonly typingIndicator = new TypingIndicator();
    private readonly typingEmitter = new TypingEmitter(isTyping =>
        this.userRequestSignalRService.sendTyping(this.requestId, isTyping));

    // Mesaj düzenleme (yalnız yönetici): mesaja "düzenlendi" bilgisi ve zamanı yazılır
    editingMessage: UserRequestMessageResponse | null = null;
    messageEditText = '';
    messageEditSaving = false;

    // @anma: talebi görebilen kişiler. Kimin anıldığını sunucu mesaj metninden bulur ve o kişiye e-posta + zil gönderir;
    // burada yalnız öneri listesi ve mesajdaki vurgu var. Eski API'de uç yoksa liste boş kalır.
    mentionCandidates: UserRequestMentionCandidate[] = [];
    mentionSuggestions: UserRequestMentionCandidate[] = [];
    mentionActiveIndex = 0;
    // Mesajda vurgulanacak anma adları (app-linked-text); aday listesi gelince yeni küme atanır
    mentionHandles: ReadonlySet<string> = new Set<string>();

    // Hazır yanıtlar (yönetici)
    cannedReplies: CannedReply[] = [];
    showCannedReplies = false;
    // Süreli önizleme bağlantısı penceresi (destek personeli)
    showShareModal = false;
    cannedReplyToDelete: CannedReply | null = null;
    cannedSaving = false;
    // Yanıt kutusuna eklenen son durum bağlı hazır yanıtın durumu: yanıt gönderilince talebin bu duruma çekilmesi sorulur
    private pendingCannedStatus: CannedStatusTarget | null = null;
    cannedStatusPrompt: CannedStatusTarget | null = null;

    // Çözüm onayı ve puan (talep sahibi tarafı)
    showRatingModal = false;
    ratingValue = 0;
    ratingComment = '';
    ratingSaving = false;
    readonly ratingOptions = [1, 2, 3, 4, 5];
    readonly maxRatingCommentLength = MAX_RATING_COMMENT_LENGTH;

    // Yeniden açma
    showReopenModal = false;
    reopenMessage = '';
    reopening = false;

    // Sağ panelden hızlı değişiklik (yönetici)
    quickForm: Record<QuickField, string> = {
        applicationId: '',
        applicationAreaId: '',
        categoryId: '',
        statusId: '',
        priorityId: '',
        assignedUserId: '',
    };
    quickSaving: QuickField | null = null;
    // Seçilen uygulamada talebin kategorisi yok: uygulama, yeni kategori seçilince birlikte kaydedilir
    awaitingCategory = false;

    // "Benzer yeni talep aç" bağlantısının adres parametreleri
    similarRequestQuery: Params = {};

    // Resim önizlemesi: akıştaki yüklenmiş resimler mesaj sırasıyla galeride gezilir (açık olanın mesaj id'si)
    previewImageId: string | null = null;
    galleryImages: LightboxImage[] = [];

    // Ekler herkese açık adreste durmaz; yetkili uçtan Blob olarak indirilir. Resimler blob: adresiyle gösterilir
    // (mesaj id → adres), sayfadan çıkılınca adresler bırakılır.
    attachmentImageUrls: Record<string, string> = {};
    // Video / ses ekleri büyük olabildiği için sayfa açılınca indirilmez; "Oynat"a basılınca indirilir (mesaj id → adres).
    attachmentMediaUrls: Record<string, string> = {};
    loadingMediaIds = new Set<string>();
    failedAttachmentIds = new Set<string>();
    // Açılamayan profil fotoğrafı adresleri: avatar yeniden denenmeden baş harfe döner
    private failedAvatarUrls = new Set<string>();
    downloadingAttachmentId: string | null = null;
    private loadingAttachmentIds = new Set<string>();
    private destroyed = false;
    showEditModal = false;
    editSaving = false;
    editAttempted = false;
    editForm = {
        categoryId: '',
        applicationAreaId: '',
        subject: '',
        description: '',
        isBlocked: false,
    };
    showCloseConfirm = false;
    closing = false;

    // Mesai dışındaysa açık talepte talep sahibine gösterilir (Mesai Saatleri)
    outsideHoursNotice = '';

    constructor(
        private route: ActivatedRoute,
        private router: Router,
        private requestService: UserRequestsService,
        private categoryService: RequestCategoriesService,
        private priorityService: RequestPrioritiesService,
        private statusService: RequestStatusesService,
        private usersService: UsersService,
        private userMenuService: UserMenuService,
        private supportRoleService: SupportRoleService,
        private cannedRepliesService: CannedRepliesService,
        private clipboardService: ClipboardService,
        private authStateService: AuthStateService,
        private userRequestSignalRService: UserRequestSignalRService,
        private claudeSessionsService: ClaudeSessionsService,
        private requestNotificationsService: UserRequestNotificationsService,
        private areasService: RequestApplicationAreasService,
        private applicationsService: RequestApplicationsService,
        private workingHoursService: WorkingHoursService,
    ) {}

    ngOnInit(): void {
        this.requestId = this.route.snapshot.paramMap.get('id') ?? '';
        this.currentUserId = this.userMenuService.getUserIdFromToken() ?? '';
        if (this.requestId) {
            this.loadCurrentUserRoles();
            this.loadRequest();
            this.loadMessages();
            this.loadHistory();
            this.loadCategories();
            this.loadPriorities();
            this.loadStatuses();
            this.loadMentionCandidates();
            this.loadOutsideHoursNotice();
            this.initializeSignalR();
        }
    }

    // Mesai dışındaysa talep sahibine gösterilir; gelmezse gösterilmez
    private async loadOutsideHoursNotice(): Promise<void> {
        try {
            this.outsideHoursNotice = outsideHoursDetailNotice(await this.workingHoursService.getStatus());
        } catch {
            this.outsideHoursNotice = '';
        }
    }

    // Mesajlar talepten önce gelirse akış henüz ekranda değildir; kaydırma akış görünene kadar bekler.
    ngAfterViewChecked(): void {
        if (this.shouldScrollToBottom && this.chatBodyRef) {
            this.scrollToBottom();
            this.shouldScrollToBottom = false;
        }
    }

    ngOnDestroy(): void {
        this.destroyed = true;
        this.cleanupSignalR();
        this.messageCooldown.stop();
        Object.values(this.attachmentImageUrls).forEach(url => URL.revokeObjectURL(url));
        this.attachmentImageUrls = {};
        Object.values(this.attachmentMediaUrls).forEach(url => URL.revokeObjectURL(url));
        this.attachmentMediaUrls = {};
    }

    // Sekmeye dönülünce, bu arada gelen mesajlar okundu yapılır
    @HostListener('document:visibilitychange')
    onVisibilityChange(): void {
        if (!document.hidden && this.messagesLoaded) this.markMessagesRead();
    }

    @HostListener('document:keydown.escape')
    onEscape(): void {
        // Çizim penceresi Esc'i kendisi karşılar (kapanır); arkadaki pencereler açık kalır.
        // Önizleme bağlantısı penceresi de kendi Esc'ini dinler.
        if (this.annotating || this.showShareModal) return;
        if (this.previewImageId) {
            this.closeImagePreview();
        } else if (this.editingMessage) {
            this.closeMessageEdit();
        } else if (this.showRatingModal && !this.ratingSaving) {
            this.showRatingModal = false;
        } else if (this.showReopenModal && !this.reopening) {
            this.showReopenModal = false;
        } else if (this.showEditModal && !this.editSaving) {
            this.closeEditModal();
        } else if (this.showCannedReplies) {
            this.showCannedReplies = false;
        }
    }

    private scrollToBottom(): void {
        const el = this.chatBodyRef?.nativeElement;
        if (el) el.scrollTop = el.scrollHeight;
    }

    // Alta 40px'ten yakınken akış en altta tutulur; kullanıcı yukarı kaydırınca bırakılır.
    onThreadScroll(): void {
        const el = this.chatBodyRef?.nativeElement;
        if (el) this.stickToBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 40;
    }

    // Resim yüklenince akış uzar; kullanıcı alttaysa son mesaj yeniden gösterilir.
    onThreadImageLoad(): void {
        if (this.stickToBottom) this.scrollToBottom();
    }

    // ── Anlık mesaj ve talep değişiklikleri (SignalR) ──
    // Abonelikler bağlantı beklenmeden açılır: sayfa bağlantı kurulurken kapatılırsa ngOnDestroy onları da kapatır.
    private async initializeSignalR(): Promise<void> {
        const currentRequestId = this.normalizeRequestId(this.requestId);
        if (!currentRequestId) return;

        this.signalRSubscription = this.userRequestSignalRService.newMessage$.subscribe(message => {
            const incomingRequestId = this.normalizeRequestId(message?.requestId || '');
            if (!incomingRequestId || incomingRequestId !== currentRequestId) return;

            // Mesajı gelen kişi artık yazmıyordur
            this.typingIndicator.clear(message.senderUserId);
            this.notifyIncomingMessage(message);
            this.triggerRealtimeMessagesRefresh();
        });

        // Yönetici bir mesajı düzenledi: mesaj yerinde güncellenir (yeniden yükleme yok, akış kaymaz)
        this.messageUpdatedSubscription = this.userRequestSignalRService.messageUpdated$.subscribe(message => {
            if (this.normalizeRequestId(message.requestId) !== currentRequestId) return;
            this.replaceMessage(message);
        });

        // Karşı taraf mesajları gördü: bu tarafın gönderdiği mesajlar "görüldü" olur
        this.messagesReadSubscription = this.userRequestSignalRService.messagesRead$.subscribe(event => {
            if (event.requestId !== currentRequestId || !this.rolesLoaded || event.readByManager === this.hasAdminRole) return;
            this.markOwnSideMessagesSeen(event.readDate);
        });

        this.typingSubscription = this.userRequestSignalRService.typing$.subscribe(event => {
            if (event.requestId !== currentRequestId || this.isCurrentUser(event.userId)) return;
            this.typingIndicator.update(event.userId, event.userName, event.isTyping);
            // Gösterge akışın altında açılır; kullanıcı alttaysa görünür kalsın
            if (event.isTyping && this.stickToBottom) this.shouldScrollToBottom = true;
        });

        // Karşı tarafın yaptığı durum / öncelik / atama değişikliği, kapatma, yeniden açma ve çözüm onayı mesaj gibi
        // anında gelir; talep bilgileri ve akış yenilenir.
        this.activitySubscription = this.userRequestSignalRService.activity$.subscribe(activity => {
            if (activity.requestId !== currentRequestId || MESSAGE_ACTIVITY_TYPES.has(activity.type)) return;
            if (this.isOwnActivity(activity)) return;

            this.notifyRequestChange(activity);
            this.triggerRealtimeMessagesRefresh();
        });

        // Bağlantı koptuktan sonra yeniden kurulunca aradaki mesaj / değişiklikler için sayfa yenilenir
        this.resyncSubscription = this.userRequestSignalRService.resync$.subscribe(() => this.triggerRealtimeMessagesRefresh());

        await this.userRequestSignalRService.start();
        if (this.destroyed) return;
        await this.userRequestSignalRService.joinRequestRoom(currentRequestId);
    }

    // Kendi yaptığı değişikliği kişi zaten kaydedince görür; ikinci kez bildirilmez.
    private isOwnActivity(activity: UserRequestActivityEvent): boolean {
        return this.isCurrentUser(activity.actorUserId);
    }

    private isCurrentUser(userId: string): boolean {
        return !!this.currentUserId && (userId || '').toLowerCase() === this.currentUserId.toLowerCase();
    }

    // ── Görüldü bilgisi ──
    // Mesaj giriş yapanın tarafından mı gönderildi (yönetici için destek ekibinin, şirket kullanıcısı için şirket
    // tarafının mesajları). Görüldü işareti yalnız bu mesajlarda gösterilir; iç notta gösterilmez.
    isOwnSideMessage(message: UserRequestMessageResponse): boolean {
        return this.rolesLoaded && !message.isInternal && this.isStaffMessage(message) === this.hasAdminRole;
    }

    seenTitle(message: UserRequestMessageResponse): string {
        if (!message.isRead) return t('Henüz görülmedi');
        return message.readDate ? t('Görüldü: {date}', { date: this.formatDate(message.readDate) }) : t('Görüldü');
    }

    private markOwnSideMessagesSeen(readDate: string): void {
        let changed = false;
        this.messages = this.messages.map(message => {
            if (message.isRead || !this.isOwnSideMessage(message)) return message;
            changed = true;
            return { ...message, isRead: true, readDate };
        });
        if (changed) this.buildThread();
    }

    // Düzenlenen mesajı listede yerinde değiştirir (tarih ve sıra aynı kalır)
    private replaceMessage(updated: UserRequestMessageResponse): void {
        const index = this.messages.findIndex(message => message.id === updated.id);
        if (index < 0) return;
        this.messages = this.messages.map((message, i) => (i === index ? { ...message, ...updated } : message));
        this.buildThread();
        if (this.editingMessage?.id === updated.id && !this.messageEditSaving) this.editingMessage = this.messages[index];
    }

    // ── Mesaj düzenleme (yalnız yönetici, yalnız tamamlanmamış talepte; yetkiyi API verir) ──
    canEditMessages(): boolean {
        return this.hasAdminRole && !!this.request && !this.isRequestCompleted();
    }

    openMessageEdit(message: UserRequestMessageResponse): void {
        if (!this.canEditMessages()) return;
        this.editingMessage = message;
        this.messageEditText = message.message ?? '';
    }

    closeMessageEdit(): void {
        if (!this.messageEditSaving) this.editingMessage = null;
    }

    get messageEditError(): string {
        if (!this.messageEditText.trim()) return t('Mesaj metni boş olamaz.');
        return '';
    }

    get messageEditUnchanged(): boolean {
        return this.messageEditText.trim() === (this.editingMessage?.message ?? '').trim();
    }

    async saveMessageEdit(): Promise<void> {
        const message = this.editingMessage;
        if (!message || this.messageEditSaving || this.messageEditError || this.messageEditUnchanged) return;
        // Pencere açıkken talep tamamlandıysa (başka biri kapattı) düzenleme yapılmaz
        if (!this.canEditMessages()) {
            this.editingMessage = null;
            this.toast('warning', t('Talep tamamlandığı için mesaj düzenlenemez.'));
            return;
        }

        this.messageEditSaving = true;
        try {
            const response = await this.requestService.updateMessage(message.id, { message: this.messageEditText.trim() });
            if (response?.data) this.replaceMessage(response.data);
            this.editingMessage = null;
            // Talebin açıklaması ilk mesajla aynıysa sunucu onu da günceller
            await this.loadRequest();
            this.toast('success', t('Mesaj düzenlendi.'));
        } catch (err) {
            this.toast('error', t('Mesaj düzenlenemedi.') + ' ' + this.describeError(err));
        } finally {
            this.messageEditSaving = false;
        }
    }

    // ── Yazıyor bilgisi ──
    onComposerInput(): void {
        this.updateMentionSuggestions();
        if (this.composeInternal) {
            this.typingEmitter.stop();
            return;
        }
        this.typingEmitter.onInput(!!this.newMessage.trim());
    }

    stopTyping(): void {
        this.typingEmitter.stop();
    }

    private notifyRequestChange(activity: UserRequestActivityEvent): void {
        this.incomingMessageSound.currentTime = 0;
        this.incomingMessageSound.play().catch(() => {});

        showNotificationToast({
            type: activity.type,
            title: getRequestActivityTitle(activity),
            text: getRequestActivityText(activity, 90),
            timer: 3500,
        });
    }

    private notifyIncomingMessage(message: UserRequestMessageResponse): void {
        if (this.currentUserId && message.senderUserId === this.currentUserId) return;

        this.incomingMessageSound.currentTime = 0;
        this.incomingMessageSound.play().catch(() => {});

        const sender = message.senderUserName?.trim() || t('Yeni mesaj');
        const preview = message.message?.trim() || t('Mesaj içeriği yok');
        showNotificationToast({
            type: message.isInternal ? 'note' : 'message',
            title: sender,
            text: preview.length > 90 ? `${preview.slice(0, 90)}…` : preview,
            timer: 2800,
        });
    }

    private async triggerRealtimeMessagesRefresh(): Promise<void> {
        if (this.realtimeRefreshInProgress) {
            this.pendingRealtimeRefresh = true;
            return;
        }

        this.realtimeRefreshInProgress = true;
        try {
            // Gelen mesaj durumu / atamayı değiştirmiş olabilir
            await Promise.all([this.loadMessages(), this.loadRequest(), this.loadHistory()]);
        } finally {
            this.realtimeRefreshInProgress = false;
            if (this.pendingRealtimeRefresh) {
                this.pendingRealtimeRefresh = false;
                await this.triggerRealtimeMessagesRefresh();
            }
        }
    }

    private cleanupSignalR(): void {
        this.signalRSubscription?.unsubscribe();
        this.signalRSubscription = null;
        this.activitySubscription?.unsubscribe();
        this.activitySubscription = null;
        this.resyncSubscription?.unsubscribe();
        this.resyncSubscription = null;
        this.messageUpdatedSubscription?.unsubscribe();
        this.messageUpdatedSubscription = null;
        this.messagesReadSubscription?.unsubscribe();
        this.messagesReadSubscription = null;
        this.typingSubscription?.unsubscribe();
        this.typingSubscription = null;
        // Odadan çıkmadan önce "yazmıyor" gönderilir; zamanlayıcılar kapatılır
        this.typingEmitter.stop();
        this.typingIndicator.reset();

        const currentRequestId = this.normalizeRequestId(this.requestId);
        if (currentRequestId) {
            this.userRequestSignalRService.leaveRequestRoom(currentRequestId);
        }
        this.userRequestSignalRService.stop();
    }

    private normalizeRequestId(requestId: string): string {
        return (requestId || '').trim().toLowerCase();
    }

    // ── Veri yükleme ──
    async loadRequest(): Promise<void> {
        this.loading = !this.request;
        try {
            const response = await this.requestService.getById(this.requestId);
            this.request = response?.data ?? null;
            this.loadClaudeAvailability();
            this.syncQuickForm();
            this.similarRequestQuery = this.buildSimilarRequestQuery();
        } catch {
            // İlk yüklemede hata olursa "Talep bulunamadı" görünür; yenilemede eldeki bilgi korunur.
        } finally {
            this.loading = false;
        }
    }

    // Mesajlar eskiden yeniye sıralanır, sayfa en yeni mesaja (en alta) kayar. Yenilemede liste yerinde kalır,
    // yükleniyor yazısı yalnız ilk yüklemede gösterilir.
    async loadMessages(): Promise<void> {
        this.messagesLoading = true;
        try {
            const response = await this.requestService.getMessages(this.requestId);
            this.messages = this.extractArray<UserRequestMessageResponse>(response?.data)
                .sort((left, right) => toTime(left.createdDate) - toTime(right.createdDate));
            this.messagesLoaded = true;
            this.buildThread();
            this.loadImageAttachments();
            this.refreshGalleryImages();
            this.shouldScrollToBottom = true;
            if (!document.hidden) this.markMessagesRead();
        } catch {
            if (!this.messagesLoaded) this.toast('error', t('Mesajlar yüklenemedi.'));
        } finally {
            this.messagesLoading = false;
        }
    }

    // Değişiklik geçmişi (durum, öncelik, atama...) akışta mesajlarla birlikte gösterilir. Eski API'de uç yoksa boş kalır.
    async loadHistory(): Promise<void> {
        try {
            const response = await this.requestService.getHistory(this.requestId);
            this.history = this.extractArray<UserRequestHistoryResponse>(response?.data);
        } catch {
            this.history = [];
        }
        this.buildThread();
        if (this.stickToBottom) this.shouldScrollToBottom = true;
    }

    private buildThread(): void {
        const items: ThreadItem[] = [
            ...this.messages.map(message => ({ kind: 'message' as const, key: `m-${message.id}`, date: toTime(message.createdDate), message })),
            ...this.history.map(entry => ({ kind: 'history' as const, key: `h-${entry.id}`, date: toTime(entry.createdDate), entry })),
        ];
        this.threadItems = items.sort((left, right) => left.date - right.date);
    }

    private async loadMentionCandidates(): Promise<void> {
        try {
            const response = await this.requestService.getMentionCandidates(this.requestId);
            this.mentionCandidates = this.extractArray<UserRequestMentionCandidate>(response?.data);
        } catch {
            this.mentionCandidates = [];
        }
        this.mentionHandles = new Set(this.mentionCandidates.map(candidate => candidate.handle));
    }

    // Karşı taraftan gelen okunmamış mesajlar ve bu talebin zil bildirimleri okundu yapılır (hata kullanıcıya
    // gösterilmez; zil sayacı sunucudan gelen "NotificationsChanged" ile yenilenir)
    private markMessagesRead(): void {
        this.requestService.markMessagesRead(this.requestId)
            .then(() => {
                if (this.request) this.request = { ...this.request, unreadCount: 0 };
            })
            .catch(() => {});
        this.requestNotificationsService.markRequestAsRead(this.requestId).catch(() => {});
    }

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

    private async loadCurrentUserRoles(): Promise<void> {
        const roles = await this.supportRoleService.getCurrentRoles();
        this.hasAdminRole = roles.isAdmin;
        this.hasFirmAdminRole = roles.isFirmAdmin;
        this.isCustomerRole = roles.isCustomer;
        this.rolesLoaded = true;

        // Kullanıcı listesi yalnız yöneticinin atama seçimi için gerekir; talep açan kullanıcıya yüklenmez.
        if (this.hasAdminRole) {
            await Promise.all([this.loadCannedReplies(), this.loadAssignees(), this.loadApplications(), this.loadAreas()]);
            // Roller talepten sonra yüklendiyse "Claude'a Gönder" şimdi belirlenir
            this.loadClaudeAvailability();
        }
    }

    // Alınamazsa sağ panelde yalnız talebin uygulaması listelenir
    private async loadApplications(): Promise<void> {
        try {
            const response = await this.applicationsService.getPaged({ companyId: this.companyId, pageNumber: 1, pageSize: 1000 });
            this.applications = response?.data?.items ?? [];
        } catch {
            this.applications = [];
        }
    }

    // Alınamazsa Düzenle penceresinde hata alanı seçimi gösterilmez; talepteki alan korunur
    private async loadAreas(): Promise<void> {
        this.areas = await this.areasService.getAll();
    }

    private async loadCannedReplies(): Promise<void> {
        try {
            this.cannedReplies = await this.cannedRepliesService.getAll();
        } catch {
            this.cannedReplies = [];
        }
    }

    // Atanan kişi seçiminde yalnız destek personeli (yönetici, temsilci) listelenir; okunamazsa tüm kullanıcılar.
    private async loadAssignees(): Promise<void> {
        try {
            const [usersResponse, adminIds] = await Promise.all([
                this.usersService.getAll(),
                this.supportRoleService.getAdminUserIds(),
            ]);
            this.users = this.extractArray<User>(usersResponse?.data);
            const adminIdSet = new Set(adminIds);
            this.assigneeOptions = adminIdSet.size
                ? this.users.filter(user => adminIdSet.has(user.id))
                : [...this.users];
            this.assigneeOptions.sort((left, right) => this.userLabel(left).localeCompare(this.userLabel(right), 'tr'));
        } catch {
            this.users = [];
            this.assigneeOptions = [];
        }
    }

    private get companyId(): string {
        return this.authStateService.profile?.companyId ?? '';
    }

    private extractArray<T>(response: unknown): T[] {
        if (Array.isArray(response)) return response as T[];
        const wrapped = response as { $values?: T[]; items?: T[]; data?: T[] | T; result?: T[] | T } | null;
        if (wrapped?.$values) return wrapped.$values;
        if (wrapped?.items) return wrapped.items;
        if (wrapped?.data) return Array.isArray(wrapped.data) ? wrapped.data : [wrapped.data];
        if (wrapped?.result) return Array.isArray(wrapped.result) ? wrapped.result : [wrapped.result];
        return [];
    }

    // ── Görünüm yardımcıları ──
    getCategoryName(id?: string | null): string {
        if (!id) return '-';
        return this.categories.find(c => c.id === id)?.name ?? '-';
    }

    getPriorityName(id?: string | null): string {
        if (!id) return '-';
        return this.priorities.find(p => p.id === id)?.name ?? '-';
    }

    getStatusName(id?: string | null): string {
        if (!id) return '-';
        return this.statuses.find(s => s.id === id)?.name ?? '-';
    }

    userLabel(user: User): string {
        return fullName(user.name, user.lastName) || user.email || '-';
    }

    getUserFullName(id?: string | null): string {
        if (!id) return '-';
        const user = this.users.find(u => u.id === id);
        return user ? this.userLabel(user) : '-';
    }

    get ownerName(): string {
        if (!this.request) return '-';
        return fullName(this.request.userName, this.request.userLastName) || this.getUserFullName(this.request.userId);
    }

    // Talep açanın verdiği, sorunun yaşandığı sayfa: yalnız http / https adresi bağlantı olur
    get pageUrlHref(): string | null {
        return requestPageUrlHref(this.request?.pageUrl);
    }

    // Bağlantı metni: şema atılır, uzun adres kısaltılır (tam adres title'da)
    get pageUrlLabel(): string {
        const label = (this.pageUrlHref ?? '').replace(/^https?:\/\//i, '');
        return label.length > UserRequestDetailPage.PAGE_URL_LABEL_MAX ? `${label.slice(0, UserRequestDetailPage.PAGE_URL_LABEL_MAX - 1)}…` : label;
    }

    // Talep açanın istediği iletişim yöntemi ("Telefon ile" vb.); belirtilmediyse satır gösterilmez
    get contactMethodInfo(): RequestContactMethodInfo | undefined {
        return findContactMethod(this.request?.contactMethod);
    }

    // Telefonda bilgi arama bağlantısı olur (tel:); uzaktan bağlantı bilgisi düz metindir
    get contactHref(): string {
        return contactLink(this.request?.contactMethod, this.request?.contactValue);
    }

    get assignedName(): string {
        if (!this.request?.assignedUserId) return t('Atanmadı');
        return fullName(this.request.assignedUserName, this.request.assignedUserLastName)
            || this.getUserFullName(this.request.assignedUserId);
    }

    // Pasif durum / öncelik seçimde gösterilmez; talebin mevcut değeri pasif olsa da listede kalır.
    get statusOptions(): RequestStatusResponse[] {
        return this.statuses.filter(status => !status.isBlocked || status.id === this.request?.statusId);
    }

    get priorityOptions(): RequestPriorityResponse[] {
        return this.priorities.filter(priority => !priority.isBlocked || priority.id === this.request?.priorityId);
    }

    get applicationOptions(): QuickOption[] {
        const options = this.applications
            .filter(application => !application.isBlocked || application.id === this.request?.applicationId)
            .map(application => ({ id: application.id, name: application.applicationName ?? '' }));
        return this.withCurrentOption(options, this.request?.applicationId, this.request?.applicationName);
    }

    // Sağ panelde seçili uygulamanın hata alanları
    get areaOptions(): QuickOption[] {
        const applicationId = this.quickForm.applicationId;
        const options = areasForApplication(this.areas, applicationId, this.request?.applicationAreaId);
        return applicationId === (this.request?.applicationId ?? '')
            ? this.withCurrentOption(options, this.request?.applicationAreaId, this.request?.applicationAreaName)
            : options;
    }

    // Uygulamaya bağlı kategori yalnız o uygulamada, bağı olmayan kategori her uygulamada seçilir
    get categoryOptions(): QuickOption[] {
        const options = this.categories
            .filter(category => !category.isBlocked && this.isCategoryAllowed(category, this.quickForm.applicationId))
            .map(category => ({ id: category.id, name: category.name ?? '' }));
        return this.awaitingCategory
            ? options
            : this.withCurrentOption(options, this.request?.categoryId, this.request?.categoryName || this.getCategoryName(this.request?.categoryId));
    }

    private isCategoryAllowed(category: RequestCategoryResponse, applicationId: string): boolean {
        return !category.applicationId || category.applicationId === applicationId;
    }

    // Talepteki değer listede yoksa (pasif, silinmiş, liste alınamadı) seçim boş görünmesin diye başa eklenir
    private withCurrentOption(options: QuickOption[], id?: string | null, name?: string | null): QuickOption[] {
        return !id || options.some(option => option.id === id) ? options : [{ id, name: name || '-' }, ...options];
    }

    get isAssignedToMe(): boolean {
        return !!this.currentUserId && this.request?.assignedUserId === this.currentUserId;
    }

    // Talebe atanmış kişi yönetici listesinde yoksa (rolü değişmiş vb.) seçimde yine görünsün
    get isAssigneeMissingFromOptions(): boolean {
        const assignedUserId = this.request?.assignedUserId;
        return !!assignedUserId && !this.assigneeOptions.some(user => user.id === assignedUserId);
    }

    get closeConfirmMessage(): string {
        const name = this.request?.subject || this.request?.requestNo || t('Talep');
        return t('"{name}" talebi kapatılacak. Kapanan talebe yanıt yazılamaz.', { name });
    }

    // Mesaj destek yöneticisinden mi; eski API isFromManager göndermezse eski "from" alanına bakılır
    isStaffMessage(message: UserRequestMessageResponse): boolean {
        if (typeof message.isFromManager === 'boolean') return message.isFromManager;
        return (message.from || '').toLowerCase() === 'admin';
    }

    // Açıklama sunucuda talebin ilk mesajı olarak da kaydedilir; o durumda ayrı kart gösterilmez (iki kez görünmesin)
    get showDescriptionCard(): boolean {
        const description = this.request?.description?.trim();
        if (!description || !this.messagesLoaded) return false;
        return !this.messages.some(message => message.message?.trim() === description);
    }

    // Geçmiş satırının metni: "durumu 'Cevaplandı' olarak değiştirdi"
    describeHistory(entry: UserRequestHistoryResponse): string {
        const value = entry.newValue?.trim();
        switch (entry.fieldName) {
            case 'Status':
                return t('durumu "{value}" olarak değiştirdi', { value: value || '-' });
            case 'Priority':
                return t('önceliği "{value}" olarak değiştirdi', { value: value || '-' });
            case 'Category':
                return t('kategoriyi "{value}" olarak değiştirdi', { value: value || '-' });
            case 'Application':
                return value ? t('uygulamayı "{value}" olarak değiştirdi', { value }) : t('uygulamayı kaldırdı');
            case 'AssignedUser':
                if (!value) return t('atamayı kaldırdı');
                return value === entry.userName?.trim() ? t('talebi üstlendi') : t('talebi {name} kişisine atadı', { name: value });
            case 'Closed':
                return t('talebi kapattı');
            case 'Reopened':
                return t('talebi yeniden açtı');
            case 'Rated':
                return t('çözümü onayladı ve {value} puan verdi', { value: value || '' });
            // Sistemin yaptıkları (yanıt hatırlatması; newValue: hatırlatmada yazılan tamamlanma tarihi)
            case 'ReminderSent':
                return value
                    ? t('yanıt hatırlatması gönderdi (yanıt gelmezse {date} tarihinde otomatik tamamlanacak)', { date: value })
                    : t('yanıt hatırlatması gönderdi');
            case 'AutoClosed':
                return t('yanıt gelmediği için talebi otomatik tamamladı');
            case 'StatusInfoSent':
                return t('talep sahibine bilgilendirme e-postası gönderdi');
            case 'CustomerReminderSent':
                return t('talebi destek ekibine hatırlattı');
            default:
                return t('{field} alanını değiştirdi', { field: entry.fieldName });
        }
    }

    // Hatırlatmalar paneli bunu izler: durum ya da son güncelleme (yeni yanıt) değişince planı yeniden okur
    get remindersRefreshKey(): string {
        return `${this.request?.statusId ?? ''}|${this.request?.updatedDate ?? ''}|${this.history.length}`;
    }

    isRequestOwnerMessage(message: UserRequestMessageResponse): boolean {
        if (!this.request?.userId || !message?.senderUserId) return false;
        return this.request.userId === message.senderUserId;
    }

    getMessageSenderLabel(message: UserRequestMessageResponse): string {
        return message.senderUserName?.trim() || this.getUserFullName(message.senderUserId) || t('Kullanıcı');
    }

    getInitial(name: string): string {
        return (name || '?').trim().charAt(0).toLocaleUpperCase('tr-TR') || '?';
    }

    // Avatarda gösterilecek profil fotoğrafı; yoksa ya da açılamadıysa boş döner (baş harf gösterilir)
    avatarUrl(url?: string | null): string | null {
        const value = url?.trim();
        return value && !this.failedAvatarUrls.has(value) ? value : null;
    }

    onAvatarError(url: string): void {
        this.failedAvatarUrls.add(url);
    }

    // Sıradaki yanıtın kimden beklendiği; kapalı talepte gösterilmez.
    get waitingLabel(): string {
        if (!this.request || !this.messagesLoaded || this.isRequestCompleted()) return '';
        const supportRepliedLast = this.supportRepliedLast;
        if (this.hasAdminRole) {
            return supportRepliedLast ? t('Müşterinin yanıtı bekleniyor') : t('Yanıtınız bekleniyor');
        }
        return supportRepliedLast ? t('Yanıtınız bekleniyor') : t('Destek ekibinin yanıtı bekleniyor');
    }

    // Son (iç not olmayan) mesaj destek yöneticisinden mi
    get supportRepliedLast(): boolean {
        const lastMessage = [...this.messages].reverse().find(message => !message.isInternal);
        return !!lastMessage && this.isStaffMessage(lastMessage);
    }

    // Talep sahibi tarafı (yönetici değil): çözüm onayı, puan ve yeniden açma bu tarafa gösterilir
    get isRequesterSide(): boolean {
        return this.isCustomerRole && !this.hasAdminRole;
    }

    // Yönetici yanıtladıysa talep sahibine "Sorununuz çözüldü mü?" sorulur
    get canConfirmResolution(): boolean {
        return this.isRequesterSide && !!this.request && !this.isRequestCompleted() && this.messagesLoaded && this.supportRepliedLast;
    }

    // Kapanmış ama puanlanmamış talepte değerlendirme istenir
    get canRateClosedRequest(): boolean {
        return this.isRequesterSide && !!this.request && this.isRequestCompleted() && !this.request.satisfactionRating;
    }

    get canReopenRequest(): boolean {
        return !!this.request && this.isRequestCompleted() && (this.hasAdminRole || this.isCustomerRole);
    }

    get targetLabel(): string {
        const hours = this.request?.priorityTargetHours;
        if (!hours) return '';
        return hours % 24 === 0 ? t('{count} gün', { count: hours / 24 }) : t('{count} saat', { count: hours });
    }

    isRequestCompleted(): boolean {
        if (!this.request) return false;
        return isRequestClosed(this.request, this.request.statusName || this.getStatusName(this.request.statusId));
    }

    canEditRequest(): boolean {
        return this.hasAdminRole;
    }

    canCloseRequest(): boolean {
        return this.hasAdminRole && !!this.request && !this.request.isBlocked && !this.isRequestCompleted();
    }

    canComposeMessage(): boolean {
        return !this.isRequestCompleted() && (this.hasAdminRole || this.isCustomerRole);
    }

    // Kontrol listesine madde: yönetici her zaman, talep sahibi tarafı yalnız açık talepte (API de aynı kuralı uygular)
    get canAddChecklistItem(): boolean {
        return this.hasAdminRole || (this.isCustomerRole && !this.isRequestCompleted());
    }

    formatDate(dateStr?: string | null): string {
        return formatDateTime(dateStr);
    }

    getRelativeTimeLabel(dateStr?: string | null): string {
        return getRelativeTimeLabel(dateStr);
    }

    // ── Kopyalama ──
    async copyRequestNo(): Promise<void> {
        if (!this.request?.requestNo) return;
        await this.copy(this.request.requestNo, t('Talep numarası kopyalandı.'));
    }

    async copyContactValue(): Promise<void> {
        if (!this.request?.contactValue) return;
        await this.copy(this.request.contactValue, t('{name} kopyalandı.', { name: this.request.contactTypeName || t('İletişim bilgisi') }));
    }

    // Kısaltılmış bağlantı metni değil, adresin tamamı kopyalanır
    async copyPageUrl(): Promise<void> {
        const url = this.pageUrlHref;
        if (!url) return;
        await this.copy(url, t('Sayfa adresi kopyalandı.'));
    }

    // Eşleştirme ya da oturum okunamazsa düğme gizli kalır (talep sayfası etkilenmez)
    private async loadClaudeAvailability(): Promise<void> {
        this.claudeProjectKey = null;
        this.claudeSessionId = null;
        const requestId = this.request?.id;
        if (!requestId || !this.hasFirmAdminRole) return;
        try {
            const [availability, sessions] = await Promise.all([
                this.claudeSessionsService.getAvailability(requestId),
                this.claudeSessionsService.getSessions(requestId),
            ]);
            if (this.request?.id !== requestId) return;
            // Liste yeniden eskiye gelir: en son kullanılan oturum
            this.claudeSessionId = Array.isArray(sessions.data) ? sessions.data[0]?.id ?? null : null;
            this.claudeProjectKey = availability.data?.enabled ? availability.data.projectKey ?? null : null;
        } catch {
            this.claudeProjectKey = null;
            this.claudeSessionId = null;
        }
    }

    openClaudeModal(): void {
        if (!this.request || !this.claudeProjectKey) return;
        this.claudeTitle = `${this.request.requestNo} - ${this.request.subject}`.slice(0, 150);
        this.claudeText = composeClaudeRequestText(this.request, this.messages);
        this.showClaudeModal = true;
    }

    onClaudeSessionCreated(session: ClaudeSessionResponse): void {
        this.showClaudeModal = false;
        this.claudeSessionId = session.id;
        this.router.navigate(['/admin/claude-sessions', session.id]);
    }

    // Kısa bağlantı (/t/{kod}); talebin kodu yoksa detayın adresi
    async copyRequestLink(): Promise<void> {
        const url = requestShareUrl(window.location.origin, this.requestId, this.request?.shortCode);
        await this.copy(url, t('Talep bağlantısı kopyalandı.'));
    }

    private async copy(value: string, successText: string): Promise<void> {
        try {
            await this.clipboardService.copyText(value);
            this.toast('success', successText);
        } catch {
            this.toast('error', t('Kopyalanamadı.'));
        }
    }

    // Kapalı talepte "Benzer yeni talep aç": yeni talep formu bu talebin uygulaması, kategorisi ve konusuyla açılır
    // (parametre adları Talepler sayfasındaki NEW_REQUEST_QUERY ile aynıdır).
    private buildSimilarRequestQuery(): Params {
        if (!this.request) return {};
        const query: Params = { yeni: 1 };
        if (this.request.applicationId) query['yeniUygulama'] = this.request.applicationId;
        if (this.request.categoryId) query['yeniKategori'] = this.request.categoryId;
        if (this.request.subject) query['yeniKonu'] = this.request.subject;
        if (this.request.requestNo) query['ilgili'] = this.request.requestNo;
        return query;
    }

    // ── Yanıt kutusu ──
    focusComposer(): void {
        const textarea = this.replyTextareaRef?.nativeElement;
        if (!textarea) return;
        textarea.scrollIntoView({ behavior: 'smooth', block: 'center' });
        textarea.focus({ preventScroll: true });
    }

    getReplyMessageLength(): number {
        return this.newMessage.trim().length;
    }

    hasMinReplyMessageLength(): boolean {
        return this.getReplyMessageLength() >= UserRequestDetailPage.MIN_REPLY_MESSAGE_LENGTH;
    }

    shouldShowReplyLengthWarning(): boolean {
        return this.replyAttempted && !this.hasMinReplyMessageLength();
    }

    onMessageKeydown(event: KeyboardEvent): void {
        if (this.mentionSuggestions.length && this.handleMentionKey(event)) return;
        if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) {
            event.preventDefault();
            this.sendMessage();
        }
    }

    // ── @anma önerileri ──
    // İç notta yalnız destek ekibi önerilir (şirket kullanıcısı iç notu göremez, sunucu da yalnız yöneticiyi bildirir).
    private get mentionOptions(): UserRequestMentionCandidate[] {
        const me = this.currentUserId.toLowerCase();
        return this.mentionCandidates.filter(candidate =>
            candidate.userId.toLowerCase() !== me && (!this.composeInternal || candidate.isManager));
    }

    // Yazı alanına yazıldıkça / imleç yer değiştirdikçe imlecin solundaki "@yazı"ya göre öneriler açılır
    updateMentionSuggestions(): void {
        const textarea = this.replyTextareaRef?.nativeElement;
        const query = textarea && textarea.selectionStart === textarea.selectionEnd
            ? findMentionQuery(textarea.value, textarea.selectionStart)
            : null;
        this.mentionSuggestions = query && this.mentionCandidates.length ? filterMentionCandidates(this.mentionOptions, query.query) : [];
        this.mentionActiveIndex = 0;
    }

    closeMentionSuggestions(): void {
        this.mentionSuggestions = [];
        this.mentionActiveIndex = 0;
    }

    // Seçilen kişi yazılan "@yazı"nın yerine "@anmaadi " olarak eklenir
    pickMention(candidate: UserRequestMentionCandidate | undefined): void {
        const textarea = this.replyTextareaRef?.nativeElement;
        const query = textarea ? findMentionQuery(textarea.value, textarea.selectionStart) : null;
        this.closeMentionSuggestions();
        if (!candidate || !textarea || !query) return;

        const result = insertMention(textarea.value, query, candidate.handle);
        this.newMessage = result.text;
        textarea.value = result.text;
        textarea.focus();
        textarea.setSelectionRange(result.caret, result.caret);
    }

    // Öneriler açıkken: ok tuşları kişi seçer, Enter / Tab seçileni ekler, Esc listeyi kapatır (sayfadaki Esc'e geçmez)
    private handleMentionKey(event: KeyboardEvent): boolean {
        if (event.isComposing) return false;
        const count = this.mentionSuggestions.length;
        switch (event.key) {
            case 'ArrowDown':
                this.mentionActiveIndex = (this.mentionActiveIndex + 1) % count;
                break;
            case 'ArrowUp':
                this.mentionActiveIndex = (this.mentionActiveIndex - 1 + count) % count;
                break;
            case 'Enter':
            case 'Tab':
                if (event.shiftKey) return false;
                this.pickMention(this.mentionSuggestions[this.mentionActiveIndex]);
                break;
            case 'Escape':
                this.closeMentionSuggestions();
                event.stopPropagation();
                break;
            default:
                return false;
        }
        event.preventDefault();
        return true;
    }

    onAttachmentSelected(event: Event): void {
        const input = event.target as HTMLInputElement;
        this.addAttachments(Array.from(input.files ?? []));
        input.value = '';
    }

    // Ctrl+V ile ekran görüntüsü yapıştırma; panoda dosya yoksa metin normal yapıştırılır.
    onPaste(event: ClipboardEvent): void {
        const files = getClipboardFiles(event);
        if (!files.length) return;
        event.preventDefault();
        this.addAttachments(files);
    }

    onDragOver(event: DragEvent): void {
        if (!isFileDrag(event) || this.sending) return;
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
        if (files.length) this.addAttachments(files);
    }

    // Geçersiz dosyaların nedenleri yanıt kutusunun altında dosya adıyla yazar (bkz. mergeAttachments).
    private addAttachments(files: File[]): void {
        const { files: next, errors } = mergeAttachments(this.attachmentFiles, files);
        this.attachmentFiles = next;
        this.attachmentErrors = errors;
    }

    removeAttachment(file: File): void {
        this.attachmentFiles = this.attachmentFiles.filter(f => f !== file);
        this.attachmentErrors = [];
    }

    // ── Eklenen resmin üzerine çizim ──
    get hasAnnotatableAttachment(): boolean {
        return this.attachmentFiles.some(isAnnotatableImage);
    }

    // Daha önce çizilmiş resim çizimsiz hâli ve çizimleriyle açılır; eski çizimler de silinip düzenlenebilir.
    openAnnotator(file: File): void {
        if (this.sending) return;
        const previous = this.annotations.get(file);
        this.annotationError = '';
        this.annotating = { file, source: previous?.source ?? file, shapes: previous?.shapes ?? [] };
    }

    // Çizimli resim ekte eski resmin yerine geçer. Dosya kurallara uymazsa (örn. 5 MB'ı geçerse) pencere açık kalır,
    // nedeni pencerede yazar. Pencere açıkken resim ekten çıktıysa (yanıt gönderildi vb.) kayıt yok sayılır.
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
        this.attachmentFiles = files;
        if (result.shapes.length) this.annotations.set(files[index], { source: current.source, shapes: result.shapes });
        this.annotating = null;
    }

    closeAnnotator(): void {
        this.annotating = null;
    }

    clearAttachments(): void {
        this.attachmentFiles = [];
        this.attachmentErrors = [];
        if (this.messageFileInputRef?.nativeElement) {
            this.messageFileInputRef.nativeElement.value = '';
        }
    }

    async sendMessage(): Promise<void> {
        if (this.sending || this.messageCooldown.active || !this.canComposeMessage()) return;
        this.replyAttempted = true;
        if (!this.hasMinReplyMessageLength()) return;

        if (!this.currentUserId) {
            this.toast('error', t('Kullanıcı bilgisi alınamadı. Lütfen tekrar giriş yapın.'));
            return;
        }

        const isInternal = this.hasAdminRole && this.composeInternal;
        // İç notta durum sorulmaz: hazır yanıt müşteriye gitmedi
        const cannedStatus = isInternal ? null : this.pendingCannedStatus;
        this.typingEmitter.stop();
        this.sending = true;
        try {
            if (this.attachmentFiles.length) {
                await this.requestService.createMessageWithFile({
                    requestId: this.requestId,
                    senderUserId: this.currentUserId,
                    message: this.newMessage.trim(),
                    files: this.attachmentFiles,
                    isInternal,
                });
            } else {
                const req: CreateUserRequestMessageRequest = {
                    requestId: this.requestId,
                    senderUserId: this.currentUserId,
                    message: this.newMessage.trim(),
                    isInternal,
                };
                await this.requestService.createMessage(req);
            }

            this.newMessage = '';
            this.pendingCannedStatus = null;
            this.clearAttachments();
            this.replyAttempted = false;
            this.showCannedReplies = false;
            this.composeInternal = false;
            if (!this.hasAdminRole) this.messageCooldown.start();
            await Promise.all([this.loadRequest(), this.loadMessages(), this.loadHistory()]);
            this.askCannedStatusChange(cannedStatus);
        } catch (err) {
            // Süre dolmadan gönderildi (ör. başka sekmeden yazılmış): yazılan metin kalır, geri sayım başlar
            if (isMessageTooSoonError(err)) {
                this.messageCooldown.start();
            } else {
                this.toast('error', t('Mesaj gönderilemedi.') + ' ' + this.describeError(err));
            }
        } finally {
            this.sending = false;
        }
    }

    // ── Hazır yanıtlar ──
    // Her açılışta liste yenilenir: Hazır Yanıtlar sayfasında (başka sekmede) yapılan değişiklik buraya yansır
    toggleCannedReplies(): void {
        this.showCannedReplies = !this.showCannedReplies;
        if (this.showCannedReplies) this.loadCannedReplies();
    }

    // Durum bağlı yanıt eklenince durum hatırlanır; birden çok eklenirse son eklenenin durumu sorulur
    insertCannedReply(reply: CannedReply): void {
        const current = this.newMessage.trimEnd();
        this.newMessage = current ? `${current}\n\n${reply.text}` : reply.text;
        if (reply.requestStatusId) {
            const status = this.statuses.find(s => s.id === reply.requestStatusId);
            this.pendingCannedStatus = {
                id: reply.requestStatusId,
                name: status?.name ?? reply.requestStatusName ?? '',
                notifyRequester: !!status?.notifyRequester,
            };
        }
        this.showCannedReplies = false;
        setTimeout(() => this.replyTextareaRef?.nativeElement.focus());
    }

    // Yanıt kutusu boşaltılınca eklenen hazır yanıtın durum sorusu da düşer
    onNewMessageChange(value: string): void {
        if (!value.trim()) this.pendingCannedStatus = null;
    }

    // Talep zaten o durumdaysa, durum silinmiş ya da pasif yapılmışsa sorulmaz.
    // Durum listesi alınamadıysa hazır yanıttaki adla sorulur; yetkiyi ve durumu API denetler.
    private askCannedStatusChange(target: CannedStatusTarget | null): void {
        if (!target || !this.request || this.request.statusId === target.id) return;
        const status = this.statuses.find(s => s.id === target.id);
        if (this.statuses.length && (!status || status.isBlocked)) return;
        this.cannedStatusPrompt = status
            ? { id: status.id, name: status.name, notifyRequester: !!status.notifyRequester }
            : target;
    }

    get cannedStatusMessage(): string {
        const prompt = this.cannedStatusPrompt;
        if (!prompt) return '';
        const question = prompt.name
            ? t('Talep "{status}" durumuna çekilecektir. Onaylıyor musunuz?', { status: prompt.name })
            : t('Talep hazır yanıta bağlı durumuna çekilecektir. Onaylıyor musunuz?');
        return prompt.notifyRequester ? `${question} ${t('Talep sahibine durum e-postası gider.')}` : question;
    }

    // Hata olursa saveQuickField bildirir; pencere iki durumda da kapanır (durum sağ panelden de değiştirilebilir)
    async confirmCannedStatusChange(): Promise<void> {
        const prompt = this.cannedStatusPrompt;
        if (!prompt || this.quickSaving) return;
        await this.saveQuickField('statusId', prompt.id);
        this.cannedStatusPrompt = null;
    }

    // Yazılan metni ekibin ortak hazır yanıtlarına ekler
    async saveCannedReply(): Promise<void> {
        if (!this.newMessage.trim() || this.cannedSaving) return;
        this.cannedSaving = true;
        try {
            this.cannedReplies = await this.cannedRepliesService.add(this.newMessage);
            this.toast('success', t('Hazır yanıt kaydedildi.'));
        } catch (err) {
            this.toast('error', t('Hazır yanıt kaydedilemedi.') + ' ' + this.describeError(err));
        } finally {
            this.cannedSaving = false;
        }
    }

    // Hazır yanıtlar ekipte ortaktır; silme onay ister
    removeCannedReply(reply: CannedReply): void {
        this.cannedReplyToDelete = reply;
    }

    async confirmRemoveCannedReply(): Promise<void> {
        const reply = this.cannedReplyToDelete;
        if (!reply || this.cannedSaving) return;
        this.cannedSaving = true;
        try {
            this.cannedReplies = await this.cannedRepliesService.remove(reply.id);
            this.cannedReplyToDelete = null;
            this.toast('success', t('Hazır yanıt silindi.'));
        } catch (err) {
            this.toast('error', t('Hazır yanıt silinemedi.') + ' ' + this.describeError(err));
        } finally {
            this.cannedSaving = false;
        }
    }

    get cannedDeleteMessage(): string {
        return t('"{title}" hazır yanıtı ekipteki herkes için silinecek.', { title: this.cannedReplyToDelete?.title ?? '' });
    }

    // ── Çözüm onayı ve puan ──
    openRatingModal(): void {
        this.ratingValue = 0;
        this.ratingComment = '';
        this.showRatingModal = true;
    }

    closeRatingModal(): void {
        if (!this.ratingSaving) this.showRatingModal = false;
    }

    async submitRating(): Promise<void> {
        if (!this.request || this.ratingSaving || this.ratingValue < 1) return;
        this.ratingSaving = true;
        try {
            await this.requestService.confirmResolution(this.requestId, {
                rating: this.ratingValue,
                comment: this.ratingComment.trim().slice(0, MAX_RATING_COMMENT_LENGTH) || null,
            });
            this.showRatingModal = false;
            await Promise.all([this.loadRequest(), this.loadHistory()]);
            this.toast('success', t('Değerlendirmeniz için teşekkürler.'));
        } catch (err) {
            this.toast('error', t('Değerlendirme gönderilemedi.') + ' ' + this.describeError(err));
        } finally {
            this.ratingSaving = false;
        }
    }

    // ── Yeniden açma ──
    openReopenModal(): void {
        this.reopenMessage = '';
        this.showReopenModal = true;
    }

    closeReopenModal(): void {
        if (!this.reopening) this.showReopenModal = false;
    }

    async submitReopen(): Promise<void> {
        if (!this.request || this.reopening) return;
        this.reopening = true;
        try {
            await this.requestService.reopen(this.requestId, { message: this.reopenMessage.trim() || null });
            this.showReopenModal = false;
            await Promise.all([this.loadRequest(), this.loadMessages(), this.loadHistory()]);
            this.toast('success', t('Talep yeniden açıldı.'));
        } catch (err) {
            this.toast('error', t('Talep yeniden açılamadı.') + ' ' + this.describeError(err));
        } finally {
            this.reopening = false;
        }
    }

    // ── Sağ panelden hızlı değişiklik (uygulama / hata alanı / kategori / durum / öncelik / atanan) ──
    private syncQuickForm(): void {
        this.quickForm = {
            applicationId: this.request?.applicationId ?? '',
            applicationAreaId: this.request?.applicationAreaId ?? '',
            categoryId: this.request?.categoryId ?? '',
            statusId: this.request?.statusId ?? '',
            priorityId: this.request?.priorityId ?? '',
            assignedUserId: this.request?.assignedUserId ?? '',
            // Kategori seçimi bekleyen uygulama değişikliği, talep yenilenince kaybolmaz
            ...(this.awaitingCategory
                ? { applicationId: this.quickForm.applicationId, applicationAreaId: '', categoryId: '' }
                : {}),
        };
    }

    // Talebin kategorisi yeni uygulamada geçerliyse hemen kaydedilir, değilse önce kategori seçtirilir
    async changeApplication(applicationId: string): Promise<void> {
        if (!this.request || this.quickSaving) return;
        if (applicationId === (this.request.applicationId ?? '')) {
            this.awaitingCategory = false;
            this.syncQuickForm();
            return;
        }

        const category = this.categories.find(item => item.id === this.request?.categoryId);
        this.awaitingCategory = !!category && !this.isCategoryAllowed(category, applicationId);
        this.quickForm = {
            ...this.quickForm,
            applicationId,
            applicationAreaId: '',
            categoryId: this.awaitingCategory ? '' : this.request.categoryId,
        };
        if (!this.awaitingCategory) await this.saveQuickField('applicationId', applicationId);
    }

    async changeCategory(categoryId: string): Promise<void> {
        if (!this.awaitingCategory) {
            await this.saveQuickField('categoryId', categoryId);
            return;
        }
        if (!categoryId || this.quickSaving) return;
        this.quickForm.categoryId = categoryId;
        this.awaitingCategory = false;
        await this.saveQuickField('applicationId', this.quickForm.applicationId);
    }

    async saveQuickField(field: QuickField, value: string): Promise<void> {
        if (!this.request || !this.hasAdminRole || this.quickSaving) return;
        // Hata alanı ve atanan kişi dışındakiler boş bırakılamaz
        if (!value && field !== 'assignedUserId' && field !== 'applicationAreaId') return;
        this.quickForm[field] = value;

        this.quickSaving = field;
        try {
            await this.requestService.update(this.request.id, this.buildUpdateBody(this.buildQuickOverride(field, value)));
            await Promise.all([this.loadRequest(), this.loadHistory()]);
            this.toast('success', t('{field} güncellendi.', { field: t(QUICK_FIELD_LABELS[field]) }));
        } catch (err) {
            this.syncQuickForm();
            this.toast('error', `${t('{field} güncellenemedi.', { field: t(QUICK_FIELD_LABELS[field]) })} ${this.describeError(err)}`);
        } finally {
            this.quickSaving = null;
        }
    }

    // Hata alanı uygulamaya bağlıdır: uygulama değişince kalkar, kategori de birlikte gider
    private buildQuickOverride(field: QuickField, value: string): Partial<UpdateUserRequestRequest> {
        switch (field) {
            case 'applicationId':
                return { applicationId: value, applicationAreaId: null, categoryId: this.quickForm.categoryId };
            case 'applicationAreaId':
            case 'assignedUserId':
                return { [field]: value || null };
            default:
                return { [field]: value };
        }
    }

    // "Üstlen": talebi giriş yapan yöneticiye atar.
    async assignToMe(): Promise<void> {
        if (!this.currentUserId) return;
        await this.saveQuickField('assignedUserId', this.currentUserId);
    }

    private buildUpdateBody(override: Partial<UpdateUserRequestRequest>): UpdateUserRequestRequest {
        const request = this.request!;
        return {
            assignedUserId: request.assignedUserId || null,
            applicationId: request.applicationId || null,
            applicationAreaId: request.applicationAreaId || null,
            categoryId: request.categoryId,
            statusId: request.statusId,
            priorityId: request.priorityId,
            subject: request.subject ?? '',
            description: request.description ?? '',
            isBlocked: request.isBlocked ?? false,
            ...override,
        };
    }

    // ── Ekler ──
    hasMessageAttachment(message: UserRequestMessageResponse): boolean {
        return !!message.fileUrl;
    }

    // SVG resim olarak gösterilmez (içinde betik olabilir); dosya olarak indirilir.
    isImageAttachment(message: UserRequestMessageResponse): boolean {
        const fileType = (message.fileType || '').toLowerCase();
        return fileType.startsWith('image/') && !fileType.includes('svg');
    }

    isVideoAttachment(message: UserRequestMessageResponse): boolean {
        return (message.fileType || '').toLowerCase().startsWith('video/');
    }

    isAudioAttachment(message: UserRequestMessageResponse): boolean {
        return (message.fileType || '').toLowerCase().startsWith('audio/');
    }

    // Video / ses ekini yetkili uçtan indirip sayfadaki oynatıcıya verir.
    async loadMediaAttachment(message: UserRequestMessageResponse): Promise<void> {
        const id = message.id;
        if (this.attachmentMediaUrls[id] || this.loadingMediaIds.has(id)) return;

        this.loadingMediaIds.add(id);
        try {
            const blob = await this.requestService.downloadMessageFile(id);
            if (this.destroyed) return;
            this.attachmentMediaUrls = { ...this.attachmentMediaUrls, [id]: URL.createObjectURL(blob) };
        } catch (err) {
            if (!this.destroyed) this.toast('error', await describeAttachmentDownloadError(err));
        } finally {
            this.loadingMediaIds.delete(id);
        }
    }

    // Dosya adı FileUrl'in son parçasıdır (yeni eklerde dosyanın asıl adı, eski eklerde sunucunun verdiği ad).
    getAttachmentFileName(message: UserRequestMessageResponse): string {
        const fileUrl = message.fileUrl || '';
        if (!fileUrl) return t('Ek dosya');

        const normalized = fileUrl.replace(/\\/g, '/').split(/[?#]/)[0];
        const rawName = normalized.slice(normalized.lastIndexOf('/') + 1);
        let decoded = rawName;
        try {
            decoded = decodeURIComponent(rawName);
        } catch {
            // Kodlaması bozuk adda olduğu gibi kullanılır.
        }
        return sanitizeAttachmentFileName(decoded || t('Ek dosya'));
    }

    // Henüz yüklenmemiş resim eklerini indirir; hata alan ek dosya satırı olarak gösterilir (İndir ile nedeni görülür).
    private loadImageAttachments(): void {
        for (const message of this.messages) {
            const id = message.id;
            if (!this.hasMessageAttachment(message) || !this.isImageAttachment(message)) continue;
            if (this.attachmentImageUrls[id] || this.loadingAttachmentIds.has(id) || this.failedAttachmentIds.has(id)) continue;

            this.loadingAttachmentIds.add(id);
            this.requestService.downloadMessageFile(id)
                .then(blob => {
                    if (this.destroyed) return;
                    this.attachmentImageUrls = { ...this.attachmentImageUrls, [id]: URL.createObjectURL(blob) };
                    this.refreshGalleryImages();
                })
                .catch(() => this.failedAttachmentIds.add(id))
                .finally(() => this.loadingAttachmentIds.delete(id));
        }
    }

    async downloadAttachment(message: UserRequestMessageResponse): Promise<void> {
        if (this.downloadingAttachmentId) return;
        this.downloadingAttachmentId = message.id;
        try {
            const blob = await this.requestService.downloadMessageFile(message.id);
            saveAttachmentBlob(blob, this.getAttachmentFileName(message));
        } catch (err) {
            this.toast('error', await describeAttachmentDownloadError(err));
        } finally {
            this.downloadingAttachmentId = null;
        }
    }

    openImagePreview(message: UserRequestMessageResponse): void {
        if (!this.attachmentImageUrls[message.id]) return;
        this.refreshGalleryImages();
        this.previewImageId = message.id;
    }

    closeImagePreview(): void {
        this.previewImageId = null;
    }

    // Galeri listesi yalnız değişince yeniden kurulur (şablonda getter her denetimde yeni dizi üretirdi). Resimler geç
    // yüklendikçe listeye girer; açık resim id ile tutulduğu için yerinden kaymaz, listeden çıkarsa önizleme kapanır.
    private refreshGalleryImages(): void {
        this.galleryImages = this.messages
            .filter(message => !!this.attachmentImageUrls[message.id])
            .map(message => ({
                id: message.id,
                url: this.attachmentImageUrls[message.id],
                name: this.getAttachmentFileName(message),
            }));
        if (this.previewImageId && !this.galleryImages.some(image => image.id === this.previewImageId)) {
            this.closeImagePreview();
        }
    }

    getAttachmentTypeLabel(message: UserRequestMessageResponse): string {
        const fileType = (message.fileType || '').toLowerCase();
        if (fileType.startsWith('image/')) return t('Görsel');
        if (fileType.startsWith('video/')) return t('Video');
        if (fileType.startsWith('audio/')) return t('Ses kaydı');
        if (fileType.includes('pdf')) return 'PDF';
        if (fileType.includes('word') || fileType.includes('officedocument.word')) return 'Word';
        if (fileType.includes('excel') || fileType.includes('spreadsheet')) return 'Excel';
        if (fileType.includes('presentation') || fileType.includes('powerpoint')) return 'PowerPoint';
        if (fileType.includes('zip') || fileType.includes('rar') || fileType.includes('7z')) return t('Arşiv');
        if (fileType.startsWith('text/')) return t('Metin');
        return t('Dosya');
    }

    // ── Düzenleme (konu, açıklama, hata alanı, kategori, aktiflik) ──
    // Talebin uygulamasının hata alanları (talepte seçili olan pasif olsa da görünür)
    get editAreas(): RequestApplicationAreaResponse[] {
        return areasForApplication(this.areas, this.request?.applicationId, this.request?.applicationAreaId);
    }

    openEditModal(): void {
        if (!this.request || !this.canEditRequest()) return;
        this.editAttempted = false;
        this.editForm = {
            categoryId: this.request.categoryId ?? '',
            applicationAreaId: this.request.applicationAreaId ?? '',
            subject: this.request.subject ?? '',
            description: this.request.description ?? '',
            isBlocked: this.request.isBlocked ?? false,
        };
        this.showEditModal = true;
    }

    closeEditModal(): void {
        if (this.editSaving) return;
        this.showEditModal = false;
    }

    isEditFormValid(): boolean {
        return !!(this.editForm.categoryId && this.editForm.subject.trim());
    }

    async saveEdit(): Promise<void> {
        if (!this.request || !this.canEditRequest() || this.editSaving) return;
        this.editAttempted = true;
        if (!this.isEditFormValid()) return;

        this.editSaving = true;
        try {
            await this.requestService.update(this.request.id, this.buildUpdateBody({
                categoryId: this.editForm.categoryId,
                applicationAreaId: (this.request.applicationId && this.editForm.applicationAreaId) || null,
                subject: this.editForm.subject.trim(),
                description: this.editForm.description.trim(),
                isBlocked: this.editForm.isBlocked,
            }));
            this.showEditModal = false;
            await Promise.all([this.loadRequest(), this.loadHistory()]);
            this.toast('success', t('Talep güncellendi.'));
        } catch (err) {
            this.toast('error', t('Talep güncellenemedi.') + ' ' + this.describeError(err));
        } finally {
            this.editSaving = false;
        }
    }

    // ── Talebi kapat ──
    openCloseConfirm(): void {
        if (this.canCloseRequest()) this.showCloseConfirm = true;
    }

    async confirmCloseRequest(): Promise<void> {
        if (!this.request || this.closing) return;
        this.closing = true;
        try {
            await this.requestService.close(this.requestId);
            this.showCloseConfirm = false;
            await Promise.all([this.loadRequest(), this.loadHistory()]);
            this.toast('success', t('Talep kapatıldı.'));
        } catch (err) {
            this.toast('error', t('Talep kapatılamadı.') + ' ' + this.describeError(err));
        } finally {
            this.closing = false;
        }
    }

    goBack(): void {
        this.router.navigate(['/admin/user-requests']);
    }

    private toast(icon: 'success' | 'error' | 'info' | 'warning', title: string): void {
        Swal.fire({ toast: true, position: 'top-end', icon, title, showConfirmButton: false, timer: icon === 'error' ? 4000 : 2200 });
    }

    private describeError(err: unknown): string {
        const httpError = err as { status?: number; error?: { message?: string; title?: string } } | null;
        if (httpError?.status === 0) return t('Sunucuya bağlanılamadı.');
        return httpError?.error?.message || httpError?.error?.title || '';
    }
}
