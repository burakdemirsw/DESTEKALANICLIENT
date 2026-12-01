import { Injectable } from '@angular/core';
import { HttpClientService } from './http-client.service';
import { ApiResponse } from '../models/api-response.model';
import {
    SaveSupportAgentTaskRequest,
    SupportAgentTaskKey,
    SupportAgentTaskResponse,
    SupportAgentTasksResponse,
} from '../models/support-agent/support-agent.models';

// Otomatik Görevler (Agent hesabının zamanlı görevleri). Yalnız yönetici (yetkiyi API verir).
@Injectable({
    providedIn: 'root',
})
export class SupportAgentService {
    private static readonly CONTROLLER = 'SupportAgent';

    constructor(private http: HttpClientService) {}

    getTasks(): Promise<ApiResponse<SupportAgentTasksResponse>> {
        return this.http.get<SupportAgentTasksResponse>({ controller: SupportAgentService.CONTROLLER, action: 'tasks' });
    }

    saveTask(key: SupportAgentTaskKey, request: SaveSupportAgentTaskRequest): Promise<ApiResponse<SupportAgentTaskResponse>> {
        return this.http.post<SupportAgentTaskResponse>(
            { controller: SupportAgentService.CONTROLLER, action: `tasks/${key}/save` },
            request,
        );
    }
}
