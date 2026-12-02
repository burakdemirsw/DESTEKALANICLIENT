import { SupportAgentTaskKey } from '@core/models/support-agent/support-agent.models';

// Otomatik Görevler'in (Agent) ekran tanımları: görevin adı, açıklaması, kullandığı alanlar, sınırlar ve şablon yer
// tutucuları. Sınırlar ve yer tutucular API'deki SupportAgentTaskPolicy ile birlikte değişir. Metinler Türkçe kalır,
// ekranda gösterilirken çevrilir (`| t`; modül yüklenirken dil belli değildir). Yer tutucu adları ({talepNo} …) API'nin
// anahtarıdır, çevrilmez.
export const AGENT_SUBJECT_MAX_LENGTH = 200;
export const AGENT_BODY_MAX_LENGTH = 2000;
export const AGENT_MAX_RECIPIENTS = 10;
// Asistan hesabının adı / soyadı (API: SupportAgentTaskPolicy.AccountNameMaxLength)
export const AGENT_NAME_MAX_LENGTH = 50;

export interface AgentTaskPlaceholder {
    token: string;
    description: string;
}

export interface AgentTaskDefinition {
    key: SupportAgentTaskKey;
    title: string;
    icon: string;
    description: string;
    // Bekleme süresi (kullanılmıyorsa null)
    wait: { label: string; unit: string; min: number; max: number } | null;
    // Günde bir kez, seçilen saatte çalışır ve alıcı adresleri ister
    hasSchedule: boolean;
    // E-posta gönderir (konu alanı)
    hasSubject: boolean;
    // false: görev kapatılamaz, yalnız metni yönetilir
    canDisable: boolean;
    bodyLabel: string;
    placeholders: AgentTaskPlaceholder[];
}

const REQUEST_PLACEHOLDERS: AgentTaskPlaceholder[] = [
    { token: '{talepNo}', description: 'talep numarası' },
    { token: '{konu}', description: 'talebin konusu' },
    { token: '{adSoyad}', description: 'talep sahibinin adı' },
];

export const AGENT_TASK_DEFINITIONS: AgentTaskDefinition[] = [
    {
        key: 'NewRequestAck',
        title: 'Yeni talebe bilgi mesajı',
        icon: 'fa-regular fa-comment-dots',
        description:
            'Açıldığı durumda (Yeni) bekleyen ve destek ekibinden henüz yanıt almamış talebe, süre dolunca Destek Asistanı adına ' +
            'bir mesaj yazılır. Mesaj talebin durumunu değiştirmez; talep yanıt bekleyenler arasında kalır. Görev açıldıktan ' +
            'sonra açılan taleplere uygulanır.',
        wait: { label: 'Talep açıldıktan kaç dakika sonra', unit: 'dakika', min: 1, max: 120 },
        hasSchedule: false,
        hasSubject: false,
        canDisable: true,
        bodyLabel: 'Mesaj metni',
        placeholders: REQUEST_PLACEHOLDERS,
    },
    {
        key: 'ReplyReminderMail',
        title: 'Yanıt hatırlatma e-postası',
        icon: 'fa-regular fa-envelope',
        description:
            'Destek ekibi yanıtladıktan sonra müşteriden dönüş gelmezse giden hatırlatma e-postasının konusu ve metni. ' +
            'Hatırlatmanın kaç gün sonra gideceği ve otomatik tamamlama, durum bazında Talep Durumları ekranında ayarlanır.',
        wait: null,
        hasSchedule: false,
        hasSubject: true,
        canDisable: false,
        bodyLabel: 'E-posta metni',
        placeholders: [
            ...REQUEST_PLACEHOLDERS,
            { token: '{durum}', description: 'talebin durumu' },
            { token: '{otomatikTamamlanma}', description: 'otomatik tamamlanma cümlesi (kapalıysa boş kalır)' },
        ],
    },
    {
        key: 'StaleRequestDigest',
        title: 'Bekleyen talepler özeti',
        icon: 'fa-regular fa-hourglass-half',
        description:
            'Son hareketinden (son mesaj; mesaj yoksa açılış) beri belirtilen günden uzun süredir açık bekleyen talepler, günde ' +
            'bir kez aşağıdaki adreslere tek e-postada liste olarak gönderilir. Bekleyen talep yoksa e-posta gitmez.',
        wait: { label: 'Kaç günden uzun bekleyenler', unit: 'gün', min: 1, max: 365 },
        hasSchedule: true,
        hasSubject: true,
        canDisable: true,
        bodyLabel: 'E-postanın giriş metni',
        placeholders: [
            { token: '{adet}', description: 'bekleyen talep sayısı' },
            { token: '{gun}', description: 'bekleme süresi (gün)' },
        ],
    },
];

// Virgül, noktalı virgül, boşluk ya da satırla ayrılmış adresler (yinelenenler tek sayılır)
export function parseAgentRecipients(value: string | null | undefined): { addresses: string[]; invalid: string | null } {
    const addresses: string[] = [];
    let invalid: string | null = null;
    for (const part of (value ?? '').split(/[\s,;]+/).filter(Boolean)) {
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(part)) {
            invalid ??= part;
        } else if (!addresses.some(address => address.toLowerCase() === part.toLowerCase())) {
            addresses.push(part);
        }
    }
    return { addresses, invalid };
}
