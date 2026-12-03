import { Component, OnInit } from '@angular/core';
import { ProfileCard } from '@/app/views/apps/users/profile/components/profile-card';
import { Account } from '@/app/views/apps/users/profile/components/account';
import { PushNotificationCard } from '@app/components/push-notification-card/push-notification-card';
import { UserService } from '@core/services/user.service';
import { AuthStateService } from '@core/services/auth-state.service';
import { UserResponse } from '@core/models/user/user.models';
import { describeHttpError, showToast } from '@/app/utils/feedback';
import { t } from '@core/i18n/translate';
import { TranslatePipe } from '@core/i18n/translate.pipe';

@Component({
  selector: 'app-profile',
    imports: [
        ProfileCard,
        Account,
        PushNotificationCard,
        TranslatePipe
    ],
  templateUrl: './profile.html',
  styleUrl: './profile.scss'
})
export class Profile implements OnInit {
  user: UserResponse | null = null;
  loading = true;
  sendingMail = false;

  constructor(
    private userService: UserService,
    private authState: AuthStateService
  ) {}

  async ngOnInit(): Promise<void> {
    await this.loadProfile();
  }

  // Yükleniyor durumu yalnız ilk açılışta gösterilir; kayıttan sonraki yenileme açık sekmeyi kapatmaz
  async loadProfile(): Promise<void> {
    const firstLoad = !this.user;
    if (firstLoad) this.loading = true;
    try {
      const userId = this.authState.profile?.userId;
      if (!userId) return;
      const response = await this.userService.getUserById(userId);
      if (response.isSuccess && response.data) {
        this.user = response.data;
      }
    } catch (err) {
      if (!firstLoad) showToast('error', describeHttpError(err) || t('Profil bilgileri yenilenemedi.'));
    } finally {
      this.loading = false;
    }
  }

  async sendConfirmMail(): Promise<void> {
    if (!this.user || this.sendingMail) return;
    this.sendingMail = true;
    try {
      await this.userService.sendConfirmMail(this.user.id);
      showToast('success', t('Onay maili gönderildi.'));
      await this.loadProfile();
    } catch (err) {
      showToast('error', describeHttpError(err) || t('Onay maili gönderilemedi.'));
    } finally {
      this.sendingMail = false;
    }
  }

  onProfileUpdated(): void {
    this.loadProfile();
  }
}
