<script setup lang="ts">
import { onBeforeUnmount, ref, watch } from 'vue'
import { Check, CopyDocument } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'

const props = defineProps<{ value: string; label: string; primary?: boolean }>()
const copied = ref(false)
let timer: number | undefined

function clearFeedback() {
  window.clearTimeout(timer)
  copied.value = false
}

watch(() => props.value, clearFeedback)
onBeforeUnmount(clearFeedback)

async function copy() {
  const value = props.value
  clearFeedback()
  try {
    await navigator.clipboard.writeText(value)
    if (value !== props.value) return
    copied.value = true
    timer = window.setTimeout(clearFeedback, 1800)
  } catch {
    ElMessage.error('Copy failed')
  }
}
</script>

<template>
  <el-button
    :type="primary ? 'primary' : 'default'"
    :size="primary ? 'large' : 'default'"
    :class="{ copied }"
    :icon="copied ? Check : CopyDocument"
    :disabled="!value"
    @click="copy"
  >
    <span aria-live="polite">{{ copied ? 'Copied' : label }}</span>
  </el-button>
</template>

<style scoped>
.el-button.copied {
  background: #ecfdf5;
  border-color: #6dd6b1;
  color: #08744f;
}
</style>
