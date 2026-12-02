import { Component, Input } from '@angular/core';
import { t } from '@core/i18n/translate';
import { TranslatePipe } from '@core/i18n/translate.pipe';
import { SiteMockKind } from '@core/models/site/site.models';

interface MockTab {
  label: string;
  count: number;
  active?: boolean;
}

interface MockRequestRow {
  no: string;
  subject: string;
  company: string;
  application: string;
  priority: string;
  status: string;
  high?: boolean;
  unread?: boolean;
}

interface MockRoute {
  name: string;
  kind: string;
  people: string[];
}

interface MockEvent {
  /** Gün kısaltması (Pzt); gösterilirken çevrilir */
  day: string;
  time: string;
  text: string;
  by: string;
  icon: string;
}

interface MockBar {
  label: string;
  current: number;
  previous: number;
}

const LABELS: Record<SiteMockKind, string> = {
  list: 'Destek talepleri listesi',
  thread: 'Talep detayı ve yazışma',
  routing: 'Talep sorumluları ve öncelikler',
  automation: 'Hatırlatma ve otomatik tamamlama',
  report: 'Şirket bazlı rapor',
};

/**
 * Temsili ürün ekranı. Gerçek ekran görüntüsü yerine HTML ile çizilir: müşteri verisi içermez, her genişlikte
 * nettir. İçindeki şirket, kişi ve rakamlar ÖRNEKTİR; gerçek müşteri adı yazılmaz. Ekran okuyucuya tek resim
 * olarak sunulur (role="img"). Örnek metinler Türkçe anahtardır, şablonda çevrilir.
 */
@Component({
  selector: 'app-site-mock',
  imports: [TranslatePipe],
  templateUrl: './site-mock.html',
})
export class SiteMock {
  @Input({ required: true }) kind: SiteMockKind = 'list';

  get label(): string {
    return t(LABELS[this.kind]);
  }

  readonly tabs: MockTab[] = [
    { label: 'Yeni', count: 4, active: true },
    { label: 'İşleme Alındı', count: 7 },
    { label: 'Cevaplandı', count: 3 },
    { label: 'Tamamlandı', count: 128 },
  ];

  readonly rows: MockRequestRow[] = [
    {
      no: 'REQ-00214', subject: 'Fatura yazdırırken hata veriyor', company: 'Örnek Tekstil', application: 'Muhasebe',
      priority: 'Yüksek', status: 'Yeni', high: true, unread: true,
    },
    {
      no: 'REQ-00213', subject: 'Yeni kullanıcı eklenemiyor', company: 'Deneme Market', application: 'Yönetim Paneli',
      priority: 'Normal', status: 'Yeni', unread: true,
    },
    {
      no: 'REQ-00212', subject: 'Rapor Excel\'e aktarılmıyor', company: 'Örnek Lojistik', application: 'Raporlar',
      priority: 'Normal', status: 'Yeni',
    },
    {
      no: 'REQ-00211', subject: 'Sipariş ekranı yavaş açılıyor', company: 'Örnek Tekstil', application: 'Depo Yönetimi',
      priority: 'Düşük', status: 'Yeni',
    },
  ];

  readonly routes: MockRoute[] = [
    { name: 'Muhasebe', kind: 'Uygulama', people: ['AK', 'MD'] },
    { name: 'Depo Yönetimi', kind: 'Uygulama', people: ['CT'] },
    { name: 'Entegrasyon', kind: 'Kategori', people: ['MD', 'ZY'] },
    { name: 'Fatura', kind: 'Kategori', people: ['AK'] },
  ];

  readonly priorities = [
    { name: 'Yüksek', target: '4 saat' },
    { name: 'Normal', target: '1 iş günü' },
    { name: 'Düşük', target: '3 iş günü' },
  ];

  readonly events: MockEvent[] = [
    { day: 'Pzt', time: '09:12', text: 'Talep açıldı', by: 'Mehmet D.', icon: 'fa-solid fa-plus' },
    { day: 'Pzt', time: '09:22', text: '"Talebiniz alındı" mesajı gönderildi', by: 'Destek Asistanı', icon: 'fa-solid fa-robot' },
    { day: 'Pzt', time: '11:40', text: 'Durum: Cevaplandı', by: 'Ayşe K.', icon: 'fa-solid fa-reply' },
    { day: 'Per', time: '11:40', text: 'Yanıt hatırlatması gönderildi', by: 'Sistem', icon: 'fa-solid fa-bell' },
    { day: 'Cmt', time: '11:40', text: 'Talep otomatik tamamlandı', by: 'Sistem', icon: 'fa-solid fa-circle-check' },
  ];

  readonly kpis = [
    { label: 'Açılan talep', value: '142' },
    { label: 'Tamamlanan', value: '131' },
    { label: 'Ort. çözüm', value: '5 sa 12 dk' },
    { label: 'Memnuniyet', value: '4,6 / 5' },
  ];

  /** Sütun yükseklikleri (%): bu dönem ve önceki dönem */
  readonly bars: MockBar[] = [
    { label: 'Pzt', current: 92, previous: 70 },
    { label: 'Sal', current: 74, previous: 81 },
    { label: 'Çar', current: 63, previous: 58 },
    { label: 'Per', current: 81, previous: 66 },
    { label: 'Cum', current: 55, previous: 62 },
    { label: 'Cmt', current: 18, previous: 22 },
    { label: 'Paz', current: 9, previous: 12 },
  ];
}
