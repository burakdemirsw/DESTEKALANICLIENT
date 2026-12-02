import { Injectable } from '@angular/core';
import { HttpClientService } from './http-client.service';
import {
  PlanAdmin,
  SiteLegalLink,
  SitePage,
  SitePageAdmin,
  SitePlan,
  SiteSettings,
  UpdatePlanRequest,
  UpdateSitePageRequest,
  UpdateSiteSettingsRequest,
} from '../models/site-content/site-content.models';

/**
 * Tanıtım sitesi içerikleri (API `SiteContent`). Herkese açık okuma uçları oturum istemez ve API'de kısa süre
 * önbellekte tutulur; yönetim uçları (`admin/...`) yalnız Platform Yöneticisi'ne açıktır.
 *
 * Site okumaları hata fırlatmaz (plan listesi boş, sayfa null döner): API'ye ulaşılamazsa sayfa "hazırlanıyor" /
 * "fiyat açıklanacak" haliyle açılır. Yönetim çağrıları hatayı çağırana bırakır (ekran mesajı gösterir).
 */
@Injectable({ providedIn: 'root' })
export class SiteContentService {
  private static readonly CONTROLLER = 'SiteContent';

  /** Site gezilirken plan ve yasal bağlantı listesi bir kez alınır (alt bilgi her sayfada çizilir) */
  private plansRequest: Promise<SitePlan[]> | null = null;
  private legalLinksRequest: Promise<SiteLegalLink[]> | null = null;

  constructor(private http: HttpClientService) {}

  // --- Site (oturumsuz) ---

  getPlans(): Promise<SitePlan[]> {
    this.plansRequest ??= this.fetchList<SitePlan>('plans', () => (this.plansRequest = null));
    return this.plansRequest;
  }

  /**
   * Sayfa metni. `notFound`: anahtar API'de yok (404 sayfası gösterilir). API'ye ulaşılamazsa `page` null,
   * `notFound` false döner: sayfa "hazırlanıyor" haliyle açılır.
   */
  async getPage(key: string): Promise<{ page: SitePage | null; notFound: boolean }> {
    try {
      const response = await this.http.get<SitePage>({
        controller: SiteContentService.CONTROLLER,
        action: `pages/${encodeURIComponent(key)}`,
      });
      return { page: response?.data ?? null, notFound: false };
    } catch (error) {
      return { page: null, notFound: (error as { status?: number })?.status === 404 };
    }
  }

  getLegalLinks(): Promise<SiteLegalLink[]> {
    this.legalLinksRequest ??= this.fetchList<SiteLegalLink>('legal-links', () => (this.legalLinksRequest = null));
    return this.legalLinksRequest;
  }

  /** Liste ucu; hata olursa boş liste döner ve önbellek temizlenir (sonraki sayfada yeniden denenir) */
  private async fetchList<T>(action: string, onError: () => void): Promise<T[]> {
    try {
      const response = await this.http.get<T[]>({ controller: SiteContentService.CONTROLLER, action });
      return Array.isArray(response?.data) ? response.data : [];
    } catch {
      onError();
      return [];
    }
  }

  /** Yönetim ekranında kaydedilince site önbelleği boşaltılır (aynı sekmede siteye bakılırsa yeni hali gelsin) */
  private clearSiteCache(): void {
    this.plansRequest = null;
    this.legalLinksRequest = null;
  }

  // --- Yönetim (Platform Yöneticisi) ---

  async getAdminPlans(): Promise<PlanAdmin[]> {
    const response = await this.http.get<PlanAdmin[]>({ controller: SiteContentService.CONTROLLER, action: 'admin/plans' });
    return Array.isArray(response?.data) ? response.data : [];
  }

  async updatePlan(id: string, request: UpdatePlanRequest): Promise<void> {
    await this.http.post({ controller: SiteContentService.CONTROLLER, action: `admin/plans/update/${id}` }, request);
    this.clearSiteCache();
  }

  async getAdminPages(): Promise<SitePageAdmin[]> {
    const response = await this.http.get<SitePageAdmin[]>({ controller: SiteContentService.CONTROLLER, action: 'admin/pages' });
    return Array.isArray(response?.data) ? response.data : [];
  }

  async updatePage(id: string, request: UpdateSitePageRequest): Promise<void> {
    await this.http.post({ controller: SiteContentService.CONTROLLER, action: `admin/pages/update/${id}` }, request);
    this.clearSiteCache();
  }

  async getSettings(): Promise<SiteSettings> {
    const response = await this.http.get<SiteSettings>({ controller: SiteContentService.CONTROLLER, action: 'admin/settings' });
    return response?.data ?? { contactRecipients: null };
  }

  async updateSettings(request: UpdateSiteSettingsRequest): Promise<void> {
    await this.http.post({ controller: SiteContentService.CONTROLLER, action: 'admin/settings/update' }, request);
  }
}
