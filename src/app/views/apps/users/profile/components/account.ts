import { Component, EventEmitter, Input, Output } from '@angular/core';
import { Settings } from '@/app/views/apps/users/profile/components/settings';
import { ChangePassword } from '@/app/views/apps/users/profile/components/change-password';
import { NgbNav, NgbNavContent, NgbNavItem, NgbNavLink, NgbNavOutlet } from '@ng-bootstrap/ng-bootstrap';
import { UserResponse } from '@core/models/user/user.models';
import { TranslatePipe } from '@core/i18n/translate.pipe';

// Profilim sağ kartı: bilgileri düzenleme ve şifre değiştirme sekmeleri
@Component({
  selector: 'app-account',
    imports: [
        Settings,
        ChangePassword,
        NgbNav,
        NgbNavItem,
        NgbNavLink,
        NgbNavContent,
        NgbNavOutlet,
        TranslatePipe
    ],
  template: `
      <div class="card">
          <div class="card-header card-tabs">
              <ul ngbNav #nav="ngbNav" [(activeId)]="activeId" class="nav nav-tabs card-header-tabs nav-bordered">
                  <li ngbNavItem="settings">
                      <a href="javascript:void(0);" ngbNavLink>
                          <i class="fa-solid fa-user-pen me-2"></i>{{ 'Profil Bilgileri' | t }}
                      </a>
                      <ng-template ngbNavContent>
                          <app-settings [user]="user" (profileUpdated)="profileUpdated.emit()"/>
                      </ng-template>
                  </li>
                  <li ngbNavItem="password">
                      <a href="javascript:void(0);" ngbNavLink>
                          <i class="fa-solid fa-key me-2"></i>{{ 'Şifre' | t }}
                      </a>
                      <ng-template ngbNavContent>
                          <app-change-password/>
                      </ng-template>
                  </li>
              </ul>
          </div>

          <div class="card-body">
              <div class="tab-content" [ngbNavOutlet]="nav"></div>
          </div>
      </div>
  `,
})
export class Account {
    @Input() user: UserResponse | null = null;
    @Output() profileUpdated = new EventEmitter<void>();
    activeId = 'settings';
}
