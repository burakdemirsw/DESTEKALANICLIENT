export interface LoginRequest {
  email: string;
  password: string;
  /** E-postası doğrulanmamış kullanıcının e-postasına gelen 6 haneli kod (API AUTH_005 döndükten sonra). */
  mailCode?: string;
  /** Şifresi kurala uymayan kullanıcının yeni şifresi (API AUTH_006 döndükten sonra). */
  newPassword?: string;
}

export interface RegisterRequest {
  name: string;
  lastName: string;
  email: string;
  password: string;
}

/** Açık kaydın yanıtı: token yoktur, kullanıcı girişte e-postasını kodla doğrular. */
export interface RegisterResponse {
  userId: string;
  email: string;
  mailVerificationRequired: boolean;
}

/**
 * Firma kaydı (oturumsuz `FirmSignup`): yeni abone firma, firmanın şirketi ve firma yöneticisi. `website` tuzak alandır:
 * formda görünmez, hep boş gider (dolu gelen istek bot sayılır).
 */
export interface FirmSignupRequest {
  firmName: string;
  name: string;
  lastName: string;
  email: string;
  password: string;
  phoneNumber?: string | null;
  website?: string | null;
}

/** Firma kaydı token vermez: kullanıcı girişte e-postasını kodla doğrular. */
export interface FirmSignupResponse {
  email: string;
  mailVerificationRequired: boolean;
}

export interface RegisterWithCompanyRequest {
  name: string;
  lastName: string;
  email: string;
  password: string;
  companyId?: string;
}

export interface RefreshTokenRequest {
  refreshToken: string;
}

export interface AuthResponse {
  userId: string;
  companyId: string | null;
  accessToken: string;
  refreshToken: string;
  expiration: string;
  name: string;
  surname: string;
  lastLoginDate: string;
  /** Hesabın dili ('tr' | 'en'; e-postalar bu dilde gider). Eski API sürümü göndermez. */
  language?: string | null;
}
