/** Hata sayfaları (views/error: 400, 401, 403, 404, 408, 500). Düğmeler (Anasayfa, Geri Dön …) common.ts'tedir. */
export const EN_ERRORS: Record<string, string> = {
  // 400
  'Geçersiz İstek': 'Bad Request',
  'Gönderilen istekte bir sorun var. Adresi kontrol edip yeniden deneyin.':
    'Something is wrong with the request. Check the address and try again.',

  // 401
  'Oturum Gerekli': 'Sign-in Required',
  'Bu sayfayı görmek için giriş yapmanız gerekiyor.': 'You need to sign in to see this page.',

  // 403
  'Erişim Engellendi': 'Access Denied',
  'Bu sayfaya erişim yetkiniz bulunmamaktadır.': 'You do not have permission to access this page.',
  'Yetersiz yetki veya kısıtlı erişim ayarları nedeniyle bu sayfayı görüntüleyemezsiniz.':
    'Your role or access settings do not allow you to view this page.',

  // 404
  'Sayfa Bulunamadı': 'Page Not Found',
  'Aradığınız sayfa bulunamadı. Kaldırılmış ya da adresi yanlış yazılmış olabilir.':
    'The page you are looking for could not be found. It may have been removed, or the address may be mistyped.',

  // 408
  'İstek Zaman Aşımına Uğradı': 'Request Timeout',
  'Sunucu isteğinize zamanında yanıt veremedi. Bağlantınızı kontrol edip yeniden deneyin.':
    'The server did not respond to your request in time. Check your connection and try again.',

  // 500
  'Sunucu Hatası': 'Server Error',
  'Bizden kaynaklanan bir sorun oluştu. Biraz sonra yeniden deneyin; sorun sürerse destek ekibine haber verin.':
    'Something went wrong on our side. Please try again shortly; if the problem persists, let the support team know.',
};
