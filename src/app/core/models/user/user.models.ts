import { UserLabelItem } from '../user-label/user-label.models';

export interface CreateUserRequest {
  name: string;
  lastName: string;
  email: string;
  password: string;
  gender: string;
}

/** Kendi hesabını ekleyecek kişinin e-postasına doğrulama kodu gönderme isteği. */
export interface SendOwnAccountCodeRequest {
  email: string;
}

/** E-postası kodla doğrulanan kullanıcıyı giriş yapanın şirketine ekleme isteği (şirket token'dan alınır). */
export interface CreateOwnAccountRequest extends CreateUserRequest {
  code: string;
}

export interface UpdateUserRequest {
  name: string;
  lastName: string;
  gender: string;
  isBlocked: boolean;
  photoUrl?: string | null;
  phoneNumber?: string | null;
}

/** Giriş yapan kullanıcının kendi şifresini değiştirme isteği (kullanıcı token'dan alınır). */
export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
}

/** Şifresini unutan kullanıcının e-postasına sıfırlama kodu gönderme isteği (giriş gerekmez). */
export interface ForgotPasswordRequest {
  email: string;
}

/** E-postaya gelen kodla yeni şifre belirleme isteği (giriş gerekmez). */
export interface ResetPasswordWithCodeRequest {
  email: string;
  code: string;
  newPassword: string;
}

/** Destek yöneticisinin bir kullanıcıya yeni şifre vermesi (kullanıcı adreste gider). */
export interface AdminResetPasswordRequest {
  newPassword: string;
}

export interface UserResponse {
  id: string;
  name: string | null;
  lastName: string | null;
  email: string | null;
  gender: string | null;
  lastLoginDate: string;
  isBlocked: boolean;
  isMailConfirmed: boolean | null;
  photoUrl: string | null;
  phoneNumber: string | null;
  createdDate: string;
  updatedDate: string;
  companyId?: string | null;
  companyName?: string | null;
  // Kullanıcının etiketleri (Kullanıcı Etiketleri); yalnız yöneticiye ve yalnız liste uçlarında döner
  labels?: UserLabelItem[] | null;
  // Firmanın Destek Asistanı hesabı: giriş yapamaz, kullanıcı ekranlarından değiştirilemez (Otomatik Görevler)
  isSupportAgent?: boolean;
}

/** @deprecated UserResponse kullanın */
export type User = UserResponse;
