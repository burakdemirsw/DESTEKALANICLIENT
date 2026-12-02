import Swal from 'sweetalert2';
import { getNotificationIcon } from './request-notification.utils';
import { t } from '@core/i18n/translate';

// Talep olayının köşede (sağ üst) çıkan anlık bildirimi. Görünümü src/assets/scss/components/_notification-toast.scss'te.
// Başlık ve metin düz metin olarak basılır (kişi adı, mesaj önizlemesi HTML olarak yorumlanmaz).

export interface NotificationToastOptions {
    // Bildirim / olay türü (simge buna göre seçilir: message, status, created...)
    type: string;
    title: string;
    text?: string;
    // Verilirse bildirimde düğme gösterilir (örn. "Talebi Aç")
    actionText?: string;
    timer: number;
}

// Düğmeye basılırsa true döner; kapatılınca ya da süre dolunca false
export async function showNotificationToast(options: NotificationToastOptions): Promise<boolean> {
    const result = await Swal.fire({
        toast: true,
        position: 'top-end',
        icon: 'info',
        iconHtml: `<i class="fa-solid ${getNotificationIcon(options.type)}" aria-hidden="true"></i>`,
        titleText: options.title,
        text: options.text || undefined,
        showConfirmButton: !!options.actionText,
        confirmButtonText: options.actionText,
        buttonsStyling: false,
        showCloseButton: true,
        closeButtonAriaLabel: t('Kapat'),
        timer: options.timer,
        timerProgressBar: true,
        customClass: {
            popup: 'notification-toast',
            confirmButton: 'btn btn-sm btn-primary',
        },
    });
    return result.isConfirmed;
}
