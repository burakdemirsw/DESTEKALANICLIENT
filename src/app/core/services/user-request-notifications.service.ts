import { Injectable } from '@angular/core';
import { HttpClientService } from './http-client.service';
import {
    MarkNotificationsReadResponse,
    UserRequestNotificationList,
} from '../models/user-request/user-request-notification.models';

const CONTROLLER = 'UserRequestNotifications';

// Giriş yapan kullanıcının talep bildirimleri (zil). Kullanıcı token'dan alınır; istekte kullanıcı kimliği gönderilmez.
@Injectable({ providedIn: 'root' })
export class UserRequestNotificationsService {
    constructor(private http: HttpClientService) {}

    async getMine(take = 20): Promise<UserRequestNotificationList> {
        const response = await this.http.get<UserRequestNotificationList>({
            controller: CONTROLLER,
            queryString: `take=${take}`,
        });
        return {
            items: response?.data?.items ?? [],
            unreadCount: response?.data?.unreadCount ?? 0,
        };
    }

    async getUnreadCount(): Promise<number> {
        const response = await this.http.get<number>({ controller: CONTROLLER, action: 'unread-count' });
        return typeof response?.data === 'number' ? response.data : 0;
    }

    async markAsRead(id: string): Promise<void> {
        await this.http.post<unknown>({ controller: CONTROLLER, action: `mark-as-read/${id}` }, {});
    }

    async markAllAsRead(): Promise<number> {
        const response = await this.http.post<MarkNotificationsReadResponse>(
            { controller: CONTROLLER, action: 'mark-all-as-read' },
            {},
        );
        return response?.data?.markedCount ?? 0;
    }

    // Talep detayı açılınca o talebe ait bildirimler okundu olur
    async markRequestAsRead(requestId: string): Promise<number> {
        const response = await this.http.post<MarkNotificationsReadResponse>(
            { controller: CONTROLLER, action: `mark-request-read/${requestId}` },
            {},
        );
        return response?.data?.markedCount ?? 0;
    }
}
