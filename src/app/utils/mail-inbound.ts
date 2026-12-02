// Gelen yanıtlar (Mail Ayarları): müşterinin bildirim e-postasına verdiği yanıt, varsayılan mail hesabının gelen
// kutusundan (IMAP) dakikada bir okunup talebe mesaj olarak eklenir. Kural API'dedir (InboundMailPolicy,
// InboundMailWorker); buradaki tahmin API'deki DeriveImapAddress ile aynıdır, birlikte değişir.
import { t } from '@core/i18n/translate';

export const DEFAULT_IMAP_PORT = 993;
export const IMAP_ADDRESS_MAX_LENGTH = 200;

/** SMTP adresinden IMAP adresi (smtp.gmail.com → imap.gmail.com); tahmin edilemiyorsa boş. */
export function deriveImapAddress(smtpAddress: string | null | undefined): string | null {
    const smtp = (smtpAddress ?? '').trim().toLowerCase();
    if (!smtp) return null;
    if (smtp === 'smtp.office365.com' || smtp === 'smtp-mail.outlook.com') return 'outlook.office365.com';
    return smtp.startsWith('smtp.') ? 'imap.' + smtp.slice('smtp.'.length) : null;
}

/** Formdaki IMAP alanlarının hatası; geçerliyse boş. */
export function describeImapError(address: string | null, port: number | null): string | null {
    const value = (address ?? '').trim();
    if (value.length > IMAP_ADDRESS_MAX_LENGTH || /\s/.test(value)) return t('IMAP sunucusu geçerli bir adres olmalıdır.');
    if (port !== null && (!Number.isInteger(port) || port < 1 || port > 65535)) {
        return t('IMAP portu 1 ile 65535 arasında olmalıdır.');
    }
    return null;
}
