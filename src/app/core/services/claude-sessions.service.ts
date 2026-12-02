import { Injectable } from '@angular/core';
import { HttpClientService } from './http-client.service';
import { ApiResponse } from '../models/api-response.model';
import {
    ClaudeAvailabilityResponse,
    ClaudePermissionBehavior,
    ClaudeSessionEventResponse,
    ClaudeSessionResponse,
    ClaudeSettingsRequest,
    ClaudeSettingsResponse,
    ClaudeWorkerInfoResponse,
    CreateClaudeSessionRequest,
    SaveClaudeSettingsRequest,
} from '../models/claude-session/claude-session.models';

// Claude oturumları: talep yöneticinin bilgisayarındaki Claude Code'a gönderilir. Yalnız yönetici (yetkiyi API
// verir); oturumu yalnız açan görür. Canlı olaylar UserRequestSignalRService.claudeEvent$'tedir.
@Injectable({
    providedIn: 'root',
})
export class ClaudeSessionsService {
    private static readonly CONTROLLER = 'ClaudeSessions';

    constructor(private http: HttpClientService) {}

    getWorker(): Promise<ApiResponse<ClaudeWorkerInfoResponse>> {
        return this.http.get<ClaudeWorkerInfoResponse>({ controller: ClaudeSessionsService.CONTROLLER, action: 'worker' });
    }

    // Claude'a bağlı uygulamalar (hangi projede) ve şirketler
    getLinks(): Promise<ApiResponse<ClaudeSettingsResponse>> {
        return this.http.get<ClaudeSettingsResponse>({ controller: ClaudeSessionsService.CONTROLLER, action: 'settings' });
    }

    // Listelerin tamamı yazılır: gönderilmeyen eşleştirme silinir
    saveLinks(request: SaveClaudeSettingsRequest): Promise<ApiResponse<ClaudeSettingsResponse>> {
        return this.http.post<ClaudeSettingsResponse>({ controller: ClaudeSessionsService.CONTROLLER, action: 'settings/save' }, request);
    }

    // Talebin şirketi ve uygulaması Claude'a bağlı mı
    getAvailability(userRequestId: string): Promise<ApiResponse<ClaudeAvailabilityResponse>> {
        return this.http.get<ClaudeAvailabilityResponse>({ controller: ClaudeSessionsService.CONTROLLER, action: `availability/${userRequestId}` });
    }

    getSessions(userRequestId?: string): Promise<ApiResponse<ClaudeSessionResponse[]>> {
        return this.http.get<ClaudeSessionResponse[]>({
            controller: ClaudeSessionsService.CONTROLLER,
            queryString: userRequestId ? `userRequestId=${encodeURIComponent(userRequestId)}` : undefined,
        });
    }

    getSession(id: string): Promise<ApiResponse<ClaudeSessionResponse>> {
        return this.http.get<ClaudeSessionResponse>({ controller: ClaudeSessionsService.CONTROLLER }, id);
    }

    getEvents(id: string, after: number): Promise<ApiResponse<ClaudeSessionEventResponse[]>> {
        return this.http.get<ClaudeSessionEventResponse[]>({
            controller: ClaudeSessionsService.CONTROLLER,
            action: `${id}/events`,
            queryString: `after=${after}`,
        });
    }

    create(request: CreateClaudeSessionRequest): Promise<ApiResponse<ClaudeSessionResponse>> {
        return this.http.post<ClaudeSessionResponse>({ controller: ClaudeSessionsService.CONTROLLER }, request);
    }

    sendMessage(id: string, text: string): Promise<ApiResponse<boolean>> {
        return this.http.post<boolean>({ controller: ClaudeSessionsService.CONTROLLER, action: `${id}/message` }, { text });
    }

    answerPermission(id: string, requestId: string, behavior: ClaudePermissionBehavior): Promise<ApiResponse<boolean>> {
        return this.http.post<boolean>(
            { controller: ClaudeSessionsService.CONTROLLER, action: `${id}/permission` },
            { requestId, behavior },
        );
    }

    changeSettings(id: string, request: ClaudeSettingsRequest): Promise<ApiResponse<ClaudeSessionResponse>> {
        return this.http.post<ClaudeSessionResponse>({ controller: ClaudeSessionsService.CONTROLLER, action: `${id}/settings` }, request);
    }

    interrupt(id: string): Promise<ApiResponse<boolean>> {
        return this.http.post<boolean>({ controller: ClaudeSessionsService.CONTROLLER, action: `${id}/interrupt` }, {});
    }

    // İşi biten oturumu kapatır: Claude çalışıyorsa durdurulur, bilgisayardaki süreci kapanır; mesaj yazılamaz
    close(id: string): Promise<ApiResponse<ClaudeSessionResponse>> {
        return this.http.post<ClaudeSessionResponse>({ controller: ClaudeSessionsService.CONTROLLER, action: `${id}/close` }, {});
    }

    // Kapatılmış oturumu yeniden açar; sonraki mesajla Claude kaldığı yerden sürer
    reopen(id: string): Promise<ApiResponse<ClaudeSessionResponse>> {
        return this.http.post<ClaudeSessionResponse>({ controller: ClaudeSessionsService.CONTROLLER, action: `${id}/reopen` }, {});
    }
}
