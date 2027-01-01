export interface InviteCode {
  id: string
  code: string
  created_by_user_id?: string | null
  created_by_admin_id?: number | null
  note?: string
  max_uses: number
  used_count: number
  expires_at?: string | null
  created_at: string
  updated_at: string
}

export interface InviteStatus {
  used: number
  issued: number
  quota: number
}

export interface InviteRequest {
  max_uses?: number
  expires_at?: string | null
  note?: string
}
