import http from './http'
import type { User, UserDashboard } from '@/types/api'

export const apiUser = {
  // GET /user/dashboard — one call bundling the home page + global badges
  // (profile, hourly traffic, recent orders, nodes, announcements, unread
  // tickets, telegram status, pending order). Replaces several separate calls.
  dashboard: () => http.get<UserDashboard>('/user/dashboard'),
  // GET /user/profile — the caller's own account/traffic summary.
  profile: () => http.get<User>('/user/profile'),
  // PUT /user/profile — self-service profile update (display username).
  updateProfile: (username: string) =>
    http.put<void>('/user/profile', { username }),
  // GET /user/subscribe — the caller's subscription content. `fmt` selects the
  // render format (base64/clash/...) via the backend's ?type= query param.
  subscribe: (fmt?: string) =>
    http.get<string>('/user/subscribe', { params: fmt ? { type: fmt } : {} }),
  // GET /user/subscribe?type=raw,base64 — several formats in one request,
  // returned as a map keyed by token (e.g. { raw: "...", base64: "..." }).
  subscribeMulti: (formats: string[]) =>
    http.get<Record<string, string>>('/user/subscribe', {
      params: { type: formats.join(',') },
    }),
  // GET /user/subscribe-url — a randomized subscription share link (base URL
  // picked from the admin-configured pool, or the request origin as fallback).
  subscribeUrl: () => http.get<{ url: string; base64_url: string }>('/user/subscribe-url'),
  // POST /user/regenerate-credential — rotate the caller's VLESS credential.
  regenerateCredential: () =>
    http.post<{ credential: string }>('/user/regenerate-credential'),
  // POST /user/reset-sub-token — rotate the caller's subscription token.
  resetSubToken: () => http.post<{ sub_token: string }>('/user/reset-sub-token'),
  // Telegram link management.
  telegramStatus: (signal?: AbortSignal) =>
    http.get<{ bound: boolean; telegram_notify: boolean; available: boolean }>('/user/telegram/status', { signal }),
  // POST /user/telegram/bind — issue a one-time bind code + deep links.
  // `deep_link` is the https t.me link (with copy fallback); `tg_link` is the
  // native tg:// link that opens the Telegram app directly.
  telegramBind: () => http.post<{ code: string; deep_link: string; tg_link: string }>('/user/telegram/bind'),
  // POST /user/telegram/unbind — unlink the Telegram account.
  telegramUnbind: () => http.post<void>('/user/telegram/unbind'),
  // PUT /user/telegram/notify — toggle announcement opt-in.
  telegramNotify: (notify: boolean) => http.put<void>('/user/telegram/notify', { notify }),
  // PUT /user/reminder-channel — choose how the caller receives traffic
  // reminders. channel is "" (auto), "email", "telegram", or "none".
  setReminderChannel: (channel: string) =>
    http.put<void>('/user/reminder-channel', { channel }),
}
