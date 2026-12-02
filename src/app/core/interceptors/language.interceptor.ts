import { HttpInterceptorFn } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { currentLanguage } from '../i18n/language';

/**
 * API isteklerine seçili dili ekler (`Accept-Language: tr|en`). API hata mesajlarını ve isteğe bağlı metinleri bu
 * dilde döner. Tarayıcının kendi Accept-Language başlığı kullanılmaz: uygulamada seçilen dil ondan farklı olabilir.
 */
export const languageInterceptor: HttpInterceptorFn = (req, next) => {
  if (!req.url.startsWith(environment.apiBaseUrl)) return next(req);
  return next(req.clone({ setHeaders: { 'Accept-Language': currentLanguage() } }));
};
