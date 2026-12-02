import { Injectable } from '@angular/core';
import { HttpClientService } from './http-client.service';
import { ApiResponse } from '../models/api-response.model';
import { SiteContactRequest } from '../models/site/site.models';

// Tanıtım sitesindeki iletişim / demo talebi formu. Uç oturum istemez; sıklık sınırını API uygular
// (429, SITE_CONTACT_002).
@Injectable({
  providedIn: 'root',
})
export class SiteContactService {
  private static readonly CONTROLLER = 'SiteContact';

  constructor(private http: HttpClientService) {}

  send(request: SiteContactRequest): Promise<ApiResponse<object>> {
    return this.http.post<object>({ controller: SiteContactService.CONTROLLER }, request);
  }
}
