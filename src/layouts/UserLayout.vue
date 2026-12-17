<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { ElAside, ElDrawer } from 'element-plus'
import { useRoute, useRouter } from 'vue-router'

import { useAuthStore } from '@/stores/auth'
import { useAppStore } from '@/stores/app'
import { useDashboardStore } from '@/stores/dashboard'
import PendingOrderAlert from '@/components/PendingOrderAlert.vue'
import PendingOrderDot from '@/components/PendingOrderDot.vue'
import TicketDot from '@/components/TicketDot.vue'
import TelegramBindAlert from '@/components/TelegramBindAlert.vue'
import type { Announcement } from '@/types'

const auth = useAuthStore()
const app = useAppStore()
const route = useRoute()
const router = useRouter()
const dashboard = useDashboardStore()
const desktopCollapsed = ref(false)

// Read state is persisted locally so a marked-as-read announcement stays
// hidden across reloads (per browser). Keyed by announcement id.
const READ_KEY = 'vgate_announcement_read'
const readIds = ref<Set<string>>(loadReadIds())

function loadReadIds(): Set<string> {
  try {
    const raw = localStorage.getItem(READ_KEY)
    if (raw) return new Set(JSON.parse(raw) as string[])
  } catch {
    /* ignore malformed storage */
  }
  return new Set()
}

function markRead(id: string) {
  const next = new Set(readIds.value)
  next.add(id)
  readIds.value = next
  try {
    localStorage.setItem(READ_KEY, JSON.stringify([...next]))
  } catch {
    /* ignore storage failures */
  }
}

// Announcements come from the shared dashboard payload (one fetch for the
// whole app), not a separate per-page request.
const visibleAnnouncements = computed(() =>
  (dashboard.announcements as Announcement[]).filter((a) => !readIds.value.has(a.id)),
)

const menus = [
  { name: 'dashboard', label: 'Dashboard', icon: 'Odometer' },
  { name: 'subscription', label: 'Subscription', icon: 'Connection' },
  { name: 'plans', label: 'Plans', icon: 'GoodsFilled' },
  { name: 'traffic-packages', label: 'Traffic Packages', icon: 'Box' },
  { name: 'orders', label: 'Orders', icon: 'Tickets' },
  { name: 'traffic', label: 'Traffic', icon: 'DataLine' },
  { name: 'invites', label: 'Invites', icon: 'Promotion' },
  { name: 'redeem', label: 'Redeem', icon: 'Discount' },
  { name: 'announcements', label: 'Announcements', icon: 'Notification' },
  { name: 'tickets', label: 'Tickets', icon: 'ChatLineRound' },
  { name: 'settings', label: 'Settings', icon: 'Setting' },
]

function onLogout() {
  auth.logout()
  router.push('/login')
}

// Poll the single dashboard endpoint so the global badges (pending order,
// telegram link, unread tickets, announcements) stay fresh without re-firing
// several requests on every client-side navigation.
let pollTimer: ReturnType<typeof setInterval> | undefined

onMounted(async () => {
  await dashboard.refresh()
  app.loadConfig()
  pollTimer = setInterval(() => {
    dashboard.refresh()
  }, 45000)
})

onUnmounted(() => {
  if (pollTimer) clearInterval(pollTimer)
})
const narrowScreen = window.matchMedia('(max-width: 760px)')
const mobile = ref(narrowScreen.matches)
const drawerOpen = ref(false)
const collapsed = computed(() => !mobile.value && desktopCollapsed.value)

function resizeNavigation() {
  mobile.value = narrowScreen.matches
  drawerOpen.value = false
}

onMounted(() => narrowScreen.addEventListener('change', resizeNavigation))
onUnmounted(() => narrowScreen.removeEventListener('change', resizeNavigation))
</script>

<template>
  <div class="console">
    <header class="topbar">
      <el-button v-if="mobile" text aria-label="Open navigation" @click="drawerOpen = true">
        <el-icon><Expand /></el-icon>
      </el-button>
      <router-link class="brand" to="/">
        <img src="/favicon.svg" alt="" />
        <span>{{ app.siteName }}</span>
      </router-link>
      <span class="username" :title="auth.username || auth.userId">{{ auth.username || auth.userId }}</span>
      <el-button text title="Sign out" aria-label="Sign out" @click="onLogout">
        <el-icon><SwitchButton /></el-icon>
      </el-button>
    </header>
    <el-container class="layout">
      <component
        :is="mobile ? ElDrawer : ElAside"
        v-bind="mobile
          ? { modelValue: drawerOpen, direction: 'ltr', size: 'min(285px, 86vw)', withHeader: false, title: 'Navigation' }
          : { width: collapsed ? '72px' : '236px' }"
        class="aside"
        @update:model-value="drawerOpen = $event"
      >
        <nav class="sidebar" aria-label="Main">
          <div v-if="mobile" class="drawer-title">
            Navigation
            <el-button text aria-label="Close navigation" @click="drawerOpen = false">
              <el-icon><Close /></el-icon>
            </el-button>
          </div>
          <el-menu
            mode="vertical"
            :collapse="collapsed"
            :collapse-transition="false"
            router
            @select="drawerOpen = false"
            :default-active="(route.name as string) || 'dashboard'"
            class="nav"
          >
            <el-menu-item v-for="m in menus" :key="m.name" :index="m.name" :route="{ name: m.name }">
              <el-icon v-if="m.icon"><component :is="m.icon" /></el-icon>
              <template #title>
                {{ m.label }}
                <PendingOrderDot v-if="m.name === 'orders'" />
                <TicketDot v-if="m.name === 'tickets'" />
              </template>
            </el-menu-item>
          </el-menu>
          <div v-if="!mobile" class="aside-footer">
            <el-button
              text
              :title="collapsed ? 'Expand' : 'Collapse'"
              :aria-label="collapsed ? 'Expand navigation' : 'Collapse navigation'"
              @click="desktopCollapsed = !desktopCollapsed"
            >
              <el-icon><component :is="collapsed ? 'Expand' : 'Fold'" /></el-icon>
              <span v-if="!collapsed">Collapse</span>
            </el-button>
          </div>
        </nav>
      </component>
      <el-main class="main">
        <template v-for="a in visibleAnnouncements" :key="a.id">
          <el-alert
            :title="a.title"
            :type="a.pinned ? 'warning' : 'info'"
            :closable="true"
            show-icon
            class="announcement"
            @close="markRead(a.id)"
          >
            <div class="announcement-body">
              <div class="announcement-content">{{ a.content }}</div>
              <el-button size="small" type="primary" link @click="markRead(a.id)">
                Mark as read
              </el-button>
            </div>
          </el-alert>
        </template>
        <PendingOrderAlert />
        <TelegramBindAlert />
        <router-view />
      </el-main>
    </el-container>
  </div>
</template>

<style scoped>
.console {
  height: 100vh;
  height: 100dvh;
  display: flex;
  flex-direction: column;
  background: var(--el-bg-color-page);
}
.layout { min-height: 0; }
.topbar, .brand, .drawer-title {
  display: flex;
  align-items: center;
  gap: 10px;
  background: white;
}
.topbar {
  padding: 14px 28px;
  border-bottom: 1px solid var(--el-border-color-light);
}
.brand {
  min-width: 0;
  font-size: 21px;
  font-weight: 700;
  color: inherit;
  text-decoration: none;
}
.brand img { width: 36px; height: 36px; }
.brand span, .username {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.username {
  margin-left: auto;
  max-width: 35%;
  font-size: 14px;
  color: var(--el-text-color-regular);
}
.topbar .el-button, .drawer-title .el-button { padding: 8px; font-size: 19px; }
.drawer-title { padding: 14px 18px; justify-content: space-between; font-weight: 600; }
.aside {
  border-right: 1px solid var(--el-border-color-light);
  background: white;
}
.sidebar {
  display: flex;
  flex-direction: column;
  height: 100%;
}
.nav {
  flex: 1;
  overflow-y: auto;
  border: 0;
  padding: 20px 12px;
  box-sizing: border-box;
  scrollbar-width: thin;
  --el-menu-item-height: 44px;
  --el-menu-base-level-padding: 12px;
  --el-menu-text-color: var(--el-text-color-secondary);
  --el-menu-hover-bg-color: var(--el-fill-color-light);
}
.nav .el-menu-item {
  margin-bottom: 4px;
  border-radius: 9px;
  gap: 4px;
}
.nav .el-menu-item.is-active {
  background: var(--el-color-primary-light-9);
  font-weight: 600;
}
.nav.el-menu--collapse { width: 72px; }
.aside-footer {
  border-top: 1px solid var(--el-border-color-light);
  padding: 12px;
}
.aside-footer .el-button { width: 100%; gap: 8px; }
.main { padding: clamp(18px, 2.4vw, 36px); }
@media (max-width: 760px) {
  .main { padding: 16px 12px; }
  .main :deep(h2) { font-size: 21px; }
  .topbar { padding: 10px; gap: 6px; }
  .brand { font-size: 18px; gap: 6px; }
  .brand img { width: 30px; height: 30px; }
  .nav { padding-top: 0; }
}
.announcement {
  margin-bottom: 12px;
}
.announcement-body {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.announcement-content {
  white-space: pre-wrap;
}
.announcement-body .el-button {
  align-self: flex-end;
}
</style>
