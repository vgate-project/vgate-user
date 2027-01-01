// User mirrors model.User's JSON-serialized fields (manager/internal/model/user.go).
export interface User {
  id: string // stable internal PK (NOT the VLESS credential)
  credential: string // rotatable VLESS UUID in the subscription link / node push
  current_product_id?: string // currently active plan id (traffic packages are add-ons, never the current product)
  current_product_name?: string // display name of current_product_id (populated by backend)
  email: string
  username?: string | null
  sub_token: string // share-URL credential
  level: number
  expire_at?: string | null
  quota_bytes: number // -1 = unlimited, 0 = no quota, >0 = capped (bytes) — base plan quota
  traffic_quota_bytes?: number // active traffic-package / redemption bonus (added on top of base)
  // package_used_bytes is the traffic already charged to traffic packages /
  // redemption grants (persists across base-plan resets).
  package_used_bytes?: number
  // traffic_grants lists the user's active grants with per-grant
  // remaining traffic (quota_bytes - used_bytes).
  traffic_grants?: TrafficGrantView[]
  quota_reset_enabled: boolean // participates in global monthly reset (day from system config)
  up_total: number
  down_total: number
  last_traffic_at?: string | null
  enabled: boolean
  email_verified?: boolean // whether the user proved ownership of Email
  has_password?: boolean // derived: whether the user has a password set
  // Telegram link state (manager/internal/model/user.go). telegram_id is
  // not exposed; only the derived link flag and the notification opt-in.
  telegram_bound?: boolean
  telegram_notify?: boolean
  // reminder_channel selects how the user receives traffic reminders:
  // "" (auto), "email", "telegram", or "none". Mirrors model.User.ReminderChannel.
  reminder_channel?: string
  // Per-user speed cap (bytes/sec, 0 = unlimited). Effective cap is the
  // minimum of this and the node's global limit; sourced from the active plan.
  speed_limit_up_bps?: number
  speed_limit_down_bps?: number
  // Wallet balance in cents (general ledger, spendable on any future purchase).
  balance_cents?: number
  created_at: string
  updated_at: string
}

// TrafficGrantView mirrors model.TrafficGrant for the profile / user-detail
// responses: each active grant's total and consumed traffic.
export interface TrafficGrantView {
  id: string
  source: 'traffic_package' | 'redemption'
  source_id?: string
  name?: string // denormalized display label (package name or redemption code)
  quota_bytes: number // total granted
  used_bytes: number // consumed so far (FIFO across grants)
  granted_at?: string // when the grant (order/redemption) was applied
}

export interface UserProfile {
  id: string
  email: string
  username?: string
  level: number
  expire_at?: string
  quota_bytes: number
  traffic_quota_bytes?: number
  quota_reset_enabled: boolean
  up_total: number
  down_total: number
  enabled: boolean
  email_verified?: boolean
  max_invites?: number
  created_at: string
  updated_at: string
}
