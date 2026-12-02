import { Injectable } from '@angular/core';
import { HttpClientService } from './http-client.service';
import { ApiResponse } from '../models/api-response.model';
import { FirmSignupRequest, FirmSignupResponse } from '../models/auth/auth.models';

// Firma kaydı (oturumsuz). Müşteri kaydı ayrıdır (UserService.register → Auth/register).
@Injectable({
    providedIn: 'root',
})
export class FirmSignupService {
    private static readonly CONTROLLER = 'FirmSignup';

    constructor(private http: HttpClientService) {}

    signup(request: FirmSignupRequest): Promise<ApiResponse<FirmSignupResponse>> {
        return this.http.post<FirmSignupResponse>({ controller: FirmSignupService.CONTROLLER }, request);
    }
}
