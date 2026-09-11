import http from './http'
import type { Page, UserTrafficRecord, HourlyStat, TrafficStats, TrafficPackage } from '@/types/api'

// Original user-traffic stats API (hourly + own traffic detail rows).
export const apiTraffic = {
  // GET /user/traffic — the caller's own hourly traffic detail rows (paginated),
  // optionally filtered by entry point and hour range [from, to).
  listMine: (params?: { page?: number; page_size?: number; node_id?: string; from?: string; to?: string }) =>
    http.get<Page<UserTrafficRecord>>('/user/traffic', { params }),
  // GET /user/traffic/hourly — the caller's hourly usage stats.
  hourly: () => http.get<HourlyStat[]>('/user/traffic/hourly'),
  // GET /user/traffic/stats — the caller's aggregated usage over an optional
  // hour range (default last 24h): totals, hour/day series, per-node breakdown.
  stats: (params?: { from?: string; to?: string; node_id?: string }) =>
    http.get<TrafficStats>('/user/traffic/stats', { params }),
}

// One-time traffic package catalog for users.
export const apiTrafficPackage = {
  // GET /user/traffic-packages — enabled traffic packages only.
  list: () => http.get<TrafficPackage[]>('/user/traffic-packages'),
}
