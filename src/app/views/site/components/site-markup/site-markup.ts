import { NgTemplateOutlet } from '@angular/common';
import { Component, Input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MarkupBlock, parseSiteMarkup } from '@/app/utils/site-markup';

/**
 * Veritabanından gelen sayfa metnini (utils/site-markup.ts biçimi) çizer. HTML basılmaz; bağlantılar site içinde
 * routerLink, dışarıda yeni sekme olur. Yönetim ekranındaki önizleme de bunu kullanır.
 */
@Component({
  selector: 'app-site-markup',
  imports: [NgTemplateOutlet, RouterLink],
  templateUrl: './site-markup.html',
})
export class SiteMarkup {
  blocks: MarkupBlock[] = [];

  @Input() set text(value: string | null | undefined) {
    this.blocks = parseSiteMarkup(value);
  }
}
