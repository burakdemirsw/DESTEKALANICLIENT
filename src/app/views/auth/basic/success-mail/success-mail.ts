import { credits, currentYear } from '@/app/constants';
import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LogoComponent } from '@/app/components/logo/logo.component';
import { TranslatePipe } from '@core/i18n/translate.pipe';

@Component({
    selector: 'app-success-mail',
    imports: [RouterLink, LogoComponent, TranslatePipe],
    templateUrl: './success-mail.html',
    styles: ``
})
export class SuccessMail {
    currentYear = currentYear
    credits = credits
}
