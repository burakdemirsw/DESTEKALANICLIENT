import { Injectable } from '@angular/core';
import { HttpClientService } from './http-client.service';
import { ApiResponse } from '../models/api-response.model';
import {
    CreateRegisterInvitationRequest,
    RegisterInvitation,
    RegisterInvitationPreview,
    RegisterInvitationSendResult,
    RegisterWithInvitationRequest,
} from '../models/register-invitation/register-invitation.models';

// Müşteri daveti (A6): firma yöneticisi müşteri şirketine, şirket kullanıcısı kendi şirketine kullanıcı davet eder.
// Yetkiyi API verir. Kabul sayfası (`/auth/invite?kod=`) oturumsuzdur; token adreste değil gövdede gider.
@Injectable({
    providedIn: 'root',
})
export class RegisterInvitationService {
    private static readonly CONTROLLER = 'RegisterInvitations';

    constructor(private http: HttpClientService) {}

    async getByCompany(companyId: string): Promise<RegisterInvitation[]> {
        const response = await this.http.get<RegisterInvitation[]>({
            controller: RegisterInvitationService.CONTROLLER,
            action: `company/${companyId}`,
        });
        return Array.isArray(response?.data) ? response.data : [];
    }

    send(request: CreateRegisterInvitationRequest): Promise<ApiResponse<RegisterInvitationSendResult>> {
        return this.http.post<RegisterInvitationSendResult>({ controller: 'Auth', action: 'send-register-invitation' }, request);
    }

    resend(id: string): Promise<ApiResponse<RegisterInvitationSendResult>> {
        return this.http.post<RegisterInvitationSendResult>({ controller: RegisterInvitationService.CONTROLLER, action: `${id}/resend` }, {});
    }

    cancel(id: string): Promise<ApiResponse<object>> {
        return this.http.post<object>({ controller: RegisterInvitationService.CONTROLLER, action: `${id}/cancel` }, {});
    }

    async preview(token: string): Promise<RegisterInvitationPreview | null> {
        const response = await this.http.post<RegisterInvitationPreview>({ controller: 'Auth', action: 'invitation-preview' }, { token });
        return response?.data ?? null;
    }

    register(request: RegisterWithInvitationRequest): Promise<ApiResponse<object>> {
        return this.http.post<object>({ controller: 'Auth', action: 'register-with-invitation' }, request);
    }
}
