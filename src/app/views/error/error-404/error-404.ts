import { credits, currentYear } from '@/app/constants';
import { Location } from '@angular/common';
import { Component, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { LogoComponent } from '@/app/components/logo/logo.component';
import { AuthStateService } from '@core/services/auth-state.service';
import { TranslatePipe } from '@core/i18n/translate.pipe';
import { errorHomeLink, goBackOrHome } from '@/app/utils/error-page';

/** Bulunamayan sayfa: /error/404'te ve tanımsız her adreste (app.routes.ts sonundaki '**') açılır. */
@Component({
    selector: 'app-error-404',
    imports: [RouterLink, LogoComponent, TranslatePipe],
    templateUrl: './error-404.html',
    styles: ``
})
export class Error404 {
    private readonly location = inject(Location);
    private readonly router = inject(Router);

    readonly currentYear = currentYear;
    readonly credits = credits;
    readonly homeLink = errorHomeLink(inject(AuthStateService));

    back(): void {
        goBackOrHome(this.location, this.router, this.homeLink);
    }
}
