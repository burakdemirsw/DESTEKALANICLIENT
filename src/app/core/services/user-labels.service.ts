import { Injectable } from '@angular/core';
import { HttpClientService } from './http-client.service';
import { ApiResponse } from '../models/api-response.model';
import {
    SaveUserLabelRequest,
    SetUserLabelsRequest,
    UserLabelItem,
    UserLabelResponse,
} from '../models/user-label/user-label.models';

// Kullanıcı etiketleri: tanımlar ve kullanıcıya atama. Yalnız yönetici (yetkiyi API verir).
@Injectable({
    providedIn: 'root',
})
export class UserLabelsService {
    private static readonly CONTROLLER = 'UserLabels';

    constructor(private http: HttpClientService) {}

    // Tüm etiketler (pasifler dahil), ada göre
    getAll(): Promise<ApiResponse<UserLabelResponse[]>> {
        return this.http.get<UserLabelResponse[]>({ controller: UserLabelsService.CONTROLLER });
    }

    create(request: SaveUserLabelRequest): Promise<ApiResponse<UserLabelResponse>> {
        return this.http.post<UserLabelResponse>({ controller: UserLabelsService.CONTROLLER }, request);
    }

    update(id: string, request: SaveUserLabelRequest): Promise<ApiResponse<UserLabelResponse>> {
        return this.http.post<UserLabelResponse>({ controller: UserLabelsService.CONTROLLER, action: `update/${id}` }, request);
    }

    delete(id: string): Promise<ApiResponse<object>> {
        return this.http.post<object>({ controller: UserLabelsService.CONTROLLER, action: `delete/${id}` }, {});
    }

    // Kullanıcının etiketlerini verilen listeyle değiştirir; pasif etiket yeni atanamaz
    setUserLabels(userId: string, request: SetUserLabelsRequest): Promise<ApiResponse<UserLabelItem[]>> {
        return this.http.post<UserLabelItem[]>({ controller: UserLabelsService.CONTROLLER, action: `user/${userId}` }, request);
    }
}
