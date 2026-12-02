import { HttpInterceptorFn, HttpErrorResponse } from '@angular/common/http';
import { catchError, throwError } from 'rxjs';
import { t } from '../i18n/translate';

// Durum koduna göre genel mesaj (API'nin kendi mesajı ayrıca error.error.message'dadır, seçili dilde gelir)
const STATUS_MESSAGES: Record<number, string> = {
  400: 'Geçersiz istek. Lütfen gönderilen verileri kontrol edin.',
  // Token yenileme ve oturumu kapatma authInterceptor'dadır (bu interceptor ondan önce çalışır)
  401: 'Oturum süresi doldu. Lütfen tekrar giriş yapın.',
  403: 'Bu işlem için yetkiniz bulunmamaktadır.',
  404: 'İstenen kaynak bulunamadı.',
  409: 'Çakışma hatası. Kayıt zaten mevcut olabilir.',
  422: 'İşlenemeyen veri. Lütfen girdiğiniz bilgileri kontrol edin.',
  429: 'Çok fazla istek gönderildi. Lütfen biraz bekleyin.',
  500: 'Sunucu hatası. Lütfen daha sonra tekrar deneyin.',
  502: 'Sunucuya ulaşılamıyor. Lütfen daha sonra tekrar deneyin.',
  503: 'Servis şu anda kullanılamıyor. Lütfen daha sonra tekrar deneyin.',
  0: 'Sunucuya bağlanılamıyor. İnternet bağlantınızı kontrol edin.',
};

export const httpErrorInterceptor: HttpInterceptorFn = (req, next) => {
  return next(req).pipe(
    catchError((error: HttpErrorResponse) => {
      let errorMessage: string;

      if (error.error instanceof ErrorEvent) {
        // Client-side hata
        errorMessage = t('Hata: {message}', { message: error.error.message });
      } else {
        const known = STATUS_MESSAGES[error.status];
        errorMessage = known !== undefined
          ? t(known)
          : t('Beklenmeyen bir hata oluştu. (Kod: {status})', { status: error.status });
      }

      console.error('HTTP Hatası:', {
        status: error.status,
        message: errorMessage,
        url: error.url,
        error: error.error,
      });

      return throwError(() => ({ status: error.status, message: errorMessage, error: error.error }));
    })
  );
};
