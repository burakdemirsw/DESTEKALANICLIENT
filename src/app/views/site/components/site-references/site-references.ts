import { Component, OnInit, inject, signal } from '@angular/core';
import { TranslatePipe } from '@core/i18n/translate.pipe';
import { SiteReference } from '@core/models/site/site.models';
import { SiteReferencesService } from '@core/services/site-references.service';

/**
 * "Bizi kullanan firmalar": Müşterilerim'de "Tanıtım sitesinde göster" işaretlenen gerçek şirketlerin logosu / adı.
 * Liste boşsa ya da alınamazsa alan hiç çizilmez (uydurma logo gösterilmez). Logosu açılmayan şirketin adı yazar.
 */
@Component({
  selector: 'app-site-references',
  imports: [TranslatePipe],
  templateUrl: './site-references.html',
})
export class SiteReferences implements OnInit {
  private readonly service = inject(SiteReferencesService);

  readonly references = signal<SiteReference[]>([]);
  // Logosu yüklenemeyen şirketler (adı yazılır)
  private readonly brokenLogos = signal<ReadonlySet<string>>(new Set());

  async ngOnInit(): Promise<void> {
    this.references.set(await this.service.getAll());
  }

  showLogo(item: SiteReference): boolean {
    return !!item.logoUrl && !this.brokenLogos().has(item.name);
  }

  onLogoError(item: SiteReference): void {
    this.brokenLogos.update(names => new Set(names).add(item.name));
  }
}
