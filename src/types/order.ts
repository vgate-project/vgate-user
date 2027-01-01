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
