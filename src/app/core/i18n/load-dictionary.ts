import { AppLanguage } from './language';
import { setDictionary } from './translate';

/**
 * Dilin sözlüğünü yükler. İngilizce sözlük ayrı JS parçasıdır (dynamic import): Türkçe kullanan onu hiç indirmez.
 * Yüklenemezse sayfa Türkçe metinlerle açılır.
 */
export async function loadDictionary(language: AppLanguage): Promise<void> {
  if (language === 'tr') {
    setDictionary(null);
    return;
  }

  try {
    const module = await import('@/app/i18n/en');
    setDictionary(module.EN);
  } catch {
    setDictionary(null);
  }
}
