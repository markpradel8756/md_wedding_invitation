<script setup lang="ts">
import {
  ExternalLink,
  Image as ImageIcon,
  LayoutDashboard,
  LogOut,
  MessageSquareHeart,
  RefreshCw,
  Settings,
  Users
} from 'lucide-vue-next'
import type { AdminStats, WeddingRole } from '~/types/wedding'

useHead({ title: 'Admin Dashboard | Mark & Desiree Wedding' })

const { data: status } = await useFetch<{
  configured: boolean
  hasAdmin: boolean
  authenticated: boolean
  admin: { id: string; email: string; full_name: string; role: string } | null
}>('/api/admin/status')

if (status.value && !status.value.configured) {
  await navigateTo('/admin/login')
} else if (status.value && !status.value.hasAdmin) {
  await navigateTo('/admin/setup')
} else if (status.value && !status.value.authenticated) {
  await navigateTo('/admin/login')
}

const activeTab = ref<'overview' | 'guests' | 'settings' | 'media' | 'messages'>('overview')

const overviewData = ref<{
  stats: AdminStats
  recent_messages: any[]
  recent_activity: any[]
  admins: any[]
} | null>(null)

const roles = ref<WeddingRole[]>([])
const loading = ref(true)

async function loadDashboardCore() {
  if (!status.value?.authenticated) return
  loading.value = true
  try {
    const [ov, rl] = await Promise.all([
      $fetch<any>('/api/admin/overview'),
      $fetch<{ roles: WeddingRole[] }>('/api/admin/roles')
    ])
    overviewData.value = ov
    roles.value = rl.roles
  } catch (err: any) {
    if (err?.statusCode === 401) {
      await navigateTo('/admin/login')
    }
  } finally {
    loading.value = false
  }
}

async function logout() {
  await $fetch('/api/admin/logout', { method: 'POST' })
  await navigateTo('/admin/login')
}

const tabs = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'guests', label: 'Guests & Invitations', icon: Users },
  { id: 'settings', label: 'Website & Roles', icon: Settings },
  { id: 'media', label: 'Events, Photos & Music', icon: ImageIcon },
  { id: 'messages', label: 'Guest Messages', icon: MessageSquareHeart }
] as const

onMounted(loadDashboardCore)
</script>

<template>
  <div class="min-h-screen bg-ivory-warm text-navy">
    <!-- Top Navy Admin Bar -->
    <header class="border-b border-champagne/30 bg-navy text-ivory shadow-md">
      <div class="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6">
        <div class="flex items-center gap-3">
          <div class="flex h-10 w-10 items-center justify-center rounded-full border border-champagne/60 bg-navy-deep font-display text-sm text-champagne">
            M&amp;D
          </div>
          <div>
            <h1 class="font-display text-lg font-semibold leading-tight text-ivory">
              Mark &amp; Desiree • Admin Dashboard
            </h1>
            <p class="font-body text-xs text-champagne/85">
              Signed in as {{ status?.admin?.full_name || status?.admin?.email }}
            </p>
          </div>
        </div>

        <div class="flex items-center gap-2.5">
          <button
            type="button"
            class="inline-flex items-center gap-1.5 rounded-full border border-champagne/40 px-3.5 py-1.5 text-xs font-semibold text-champagne transition hover:border-ivory hover:text-ivory"
            @click="loadDashboardCore"
          >
            <RefreshCw class="h-3.5 w-3.5" />
            <span>Refresh</span>
          </button>

          <NuxtLink
            to="/"
            target="_blank"
            class="inline-flex items-center gap-1.5 rounded-full bg-burnt-orange px-3.5 py-1.5 text-xs font-semibold text-ivory transition hover:bg-rust"
          >
            <span>View Live Site</span>
            <ExternalLink class="h-3.5 w-3.5" />
          </NuxtLink>

          <button
            type="button"
            class="inline-flex items-center gap-1.5 rounded-full border border-champagne/35 px-3.5 py-1.5 text-xs font-semibold text-ivory/85 hover:border-burnt-orange hover:text-burnt-orange-light"
            @click="logout"
          >
            <LogOut class="h-3.5 w-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>

      <!-- Tab Bar -->
      <div class="mx-auto max-w-7xl overflow-x-auto px-4 sm:px-6">
        <div class="flex gap-1">
          <button
            v-for="tab in tabs"
            :key="tab.id"
            type="button"
            class="inline-flex shrink-0 items-center gap-2 border-b-2 px-4 py-3 font-heading text-sm font-semibold transition"
            :class="
              activeTab === tab.id
                ? 'border-burnt-orange text-ivory'
                : 'border-transparent text-champagne/75 hover:text-ivory'
            "
            @click="activeTab = tab.id"
          >
            <component :is="tab.icon" class="h-4 w-4" />
            <span>{{ tab.label }}</span>
          </button>
        </div>
      </div>
    </header>

    <!-- Dashboard Workspace -->
    <main class="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div v-if="loading && !overviewData" class="rounded-2xl border border-champagne bg-ivory p-12 text-center text-sm text-navy/70">
        Loading wedding dashboard...
      </div>

      <template v-else>
        <AdminOverviewTab
          v-if="activeTab === 'overview' && overviewData"
          :stats="overviewData.stats"
          :recent-messages="overviewData.recent_messages"
          :recent-activity="overviewData.recent_activity"
          :admins="overviewData.admins"
          :current-admin-role="status?.admin?.role || 'admin'"
          @refresh="loadDashboardCore"
        />

        <AdminGuestsTab
          v-else-if="activeTab === 'guests'"
          :roles="roles"
          @changed="loadDashboardCore"
        />

        <AdminSettingsTab
          v-else-if="activeTab === 'settings'"
          @saved="loadDashboardCore"
        />

        <AdminMediaEventsTab
          v-else-if="activeTab === 'media'"
          @changed="loadDashboardCore"
        />

        <AdminMessagesTab v-else-if="activeTab === 'messages'" />
      </template>
    </main>
  </div>
</template>
