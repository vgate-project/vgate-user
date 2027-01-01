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
