import { credits, currentYear } from '@/app/constants';
import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LogoComponent } from '@/app/components/logo/logo.component';
import { AuthStateService } from '@core/services/auth-state.service';
import { TranslatePipe } from '@core/i18n/translate.pipe';
import { errorHomeLink } from '@/app/utils/error-page';

@Component({
    selector: 'app-error-500',
    imports: [RouterLink, LogoComponent, TranslatePipe],
    templateUrl: './error-500.html',
    styles: ``
})
export class Error500 {
    readonly currentYear = currentYear;
    readonly credits = credits;
    readonly homeLink = errorHomeLink(inject(AuthStateService));

    reload(): void {
        window.location.reload();
    }
}
