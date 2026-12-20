<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { apiTraffic } from '@/api/traffic'
import { apiNode } from '@/api/node'
import TrafficTrendChart from '@/components/TrafficTrendChart.vue'
import { formatBytes, formatDateTime } from '@/utils/format'
import type { TrafficStats, UserNode, UserTrafficRecord } from '@/types/api'

type RangeKey = '24h' | '7d' | '30d'
const RANGES: { key: RangeKey; label: string }[] = [
  { key: '24h', label: 'Last 24h' },
  { key: '7d', label: 'Last 7 days' },
  { key: '30d', label: 'Last 30 days' },
]

const route = useRoute()
const router = useRouter()

function rangeFromQuery(): RangeKey {
  const q = String(route.query.range || '24h')
  return RANGES.some((r) => r.key === q) ? (q as RangeKey) : '24h'
}

const range = ref<RangeKey>(rangeFromQuery())
const nodeId = ref(String(route.query.node_id || ''))
const page = ref(Number(route.query.page) || 1)
const pageSize = ref(Number(route.query.page_size) || 20)

const nodes = ref<UserNode[]>([])
const stats = ref<TrafficStats | null>(null)
const rows = ref<UserTrafficRecord[]>([])
const statsLoading = ref(false)
const tableLoading = ref(false)
const total = ref(0)

// [from, to) sent to both the stats and the records APIs. 24h is a rolling
// window; the multi-day ranges start at local midnight so the backend's UTC
// day buckets line up with the user's own days.
const rangeWindow = computed(() => {
  const to = new Date()
  let from: Date
  if (range.value === '24h') {
    from = new Date(to.getTime() - 24 * 3_600_000)
  } else {
    from = new Date(to)
    from.setHours(0, 0, 0, 0)
    from.setDate(from.getDate() - (range.value === '7d' ? 6 : 29))
  }
  return { from: from.toISOString(), to: to.toISOString() }
})

const summary = computed(
  () => stats.value?.totals ?? { up: 0, down: 0, up_billed: 0, down_billed: 0 },
)

// Keep the filter/page state in the URL so refresh and back/forward restore
// the exact view instead of resetting to page 1 unfiltered.
function syncQuery() {
  router.replace({
    query: {
      range: range.value,
      ...(nodeId.value ? { node_id: nodeId.value } : {}),
      ...(page.value > 1 ? { page: String(page.value) } : {}),
      ...(pageSize.value !== 20 ? { page_size: String(pageSize.value) } : {}),
    },
  })
}

async function loadStats() {
  statsLoading.value = true
  try {
    const { data } = await apiTraffic.stats({
      from: rangeWindow.value.from,
      to: rangeWindow.value.to,
      ...(nodeId.value ? { node_id: nodeId.value } : {}),
    })
    stats.value = data
  } finally {
    statsLoading.value = false
  }
}

async function loadRecords() {
  tableLoading.value = true
  try {
    const { data } = await apiTraffic.listMine({
      page: page.value,
      page_size: pageSize.value,
      from: rangeWindow.value.from,
      to: rangeWindow.value.to,
      ...(nodeId.value ? { node_id: nodeId.value } : {}),
    })
    rows.value = data.items
    total.value = data.total
  } finally {
    tableLoading.value = false
  }
}

watch([range, nodeId], () => {
  page.value = 1
  loadStats()
  loadRecords()
})

onMounted(async () => {
  syncQuery()
  apiNode.listMine().then(({ data }) => (nodes.value = data)).catch(() => {})
  await Promise.all([loadStats(), loadRecords()])
})

function onSizeChange() {
  page.value = 1
  syncQuery()
  loadRecords()
}

function onPageChange() {
  syncQuery()
  loadRecords()
}

function formatMultiplier(m: number): string {
  return `×${m.toFixed(2)}`
}
</script>

<template>
  <div>
    <div class="head">
      <h2 class="title">Traffic</h2>
      <div class="controls">
        <el-radio-group v-model="range">
          <el-radio-button v-for="r in RANGES" :key="r.key" :value="r.key">{{ r.label }}</el-radio-button>
        </el-radio-group>
        <el-select
          v-model="nodeId"
          clearable
          filterable
          placeholder="All servers"
          class="node-select"
        >
          <el-option v-for="n in nodes" :key="n.id" :label="n.name" :value="n.id" />
        </el-select>
      </div>
    </div>

    <!-- Summary of the selected range and server filter: raw bytes and the
         billed bytes actually charged against the quota. -->
    <el-row :gutter="12" class="block" v-loading="statsLoading">
      <el-col :xs="12" :sm="6">
        <el-card shadow="never" class="stat">
          <div class="stat-label">Total</div>
          <div class="stat-value">{{ formatBytes(summary.up + summary.down) }}</div>
        </el-card>
      </el-col>
      <el-col :xs="12" :sm="6">
        <el-card shadow="never" class="stat">
          <div class="stat-label">Upload</div>
          <div class="stat-value">{{ formatBytes(summary.up) }}</div>
        </el-card>
      </el-col>
      <el-col :xs="12" :sm="6">
        <el-card shadow="never" class="stat">
          <div class="stat-label">Download</div>
          <div class="stat-value">{{ formatBytes(summary.down) }}</div>
        </el-card>
      </el-col>
      <el-col :xs="12" :sm="6">
        <el-card shadow="never" class="stat">
          <el-tooltip
            content="Charges are summed per report. The table shows the last multiplier for each hour."
            placement="top"
          >
            <div class="stat-label">Billed</div>
          </el-tooltip>
          <div class="stat-value">{{ formatBytes(summary.up_billed + summary.down_billed) }}</div>
        </el-card>
      </el-col>
    </el-row>

    <el-card shadow="never" class="block" v-loading="statsLoading">
      <template #header>Usage trend</template>
      <TrafficTrendChart v-if="stats" :series="stats.series" :bucket="stats.bucket"/>
    </el-card>

    <!-- Per-server share of the range; click a row to drill into that server. -->
    <el-card
      v-if="!nodeId && stats && stats.by_node.length > 0"
      shadow="never"
      class="block"
      v-loading="statsLoading"
    >
      <template #header>Usage by server</template>
      <div
        v-for="n in stats.by_node"
        :key="n.node_id"
        class="node-row"
        @click="nodeId = n.node_id"
      >
        <div class="node-line">
          <span class="node-name">{{ n.node_name }}</span>
          <span class="node-vals">
            {{ formatBytes(n.up + n.down) }}
            <span class="dim">· ↑ {{ formatBytes(n.up) }} ↓ {{ formatBytes(n.down) }}</span>
          </span>
        </div>
        <el-progress
          :percentage="Math.round(n.share * 100)"
          :stroke-width="8"
          :show-text="false"
        />
      </div>
    </el-card>

    <el-card shadow="never" class="block">
      <!-- Hourly usage records within the selected range: the raw bytes
           actually transferred each hour, the node's traffic multiplier, and
           the billed bytes charged against the quota (raw × multiplier). -->
      <template #header>Usage records</template>
      <el-empty
        v-if="total === 0 && !tableLoading"
        description="No traffic records"
        :image-size="60"
      />
      <template v-else>
        <el-table :data="rows" v-loading="tableLoading" border stripe style="width: 100%">
          <el-table-column label="Time" min-width="160">
            <template #default="{ row }">{{ formatDateTime(row.hour) }}</template>
          </el-table-column>
          <el-table-column prop="node_name" label="Server" min-width="140"/>
          <el-table-column label="Upload" min-width="110">
            <template #default="{ row }">{{ formatBytes(row.up_total) }}</template>
          </el-table-column>
          <el-table-column label="Download" min-width="110">
            <template #default="{ row }">{{ formatBytes(row.down_total) }}</template>
          </el-table-column>
          <el-table-column label="Last multiplier" min-width="135">
            <template #default="{ row }">{{ formatMultiplier(row.multiplier) }}</template>
          </el-table-column>
          <el-table-column label="Billed Upload" min-width="120">
            <template #default="{ row }">{{ formatBytes(row.up_billed) }}</template>
          </el-table-column>
          <el-table-column label="Billed Download" min-width="120">
            <template #default="{ row }">{{ formatBytes(row.down_billed) }}</template>
          </el-table-column>
        </el-table>
        <el-pagination
          v-model:current-page="page"
          v-model:page-size="pageSize"
          :total="total"
          :page-sizes="[10, 20, 50, 100]"
          layout="total, sizes, prev, pager, next"
          class="pager"
          @size-change="onSizeChange"
          @current-change="onPageChange"
        />
      </template>
    </el-card>
  </div>
</template>

<style scoped>
.head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px;
  margin-bottom: 16px;
}
.title {
  margin: 0;
}
.controls {
  display: flex;
  align-items: center;
  gap: 12px;
}
.node-select {
  width: 200px;
}
.block {
  margin-bottom: 16px;
}
.stat {
  margin-bottom: 12px;
}
.stat-label {
  font-size: 13px;
  color: #909399;
}
.stat-value {
  margin-top: 4px;
  font-size: 22px;
  font-weight: 600;
}
.node-row {
  padding: 8px 0;
  cursor: pointer;
}
.node-row:hover .node-name {
  color: #409eff;
}
.node-line {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 6px;
  font-size: 14px;
}
.node-vals {
  white-space: nowrap;
}
.dim {
  color: #909399;
  font-size: 13px;
}
.pager {
  margin-top: 12px;
  justify-content: flex-end;
}
</style>
