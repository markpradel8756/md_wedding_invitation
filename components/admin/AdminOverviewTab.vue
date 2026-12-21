<script setup lang="ts">
import {
  Activity,
  Eye,
  EyeOff,
  MessageSquareHeart,
  ShieldPlus
} from 'lucide-vue-next'
import type { AdminStats } from '~/types/wedding'

const props = defineProps<{
  stats: AdminStats
  recentMessages: Array<{
    id: string
    author_name: string
    message: string
    created_at: string
  }>
  recentActivity: Array<{
    id: string
    actor_type: string
    action: string
    entity_type: string
    created_at: string
    metadata: Record<string, any>
  }>
  admins: Array<{
    id: string
    email: string
    full_name: string
    role: string
    is_active: boolean
  }>
  currentAdminRole: string
}>()

const emit = defineEmits<{
  (e: 'refresh'): void
}>()

const newAdmin = reactive({
  fullName: '',
  email: '',
  password: '',
  role: 'admin' as 'admin' | 'super_admin'
})
const adminNotice = ref<string | null>(null)
const adminError = ref<string | null>(null)
const creatingAdmin = ref(false)
const showNewAdminPassword = ref(false)

async function addAdministrator() {
  adminNotice.value = null
  adminError.value = null
  creatingAdmin.value = true
  try {
    await $fetch('/api/admin/admins', {
      method: 'POST',
      body: { ...newAdmin }
    })
    adminNotice.value = `Administrator account created for ${newAdmin.email}.`
    newAdmin.fullName = ''
    newAdmin.email = ''
    newAdmin.password = ''
    emit('refresh')
  } catch (err: any) {
    adminError.value = err?.data?.statusMessage || 'Failed to add administrator.'
  } finally {
    creatingAdmin.value = false
  }
}

const statCards = computed(() => [
  { label: 'Total Invited Guests', value: props.stats.total_invited_guests, sub: `${props.stats.total_groups} invitation groups`, accent: 'text-navy' },
  { label: 'Total Reserved Seats', value: props.stats.total_reserved_seats, sub: 'Allocated capacity', accent: 'text-navy' },
  { label: 'Confirmed Attendees', value: props.stats.confirmed_attendees, sub: 'Joyfully accepting', accent: 'text-burnt-orange' },
  { label: 'Declined Attendees', value: props.stats.declined_attendees, sub: 'Respectfully declining', accent: 'text-rust' },
  { label: 'Pending Responses', value: props.stats.pending_responses, sub: 'Awaiting reply', accent: 'text-navy/75' },
  { label: 'RSVP Completion', value: `${props.stats.rsvp_completion_percentage}%`, sub: `${props.stats.submitted_invitations} / ${props.stats.total_invitations} invitations`, accent: 'text-burnt-orange' }
])

function formatDate(iso: string) {
  try {
    return new Date(iso).toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit'
    })
  } catch {
    return iso
  }
}
</script>

<template>
  <div class="space-y-6 sm:space-y-8">
    <!-- Real-Time KPI Grid -->
    <div class="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
      <div
        v-for="card in statCards"
        :key="card.label"
        class="rounded-2xl border border-champagne bg-ivory p-3.5 shadow-sm sm:p-5"
      >
        <p class="font-heading text-[11px] font-bold uppercase tracking-[0.14em] text-navy/65 sm:text-xs sm:tracking-[0.18em]">
          {{ card.label }}
        </p>
        <p class="mt-1.5 font-display text-2xl font-semibold sm:mt-2 sm:text-3xl" :class="card.accent">
          {{ card.value }}
        </p>
        <p class="mt-1 font-body text-[11px] text-navy/65 sm:text-xs">{{ card.sub }}</p>
      </div>
    </div>

    <!-- RSVP Completion Bar -->
    <div class="rounded-2xl border border-champagne bg-ivory p-4 shadow-sm sm:p-6">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 class="font-heading text-lg font-semibold text-navy">Overall RSVP Progress</h2>
          <p class="font-body text-xs text-navy/70">
            {{ stats.confirmed_attendees }} confirmed • {{ stats.declined_attendees }} declined • {{ stats.pending_responses }} pending
          </p>
        </div>
        <span class="font-display text-2xl font-semibold text-rust">
          {{ stats.rsvp_completion_percentage }}%
        </span>
      </div>
      <div class="mt-3 h-3 w-full overflow-hidden rounded-full bg-champagne/50">
        <div
          class="h-full rounded-full bg-gradient-to-r from-burnt-orange to-rust transition-all duration-500"
          :style="{ width: `${stats.rsvp_completion_percentage}%` }"
        />
      </div>
    </div>

    <div class="grid grid-cols-1 gap-5 sm:gap-6 lg:grid-cols-2">
      <!-- Recent Guest Messages -->
      <div class="rounded-2xl border border-champagne bg-ivory p-4 shadow-sm sm:p-6">
        <div class="flex items-center gap-2">
          <MessageSquareHeart class="h-5 w-5 text-burnt-orange" />
          <h2 class="font-heading text-lg font-semibold text-navy">Recent Guest Messages</h2>
        </div>

        <div v-if="recentMessages.length > 0" class="mt-4 space-y-3">
          <div
            v-for="msg in recentMessages"
            :key="msg.id"
            class="rounded-xl border border-champagne/70 bg-ivory-cream p-3.5"
          >
            <p class="break-words font-body text-sm italic text-navy/90">“{{ msg.message }}”</p>
            <div class="mt-2 flex flex-wrap items-center justify-between gap-1 text-xs text-navy/65">
              <span class="font-semibold text-rust">{{ msg.author_name }}</span>
              <span>{{ formatDate(msg.created_at) }}</span>
            </div>
          </div>
        </div>
        <p v-else class="mt-4 font-body text-sm italic text-navy/60">
          No guest messages submitted yet.
        </p>
      </div>

      <!-- Recent Activity Log -->
      <div class="rounded-2xl border border-champagne bg-ivory p-4 shadow-sm sm:p-6">
        <div class="flex items-center gap-2">
          <Activity class="h-5 w-5 text-burnt-orange" />
          <h2 class="font-heading text-lg font-semibold text-navy">Recent Activity</h2>
        </div>

        <div v-if="recentActivity.length > 0" class="mt-4 divide-y divide-champagne/60">
          <div
            v-for="log in recentActivity"
            :key="log.id"
            class="flex flex-col gap-1 py-2.5 text-xs sm:flex-row sm:items-center sm:justify-between sm:gap-3"
          >
            <div class="flex flex-wrap items-center gap-1.5">
              <span class="rounded bg-navy/10 px-1.5 py-0.5 font-mono text-[10px] uppercase text-navy">
                {{ log.actor_type }}
              </span>
              <span class="font-semibold text-navy">
                {{ log.action.replace(/_/g, ' ') }}
              </span>
            </div>
            <span class="shrink-0 text-[11px] text-navy/60 sm:text-xs">{{ formatDate(log.created_at) }}</span>
          </div>
        </div>
        <p v-else class="mt-4 font-body text-sm italic text-navy/60">
          No recorded activity yet.
        </p>
      </div>
    </div>

    <!-- Couple Admin Accounts Management (Super Admin) -->
    <div
      v-if="currentAdminRole === 'super_admin'"
      class="rounded-2xl border border-champagne bg-ivory p-4 shadow-sm sm:p-6"
    >
      <div class="flex items-center gap-2">
        <ShieldPlus class="h-5 w-5 text-burnt-orange" />
        <h2 class="font-heading text-lg font-semibold text-navy">Administrator Accounts</h2>
      </div>
      <p class="mt-1 font-body text-xs text-navy/70">
        Give both Mark and Desiree (or your wedding coordinator) individual administrator logins.
      </p>

      <div class="mt-4 flex flex-wrap gap-2">
        <span
          v-for="a in admins"
          :key="a.id"
          class="inline-flex max-w-full flex-wrap items-center gap-x-1.5 gap-y-0.5 break-all rounded-xl border border-champagne bg-ivory-cream px-3 py-1.5 text-xs text-navy"
        >
          <strong>{{ a.full_name }}</strong>
          <span class="text-navy/75">({{ a.email }})</span>
          <span class="rounded bg-champagne/50 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-rust">{{ a.role }}</span>
        </span>
      </div>

      <form class="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-4" @submit.prevent="addAdministrator">
        <input
          v-model="newAdmin.fullName"
          type="text"
          placeholder="Full Name"
          required
          class="rounded-xl border border-champagne-dark bg-ivory-cream px-3 py-2 text-xs text-navy"
        />
        <input
          v-model="newAdmin.email"
          type="email"
          placeholder="Email Address"
          required
          class="rounded-xl border border-champagne-dark bg-ivory-cream px-3 py-2 text-xs text-navy"
        />
        <div class="relative">
          <input
            v-model="newAdmin.password"
            :type="showNewAdminPassword ? 'text' : 'password'"
            minlength="10"
            placeholder="Password (10+ chars)"
            required
            class="w-full rounded-xl border border-champagne-dark bg-ivory-cream py-2 pl-3 pr-9 text-xs text-navy"
          />
          <button
            type="button"
            class="absolute right-2.5 top-1/2 -translate-y-1/2 text-navy/60 transition hover:text-rust focus:outline-none"
            :aria-label="showNewAdminPassword ? 'Hide password' : 'Show password'"
            :aria-pressed="showNewAdminPassword"
            @click="showNewAdminPassword = !showNewAdminPassword"
          >
            <EyeOff v-if="showNewAdminPassword" class="h-3.5 w-3.5" />
            <Eye v-else class="h-3.5 w-3.5" />
          </button>
        </div>
        <button type="submit" class="btn-rust py-2 text-xs" :disabled="creatingAdmin">
          {{ creatingAdmin ? 'Adding...' : 'Add Admin' }}
        </button>
      </form>

      <p v-if="adminNotice" class="mt-2 text-xs font-semibold text-burnt-orange">{{ adminNotice }}</p>
      <p v-if="adminError" class="mt-2 text-xs font-semibold text-rust">{{ adminError }}</p>
    </div>
  </div>
</template>
