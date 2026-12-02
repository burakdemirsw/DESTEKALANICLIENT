import {Component} from '@angular/core';
import {FormsModule} from '@angular/forms';
import {UserProfile} from '@layouts/components/sidenav/components/user-profile/user-profile';
import {AppMenu} from '@layouts/components/sidenav/components/app-menu/app-menu';
import {SimplebarAngularModule} from 'simplebar-angular';
import {LayoutStoreService} from '@core/services/layout-store.service';
import {NgIcon} from '@ng-icons/core';
import {LogoComponent} from '@/app/components/logo/logo.component';
import {TranslatePipe} from '@core/i18n/translate.pipe';

@Component({
  selector: 'app-sidenav',
    imports: [
        UserProfile,
        AppMenu,
        SimplebarAngularModule,
        NgIcon,
        LogoComponent,
        FormsModule,
        TranslatePipe
    ],
  templateUrl: './sidenav.html',
})
export class Sidenav {
  searchQuery = '';

  constructor(public layout: LayoutStoreService) {
  }

  hoverSidebar() {
    this.layout.setSidenavSize(this.layout.sidenavSize === 'on-hover-active' ? 'on-hover' : 'on-hover-active')
  }

  closeSidebar() {
    const html = document.documentElement;
    html.classList.toggle('sidebar-enable')
    this.layout.hideBackdrop()
  }
}
