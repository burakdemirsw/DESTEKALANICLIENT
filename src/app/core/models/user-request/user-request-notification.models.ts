// Kullanıcının talep bildirimleri (yan menüdeki zil): GET UserRequestNotifications ve okundu işaretleme uçları.

// API'deki UserRequestNotificationTypes: created, message, note, status, assigned, routed, priority, closed,
// resolved, reopened, mention (mesajda @ ile anıldı), reminder (talep sahibine yanıt hatırlatması)
export type UserRequestNotificationType =
    | 'created'
    | 'message'
    | 'note'
    | 'status'
    | 'assigned'
    | 'routed'
    | 'priority'
    | 'closed'
    | 'resolved'
    | 'reopened'
    | 'mention'
    | 'reminder';

export interface UserRequestNotification {
    id: string;
    requestId: string;
    type: UserRequestNotificationType | string;
    title: string;
    message?: string | null;
    isRead: boolean;
    createdDate: string;
}

export interface UserRequestNotificationList {
    items: UserRequestNotification[];
    unreadCount: number;
}

export interface MarkNotificationsReadResponse {
    markedCount: number;
}
