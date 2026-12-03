// Geliştirici API'sinin dokümanı (API Dokümanı sayfası). API'deki PublicRequestsController ve PublicApiDtos ile
// birlikte değişir. Metinler Türkçedir, sayfada çevrilir (i18n/en/developer.ts).

export interface ApiDocField {
    name: string;
    description: string;
}

export interface ApiDocEndpoint {
    id: string;
    method: 'GET' | 'POST';
    path: string;
    title: string;
    description: string;
    parameters: ApiDocField[];
    /** Örnek istekte adresin sonuna eklenen kısım */
    query?: string;
    body?: string;
    /** Boşsa yanıt dosyanın kendisidir */
    response?: string;
}

const REQUESTS_PATH = '/public/v1/requests';

const SAMPLE_REQUEST = `{
  "id": "3f0c…",
  "requestNo": "REQ-2026-00042",
  "subject": "Fatura yazdırılamıyor",
  "description": "Yazdır düğmesi yanıt vermiyor.",
  "statusId": "8a1d…",
  "statusName": "Cevaplandı",
  "priorityName": "Normal",
  "categoryName": "Hata",
  "applicationName": "Muhasebe",
  "applicationAreaName": null,
  "companyName": "Örnek A.Ş.",
  "requesterName": "Ayşe Yılmaz",
  "assigneeName": "Mehmet Kaya",
  "pageUrl": null,
  "isClosed": false,
  "createdDate": "2026-12-03T10:15:00+03:00",
  "updatedDate": "2026-12-03T11:02:00+03:00",
  "closedDate": null,
  "lastMessageDate": "2026-12-03T11:02:00+03:00"
}`;

const SAMPLE_MESSAGE = `{
  "id": "b72e…",
  "message": "Tarayıcıyı yenileyip tekrar dener misiniz?",
  "senderName": "Mehmet Kaya",
  "isFromSupport": true,
  "fileName": null,
  "fileType": null,
  "createdDate": "2026-12-03T11:02:00+03:00"
}`;

const SAMPLE_REPLY = `{
  "id": "c91a…",
  "message": "Merhaba, sorun devam ediyor.",
  "senderName": "Ayşe Yılmaz",
  "isFromSupport": false,
  "fileName": null,
  "fileType": null,
  "createdDate": "2026-12-03T11:20:00+03:00"
}`;

const indent = (text: string, spaces: number): string => text.replace(/\n/g, `\n${' '.repeat(spaces)}`);

export const API_DOC_ENDPOINTS: ApiDocEndpoint[] = [
    {
        id: 'list',
        method: 'GET',
        path: REQUESTS_PATH,
        title: 'Talepleri listele',
        description: 'Anahtarın görebildiği talepler, son değişen üstte.',
        parameters: [
            { name: 'page', description: 'Sayfa numarası (varsayılan 1).' },
            { name: 'pageSize', description: 'Sayfadaki talep sayısı (varsayılan 50, en çok 100).' },
            { name: 'search', description: 'Talep numarası, konu ya da açıklamada arar.' },
            { name: 'statusId', description: 'Yalnız bu durumdaki talepler (talepteki statusId değeri).' },
            { name: 'changedSince', description: 'Bu andan sonra açılan, değişen ya da mesaj alan talepler (UTC, örn. 2026-12-03T08:00:00Z).' },
        ],
        query: '?page=1&pageSize=50&changedSince=2026-12-03T08:00:00Z',
        response: `{
  "statusCode": 200,
  "data": {
    "items": [
      ${indent(SAMPLE_REQUEST, 6)}
    ],
    "pageNumber": 1,
    "pageSize": 50,
    "totalCount": 1,
    "totalPages": 1,
    "hasPreviousPage": false,
    "hasNextPage": false
  }
}`,
    },
    {
        id: 'detail',
        method: 'GET',
        path: `${REQUESTS_PATH}/{id}`,
        title: 'Talep detayı',
        description: 'Talebin bilgileri ve yazışması. İç notlar dönmez.',
        parameters: [{ name: 'id', description: 'Listedeki talebin id değeri.' }],
        response: `{
  "statusCode": 200,
  "data": {
    "request": ${indent(SAMPLE_REQUEST, 4)},
    "messages": [
      ${indent(SAMPLE_MESSAGE, 6)}
    ]
  }
}`,
    },
    {
        id: 'reply',
        method: 'POST',
        path: `${REQUESTS_PATH}/{id}/messages`,
        title: 'Talebi yanıtla',
        description: 'Yanıt, anahtarın kullanıcısı adına yazılır; talebin durumu ve bildirimler paneldeki gibi işler. Tamamlanmış ya da iptal edilmiş talebe yazılamaz.',
        parameters: [
            { name: 'id', description: 'Listedeki talebin id değeri.' },
            { name: 'message', description: 'Yanıtın metni (zorunlu).' },
        ],
        body: '{"message":"Merhaba, sorun devam ediyor."}',
        response: `{
  "statusCode": 201,
  "data": ${indent(SAMPLE_REPLY, 2)}
}`,
    },
    {
        id: 'file',
        method: 'GET',
        path: `${REQUESTS_PATH}/{id}/files/{messageId}`,
        title: 'Eki indir',
        description: 'Talep detayında fileName değeri dolu olan mesajın dosyası. Yanıt JSON değil, dosyanın kendisidir.',
        parameters: [
            { name: 'id', description: 'Listedeki talebin id değeri.' },
            { name: 'messageId', description: 'Dosyanın bağlı olduğu mesajın id değeri.' },
        ],
    },
];

export const API_DOC_ERRORS: ApiDocField[] = [
    { name: '401 API_KEY_001', description: 'Key ya da secret hatalı, anahtar silinmiş ya da kullanıcısının yetkisi değişmiş.' },
    { name: '403', description: 'Talep anahtarın kapsamında değil.' },
    { name: '404', description: 'Talep, mesaj ya da dosya bulunamadı.' },
    { name: '409 API_KEY_006', description: 'Talep tamamlanmış ya da iptal edilmiş; yanıt eklenemez.' },
    { name: '429 RATE_LIMIT_001', description: 'Dakikalık sınır aşıldı; Retry-After başlığındaki saniye kadar bekleyin.' },
    { name: '429 API_KEY_007', description: 'Günlük sınır doldu; gece yarısı sıfırlanır.' },
    { name: '429 USER_REQUEST_MESSAGE_001', description: 'Aynı talebe kısa süre içinde ikinci yanıt gönderildi; birkaç saniye sonra yeniden deneyin.' },
];

/** Uç için çalıştırılabilir curl örneği. */
export function apiDocCurl(baseUrl: string, endpoint: ApiDocEndpoint): string {
    const parts = [
        `curl "${baseUrl}${endpoint.path}${endpoint.query ?? ''}"`,
        '-H "X-Api-Key: dak_..."',
        '-H "X-Api-Secret: das_..."',
    ];
    if (endpoint.body) parts.push('-H "Content-Type: application/json"', `-d '${endpoint.body}'`);
    if (!endpoint.response) parts.push('-OJ');
    return parts.join(' \\\n  ');
}
