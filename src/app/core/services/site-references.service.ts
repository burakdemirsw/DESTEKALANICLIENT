import { Injectable } from '@angular/core';
import { HttpClientService } from './http-client.service';
import { SiteReference } from '../models/site/site.models';

// Tanıtım sitesinin referans şirketleri. Uç oturum istemez; liste API'de kısa süre önbellekte tutulur.
@Injectable({
  providedIn: 'root',
})
export class SiteReferencesService {
  private static readonly CONTROLLER = 'SiteReferences';

  constructor(private http: HttpClientService) {}

  // Gelmezse boş liste: sitede alan gösterilmez
  async getAll(): Promise<SiteReference[]> {
    try {
      const response = await this.http.get<SiteReference[]>({ controller: SiteReferencesService.CONTROLLER });
      return Array.isArray(response?.data) ? response.data : [];
    } catch {
      return [];
    }
  }
}
