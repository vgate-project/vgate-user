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
