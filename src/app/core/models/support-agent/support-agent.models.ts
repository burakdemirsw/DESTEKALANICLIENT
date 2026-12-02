// Agent hesabının ("Destek Asistanı") zamanlı görevleri (API: SupportAgent). Alanların hangi görevde kullanıldığı
// utils/support-agent-task.ts'tedir; görevde kullanılmayan alan null döner.
export type SupportAgentTaskKey = 'NewRequestAck' | 'ReplyReminderMail' | 'StaleRequestDigest';

export interface SupportAgentTaskResponse {
    key: SupportAgentTaskKey;
    isEnabled: boolean;
    // NewRequestAck: dakika, StaleRequestDigest: gün
    waitValue: number | null;
    // Günlük görevin çalıştığı saat (0–23)
    runHour: number | null;
    // E-posta konusu (şablon); e-posta göndermeyen görevde null
    subject: string | null;
    // Mesaj / e-posta metni (şablon); kaydedilmemişse varsayılan metin
    body: string;
    // Alıcı e-posta adresleri (virgülle ayrılmış)
    recipients: string | null;
    lastRunDate: string | null;
    updatedDate: string | null;
}

export interface SupportAgentTasksResponse {
    // Hesabın adı soyadı (talepteki otomatik mesajlar bu adla görünür)
    agentName: string;
    // false: Agent hesabı veritabanında yok; talebe mesaj yazan görev çalışmaz
    agentReady: boolean;
    tasks: SupportAgentTaskResponse[];
    // Hesabın kendisi (yoksa null; eski API'de alan gelmez)
    agent?: SupportAgentAccountResponse | null;
}

// Destek Asistanı hesabı: firmanın kendi şirketinin kullanıcısı (şirket henüz yoksa boş). Giriş yapamaz, rolü yoktur.
export interface SupportAgentAccountResponse {
    name: string;
    lastName: string;
    companyId: string | null;
    companyName: string | null;
}

// Hesabın adı ve soyadı (ikisi de zorunlu); hesap yoksa API açar
export interface SaveSupportAgentAccountRequest {
    name: string;
    lastName: string;
}

// Görevin tüm alanları birlikte gider; boş konu / metin varsayılana döner
export interface SaveSupportAgentTaskRequest {
    isEnabled: boolean;
    waitValue: number | null;
    runHour: number | null;
    subject: string | null;
    body: string | null;
    recipients: string | null;
}

// Durum bilgilendirme e-postası: kuyruğa alındı mı (talep sahibinin adresi yoksa / hesabı engelliyse false)
export interface StatusInfoMailResponse {
    mailQueued: boolean;
}
