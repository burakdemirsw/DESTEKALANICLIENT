import { HttpInterceptorFn, HttpRequest } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, from, switchMap, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthSessionService } from '../services/auth-session.service';

// Oturum gerektirmeyen giriş uçları: token yenilenmez, 401 (hatalı şifre vb.) oturumu kapatmaz
const ANONYMOUS_AUTH_ACTIONS = ['login', 'register', 'refresh-token', 'logout', 'forgot-password', 'reset-password', 'register-with-invitation', 'invitation-preview'];

function isAnonymousAuthCall(url: string): boolean {
  const path = url.split('?')[0];
  return ANONYMOUS_AUTH_ACTIONS.some(action => path.endsWith(`/Auth/${action}`));
}

function withToken(req: HttpRequest<unknown>, token: string | null): HttpRequest<unknown> {
  return token ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req;
}

/**
 * API isteğine erişim token'ını ekler. Token'ın süresi dolduysa önce yenilenir; istek yine 401 alırsa (şifre değişti
 * vb.) bir kez yenilenip tekrarlanır. Yenilenemezse oturum kapanır ve giriş sayfası açılır.
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const session = inject(AuthSessionService);
  const router = inject(Router);

  if (!req.url.startsWith(environment.apiBaseUrl) || isAnonymousAuthCall(req.url)) {
    return next(withToken(req, session.accessToken));
  }

  return from(session.getValidAccessToken()).pipe(
    switchMap(token => next(withToken(req, token ?? session.accessToken))),
    catchError((err: { status?: number }) => {
      if (err?.status !== 401) return throwError(() => err);

      return from(session.refresh()).pipe(
        switchMap(refreshed => {
          if (!refreshed) {
            expireSession(router);
            return throwError(() => err);
          }
          return next(withToken(req, session.accessToken));
        })
      );
    })
  );
};

function expireSession(router: Router): void {
  localStorage.clear();
  sessionStorage.clear();
  if (!router.url.startsWith('/auth/')) {
    router.navigate(['/auth/sign-in']);
  }
}
