import { Component, Input, type OnChanges, type SimpleChanges } from '@angular/core';
import { PasswordRuleCheck, checkPasswordRules } from '@/app/utils/password-policy';
import { TranslatePipe } from '@core/i18n/translate.pipe';

// Şifre kuralının maddelerini yazıldıkça işaretler (kural utils/password-policy.ts'te, API ile aynı).
@Component({
    selector: 'app-password-strength-bar',
    imports: [TranslatePipe],
    template: `
        <ul class="list-unstyled d-flex flex-wrap gap-2 gap-sm-3 small mt-2 mb-0" [attr.aria-label]="'Şifre kuralı' | t">
            @for (rule of rules; track rule.label) {
                <li [class]="rule.ok ? 'text-primary' : 'text-muted'">
                    <i [class]="(rule.ok ? 'fa-solid fa-circle-check' : 'fa-regular fa-circle') + ' me-1'" aria-hidden="true"></i>
                    {{ rule.label }}<span class="visually-hidden">{{ rule.ok ? (': tamam' | t) : (': eksik' | t) }}</span>
                </li>
            }
        </ul>`
})
export class PasswordStrengthBar implements OnChanges {
    @Input() password = '';
    rules: PasswordRuleCheck[] = checkPasswordRules('');

    ngOnChanges(changes: SimpleChanges): void {
        if (changes['password']) {
            this.rules = checkPasswordRules(this.password ?? '');
        }
    }
}
