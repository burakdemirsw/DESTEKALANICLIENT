import { credits, currentYear } from '@/app/constants';
import { Location } from '@angular/common';
import { Component, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { LogoComponent } from '@/app/components/logo/logo.component';
import { AuthStateService } from '@core/services/auth-state.service';
import { TranslatePipe } from '@core/i18n/translate.pipe';
import { errorHomeLink, goBackOrHome } from '@/app/utils/error-page';

@Component({
    selector: 'app-error-403',
    imports: [RouterLink, LogoComponent, TranslatePipe],
    templateUrl: './error-403.html',
    styles: ``
})
export class Error403 {
    private readonly location = inject(Location);
    private readonly router = inject(Router);

    readonly currentYear = currentYear;
    readonly credits = credits;
    readonly homeLink = errorHomeLink(inject(AuthStateService));

    back(): void {
        goBackOrHome(this.location, this.router, this.homeLink);
    }
}
