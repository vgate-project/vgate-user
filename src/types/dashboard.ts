import type { Announcement } from './announcement'
import type { User } from './user'
import type { Order } from './order'
import type { UserNode } from './node'
import type { HourlyStat } from './traffic'
import type { Page } from './common'

// UserDashboard is the single payload returned by GET /user/dashboard, bundling
// the user home page and global badge data (previously several endpoints).
export interface UserDashboard {
  profile: User
  hourly_traffic: HourlyStat[]
  recent_orders: Page<Order>
  nodes: UserNode[]
  announcements: Announcement[]
  unread_tickets: number
  telegram_status: { bound: boolean; telegram_notify: boolean; available: boolean }
  pending_order: Order | null
}
