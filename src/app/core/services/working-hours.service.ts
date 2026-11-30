import { Injectable } from '@angular/core';
import { HttpClientService } from './http-client.service';
import { ApiResponse } from '../models/api-response.model';
import {
    SaveWorkingHoursRequest,
    WorkingHoursResponse,
    WorkingHoursStatusResponse,
} from '../models/working-hour/working-hour.models';

// Mesai saatleri. Okuma / kaydetme yalnız yöneticidir; `status` yeni talep formu için herkese açıktır (yetkiyi API verir).
@Injectable({
    providedIn: 'root',
})
export class WorkingHoursService {
    private static readonly CONTROLLER = 'WorkingHours';

    constructor(private http: HttpClientService) {}

    get(): Promise<ApiResponse<WorkingHoursResponse>> {
        return this.http.get<WorkingHoursResponse>({ controller: WorkingHoursService.CONTROLLER });
    }

    save(request: SaveWorkingHoursRequest): Promise<ApiResponse<WorkingHoursResponse>> {
        return this.http.post<WorkingHoursResponse>({ controller: WorkingHoursService.CONTROLLER, action: 'save' }, request);
    }

    // Şu an mesai içinde mi; değilse ilk çalışma saati
    async getStatus(): Promise<WorkingHoursStatusResponse | null> {
        const response = await this.http.get<WorkingHoursStatusResponse>({
            controller: WorkingHoursService.CONTROLLER,
            action: 'status',
        });
        return response?.data ?? null;
    }
}
