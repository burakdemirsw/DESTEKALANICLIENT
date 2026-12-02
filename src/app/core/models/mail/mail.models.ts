// Gelen yanıtlar (IMAP): müşterinin bildirim e-postasına verdiği yanıt talebe eklenir. Alanlar isteğe bağlıdır;
// gönderilmezse (null) API ayarı değiştirmez. Sunucu boşsa SMTP adresinden tahmin edilir, port boşsa 993.
export interface MailInboundSettings {
  inboundEnabled: boolean;
  imapAddress: string | null;
  imapPort: number | null;
}

export interface CreateMailSettingRequest extends MailInboundSettings {
  userName: string;
  password: string;
  applicationPassword: string;
  smtpAddress: string;
  smtpPort: number;
  isFirst: boolean;
}

export interface UpdateMailSettingRequest extends MailInboundSettings {
  userName: string;
  password: string;
  applicationPassword: string;
  smtpAddress: string;
  smtpPort: number;
  isFirst: boolean;
  isBlocked: boolean;
}

export interface MailSetting {
  id: string;
  userName: string;
  password: string;
  applicationPassword: string;
  smtpAddress: string;
  smtpPort: number;
  isFirst: boolean;
  isBlocked: boolean;
  createdDate?: string;
  updatedDate?: string;
  // Gelen yanıtlar (eski API'de gelmez); son okuma ve son bağlantı hatası arka plan işinden
  inboundEnabled?: boolean;
  imapAddress?: string | null;
  imapPort?: number | null;
  inboundLastCheckDate?: string | null;
  inboundLastError?: string | null;
}

export interface SendMailRequest {
  mailSettingId: string;
  to: string;
  subject: string;
  body: string;
  isHtml?: boolean;
}
