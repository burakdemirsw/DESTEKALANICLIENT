import { Injectable } from '@angular/core';
import { HttpClientService } from './http-client.service';
import {
    CreatedUserRequestShareLinkResponse,
    SharedUserRequestResponse,
    UserRequestShareLinkResponse,
} from '../models/user-request/user-request-share.models';

// Talebin süreli önizleme bağlantısı: açma / listeleme / kaldırma destek personelinindir, getShared oturum istemez.
@Injectable({ providedIn: 'root' })
export class UserRequestShareService {
    constructor(private http: HttpClientService) {}

    async getActive(requestId: string): Promise<UserRequestShareLinkResponse[]> {
        const response = await this.http.get<UserRequestShareLinkResponse[]>({
            controller: 'UserRequestShareLinks',
            action: `request/${requestId}`,
        });
        return response?.data ?? [];
    }

    async create(requestId: string, hours: number): Promise<CreatedUserRequestShareLinkResponse | null> {
        const response = await this.http.post<CreatedUserRequestShareLinkResponse>(
            { controller: 'UserRequestShareLinks', action: `request/${requestId}` },
            { hours },
        );
        return response?.data ?? null;
    }

    async remove(id: string): Promise<void> {
        await this.http.post<unknown>({ controller: 'UserRequestShareLinks', action: `delete/${id}` }, {});
    }

    async getShared(token: string): Promise<SharedUserRequestResponse | null> {
        const response = await this.http.get<SharedUserRequestResponse>({ controller: 'SharedRequests', action: token });
        return response?.data ?? null;
    }
}
