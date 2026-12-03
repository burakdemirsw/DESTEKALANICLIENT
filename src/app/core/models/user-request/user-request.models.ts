import { RequestContactMethod } from '../contact-type/contact-type.models';
import { RequestContactChoiceRequest } from '../company-contact/company-contact.models';

// Talebin mesaj / değerlendirme özeti (liste, anasayfa ve detayda kullanılır; eski API'de gelmez)
export interface UserRequestActivityInfo {
    // Son (iç not olmayan) mesajın tarihi ve destek yöneticisinden gelip gelmediği
    lastMessageDate?: string | null;
    lastMessageFromManager?: boolean | null;
    // Giriş yapan kullanıcının okumadığı, karşı taraftan gelen mesaj sayısı
    unreadCount?: number;
    satisfactionRating?: number | null;
    satisfactionComment?: string | null;
    // Önceliğin hedef çözüm süresi (saat) ve talebin bu süreyi aşıp aşmadığı
    priorityTargetHours?: number | null;
    isOverdue?: boolean;
}

// Talebin destek ekibine düştüğü an (normal talepte açılış anı). isScheduled: ileri tarihli, o an henüz gelmedi; talebi
// o ana kadar yalnız açan görür (bkz. utils/request-schedule.ts). Eski API'de gelmez.
export interface UserRequestScheduleInfo {
    requestDate?: string | null;
    isScheduled?: boolean;
}

// Talep açanın istediği iletişim yöntemi ve verdiği bilgi (talebe kopyalanmış hâli; eski API'de gelmez)
export interface UserRequestContactInfo {
    contactMethod?: RequestContactMethod | null;
    contactTypeName?: string | null;
    contactValue?: string | null;
}

// Uygulamanın hata alanı (isteğe bağlı; örn. Raf Takip > Paketleme). Eski API'de gelmez.
export interface UserRequestAreaInfo {
    applicationAreaId?: string | null;
    applicationAreaName?: string | null;
}

// Talebin şirketinin öncelik seviyesi (Şirket Talep Ayarları). Yalnız yöneticiye gelir; öncelikli şirketlerin açık
// talepleri listede üstte sıralanır. Sırası küçük olan daha önceliklidir.
export interface UserRequestCompanyPriorityInfo {
    companyPriorityName?: string | null;
    companyPriorityOrder?: number | null;
}

export interface UserRequest extends UserRequestActivityInfo, UserRequestContactInfo, UserRequestAreaInfo, UserRequestCompanyPriorityInfo, UserRequestScheduleInfo {
    id: string;
    requestNo?: string | null;
    userId: string;
    assignedUserId?: string | null;
    applicationId?: string | null;
    categoryId: string;
    statusId: string;
    priorityId: string;
    subject?: string | null;
    description?: string | null;
    isBlocked: boolean;
    createdDate?: string;
    updatedDate?: string;
    closedDate?: string | null;
    isClosed?: boolean | null;
    // Expanded
    userName?: string | null;
    userLastName?: string | null;
    userEmail?: string | null;
    // Talep açanın profil fotoğrafı (talep detayında avatar; eski API'de gelmez)
    userPhotoUrl?: string | null;
    // Talep sahibinin etiketleri (Kullanıcı Etiketleri: Firma Sahibi, Depocu vb.); yalnız yöneticiye ve yalnız
    // talep detayında gelir
    userLabels?: string[] | null;
    assignedUserName?: string | null;
    assignedUserLastName?: string | null;
    categoryName?: string | null;
    applicationName?: string | null;
    statusName?: string | null;
    statusColorCode?: string | null;
    colorCode?: string | null;
    priorityName?: string | null;
    companyDescription?: string | null;
    // Talebin şirketi: yönetici talep detayında şirketin iletişim bilgilerini görür (eski API'de gelmez)
    companyId?: string | null;
    priorityColorCode?: string | null;
    // Talep açanın verdiği, sorunun yaşandığı sayfanın adresi (isteğe bağlı)
    pageUrl?: string | null;
    // Kısa bağlantı kodu (/t/{kod}); eski API'de ya da kodu henüz verilmemiş talepte gelmez (bkz. utils/request-short-link.ts)
    shortCode?: string | null;
}

/** Kısa bağlantının (UserRequestLinks/{kod}) çözüldüğü talep. */
export interface UserRequestShortLinkResponse {
    requestId: string;
}

export interface UserRequestResponse extends UserRequestActivityInfo, UserRequestContactInfo, UserRequestAreaInfo, UserRequestCompanyPriorityInfo, UserRequestScheduleInfo {
    id: string;
    userId: string;
    assignedUserId?: string | null;
    applicationId?: string | null;
    categoryId: string;
    statusId: string;
    priorityId: string;
    requestNo: string;
    subject: string;
    description: string;
    closedDate?: string | null;
    isClosed: boolean;
    isBlocked: boolean;
    createdDate: string;
    updatedDate: string;
    applicationName: string;
    categoryName: string;
    statusName: string;
    statusColorCode?: string | null;
    colorCode?: string | null;
    priorityName: string;
    companyDescription?: string | null;
    companyId?: string | null;
    userName: string;
    userLastName?: string | null;
    assignedUserName: string;
    assignedUserLastName?: string | null;
    pageUrl?: string | null;
}

export interface CreateUserRequestRequest {
    userId: string;
    applicationId: string;
    categoryId: string;
    subject: string;
    description: string;
    // Talep açanın seçtiği öncelik (aciliyet); boşsa varsayılan öncelik
    priorityId?: string | null;
    // Sorunun yaşandığı sayfanın adresi (isteğe bağlı; kuralı utils/request-page-url.ts)
    pageUrl?: string | null;
    // İletişim tercihi (isteğe bağlı); with-files ucunda düz alanlar olarak gider (UserRequestsService)
    contact?: RequestContactChoiceRequest | null;
    // Uygulamanın hata alanı (isteğe bağlı); seçilen uygulamaya ait olmalı
    applicationAreaId?: string | null;
    // Kontrol listesi maddeleri (isteğe bağlı; kuralı utils/request-checklist.ts)
    checklistItems?: string[] | null;
    // Talebin açılacağı şirket (yalnız yönetici; başka şirket adına talep). Talep sahibi açan yönetici kalır.
    // Boşsa talep açanın kendi şirketi. Şirket kullanıcısından gelirse API yok sayar.
    targetCompanyId?: string | null;
    // İleri tarihli talep (yalnız şirket kullanıcısı; ISO, UTC). Boşsa talep hemen destek ekibine düşer.
    requestDate?: string | null;
}

// POST UserRequests/with-files yanıtı. failedFiles: denetimden geçip sunucuda kaydedilemeyen dosyaların adları.
export interface CreateUserRequestWithFilesResponse {
    request: UserRequestResponse;
    failedFiles: string[];
}

export interface UpdateUserRequestRequest {
    assignedUserId: string | null;
    applicationId: string | null;
    categoryId: string;
    statusId: string;
    priorityId: string;
    subject: string;
    description: string;
    isBlocked: boolean;
    // Uç tüm alanları birlikte alır: boş gönderilirse talepteki hata alanı kaldırılır
    applicationAreaId: string | null;
}

export interface UserRequestMessage {
    id: string;
    requestId: string;
    senderUserId: string;
    message: string;
    isRead?: boolean;
    fileUrl?: string | null;
    fileType?: string | null;
    from?: string;
    createdDate?: string;
    // Expanded
    senderUserName?: string;
    senderUserLastName?: string;
    senderUserEmail?: string;
}

export interface UserRequestMessageResponse {
    id: string;
    requestId: string;
    senderUserId: string;
    message: string;
    isRead: boolean;
    fileUrl?: string | null;
    fileType?: string | null;
    isBlocked: boolean;
    createdDate: string;
    updatedDate: string;
    senderUserName?: string | null;
    from?: string | null;
    // Gönderen destek yöneticisi mi; iç not mu (yalnız yöneticiye gelir)
    isFromManager?: boolean;
    isInternal?: boolean;
    // Karşı tarafın mesajı gördüğü an (isRead ile birlikte "görüldü"; eski kayıtlarda tarih boş olabilir)
    readDate?: string | null;
    // Mesajı destek yöneticisi düzenlediyse: düzenleme zamanı ve düzenleyen
    isEdited?: boolean;
    editedDate?: string | null;
    editedByUserName?: string | null;
    // Gönderenin profil fotoğrafı (avatar; yoksa baş harf gösterilir, eski API'de gelmez)
    senderPhotoUrl?: string | null;
    // Mesaj müşterinin bildirim e-postasına verdiği yanıttan geldi ("E-posta ile"; eski API'de gelmez)
    isFromEmail?: boolean;
}

// Mesaj metnini düzenleme (yalnız destek yöneticisi)
export interface UpdateUserRequestMessageRequest {
    message: string;
}

// Talepteki mesajlar karşı tarafça görüldü (SignalR). readByManager: şirket tarafının mesajlarını destek ekibi gördü;
// değilse destek ekibinin mesajlarını şirket tarafı gördü.
export interface RequestMessagesReadEvent {
    requestId: string;
    readByManager: boolean;
    readDate: string;
}

// Talep detayında "yazıyor" bilgisi (SignalR; kayda geçmez)
export interface RequestTypingEvent {
    requestId: string;
    userId: string;
    userName: string;
    isFromManager: boolean;
    isTyping: boolean;
}

export interface CreateUserRequestMessageRequest {
    requestId: string;
    senderUserId: string;
    message: string;
    fileUrl?: string | null;
    fileType?: string | null;
    // İç not (yalnız destek yöneticisi gönderebilir)
    isInternal?: boolean;
}

export interface UserRequestStatusSummaryReportRequest {
    userId: string;
    dayCount: number;
}

export interface UserRequestStatusSummaryItemResponse {
    statusName: string;
    count: number;
    colorCode?: string | null;
}

export interface UserRequestStatusSummaryReportResponse {
    startDate: string;
    endDate: string;
    dayCount: number;
    totalCount: number;
    items: UserRequestStatusSummaryItemResponse[];
}

/**
 * Destek yöneticisinin talep listesi (UserRequests/admin-paged).
 * onlyMine: yalnız yöneticiye düşen talepler (sorumlusu olduğu uygulama / kategoridekiler, kendisine atananlar
 * ve hiç sorumlusu olmayanlar).
 */
export interface UserRequestAdminPagedRequest {
    pageNumber?: number;
    pageSize?: number;
    searchTerm?: string;
    sortBy?: string;
    sortDescending?: boolean;
    onlyMine?: boolean;
}

export interface UserRequestPagedRequest {
    userId: string;
    companyId: string;
    pageNumber?: number;
    pageSize?: number;
    searchTerm?: string;
    sortBy?: string;
    sortDescending?: boolean;
    applicationId?: string;
    categoryId?: string;
    statusId?: string;
    priorityId?: string;
    /** Açılış tarihi aralığı (yyyy-MM-dd, iki uç da dahil) */
    startDate?: string;
    endDate?: string;
    /** Yalnız bu şirketin talepleri (yönetici; şirket kullanıcısını API zaten kendi şirketiyle sınırlar) */
    filterCompanyId?: string;
    /** Yalnız bu hata alanındaki talepler */
    applicationAreaId?: string;
}
