import {Component} from '@angular/core';
import {RouterLink} from '@angular/router';
import {appName, credits, currentYear} from '@/app/constants';
import {APP_VERSION} from '@/environments/version';
import {TranslatePipe} from '@core/i18n/translate.pipe';

@Component({
  selector: 'app-footer',
  imports: [RouterLink, TranslatePipe],
  templateUrl: './footer.html'
})
export class Footer {
  currentYear = currentYear;
  appName = appName;
  credits = credits;
  appVersion = APP_VERSION;
}
