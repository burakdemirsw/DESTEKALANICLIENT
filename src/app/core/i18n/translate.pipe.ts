import { Pipe, PipeTransform } from '@angular/core';
import { t, TranslateParams } from './translate';

/**
 * Şablonda çeviri: {{ 'Kaydet' | t }}, [placeholder]="'Ara...' | t", {{ 'Talep {no}' | t: { no: item.requestNo } }}.
 * Dil sayfa açıkken değişmediği için saf (pure) pipe yeterlidir.
 */
@Pipe({ name: 't' })
export class TranslatePipe implements PipeTransform {
  transform(text: string | null | undefined, params?: TranslateParams): string {
    return text ? t(text, params) : '';
  }
}
