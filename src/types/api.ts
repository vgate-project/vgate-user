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

// ChangePlanRequest is the body for POST /user/change-plan.
export interface ChangePlanRequest {
  plan_id: string
  plan_price_id: string
  platform?: string // chosen payment gateway for the top-up; optional
}

// ChangePlanResult is returned by POST /user/change-plan (and GET
// /user/change-plan/preview, where the order/pay fields are omitted). All
// changes take effect immediately; when paid is true the wallet fully covered
// the net charge and the effect is already applied. For a preview, paid is
// false and only credit_cents / net_charge_cents carry meaning.
export interface ChangePlanResult {
  order?: Order
  pay_url: string
  pay_mode?: PaymentMethodMode
  paid: boolean
  credit_cents: number // old plan's remaining value credited to the wallet
  net_charge_cents: number // net amount charged (to wallet or gateway; negative = refund)
  immediate: boolean
  wallet_used_cents?: number // wallet amount applied to this switch
  wallet_remaining_cents?: number // wallet balance left after this switch
}

// BalanceLedgerEntry mirrors a single wallet ledger row (model.BalanceTransaction).
export interface BalanceLedgerEntry {
  id: string
  type: 'credit' | 'debit'
  amount_cents: number
  reason: string
  ref_order_id?: string
  balance_after: number
  remark?: string
  created_at: string
}

// BalanceResponse mirrors GET /user/balance.
export interface BalanceResponse {
  balance_cents: number
  ledger: BalanceLedgerEntry[]
  total: number
  page: number
  page_size: number
}

// PlanPrice mirrors model.PlanPrice (manager/internal/model/plan_price.go).
export interface PlanPrice {
  period: string // month | quarter | half_year | year
  price: number // cents (server truth)
  duration_days: number
  sort: number
  enabled: boolean
}

// Plan mirrors model.Plan (manager/internal/model/plan.go). Pricing lives in
// the nested prices list (one entry per billing period).
export interface Plan {
  id: string
  name: string
  quota_bytes: number
  description: string
  level: number
  enabled: boolean
  allow_renew_off_shelf?: boolean
  prices?: PlanPrice[]
  created_at: string
  updated_at: string
}

// TrafficPackage mirrors model.TrafficPackage (manager/internal/model/traffic_package.go).
export interface TrafficPackage {
  id: string
  name: string
  price: number // cents
  quota_bytes: number
  description: string
  enabled: boolean
  created_at: string
  updated_at: string
}

// Order mirrors model.Order (manager/internal/model/order.go).
export interface Order {
  id: string
  user_id: string
  kind: string // plan | traffic
  plan_id?: string
  plan_price_id?: string
  period?: string
  duration_days: number
  traffic_package_id?: string
  amount: number // cents, copied from source
  status: string // pending | paid | closed
  out_trade_no: string
  trade_no?: string // gateway-assigned transaction id
  platform?: string // payment gateway: alipay | wechat | stripe | paypal | apple | manual | balance
  paid_at?: string | null
  expired_at?: string | null
  created_at: string
  updated_at: string
}

// Order kind constants.
export const OrderKindPlan = 'plan'
export const OrderKindTraffic = 'traffic'

export interface CreateOrderRequest {
  kind: string // "plan" | "traffic"
  plan_id?: string // required when kind=plan
  plan_price_id?: string // required when kind=plan
  traffic_package_id?: string // required when kind=traffic
  platform?: string // payment gateway; when empty the server picks the first enabled, configured channel
}

export interface CreateOrderResponse {
  order: Order
  pay_url: string
  // How to present pay_url to the user: "redirect" (open in browser),
  // "qr" (render pay_url as a QR code to scan, e.g. wechat NATIVE), or
  // "iap" (an in-app purchase completed inside a native app, e.g. Apple).
  pay_mode?: PaymentMethodMode
  paid: boolean // true when the wallet fully covered the order (no gateway step)
  // Wallet balance applied to this order and the balance remaining after the
  // debit. Populated whenever the wallet is used, so the UI can tell the user
  // the wallet auto-paid instead of the gateway they selected.
  wallet_used_cents?: number
  wallet_remaining_cents?: number
}

// Payment channel mode returned by GET /user/payment-methods.
export type PaymentMethodMode = 'redirect' | 'qr' | 'iap'

// A payment channel surfaced to the user for the method picker.
export interface PaymentMethodInfo {
  platform: string
  label: string
  mode: PaymentMethodMode
  enabled: boolean
  configured: boolean
}

// UserNode mirrors dto.UserNodeView (manager/internal/api/dto/dto.go).
export interface UserNode {
  id: string
  name: string
  address: string
  port: number
  enabled: boolean
  online: boolean
  last_seen_at?: string | null
  traffic_multiplier?: number
}

// UserTrafficRecord mirrors service.UserTrafficRecord
// (manager/internal/service/traffic.go): one per-node-per-hour traffic detail
// row — the raw (un-multiplied) bytes reported that hour, the multiplier in
// effect when they were written, and the billed bytes charged against quota.
export interface UserTrafficRecord {
  hour: string // ISO time (UTC, truncated to hour)
  node_id: string
  node_name: string
  up_total: number
  down_total: number
  multiplier: number
  up_billed: number
  down_billed: number
}

// HourlyStat mirrors dto.HourlyStat (manager/internal/api/dto/dto.go).
export interface HourlyStat {
  hour: string // ISO time (UTC, truncated to hour)
  up: number
  down: number
}

// TrafficTotals / BucketStat / NodeUsage / TrafficStats mirror
// service.TrafficStats (manager/internal/service/traffic.go): aggregated usage
// over a range — totals for the summary cards, a zero-filled hour/day series
// for the trend chart, and a per-node breakdown.
export interface TrafficTotals {
  up: number
  down: number
  up_billed: number
  down_billed: number
}

export interface BucketStat {
  bucket: string // ISO time: UTC hour bucket or UTC day start
  up: number
  down: number
}

export interface NodeUsage {
  node_id: string
  node_name: string
  up: number
  down: number
  share: number // fraction of total up+down, 0..1
}

export interface TrafficStats {
  from: string
  to: string
  bucket: 'hour' | 'day'
  totals: TrafficTotals
  series: BucketStat[]
  by_node: NodeUsage[]
}

// Page is the generic paginated-list envelope returned by list endpoints.
export interface Page<T> {
  items: T[]
  total: number
  page: number
  page_size: number
}

// UserDashboard is the single payload returned by GET /user/dashboard, bundling
// the user home page and global badge data (previously several endpoints).
export interface UserDashboard {
  profile: User
  hourly_traffic: HourlyStat[]
  recent_orders: Page<Order>
  nodes: UserNode[]
  announcements: import('@/types').Announcement[]
  unread_tickets: number
  telegram_status: { bound: boolean; telegram_notify: boolean; available: boolean }
  pending_order: Order | null
}
