import { Component } from '@angular/core';
import { PushNotificationSetup } from '@app/components/push-notification-setup/push-notification-setup';
import { TranslatePipe } from '@core/i18n/translate.pipe';

/** Profilim > Telefon Bildirimleri */
@Component({
    selector: 'app-push-notification-card',
    imports: [PushNotificationSetup, TranslatePipe],
    templateUrl: './push-notification-card.html',
})
export class PushNotificationCard {}
