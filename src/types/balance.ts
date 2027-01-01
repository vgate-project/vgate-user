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
