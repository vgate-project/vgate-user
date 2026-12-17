<script setup lang="ts">
import { computed, ref } from 'vue'
import { formatBytes } from '@/utils/format'
import type { HourlyStat } from '@/types/api'

const props = defineProps<{ data: HourlyStat[] }>()

// Reserve the top fifth for the selected hour's upload and download values.
const maxTotal = computed(() =>
  Math.max(...props.data.map((p) => p.up + p.down), 1),
)
function barHeightPct(p: HourlyStat): number {
  return ((p.up + p.down) / maxTotal.value) * 80
}
function segPct(part: number, p: HourlyStat): number {
  const t = p.up + p.down
  return t > 0 ? (part / t) * 100 : 0
}
function formatHour(iso: string): string {
  const d = new Date(iso)
  if (isNaN(d.getTime())) return ''
  return `${String(d.getHours()).padStart(2, '0')}:00`
}
function hourLabel(p: HourlyStat) {
  return `${formatHour(p.hour)} · ↑${formatBytes(p.up)} ↓${formatBytes(p.down)}`
}

const focusedHour = ref(0)
function moveFocus(event: KeyboardEvent, direction: number) {
  const current = event.currentTarget as HTMLElement
  const next = direction > 0 ? current.nextElementSibling : current.previousElementSibling
  if (next instanceof HTMLElement) next.focus()
}
</script>

<template>
  <div>
    <div class="chart-header">
      <span class="chart-title">Hourly Traffic (24h)</span>
      <div class="chart-legend">
        <span class="legend-item"><i class="legend-dot up"></i>Upload</span>
        <span class="legend-item"><i class="legend-dot down"></i>Download</span>
      </div>
    </div>
    <div v-if="!data.length" class="empty">No traffic in the last 24h</div>
    <div v-else class="chart-bars">
      <div
        v-for="(p, index) in data"
        :key="p.hour"
        class="bar-col"
        role="img"
        :tabindex="index === Math.min(focusedHour, data.length - 1) ? 0 : -1"
        @focus="focusedHour = index"
        @keydown.left.prevent="moveFocus($event, -1)"
        @keydown.right.prevent="moveFocus($event, 1)"
        :aria-label="hourLabel(p)"
      >
        <span class="bar-value">{{ hourLabel(p) }}</span>
        <div class="bar" :style="{ height: barHeightPct(p) + '%' }">
          <div class="bar-seg up" :style="{ height: segPct(p.up, p) + '%' }"></div>
          <div class="bar-seg down" :style="{ height: segPct(p.down, p) + '%' }"></div>
        </div>
      </div>
    </div>
    <div class="chart-axis">
      <span v-for="(p, i) in data" :key="'a' + p.hour" class="axis-label">
        {{ i % 6 === 0 ? formatHour(p.hour) : '' }}
      </span>
    </div>
  </div>
</template>

<style scoped>
.chart-header {
  display: flex;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
  margin-bottom: 12px;
}
.chart-title {
  font-size: 14px;
  font-weight: 600;
  color: var(--el-text-color-primary);
}
.chart-legend {
  display: flex;
  gap: 12px;
}
.legend-item {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 12px;
  color: var(--el-text-color-secondary);
}
.legend-dot {
  display: inline-block;
  width: 8px;
  height: 8px;
  border-radius: 2px;
}
.legend-dot.up {
  background: var(--sea-blue);
}
.legend-dot.down {
  background: var(--sea-mint);
}
.chart-bars {
  position: relative;
  display: flex;
  align-items: flex-end;
  gap: 4px;
  background: repeating-linear-gradient(0deg, var(--el-border-color-light) 0 1px, transparent 1px 35px);
  height: 140px;
}
.bar-col {
  flex: 1;
  height: 100%;
  display: flex;
  align-items: flex-end;
  cursor: help;
}
.bar-value {
  display: none;
  position: absolute;
  inset: 0 0 auto;
  text-align: center;
  font-size: 12px;
  color: var(--el-text-color-primary);
  pointer-events: none;
}
.chart-bars:not(:has(.bar-col:hover)) .bar-col:focus .bar-value,
.bar-col:hover .bar-value { display: block; }
.bar-col:is(:hover, :focus) .bar { filter: brightness(.85); }
.bar {
  width: 100%;
  display: flex;
  flex-direction: column;
  border-radius: 4px 4px 0 0;
  min-height: 2px;
  overflow: hidden;
}
.bar-seg {
  width: 100%;
}
.bar-seg.up {
  background: var(--sea-blue);
}
.bar-seg.down {
  background: var(--sea-mint);
}
.chart-axis {
  display: flex;
  margin-top: 4px;
}
.axis-label {
  flex: 1;
  text-align: center;
  min-width: 0;
  font-size: 11px;
  color: var(--el-text-color-secondary);
}
.empty {
  color: var(--el-text-color-secondary);
  font-size: 13px;
  padding: 55px 0;
  text-align: center;
}
</style>
