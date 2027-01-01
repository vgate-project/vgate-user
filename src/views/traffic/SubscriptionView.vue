<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { ArrowRight, Hide, View, Lock, DocumentCopy } from '@element-plus/icons-vue'
import SubscriptionCopyButton from '@/components/SubscriptionCopyButton.vue'
import QRCode from 'qrcode'
import { ElMessage, ElMessageBox } from 'element-plus'
import { apiUser } from '@/api/user'
import { useDashboardStore } from '@/stores/dashboard'

const dashboard = useDashboardStore()

const profile = computed(() => dashboard.profile)
const links = ref('')
const base64 = ref('')
const qrDataUrl = ref('')
const loading = ref(true)
const rotating = ref(false)
const resetting = ref(false)

// Share URL is derived locally from the subscription token (same rule the
// backend uses); no separate /user/subscribe-url request needed.
const apiBase = computed(() => {
  const cfg = window.__ENV__?.API_BASE_URL
  if (cfg) return cfg.replace(/\/$/, '')
  return `${window.location.origin}/api/v1`
})
const shareUrl = computed(() =>
  profile.value?.sub_token ? `${apiBase.value}/sub/${profile.value.sub_token}` : '',
)

const showUrl = ref(false)
const showCredential = ref(false)

// The layout also refreshes the profile while this view is open.
watch(shareUrl, async (url) => {
  showUrl.value = false
  qrDataUrl.value = ''
  if (!url) return
  const qr = await QRCode.toDataURL(url, { margin: 4, width: 480 })
  if (url === shareUrl.value) qrDataUrl.value = qr
}, { immediate: true })

watch(() => profile.value?.credential, () => {
  showCredential.value = false
})

async function loadAll() {
  // Refresh the shared profile (for sub_token) and fetch both subscription
  // formats in a single request.
  showUrl.value = false
  showCredential.value = false
  links.value = ''
  base64.value = ''
  await dashboard.refresh()
  const { data } = await apiUser.subscribeMulti(['raw', 'base64'])
  links.value = data.raw ?? ''
  base64.value = data.base64 ?? ''
}

onMounted(async () => {
  try {
    await loadAll()
  } finally {
    loading.value = false
  }
})

// Rotate the VLESS credential: the old UUID is revoked immediately, so the
// client must re-pull its subscription to pick up the new one.
async function onRotate() {
  try {
    await ElMessageBox.confirm(
      'After rotation the old VLESS credential is revoked immediately. Re-import your subscription in the client to apply.',
      'Confirm credential rotation',
      { type: 'warning' },
    )
  } catch {
    return
  }
  rotating.value = true
  try {
    await apiUser.regenerateCredential()
    await loadAll()
    ElMessage.success('Credential rotated. Re-import your subscription.')
  } finally {
    rotating.value = false
  }
}

// Rotate the caller's own subscription token: the old /sub/:sub_token link is
// revoked immediately, so the client must re-pull its subscription. Reload to
// refresh the Share URL and QR with the new token.
async function onResetSubToken() {
  try {
    await ElMessageBox.confirm(
      'After reset, the old subscription link is revoked immediately. Re-import your subscription in the client to apply.',
      'Confirm subscription link reset',
      { type: 'warning' },
    )
  } catch {
    return
  }
  resetting.value = true
  try {
    await apiUser.resetSubToken()
    await loadAll()
    ElMessage.success('Subscription link reset. Re-import your subscription.')
  } finally {
    resetting.value = false
  }
}
</script>

<template>
  <div v-loading="loading" class="subscription">
    <h2>Subscription</h2>
    <section class="hero">
      <div>
        <h3>Subscription URL</h3>
        <p>Paste this URL into your client. Keep the URL and QR code private.</p>
        <div class="secret">
          <code>{{ showUrl ? shareUrl : apiBase + '/sub/••••••••' }}</code>
          <el-button
            text :icon="showUrl ? Hide : View"
            :aria-label="showUrl ? 'Hide subscription URL' : 'Show subscription URL'"
            @click="showUrl = !showUrl"
          />
        </div>
        <SubscriptionCopyButton :value="shareUrl" label="Copy subscription URL" primary />
      </div>
      <figure>
        <img v-if="qrDataUrl" :src="qrDataUrl" alt="Subscription QR code" />
        <figcaption>{{ qrDataUrl ? 'Scan with your client' : 'QR code unavailable' }}</figcaption>
      </figure>
    </section>

    <details>
      <summary>
        <el-icon><DocumentCopy /></el-icon>Other formats
        <el-icon class="chevron"><ArrowRight /></el-icon>
      </summary>
      <div class="row">
        <div>
          <strong>VLESS links</strong>
          <p>Import individual nodes from the clipboard.</p>
        </div>
        <SubscriptionCopyButton :value="links" label="Copy links" />
      </div>
      <div class="row">
        <div>
          <strong>Base64 subscription</strong>
          <p>For clients that accept Base64-encoded subscriptions.</p>
        </div>
        <SubscriptionCopyButton :value="base64" label="Copy Base64" />
      </div>
    </details>

    <details @toggle="showCredential = false">
      <summary>
        <el-icon><Lock /></el-icon>Security &amp; credentials
        <el-icon class="chevron"><ArrowRight /></el-icon>
      </summary>
      <div class="row">
        <div>
          <strong>Subscription URL</strong>
          <p>Resetting immediately revokes the old link. Import the new URL in your client.</p>
        </div>
        <el-button type="warning" plain :loading="resetting" :disabled="rotating" @click="onResetSubToken">
          Reset link
        </el-button>
      </div>
      <div v-if="profile?.credential" class="row">
        <div>
          <strong>VLESS credential</strong>
          <div class="secret">
            <code>{{ showCredential ? profile.credential : '••••••••-••••-••••-••••-••••••••••••' }}</code>
            <el-button
              text :icon="showCredential ? Hide : View"
              :aria-label="showCredential ? 'Hide VLESS credential' : 'Show VLESS credential'"
              @click="showCredential = !showCredential"
            />
          </div>
          <p>Rotation immediately revokes the old UUID. Re-import your subscription afterward.</p>
        </div>
        <el-button type="warning" plain :loading="rotating" :disabled="resetting" @click="onRotate">
          Rotate credential
        </el-button>
      </div>
    </details>
  </div>
</template>

<style scoped>
.subscription {
  container-type: inline-size;
  display: grid;
  gap: 16px;
  grid-template-columns: minmax(0, 1fr);
}

h2, h3, figure, p { margin: 0; }
h3 { font-size: 20px; }

p, figcaption {
  margin-top: 6px;
  color: var(--el-text-color-secondary);
  font-size: 14px;
  line-height: 1.5;
}

.hero, details {
  border-radius: 14px;
  border: 1px solid var(--el-border-color-light);
  background: white;
  padding: 0 22px;
}

.hero {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 200px;
  align-items: center;
  gap: 28px;
  padding: 26px 30px;
  background: linear-gradient(115deg, #e4f3ff, #e1faf5);
  border-color: #c5e6ec;
}

.secret {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  border-radius: 9px;
  background: #ffffffcf;
  padding: 6px 6px 6px 14px;
  margin: 18px 0;
}

code { overflow-wrap: anywhere; font-size: 13px; }
figure { text-align: center; }
img { display: block; width: 184px; max-width: 100%; border-radius: 12px; margin: auto; }

summary, .row {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 19px 0;
  font-size: 15px;
}

summary { cursor: pointer; font-weight: 600; }
summary::-webkit-details-marker { display: none; }
summary .el-icon { font-size: 18px; color: var(--sea-blue); }
summary .chevron { margin-left: auto; font-size: 14px; }
details[open] .chevron { transform: rotate(90deg); }

.row {
  justify-content: space-between;
  border-top: 1px solid var(--el-border-color-light);
}

.row > div { min-width: 0; }
.row .secret { margin: 10px 0; background: var(--el-fill-color-light); }

@container (max-width: 640px) {
  .hero { grid-template-columns: minmax(0, 1fr); padding: 18px; gap: 20px; }
  .hero .el-button--large { width: 100%; }
  details { padding: 0 15px; }
  .row { flex-direction: column; align-items: stretch; }
}
</style>
