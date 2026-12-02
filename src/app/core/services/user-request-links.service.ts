import { Injectable } from '@angular/core';
import { HttpClientService } from './http-client.service';
import { UserRequestShortLinkResponse } from '../models/user-request/user-request.models';

// Talebin kısa bağlantısı (/t/{kod}): kod talebe çevrilir. Talep yoksa ya da kullanıcı göremiyorsa API 404 döner
// (USER_REQUEST_LINK_001).
@Injectable({ providedIn: 'root' })
export class UserRequestLinksService {
    constructor(private http: HttpClientService) {}

    async resolve(code: string): Promise<UserRequestShortLinkResponse | null> {
        const response = await this.http.get<UserRequestShortLinkResponse>({
            controller: 'UserRequestLinks',
            action: encodeURIComponent(code),
        });
        return response?.data ?? null;
    }
}
