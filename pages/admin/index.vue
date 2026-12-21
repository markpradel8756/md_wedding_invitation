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
  { id: 'overview', label: 'Overview', shortLabel: 'Overview', icon: LayoutDashboard },
  { id: 'guests', label: 'Guests & Invitations', shortLabel: 'Guests', icon: Users },
  { id: 'settings', label: 'Settings & Entourage', shortLabel: 'Settings', icon: Settings },
  { id: 'media', label: 'Photos, Music & Gifts', shortLabel: 'Media', icon: ImageIcon },
  { id: 'messages', label: 'Guest Messages', shortLabel: 'Messages', icon: MessageSquareHeart }
] as const

onMounted(loadDashboardCore)
</script>

<template>
  <div class="min-h-screen bg-ivory-warm text-navy">
    <!-- Top Navy Admin Bar -->
    <header class="sticky top-0 z-30 border-b border-champagne/30 bg-navy text-ivory shadow-md">
      <div class="mx-auto flex max-w-7xl flex-col gap-3 px-3.5 py-3.5 sm:px-6 md:flex-row md:items-center md:justify-between md:py-4">
        <div class="flex min-w-0 items-center gap-3">
          <div class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-champagne/60 bg-navy-deep font-display text-xs text-champagne sm:h-10 sm:w-10 sm:text-sm">
            M&amp;D
          </div>
          <div class="min-w-0">
            <h1 class="truncate font-display text-base font-semibold leading-tight text-ivory sm:text-lg">
              Mark &amp; Desiree • Admin
            </h1>
            <p class="truncate font-body text-[11px] text-champagne/85 sm:text-xs">
              Signed in as {{ status?.admin?.full_name || status?.admin?.email }}
            </p>
          </div>
        </div>

        <div class="grid grid-cols-3 gap-2 md:flex md:items-center md:gap-2.5">
          <button
            type="button"
            class="inline-flex items-center justify-center gap-1.5 rounded-full border border-champagne/40 px-2.5 py-1.5 text-[11px] font-semibold text-champagne transition hover:border-ivory hover:text-ivory sm:px-3.5 sm:text-xs"
            @click="loadDashboardCore"
          >
            <RefreshCw class="h-3.5 w-3.5 shrink-0" />
            <span>Refresh</span>
          </button>

          <NuxtLink
            to="/"
            target="_blank"
            class="inline-flex items-center justify-center gap-1.5 rounded-full bg-burnt-orange px-2.5 py-1.5 text-[11px] font-semibold text-ivory transition hover:bg-rust sm:px-3.5 sm:text-xs"
          >
            <span class="truncate">Live Site</span>
            <ExternalLink class="h-3.5 w-3.5 shrink-0" />
          </NuxtLink>

          <button
            type="button"
            class="inline-flex items-center justify-center gap-1.5 rounded-full border border-champagne/35 px-2.5 py-1.5 text-[11px] font-semibold text-ivory/85 hover:border-burnt-orange hover:text-burnt-orange-light sm:px-3.5 sm:text-xs"
            @click="logout"
          >
            <LogOut class="h-3.5 w-3.5 shrink-0" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>

      <!-- Tab Bar: All 5 tabs visible on mobile (compact icon + label grid), full horizontal tabs on desktop -->
      <div class="mx-auto max-w-7xl border-t border-champagne/15 px-1.5 sm:px-6 md:border-t-0">
        <div class="grid grid-cols-5 md:flex md:gap-1">
          <button
            v-for="tab in tabs"
            :key="tab.id"
            type="button"
            class="flex flex-col items-center justify-center gap-1 border-b-2 px-1 py-2.5 font-heading text-[11px] font-semibold transition md:shrink-0 md:flex-row md:gap-2 md:px-4 md:py-3 md:text-sm"
            :class="
              activeTab === tab.id
                ? 'border-burnt-orange text-ivory'
                : 'border-transparent text-champagne/75 hover:text-ivory'
            "
            @click="activeTab = tab.id"
          >
            <component :is="tab.icon" class="h-4 w-4 shrink-0" />
            <span class="md:hidden">{{ tab.shortLabel }}</span>
            <span class="hidden md:inline">{{ tab.label }}</span>
          </button>
        </div>
      </div>
    </header>

    <!-- Dashboard Workspace -->
    <main class="mx-auto max-w-7xl px-3.5 py-5 sm:px-6 sm:py-8">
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
