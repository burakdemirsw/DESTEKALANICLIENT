// Kullanıcının talep bildirimleri (yan menüdeki zil): GET UserRequestNotifications ve okundu işaretleme uçları.

// API'deki UserRequestNotificationTypes: created, message, note, status, assigned, routed, priority, closed,
// resolved, reopened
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
    | 'reopened';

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
