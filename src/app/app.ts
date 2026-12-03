import {Component, inject, OnInit} from '@angular/core';
import {ActivatedRoute, NavigationEnd, Router, RouterOutlet} from '@angular/router';
import * as tablerIcons from '@ng-icons/tabler-icons';
import * as tablerIconsFill from '@ng-icons/tabler-icons/fill';
import {provideIcons} from '@ng-icons/core';
import {Title} from '@angular/platform-browser';
import {filter, map, mergeMap} from 'rxjs/operators';
import {provideFlatpickrDefaults} from 'angularx-flatpickr';
import { NgxSpinnerComponent } from 'ngx-spinner';
import { SeoService } from '@core/services/seo.service';
import { PushNotificationsService } from '@core/services/push-notifications.service';
import { LanguageSwitcher } from '@app/components/language-switcher/language-switcher';
import { TranslatePipe } from '@core/i18n/translate.pipe';
import { t } from '@core/i18n/translate';

@Component({
    selector: 'app-root',
    imports: [RouterOutlet, NgxSpinnerComponent, LanguageSwitcher, TranslatePipe],
    templateUrl: './app.html',
    styleUrl: './app.scss',
    providers: [provideFlatpickrDefaults()],
    viewProviders: [provideIcons({...tablerIcons, ...tablerIconsFill})]
})
export class App implements OnInit {
    private titleService = inject(Title)
    private router = inject(Router)
    private activatedRoute = inject(ActivatedRoute)
    private seo = inject(SeoService)
    private pushNotifications = inject(PushNotificationsService)

    /** Giriş / kayıt sayfalarında ortak üst bilgi yok: dil seçici sağ üstte sabit durur */
    showAuthLanguageSwitcher = false

    ngOnInit(): void {
        this.pushNotifications.listenForOpen();
        this.router.events
            .pipe(
                filter(event => event instanceof NavigationEnd),
                map(() => {
                    let route = this.activatedRoute;
                    while (route.firstChild) {
                        route = route.firstChild;
                    }
                    return route;
                }),
                mergeMap(route => route.data)
            )
            .subscribe(data => {
                this.showAuthLanguageSwitcher = this.router.url.startsWith('/auth/');
                if (data['title']) {
                    this.titleService.setTitle(t(data['title']) +
                        ' | Destek Alanı');
                }
                // Tanıtım sayfaları (site: true) başlık ve açıklamayı kendisi verir; panel, giriş ve hata sayfaları
                // arama motoruna kapatılır
                if (!data['site']) {
                    this.seo.reset();
                }
            });
    }
}

