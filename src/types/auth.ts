// Public system settings consumed by the registration page.
export interface UserConfig {
  register_enabled: boolean
  register_require_invite: boolean
  register_require_email_verify: boolean
  register_email_suffix_whitelist: string[]
  captcha_enabled: boolean
  captcha_site_key: string
  site_name: string
}

export interface UserLoginResponse {
  token: string
  expires_at: string
  level: number
}

export interface UserLoginRequest {
  email: string
  password: string
  cf_turnstile_response?: string
}

export interface UserRegisterRequest {
  username: string
  email: string
  password: string
  invite_code?: string
  cf_turnstile_response?: string
}

// 201 → auto-login (data is UserLoginResponse). 202 → pending verification
// (data is { message, pending: true }).
export interface UserRegisterPending {
  message: string
  pending: boolean
}

// JwtClaims mirrors the manager's service.Claims (HS256, type=user).
export interface JwtClaims {
  type?: 'admin' | 'user'
  admin_id?: number
  role?: 'super_admin' | 'admin'
  user_id?: string
  username?: string
  level?: number
  exp?: number
  iat?: number
}
