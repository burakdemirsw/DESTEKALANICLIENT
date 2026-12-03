import {Component, OnDestroy, OnInit} from '@angular/core';
import {VerticalLayout} from '@layouts/vertical-layout/vertical-layout';
import {HorizontalLayout} from '@layouts/horizontal-layout/horizontal-layout';
import {LayoutStoreService} from '@core/services/layout-store.service';
import {RequestActivityNotifierService} from '@core/services/request-activity-notifier.service';
import {PushNotificationsService} from '@core/services/push-notifications.service';
import {OwnAccountPrompt} from '@app/components/own-account-prompt/own-account-prompt';
import {IdleScreensaver} from '@app/components/idle-screensaver/idle-screensaver';
import {GuidedTourOverlay} from '@app/components/guided-tour/guided-tour';

@Component({
    selector: 'app-main-layout',
    imports: [
        VerticalLayout,
        HorizontalLayout,
        OwnAccountPrompt,
        IdleScreensaver,
        GuidedTourOverlay,
    ],
    templateUrl: './main-layout.html',
})
export class MainLayout implements OnInit, OnDestroy {
    constructor(
        public layout: LayoutStoreService,
        private requestActivityNotifier: RequestActivityNotifierService,
        private pushNotifications: PushNotificationsService,
    ) {
    }

    // Oturum açıkken talep olayları (yeni yanıt, yeni talep vb.) her sayfada bildirilir
    ngOnInit(): void {
        this.requestActivityNotifier.start();
        // Telefon bildirimleri açıksa cihaz bu oturuma bağlanır (giriş yeni oturum açar)
        this.pushNotifications.sync();
    }

    ngOnDestroy(): void {
        this.requestActivityNotifier.stop();
    }
}
