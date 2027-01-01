import type { Order, PaymentMethodMode } from './order'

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
