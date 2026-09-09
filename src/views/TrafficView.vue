<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { apiTraffic } from '@/api/traffic'
import TrafficBarChart from '@/components/TrafficBarChart.vue'
import { formatBytes, formatDateTime } from '@/utils/format'
import type { HourlyStat, UserTrafficRecord } from '@/types/api'

const hourly = ref<HourlyStat[]>([])
const rows = ref<UserTrafficRecord[]>([])
const loading = ref(true)
const tableLoading = ref(false)
const page = ref(1)
const pageSize = ref(20)
const total = ref(0)

onMounted(async () => {
  try {
    await Promise.all([
      apiTraffic.hourly().then((h) => (hourly.value = h.data)),
      loadRecords(),
    ])
  } finally {
    loading.value = false
  }
})

async function loadRecords() {
  tableLoading.value = true
  try {
    const { data } = await apiTraffic.listMine({ page: page.value, page_size: pageSize.value })
    rows.value = data.items
    total.value = data.total
  } finally {
    tableLoading.value = false
  }
}

function onSizeChange() {
  page.value = 1
  loadRecords()
}

function formatMultiplier(m: number): string {
  return `×${m.toFixed(2)}`
}
</script>

<template>
  <div v-loading="loading">
    <h2 style="margin: 0 0 16px">Traffic</h2>

    <el-card shadow="never" class="block">
      <TrafficBarChart :data="hourly"/>
    </el-card>

    <el-card shadow="never" class="block">
      <!-- Hourly usage records: the raw bytes actually transferred each hour,
           the node's traffic multiplier, and the billed bytes charged against
           the quota (raw × multiplier). -->
      <template #header>Usage records</template>
      <el-empty v-if="total === 0 && !tableLoading" description="No traffic records" :image-size="60"/>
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
          <el-table-column label="Multiplier" min-width="100">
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
          @current-change="loadRecords"
        />
      </template>
    </el-card>
  </div>
</template>

<style scoped>
.block {
  margin-bottom: 16px;
}
.pager {
  margin-top: 12px;
  justify-content: flex-end;
}
</style>
