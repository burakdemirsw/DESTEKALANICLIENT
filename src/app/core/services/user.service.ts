import { Injectable, Injector } from '@angular/core';
import { Router } from '@angular/router';
import { HttpClientService } from './http-client.service';
import { ApiResponse } from '../models/api-response.model';
import { AuthStateService } from './auth-state.service';
import { UserMenuService } from './user-menu.service';
import { AuthSessionService } from './auth-session.service';
import { LoginRequest, RegisterRequest, RegisterResponse, RegisterWithCompanyRequest, RefreshTokenRequest, AuthResponse } from '../models/auth/auth.models';
import { UserResponse, UpdateUserRequest, ChangePasswordRequest, ForgotPasswordRequest, ResetPasswordWithCodeRequest } from '../models/user/user.models';

@Injectable({
  providedIn: 'root',
})
export class UserService {
  constructor(
    private httpClientService: HttpClientService,
    private router: Router,
    private injector: Injector,
    private authState: AuthStateService
  ) {}

  logout(): void {
    // Bu cihazın oturumu API'de de kapanır (yenileme token'ı bir daha geçmez)
    this.injector.get(AuthSessionService).endSession();
    localStorage.clear();
    sessionStorage.clear();
    this.authState.clearProfile();
    try {
      const userMenuService = this.injector.get(UserMenuService);
      userMenuService.clearMenus();
    } catch { /* ignore */ }
    this.router.navigate(['/auth/sign-in']).then(success => {
      if (!success) {
        window.location.href = '/auth/sign-in';
      }
    }).catch(() => {
      window.location.href = '/auth/sign-in';
    });
  }

  login(loginRequest: LoginRequest): Promise<ApiResponse<AuthResponse>> {
    return this.httpClientService.post<AuthResponse>(
      { controller: 'Auth', action: 'login' },
      loginRequest
    );
  }

  /** Açık kayıt; token dönmez (kullanıcı girişte e-postasını kodla doğrular). */
  register(registerRequest: RegisterRequest): Promise<ApiResponse<RegisterResponse>> {
    return this.httpClientService.post<RegisterResponse>(
      { controller: 'Auth', action: 'register' },
      registerRequest
    );
  }

  registerWithCompany(registerRequest: RegisterWithCompanyRequest): Promise<ApiResponse<any>> {
    return this.httpClientService.post<any>(
      { controller: 'Auth', action: 'register-with-company' },
      registerRequest
    );
  }

  refreshToken(refreshTokenRequest: RefreshTokenRequest): Promise<ApiResponse<any>> {
    return this.httpClientService.post<any>(
      { controller: 'Auth', action: 'refresh-token' },
      refreshTokenRequest
    );
  }

  /** Kullanıcı bilgilerini ID ile getirir */
  getUserById(id: string): Promise<ApiResponse<UserResponse>> {
    return this.httpClientService.get<UserResponse>(
      { controller: 'Users' },
      id
    );
  }

  /** Kullanıcı bilgilerini günceller */
  updateUser(id: string, request: UpdateUserRequest): Promise<ApiResponse<object>> {
    return this.httpClientService.post<object>(
      { controller: 'Users', action: `update/${id}` },
      request
    );
  }

  /**
   * Giriş yapan kullanıcının kendi şifresini değiştirir (mevcut şifre API'de doğrulanır). Kullanıcının diğer
   * oturumları kapanır; eski token artık geçmediği için yanıttaki yeni token hemen kaydedilir.
   */
  async changePassword(request: ChangePasswordRequest): Promise<ApiResponse<AuthResponse>> {
    const response = await this.httpClientService.post<AuthResponse>(
      { controller: 'Users', action: 'change-password' },
      request
    );
    const data = response?.data;
    if (data?.accessToken) {
      localStorage.setItem('accessToken', data.accessToken);
      if (data.refreshToken) {
        localStorage.setItem('refreshToken', data.refreshToken);
      }
      this.authState.setProfile(data);
    }
    return response;
  }

  /** Şifresini unutan kullanıcının e-postasına sıfırlama kodu gönderir (adres kayıtlı değilse de başarılı döner) */
  forgotPassword(request: ForgotPasswordRequest): Promise<ApiResponse<object>> {
    return this.httpClientService.post<object>(
      { controller: 'Auth', action: 'forgot-password' },
      request
    );
  }

  /** E-postaya gelen kodla yeni şifre belirler */
  resetPasswordWithCode(request: ResetPasswordWithCodeRequest): Promise<ApiResponse<object>> {
    return this.httpClientService.post<object>(
      { controller: 'Auth', action: 'reset-password' },
      request
    );
  }

  /** Giriş yapan kullanıcının dilini kaydeder ('tr' | 'en'); e-postalar ve sonraki girişler bu dilde olur */
  setLanguage(language: string): Promise<ApiResponse<object>> {
    return this.httpClientService.post<object>(
      { controller: 'Users', action: 'language' },
      { language }
    );
  }

  /** Kullanıcıya e-posta onay maili gönderir */
  sendConfirmMail(id: string): Promise<ApiResponse<object>> {
    return this.httpClientService.post<object>(
      { controller: 'Users', action: `send-confirm-mail/${id}` },
      {}
    );
  }
}
