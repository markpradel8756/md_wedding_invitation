<script setup lang="ts">
import {
  Copy,
  Download,
  Edit3,
  ExternalLink,
  FileSpreadsheet,
  Plus,
  QrCode,
  RefreshCw,
  RotateCcw,
  Search,
  Trash2,
  Upload,
  UserPlus,
  X
} from 'lucide-vue-next'
import type { AdminInvitationGroup, WeddingRole } from '~/types/wedding'

const props = defineProps<{
  roles: WeddingRole[]
}>()

const emit = defineEmits<{
  (e: 'changed'): void
}>()

const config = useRuntimeConfig()

const groups = ref<AdminInvitationGroup[]>([])
const loading = ref(true)
const search = ref('')
const statusFilter = ref('all')
const roleFilter = ref('all')
const sortBy = ref('created_desc')
const toast = ref<string | null>(null)

// Create / Edit Modal
const showModal = ref(false)
const editingGroupId = ref<string | null>(null)
const savingGroup = ref(false)
const modalError = ref<string | null>(null)

interface DraftGuest {
  id?: string
  firstName: string
  lastName: string
  email: string
  phone: string
  seatLabel: string
  dietaryNotes: string
  roleId: string
  customRoleTitle: string
  customRoleMessage: string
}

const draft = reactive({
  groupName: '',
  householdLabel: '',
  reservedSeats: 1,
  notes: '',
  customInvitationCode: '',
  personalMessageOverride: '',
  guests: [] as DraftGuest[]
})

// CSV Import Modal
const showImportModal = ref(false)
const csvFile = ref<File | null>(null)
const importing = ref(false)
const importResult = ref<{ created_groups: number; created_guests: number; errors: string[] } | null>(null)
const importError = ref<string | null>(null)

const regularRoleId = computed(
  () => props.roles.find((r) => r.slug === 'regular-guest')?.id || props.roles[0]?.id || ''
)

function notify(msg: string) {
  toast.value = msg
  setTimeout(() => {
    if (toast.value === msg) toast.value = null
  }, 3500)
}

async function loadGroups() {
  loading.value = true
  try {
    const res = await $fetch<{ groups: AdminInvitationGroup[] }>('/api/admin/guests', {
      query: {
        search: search.value || undefined,
        status: statusFilter.value,
        role: roleFilter.value,
        sort: sortBy.value
      }
    })
    groups.value = res.groups
  } finally {
    loading.value = false
  }
}

watch([statusFilter, roleFilter, sortBy], loadGroups)

let searchDebounce: ReturnType<typeof setTimeout> | null = null
watch(search, () => {
  if (searchDebounce) clearTimeout(searchDebounce)
  searchDebounce = setTimeout(loadGroups, 250)
})

function emptyGuest(index = 1): DraftGuest {
  return {
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    seatLabel: `Seat ${index}`,
    dietaryNotes: '',
    roleId: regularRoleId.value,
    customRoleTitle: '',
    customRoleMessage: ''
  }
}

function openCreateModal() {
  editingGroupId.value = null
  modalError.value = null
  draft.groupName = ''
  draft.householdLabel = ''
  draft.reservedSeats = 1
  draft.notes = ''
  draft.customInvitationCode = ''
  draft.personalMessageOverride = ''
  draft.guests = [emptyGuest(1)]
  showModal.value = true
}

function openEditModal(grp: AdminInvitationGroup) {
  editingGroupId.value = grp.id
  modalError.value = null
  draft.groupName = grp.group_name
  draft.householdLabel = grp.household_label || ''
  draft.reservedSeats = grp.reserved_seats
  draft.notes = grp.notes || ''
  draft.customInvitationCode = grp.invitation.invitation_code
  draft.personalMessageOverride = grp.invitation.personal_message_override || ''
  draft.guests = grp.guests.map((g, i) => ({
    id: g.id,
    firstName: g.first_name,
    lastName: g.last_name,
    email: g.email || '',
    phone: g.phone || '',
    seatLabel: g.seat_label || `Seat ${i + 1}`,
    dietaryNotes: g.dietary_notes || '',
    roleId: g.role_assignment?.role_id || regularRoleId.value,
    customRoleTitle: g.role_assignment?.custom_role_title || '',
    customRoleMessage: g.role_assignment?.custom_message || ''
  }))
  showModal.value = true
}

function addDraftGuest() {
  draft.guests.push(emptyGuest(draft.guests.length + 1))
  if (draft.reservedSeats < draft.guests.length) {
    draft.reservedSeats = draft.guests.length
  }
}

function removeDraftGuest(index: number) {
  if (draft.guests.length <= 1) return
  draft.guests.splice(index, 1)
}

async function saveGroup() {
  modalError.value = null
  savingGroup.value = true
  try {
    const payload = {
      groupName: draft.groupName.trim(),
      householdLabel: draft.householdLabel.trim() || null,
      reservedSeats: Math.max(Number(draft.reservedSeats) || 1, draft.guests.length),
      notes: draft.notes.trim() || null,
      customInvitationCode: !editingGroupId.value ? draft.customInvitationCode.trim() || null : undefined,
      personalMessageOverride: draft.personalMessageOverride.trim() || null,
      guests: draft.guests.map((g, idx) => ({
        id: g.id,
        firstName: g.firstName.trim(),
        lastName: g.lastName.trim(),
        email: g.email.trim() || null,
        phone: g.phone.trim() || null,
        isPrimaryContact: idx === 0,
        seatLabel: g.seatLabel.trim() || `Seat ${idx + 1}`,
        dietaryNotes: g.dietaryNotes.trim() || null,
        roleId: g.roleId || null,
        customRoleTitle: g.customRoleTitle.trim() || null,
        customRoleMessage: g.customRoleMessage.trim() || null
      }))
    }

    if (editingGroupId.value) {
      await $fetch(`/api/admin/guests/${editingGroupId.value}`, {
        method: 'PUT',
        body: payload
      })
      notify('Invitation group updated.')
    } else {
      await $fetch('/api/admin/guests', {
        method: 'POST',
        body: payload
      })
      notify('Invitation group created with unique code.')
    }

    showModal.value = false
    await loadGroups()
    emit('changed')
  } catch (err: any) {
    modalError.value = err?.data?.statusMessage || 'Failed to save invitation group.'
  } finally {
    savingGroup.value = false
  }
}

async function deleteGroup(grp: AdminInvitationGroup) {
  if (!confirm(`Delete "${grp.group_name}" and all ${grp.guests.length} guest(s) in this invitation?`)) {
    return
  }
  await $fetch(`/api/admin/guests/${grp.id}`, { method: 'DELETE' })
  notify(`Deleted "${grp.group_name}".`)
  await loadGroups()
  emit('changed')
}

async function reopenRsvp(grp: AdminInvitationGroup, resetResponses = false) {
  const actionLabel = resetResponses ? 'reset all RSVP responses to pending' : 'reopen RSVP for edits'
  if (!confirm(`Are you sure you want to ${actionLabel} for "${grp.group_name}"?`)) return
  await $fetch(`/api/admin/invitations/${grp.invitation.id}/reopen`, {
    method: 'POST',
    body: { resetResponses }
  })
  notify(resetResponses ? 'RSVP reset to pending.' : 'RSVP reopened for guest edits.')
  await loadGroups()
  emit('changed')
}

async function regenerateCode(grp: AdminInvitationGroup) {
  if (!confirm(`Generate a brand new invitation code for "${grp.group_name}"? Previous links will stop working.`)) {
    return
  }
  const res = await $fetch<{ invitation_code: string }>(
    `/api/admin/invitations/${grp.invitation.id}/regenerate-code`,
    { method: 'POST' }
  )
  notify(`New code generated: ${res.invitation_code}`)
  await loadGroups()
}

function getInviteUrl(code: string) {
  const base =
    typeof window !== 'undefined'
      ? window.location.origin
      : String(config.public.siteUrl || 'http://localhost:3000')
  return `${base.replace(/\/$/, '')}/invite/${encodeURIComponent(code)}`
}

async function copyInviteLink(code: string) {
  const url = getInviteUrl(code)
  try {
    await navigator.clipboard.writeText(url)
    notify(`Copied personalized link: ${url}`)
  } catch {
    notify(`Link: ${url}`)
  }
}

function downloadTemplateCsv() {
  const sample = [
    'group_name,household_label,reserved_seats,first_name,last_name,email,phone,role,custom_role_title,notes',
    'Santos Family,Immediate Family,2,Juan,Santos,juan@example.com,+639171234567,Principal Sponsor,,Vegetarian',
    'Santos Family,Immediate Family,2,Maria,Santos,maria@example.com,+639171234568,Principal Sponsor,,',
    'Reyes Household,College Friends,1,Paolo,Reyes,paolo@example.com,,Usher,,'
  ].join('\r\n')
  const blob = new Blob([sample], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = 'mark-desiree-guest-import-template.csv'
  a.click()
  URL.revokeObjectURL(url)
}

function onCsvFileChange(e: Event) {
  const input = e.target as HTMLInputElement
  csvFile.value = input.files?.[0] || null
}

async function handleCsvImport() {
  if (!csvFile.value) {
    importError.value = 'Please select a CSV file first.'
    return
  }
  importing.value = true
  importError.value = null
  importResult.value = null
  try {
    const fd = new FormData()
    fd.append('file', csvFile.value)
    const res = await $fetch<{
      created_groups: number
      created_guests: number
      errors: string[]
    }>('/api/admin/guests/import', {
      method: 'POST',
      body: fd
    })
    importResult.value = res
    await loadGroups()
    emit('changed')
  } catch (err: any) {
    importError.value = err?.data?.statusMessage || 'CSV import failed.'
  } finally {
    importing.value = false
  }
}

function isCustomRoleSelected(roleId: string) {
  return props.roles.find((r) => r.id === roleId)?.is_custom_role || false
}

onMounted(loadGroups)
</script>

<template>
  <div class="space-y-6">
    <!-- Toast Notification -->
    <div
      v-if="toast"
      class="rounded-xl border border-burnt-orange bg-burnt-orange px-4 py-3 text-xs font-semibold text-ivory shadow-md"
    >
      {{ toast }}
    </div>

    <!-- Action Bar -->
    <div class="rounded-2xl border border-champagne bg-ivory p-5 shadow-sm">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 class="font-heading text-xl font-semibold text-navy">Guest &amp; Invitation Management</h2>
          <p class="font-body text-xs text-navy/70">
            Manage families, reserved seats, wedding roles, unique codes, QR codes, and RSVP status.
          </p>
        </div>

        <div class="flex flex-wrap items-center gap-2">
          <button type="button" class="btn-rust py-2 text-xs" @click="openCreateModal">
            <UserPlus class="h-3.5 w-3.5" />
            <span>Add Invitation Group</span>
          </button>

          <button
            type="button"
            class="inline-flex items-center gap-1.5 rounded-full border border-navy/25 bg-ivory-cream px-4 py-2 font-heading text-xs font-semibold text-navy transition hover:border-rust hover:text-rust"
            @click="
              showImportModal = true;
              importResult = null;
              importError = null
            "
          >
            <Upload class="h-3.5 w-3.5" />
            <span>Import CSV</span>
          </button>

          <a
            href="/api/admin/guests/export?format=csv"
            class="inline-flex items-center gap-1.5 rounded-full border border-navy/25 bg-ivory-cream px-4 py-2 font-heading text-xs font-semibold text-navy transition hover:border-rust hover:text-rust"
          >
            <Download class="h-3.5 w-3.5" />
            <span>Export CSV</span>
          </a>

          <a
            href="/api/admin/guests/export?format=xlsx"
            class="inline-flex items-center gap-1.5 rounded-full border border-navy/25 bg-ivory-cream px-4 py-2 font-heading text-xs font-semibold text-navy transition hover:border-rust hover:text-rust"
          >
            <FileSpreadsheet class="h-3.5 w-3.5" />
            <span>Export Excel</span>
          </a>
        </div>
      </div>

      <!-- Search, Filters & Sort -->
      <div class="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div class="relative">
          <Search class="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-navy/45" />
          <input
            v-model="search"
            type="search"
            placeholder="Search guest, family, or code..."
            class="w-full rounded-xl border border-champagne-dark bg-ivory-cream py-2 pl-9 pr-3 text-xs text-navy focus:border-burnt-orange focus:outline-none"
          />
        </div>

        <select
          v-model="statusFilter"
          class="rounded-xl border border-champagne-dark bg-ivory-cream px-3 py-2 text-xs text-navy"
        >
          <option value="all">All RSVP Statuses</option>
          <option value="pending">Pending</option>
          <option value="submitted">Submitted</option>
          <option value="reopened">Reopened</option>
        </select>

        <select
          v-model="roleFilter"
          class="rounded-xl border border-champagne-dark bg-ivory-cream px-3 py-2 text-xs text-navy"
        >
          <option value="all">All Wedding Roles</option>
          <option value="entourage">All Entourage Roles</option>
          <option v-for="r in roles" :key="r.id" :value="r.slug">{{ r.name }}</option>
        </select>

        <select
          v-model="sortBy"
          class="rounded-xl border border-champagne-dark bg-ivory-cream px-3 py-2 text-xs text-navy"
        >
          <option value="created_desc">Newest First</option>
          <option value="created_asc">Oldest First</option>
          <option value="name_asc">Group Name (A–Z)</option>
          <option value="name_desc">Group Name (Z–A)</option>
          <option value="seats_desc">Most Reserved Seats</option>
        </select>
      </div>
    </div>

    <!-- Guest Groups List -->
    <div v-if="loading" class="rounded-2xl border border-champagne bg-ivory p-10 text-center text-sm text-navy/65">
      Loading invitation records...
    </div>

    <div
      v-else-if="groups.length === 0"
      class="rounded-2xl border border-champagne bg-ivory p-12 text-center"
    >
      <p class="font-heading text-xl font-semibold text-navy">No Invitation Groups Yet</p>
      <p class="mt-1 font-body text-sm text-navy/70">
        Add your first family or guest group, or bulk-import your guest list from CSV.
      </p>
      <button type="button" class="btn-rust mt-4 text-xs" @click="openCreateModal">
        <Plus class="h-4 w-4" />
        <span>Add First Invitation Group</span>
      </button>
    </div>

    <div v-else class="space-y-4">
      <div
        v-for="grp in groups"
        :key="grp.id"
        class="rounded-2xl border border-champagne bg-ivory p-5 shadow-sm"
      >
        <div class="flex flex-wrap items-start justify-between gap-4 border-b border-champagne/70 pb-4">
          <div>
            <div class="flex flex-wrap items-center gap-2">
              <h3 class="font-display text-xl font-semibold text-navy">{{ grp.group_name }}</h3>
              <span
                class="rounded-full px-2.5 py-0.5 font-heading text-[11px] font-bold uppercase tracking-wider"
                :class="{
                  'bg-burnt-orange text-ivory': grp.invitation.status === 'submitted',
                  'bg-champagne text-navy': grp.invitation.status === 'pending',
                  'bg-navy text-champagne': grp.invitation.status === 'reopened'
                }"
              >
                {{ grp.invitation.status }}
              </span>
              <span class="rounded-full border border-champagne-dark bg-ivory-cream px-2.5 py-0.5 font-mono text-xs font-semibold text-navy">
                {{ grp.invitation.invitation_code }}
              </span>
            </div>

            <p class="mt-1 font-body text-xs text-navy/70">
              {{ grp.reserved_seats }} reserved seat(s) • {{ grp.guests.length }} named guest(s)
              <span v-if="grp.household_label"> • {{ grp.household_label }}</span>
              <span v-if="grp.invitation.view_count > 0"> • Opened {{ grp.invitation.view_count }}x</span>
            </p>
          </div>

          <!-- Per-Invitation Actions -->
          <div class="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              class="inline-flex items-center gap-1 rounded-lg border border-champagne-dark bg-ivory-cream px-2.5 py-1.5 text-xs font-semibold text-navy hover:border-burnt-orange hover:text-burnt-orange"
              title="Copy personalized invitation link"
              @click="copyInviteLink(grp.invitation.invitation_code)"
            >
              <Copy class="h-3.5 w-3.5" />
              <span>Copy Link</span>
            </button>

            <a
              :href="`/invite/${encodeURIComponent(grp.invitation.invitation_code)}?preview=1`"
              target="_blank"
              class="inline-flex items-center gap-1 rounded-lg border border-champagne-dark bg-ivory-cream px-2.5 py-1.5 text-xs font-semibold text-navy hover:border-burnt-orange hover:text-burnt-orange"
              title="Preview personalized invitation"
            >
              <ExternalLink class="h-3.5 w-3.5" />
              <span>Preview</span>
            </a>

            <a
              :href="`/api/admin/invitations/${grp.invitation.id}/qrcode?format=png`"
              class="inline-flex items-center gap-1 rounded-lg border border-champagne-dark bg-ivory-cream px-2.5 py-1.5 text-xs font-semibold text-navy hover:border-burnt-orange hover:text-burnt-orange"
              title="Download Invitation QR Code (PNG)"
            >
              <QrCode class="h-3.5 w-3.5" />
              <span>QR PNG</span>
            </a>

            <button
              v-if="grp.invitation.status === 'submitted'"
              type="button"
              class="inline-flex items-center gap-1 rounded-lg border border-burnt-orange/50 bg-burnt-orange/10 px-2.5 py-1.5 text-xs font-semibold text-rust hover:bg-burnt-orange hover:text-ivory"
              @click="reopenRsvp(grp, false)"
            >
              <RotateCcw class="h-3.5 w-3.5" />
              <span>Reopen RSVP</span>
            </button>

            <button
              v-if="grp.invitation.status !== 'pending'"
              type="button"
              class="inline-flex items-center gap-1 rounded-lg border border-champagne-dark bg-ivory-cream px-2.5 py-1.5 text-xs font-semibold text-navy/80 hover:border-rust hover:text-rust"
              title="Reset responses back to pending"
              @click="reopenRsvp(grp, true)"
            >
              <span>Reset</span>
            </button>

            <button
              type="button"
              class="rounded-lg border border-champagne-dark bg-ivory-cream p-1.5 text-navy hover:border-burnt-orange hover:text-burnt-orange"
              title="Regenerate invitation code"
              @click="regenerateCode(grp)"
            >
              <RefreshCw class="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              class="rounded-lg border border-champagne-dark bg-ivory-cream p-1.5 text-navy hover:border-burnt-orange hover:text-burnt-orange"
              title="Edit group & guests"
              @click="openEditModal(grp)"
            >
              <Edit3 class="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              class="rounded-lg border border-rust/35 bg-ivory-cream p-1.5 text-rust hover:bg-rust hover:text-ivory"
              title="Delete group"
              @click="deleteGroup(grp)"
            >
              <Trash2 class="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        <!-- Guests Inside Group -->
        <div class="mt-3 overflow-x-auto">
          <table class="w-full min-w-[540px] text-left text-xs">
            <thead>
              <tr class="border-b border-champagne/60 font-heading uppercase tracking-wider text-navy/60">
                <th class="py-2 pr-3">Guest Name</th>
                <th class="py-2 pr-3">Wedding Role</th>
                <th class="py-2 pr-3">Attendance</th>
                <th class="py-2 pr-3">Role Response</th>
                <th class="py-2">Contact / Notes</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-champagne/40 text-navy">
              <tr v-for="g in grp.guests" :key="g.id">
                <td class="py-2.5 pr-3 font-semibold">{{ g.full_name }}</td>
                <td class="py-2.5 pr-3">
                  <span
                    class="rounded-full px-2 py-0.5 text-[11px] font-medium"
                    :class="
                      g.role_assignment?.is_entourage
                        ? 'bg-burnt-orange/15 text-rust'
                        : 'bg-champagne/40 text-navy/80'
                    "
                  >
                    {{ g.role_assignment?.custom_role_title || g.role_assignment?.role_name || 'Regular Guest' }}
                  </span>
                </td>
                <td class="py-2.5 pr-3">
                  <span
                    class="font-semibold capitalize"
                    :class="{
                      'text-burnt-orange': g.rsvp_response?.attendance_status === 'attending',
                      'text-rust': g.rsvp_response?.attendance_status === 'declined',
                      'text-navy/55': !g.rsvp_response || g.rsvp_response.attendance_status === 'pending'
                    }"
                  >
                    {{ g.rsvp_response?.attendance_status || 'pending' }}
                  </span>
                </td>
                <td class="py-2.5 pr-3 capitalize">
                  <span v-if="g.role_assignment?.is_entourage">
                    {{ g.rsvp_response?.role_response || g.role_assignment.role_status }}
                  </span>
                  <span v-else class="text-navy/45">—</span>
                </td>
                <td class="py-2.5 text-navy/70">
                  {{ [g.email, g.phone, g.dietary_notes].filter(Boolean).join(' • ') || '—' }}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <!-- Add / Edit Invitation Group Modal -->
    <Teleport to="body">
      <div
        v-if="showModal"
        class="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-navy-deep/80 p-4 backdrop-blur-sm"
        @click.self="showModal = false"
      >
        <div class="paper-ivory my-8 max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl p-6 sm:p-8">
          <div class="flex items-center justify-between border-b border-champagne pb-4">
            <h3 class="font-display text-2xl font-semibold text-navy">
              {{ editingGroupId ? 'Edit Invitation Group' : 'New Invitation Group' }}
            </h3>
            <button type="button" class="text-navy/60 hover:text-rust" @click="showModal = false">
              <X class="h-5 w-5" />
            </button>
          </div>

          <form class="mt-5 space-y-5" @submit.prevent="saveGroup">
            <div class="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div class="sm:col-span-2">
                <label class="block font-heading text-xs font-bold uppercase tracking-wider text-navy">
                  Group / Family Name *
                </label>
                <input
                  v-model="draft.groupName"
                  type="text"
                  required
                  placeholder="e.g., The Santos Family or Maria Clara"
                  class="mt-1 w-full rounded-xl border border-champagne-dark bg-ivory-cream px-3.5 py-2 text-sm text-navy"
                />
              </div>

              <div>
                <label class="block font-heading text-xs font-bold uppercase tracking-wider text-navy">
                  Reserved Seats *
                </label>
                <input
                  v-model.number="draft.reservedSeats"
                  type="number"
                  min="1"
                  max="25"
                  required
                  class="mt-1 w-full rounded-xl border border-champagne-dark bg-ivory-cream px-3.5 py-2 text-sm text-navy"
                />
              </div>
            </div>

            <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label class="block font-heading text-xs font-bold uppercase tracking-wider text-navy">
                  Household / Side Label (Optional)
                </label>
                <input
                  v-model="draft.householdLabel"
                  type="text"
                  placeholder="e.g., Bride’s Family, Groom’s College Friends"
                  class="mt-1 w-full rounded-xl border border-champagne-dark bg-ivory-cream px-3.5 py-2 text-sm text-navy"
                />
              </div>

              <div v-if="!editingGroupId">
                <label class="block font-heading text-xs font-bold uppercase tracking-wider text-navy">
                  Invitation Code (Leave blank to auto-generate)
                </label>
                <input
                  v-model="draft.customInvitationCode"
                  type="text"
                  placeholder="Auto-generated e.g. MD-7K9P-4X2Q"
                  class="mt-1 w-full rounded-xl border border-champagne-dark bg-ivory-cream px-3.5 py-2 font-mono text-sm uppercase text-navy"
                />
              </div>
            </div>

            <!-- Guests Inside Group -->
            <div class="space-y-3">
              <div class="flex items-center justify-between">
                <h4 class="font-heading text-sm font-bold uppercase tracking-wider text-rust">
                  Invited Guests ({{ draft.guests.length }})
                </h4>
                <button
                  type="button"
                  class="inline-flex items-center gap-1 rounded-full border border-rust/40 px-3 py-1 text-xs font-semibold text-rust hover:bg-rust hover:text-ivory"
                  @click="addDraftGuest"
                >
                  <Plus class="h-3.5 w-3.5" />
                  <span>Add Companion</span>
                </button>
              </div>

              <div
                v-for="(g, idx) in draft.guests"
                :key="idx"
                class="rounded-xl border border-champagne bg-ivory-cream p-4"
              >
                <div class="mb-3 flex items-center justify-between">
                  <span class="font-heading text-xs font-bold uppercase tracking-wider text-navy/70">
                    Guest {{ idx + 1 }}
                  </span>
                  <button
                    v-if="draft.guests.length > 1"
                    type="button"
                    class="text-xs font-semibold text-rust hover:underline"
                    @click="removeDraftGuest(idx)"
                  >
                    Remove
                  </button>
                </div>

                <div class="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <input
                    v-model="g.firstName"
                    type="text"
                    required
                    placeholder="First Name *"
                    class="rounded-lg border border-champagne-dark bg-ivory px-3 py-2 text-xs text-navy"
                  />
                  <input
                    v-model="g.lastName"
                    type="text"
                    required
                    placeholder="Last Name *"
                    class="rounded-lg border border-champagne-dark bg-ivory px-3 py-2 text-xs text-navy"
                  />
                  <select
                    v-model="g.roleId"
                    class="rounded-lg border border-champagne-dark bg-ivory px-3 py-2 text-xs text-navy"
                  >
                    <option v-for="r in roles" :key="r.id" :value="r.id">
                      {{ r.name }}
                    </option>
                  </select>
                </div>

                <div class="mt-2.5 grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <input
                    v-model="g.email"
                    type="email"
                    placeholder="Email (optional)"
                    class="rounded-lg border border-champagne bg-ivory px-3 py-1.5 text-xs text-navy"
                  />
                  <input
                    v-model="g.phone"
                    type="text"
                    placeholder="Phone (optional)"
                    class="rounded-lg border border-champagne bg-ivory px-3 py-1.5 text-xs text-navy"
                  />
                  <input
                    v-model="g.seatLabel"
                    type="text"
                    placeholder="Seat Label"
                    class="rounded-lg border border-champagne bg-ivory px-3 py-1.5 text-xs text-navy"
                  />
                </div>

                <div v-if="isCustomRoleSelected(g.roleId)" class="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <input
                    v-model="g.customRoleTitle"
                    type="text"
                    placeholder="Custom Wedding Role Title (e.g., Veil Sponsor)"
                    class="rounded-lg border border-burnt-orange/40 bg-ivory px-3 py-1.5 text-xs text-navy"
                  />
                  <input
                    v-model="g.customRoleMessage"
                    type="text"
                    placeholder="Custom Personalized Role Message (optional)"
                    class="rounded-lg border border-burnt-orange/40 bg-ivory px-3 py-1.5 text-xs text-navy"
                  />
                </div>
              </div>
            </div>

            <div>
              <label class="block font-heading text-xs font-bold uppercase tracking-wider text-navy">
                Personal Invitation Note Override (Optional)
              </label>
              <textarea
                v-model="draft.personalMessageOverride"
                rows="3"
                placeholder="Leave blank to use the default champagne personal message for entourage invitations."
                class="mt-1 w-full rounded-xl border border-champagne-dark bg-ivory-cream p-3 text-xs text-navy"
              />
            </div>

            <p v-if="modalError" class="rounded-lg bg-rust/10 p-3 text-xs font-semibold text-rust">
              {{ modalError }}
            </p>

            <div class="flex justify-end gap-3 pt-2">
              <button
                type="button"
                class="rounded-full border border-navy/25 px-5 py-2.5 font-heading text-xs font-semibold text-navy"
                @click="showModal = false"
              >
                Cancel
              </button>
              <button type="submit" class="btn-rust py-2.5 text-xs" :disabled="savingGroup">
                {{ savingGroup ? 'Saving...' : editingGroupId ? 'Update Group' : 'Create Invitation' }}
              </button>
            </div>
          </form>
        </div>
      </div>
    </Teleport>

    <!-- CSV Import Modal -->
    <Teleport to="body">
      <div
        v-if="showImportModal"
        class="fixed inset-0 z-50 flex items-center justify-center bg-navy-deep/80 p-4 backdrop-blur-sm"
        @click.self="showImportModal = false"
      >
        <div class="paper-ivory w-full max-w-lg rounded-2xl p-6 sm:p-8">
          <div class="flex items-center justify-between border-b border-champagne pb-3">
            <h3 class="font-display text-xl font-semibold text-navy">Import Guests from CSV</h3>
            <button type="button" class="text-navy/60 hover:text-rust" @click="showImportModal = false">
              <X class="h-5 w-5" />
            </button>
          </div>

          <p class="mt-3 font-body text-xs leading-relaxed text-navy/80">
            Rows sharing the same <code class="rounded bg-champagne/40 px-1">group_name</code> are grouped under a single invitation code and reserved seat count.
          </p>

          <button
            type="button"
            class="mt-3 inline-flex items-center gap-1.5 font-heading text-xs font-bold text-rust underline"
            @click="downloadTemplateCsv"
          >
            <Download class="h-3.5 w-3.5" />
            <span>Download Sample CSV Template</span>
          </button>

          <div class="mt-4">
            <input
              type="file"
              accept=".csv,text/csv"
              class="block w-full rounded-xl border border-champagne-dark bg-ivory-cream p-3 text-xs text-navy"
              @change="onCsvFileChange"
            />
          </div>

          <div v-if="importError" class="mt-3 rounded-lg bg-rust/10 p-3 text-xs text-rust">
            {{ importError }}
          </div>

          <div
            v-if="importResult"
            class="mt-3 rounded-lg border border-champagne-dark bg-champagne/30 p-3 text-xs text-navy"
          >
            <p class="font-semibold">
              Imported {{ importResult.created_groups }} group(s) and {{ importResult.created_guests }} guest(s).
            </p>
            <ul v-if="importResult.errors.length > 0" class="mt-2 list-disc pl-4 text-rust">
              <li v-for="(err, i) in importResult.errors" :key="i">{{ err }}</li>
            </ul>
          </div>

          <div class="mt-5 flex justify-end gap-2">
            <button
              type="button"
              class="rounded-full border border-navy/25 px-4 py-2 text-xs font-semibold text-navy"
              @click="showImportModal = false"
            >
              Close
            </button>
            <button
              type="button"
              class="btn-rust py-2 text-xs"
              :disabled="importing"
              @click="handleCsvImport"
            >
              {{ importing ? 'Importing...' : 'Run CSV Import' }}
            </button>
          </div>
        </div>
      </div>
    </Teleport>
  </div>
</template>
