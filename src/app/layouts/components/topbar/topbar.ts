import {Component} from '@angular/core';
import {NgIcon} from '@ng-icons/core';
import {LayoutStoreService} from '@core/services/layout-store.service';
import {LogoComponent} from '@/app/components/logo/logo.component';
import {UserProfile} from '@layouts/components/topbar/components/user-profile/user-profile';
import {NotificationBell} from '@app/components/notification-bell/notification-bell';
import {LanguageSwitcher} from '@app/components/language-switcher/language-switcher';

@Component({
    selector: 'app-topbar',
    imports: [
        NgIcon,
        LogoComponent,
        UserProfile,
        NotificationBell,
        LanguageSwitcher,
    ],
    templateUrl: './topbar.html'
})
export class Topbar {
    constructor(public layout: LayoutStoreService) {
    }

    toggleSidebar() {

        const html = document.documentElement;
        const currentSize = html.getAttribute('data-sidenav-size');
        const savedSize = this.layout.sidenavSize;

        if (currentSize === 'offcanvas') {
            html.classList.toggle('sidebar-enable')
            this.layout.showBackdrop()
        } else if (savedSize === 'compact') {
            this.layout.setSidenavSize(currentSize === 'compact' ? 'condensed' : 'compact', false);
        } else {
            this.layout.setSidenavSize(currentSize === 'condensed' ? 'default' : 'condensed');
        }
    }

}
