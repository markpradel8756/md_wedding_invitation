<script setup lang="ts">
import { Plus, Save, Trash2 } from 'lucide-vue-next'
import type { WeddingRole, WeddingSettings } from '~/types/wedding'

const emit = defineEmits<{
  (e: 'saved'): void
}>()

const settings = ref<WeddingSettings | null>(null)
const roles = ref<WeddingRole[]>([])
const loading = ref(true)
const saving = ref(false)
const statusMsg = ref<string | null>(null)
const errorMsg = ref<string | null>(null)

const newRole = reactive({
  name: '',
  is_entourage: true,
  show_personal_message: true,
  invitation_heading: 'A Special Role For You',
  invitation_message: '',
  role_question: ''
})

async function loadAll() {
  loading.value = true
  try {
    const [settingsRes, rolesRes] = await Promise.all([
      $fetch<{ settings: WeddingSettings }>('/api/admin/settings'),
      $fetch<{ roles: WeddingRole[] }>('/api/admin/roles')
    ])
    settings.value = settingsRes.settings
    roles.value = rolesRes.roles
  } finally {
    loading.value = false
  }
}

async function saveSettings() {
  if (!settings.value) return
  saving.value = true
  statusMsg.value = null
  errorMsg.value = null
  try {
    const res = await $fetch<{ settings: WeddingSettings }>('/api/admin/settings', {
      method: 'PUT',
      body: {
        partner_one_name: settings.value.partner_one_name,
        partner_two_name: settings.value.partner_two_name,
        website_title: settings.value.website_title,
        tagline: settings.value.tagline,
        wedding_date: settings.value.wedding_date,
        wedding_day_label: settings.value.wedding_day_label,
        wedding_time: settings.value.wedding_time,
        wedding_time_tba: settings.value.wedding_time_tba,
        timezone: settings.value.timezone,
        ceremony_venue: settings.value.ceremony_venue,
        ceremony_address: settings.value.ceremony_address,
        ceremony_venue_tba: settings.value.ceremony_venue_tba,
        reception_venue: settings.value.reception_venue,
        reception_address: settings.value.reception_address,
        reception_venue_tba: settings.value.reception_venue_tba,
        rsvp_deadline: settings.value.rsvp_deadline,
        rsvp_enabled: settings.value.rsvp_enabled,
        personal_invitation_message: settings.value.personal_invitation_message,
        entourage_usher_message: settings.value.entourage_usher_message,
        entourage_usher_question: settings.value.entourage_usher_question,
        dress_code: settings.value.dress_code,
        love_story: settings.value.love_story,
        faqs: settings.value.faqs,
        section_visibility: settings.value.section_visibility
      }
    })
    settings.value = res.settings
    statusMsg.value = 'Wedding settings saved and published.'
    emit('saved')
  } catch (err: any) {
    errorMsg.value = err?.data?.statusMessage || 'Failed to save settings.'
  } finally {
    saving.value = false
  }
}

async function saveRole(role: WeddingRole) {
  await $fetch(`/api/admin/roles/${role.id}`, {
    method: 'PUT',
    body: {
      name: role.name,
      is_entourage: role.is_entourage,
      show_personal_message: role.show_personal_message,
      invitation_heading: role.invitation_heading,
      invitation_message: role.invitation_message,
      role_question: role.role_question
    }
  })
  statusMsg.value = `Updated role "${role.name}".`
  emit('saved')
}

async function createCustomRole() {
  if (!newRole.name.trim()) return
  const res = await $fetch<{ role: WeddingRole }>('/api/admin/roles', {
    method: 'POST',
    body: { ...newRole }
  })
  roles.value.push(res.role)
  newRole.name = ''
  newRole.invitation_message = ''
  newRole.role_question = ''
  statusMsg.value = `Added new role "${res.role.name}".`
  emit('saved')
}

function addLoveStoryChapter() {
  settings.value?.love_story.push({
    year: 'New Milestone',
    title: 'Our Next Chapter',
    description: '',
    image_url: '/images/couple-placeholder-1.jpg'
  })
}

function addFaqItem() {
  settings.value?.faqs.push({
    question: '',
    answer: ''
  })
}

const sectionLabels: Record<string, string> = {
  love_story: 'Our Love Story',
  gallery: "Couple's Photo Gallery",
  entourage: 'Wedding Entourage',
  ceremony_details: 'Ceremony Details',
  reception_details: 'Reception Details',
  wedding_program: 'Wedding Program',
  venue_maps: 'Venue Maps & Directions',
  dress_code: 'Dress Code Guidance',
  faqs: 'Frequently Asked Questions',
  guest_messages: 'Guest Messages Wall',
  rsvp: 'Guest RSVP Section'
}

onMounted(loadAll)
</script>

<template>
  <div v-if="loading || !settings" class="rounded-2xl border border-champagne bg-ivory p-10 text-center text-sm text-navy/65">
    Loading wedding configuration...
  </div>

  <div v-else class="space-y-8">
    <div
      v-if="statusMsg"
      class="rounded-xl bg-burnt-orange px-4 py-3 text-xs font-semibold text-ivory shadow"
    >
      {{ statusMsg }}
    </div>
    <div v-if="errorMsg" class="rounded-xl bg-rust/15 px-4 py-3 text-xs font-semibold text-rust">
      {{ errorMsg }}
    </div>

    <!-- 1. Core Wedding Information -->
    <form class="space-y-8" @submit.prevent="saveSettings">
      <div class="rounded-2xl border border-champagne bg-ivory p-6 shadow-sm">
        <h2 class="font-heading text-xl font-semibold text-navy">Wedding Information &amp; Schedule</h2>
        <div class="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label class="block text-xs font-bold uppercase tracking-wider text-navy/75">Partner 1</label>
            <input v-model="settings.partner_one_name" type="text" class="mt-1 w-full rounded-xl border border-champagne-dark bg-ivory-cream px-3 py-2 text-sm text-navy" />
          </div>
          <div>
            <label class="block text-xs font-bold uppercase tracking-wider text-navy/75">Partner 2</label>
            <input v-model="settings.partner_two_name" type="text" class="mt-1 w-full rounded-xl border border-champagne-dark bg-ivory-cream px-3 py-2 text-sm text-navy" />
          </div>
          <div>
            <label class="block text-xs font-bold uppercase tracking-wider text-navy/75">Website Title</label>
            <input v-model="settings.website_title" type="text" class="mt-1 w-full rounded-xl border border-champagne-dark bg-ivory-cream px-3 py-2 text-sm text-navy" />
          </div>
          <div>
            <label class="block text-xs font-bold uppercase tracking-wider text-navy/75">Wedding Date</label>
            <input v-model="settings.wedding_date" type="date" class="mt-1 w-full rounded-xl border border-champagne-dark bg-ivory-cream px-3 py-2 text-sm text-navy" />
          </div>
          <div>
            <label class="block text-xs font-bold uppercase tracking-wider text-navy/75">Day of Week</label>
            <input v-model="settings.wedding_day_label" type="text" class="mt-1 w-full rounded-xl border border-champagne-dark bg-ivory-cream px-3 py-2 text-sm text-navy" />
          </div>
          <div>
            <label class="block text-xs font-bold uppercase tracking-wider text-navy/75">Wedding Time (HH:mm)</label>
            <div class="mt-1 flex items-center gap-2">
              <input
                v-model="settings.wedding_time"
                type="time"
                :disabled="settings.wedding_time_tba"
                class="w-full rounded-xl border border-champagne-dark bg-ivory-cream px-3 py-2 text-sm text-navy disabled:opacity-50"
              />
              <label class="flex shrink-0 items-center gap-1.5 text-xs text-navy">
                <input v-model="settings.wedding_time_tba" type="checkbox" class="accent-rust" />
                TBA
              </label>
            </div>
          </div>
          <div>
            <label class="block text-xs font-bold uppercase tracking-wider text-navy/75">Ceremony Venue</label>
            <div class="mt-1 flex items-center gap-2">
              <input v-model="settings.ceremony_venue" type="text" class="w-full rounded-xl border border-champagne-dark bg-ivory-cream px-3 py-2 text-sm text-navy" />
              <label class="flex shrink-0 items-center gap-1.5 text-xs text-navy">
                <input v-model="settings.ceremony_venue_tba" type="checkbox" class="accent-rust" />
                TBA
              </label>
            </div>
          </div>
          <div>
            <label class="block text-xs font-bold uppercase tracking-wider text-navy/75">Reception Venue</label>
            <div class="mt-1 flex items-center gap-2">
              <input v-model="settings.reception_venue" type="text" class="w-full rounded-xl border border-champagne-dark bg-ivory-cream px-3 py-2 text-sm text-navy" />
              <label class="flex shrink-0 items-center gap-1.5 text-xs text-navy">
                <input v-model="settings.reception_venue_tba" type="checkbox" class="accent-rust" />
                TBA
              </label>
            </div>
          </div>
          <div>
            <label class="block text-xs font-bold uppercase tracking-wider text-navy/75">RSVP Deadline (Optional)</label>
            <input
              v-model="settings.rsvp_deadline"
              type="datetime-local"
              class="mt-1 w-full rounded-xl border border-champagne-dark bg-ivory-cream px-3 py-2 text-sm text-navy"
            />
          </div>
        </div>

        <div class="mt-4 flex flex-wrap items-center gap-6">
          <label class="inline-flex items-center gap-2 text-xs font-semibold text-navy">
            <input v-model="settings.rsvp_enabled" type="checkbox" class="h-4 w-4 accent-rust" />
            <span>Accepting Guest RSVP Submissions</span>
          </label>
          <div class="flex-1">
            <input
              v-model="settings.tagline"
              type="text"
              placeholder="Tagline (e.g., Together, Forever Begins.)"
              class="w-full rounded-xl border border-champagne-dark bg-ivory-cream px-3 py-1.5 text-xs text-navy"
            />
          </div>
        </div>
      </div>

      <!-- 2. Champagne Personal Invitation Message & Usher Copy -->
      <div class="rounded-2xl border border-champagne bg-ivory p-6 shadow-sm">
        <h2 class="font-heading text-xl font-semibold text-navy">Personal &amp; Entourage Invitation Messages</h2>
        <div class="mt-4 space-y-4">
          <div>
            <label class="block text-xs font-bold uppercase tracking-wider text-navy/75">
              Champagne Scalloped Personal Invitation Message
            </label>
            <textarea
              v-model="settings.personal_invitation_message"
              rows="7"
              class="mt-1 w-full rounded-xl border border-champagne-dark bg-ivory-cream p-3.5 text-sm text-navy"
            />
          </div>

          <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label class="block text-xs font-bold uppercase tracking-wider text-navy/75">
                Usher / Usherette Invitation Message
              </label>
              <textarea
                v-model="settings.entourage_usher_message"
                rows="3"
                class="mt-1 w-full rounded-xl border border-champagne-dark bg-ivory-cream p-3 text-sm text-navy"
              />
            </div>
            <div>
              <label class="block text-xs font-bold uppercase tracking-wider text-navy/75">
                Usher / Usherette Role Question
              </label>
              <input
                v-model="settings.entourage_usher_question"
                type="text"
                class="mt-1 w-full rounded-xl border border-champagne-dark bg-ivory-cream px-3 py-2 text-sm text-navy"
              />
            </div>
          </div>
        </div>
      </div>

      <!-- 3. Dress Code & Website Sections Visibility -->
      <div class="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div class="rounded-2xl border border-champagne bg-ivory p-6 shadow-sm">
          <h2 class="font-heading text-xl font-semibold text-navy">Dress Code Recommendations</h2>
          <div class="mt-4 space-y-3">
            <input v-model="settings.dress_code.title" type="text" placeholder="Title" class="w-full rounded-xl border border-champagne-dark bg-ivory-cream px-3 py-2 text-xs text-navy" />
            <input v-model="settings.dress_code.subtitle" type="text" placeholder="Subtitle" class="w-full rounded-xl border border-champagne-dark bg-ivory-cream px-3 py-2 text-xs text-navy" />
            <textarea v-model="settings.dress_code.gentlemen" rows="2" placeholder="Gentlemen attire" class="w-full rounded-xl border border-champagne-dark bg-ivory-cream p-2.5 text-xs text-navy" />
            <textarea v-model="settings.dress_code.ladies" rows="2" placeholder="Ladies attire" class="w-full rounded-xl border border-champagne-dark bg-ivory-cream p-2.5 text-xs text-navy" />
            <input v-model="settings.dress_code.notes" type="text" placeholder="Additional note" class="w-full rounded-xl border border-champagne-dark bg-ivory-cream px-3 py-2 text-xs text-navy" />
          </div>
        </div>

        <div class="rounded-2xl border border-champagne bg-ivory p-6 shadow-sm">
          <h2 class="font-heading text-xl font-semibold text-navy">Visible Website Sections</h2>
          <p class="mt-1 font-body text-xs text-navy/70">
            Hide sections until ready or publish them live at any time.
          </p>
          <div class="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <label
              v-for="(label, key) in sectionLabels"
              :key="key"
              class="flex cursor-pointer items-center gap-2.5 rounded-xl border border-champagne/80 bg-ivory-cream px-3.5 py-2.5 text-xs font-semibold text-navy"
            >
              <input
                v-model="(settings.section_visibility as any)[key]"
                type="checkbox"
                class="h-4 w-4 accent-rust"
              />
              <span>{{ label }}</span>
            </label>
          </div>
        </div>
      </div>

      <!-- 4. Love Story & FAQs Editors -->
      <div class="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div class="rounded-2xl border border-champagne bg-ivory p-6 shadow-sm">
          <div class="flex items-center justify-between">
            <h2 class="font-heading text-xl font-semibold text-navy">Our Love Story</h2>
            <button type="button" class="inline-flex items-center gap-1 text-xs font-bold text-rust" @click="addLoveStoryChapter">
              <Plus class="h-3.5 w-3.5" /> Add Chapter
            </button>
          </div>
          <div class="mt-4 space-y-3">
            <div v-for="(item, idx) in settings.love_story" :key="idx" class="rounded-xl border border-champagne bg-ivory-cream p-3 space-y-2">
              <div class="flex gap-2">
                <input v-model="item.year" type="text" placeholder="Year / Label" class="w-1/3 rounded-lg border border-champagne-dark bg-ivory px-2.5 py-1.5 text-xs text-navy" />
                <input v-model="item.title" type="text" placeholder="Chapter Title" class="flex-1 rounded-lg border border-champagne-dark bg-ivory px-2.5 py-1.5 text-xs text-navy" />
                <button type="button" class="text-rust" @click="settings.love_story.splice(idx, 1)">
                  <Trash2 class="h-4 w-4" />
                </button>
              </div>
              <textarea v-model="item.description" rows="2" placeholder="Story text" class="w-full rounded-lg border border-champagne bg-ivory p-2 text-xs text-navy" />
              <input v-model="item.image_url" type="text" placeholder="Photo URL (e.g., /images/couple-placeholder-1.jpg)" class="w-full rounded-lg border border-champagne bg-ivory px-2.5 py-1.5 text-xs text-navy" />
            </div>
          </div>
        </div>

        <div class="rounded-2xl border border-champagne bg-ivory p-6 shadow-sm">
          <div class="flex items-center justify-between">
            <h2 class="font-heading text-xl font-semibold text-navy">Frequently Asked Questions</h2>
            <button type="button" class="inline-flex items-center gap-1 text-xs font-bold text-rust" @click="addFaqItem">
              <Plus class="h-3.5 w-3.5" /> Add FAQ
            </button>
          </div>
          <div class="mt-4 space-y-3">
            <div v-for="(faq, idx) in settings.faqs" :key="idx" class="rounded-xl border border-champagne bg-ivory-cream p-3 space-y-2">
              <div class="flex gap-2">
                <input v-model="faq.question" type="text" placeholder="Question" class="flex-1 rounded-lg border border-champagne-dark bg-ivory px-2.5 py-1.5 text-xs font-semibold text-navy" />
                <button type="button" class="text-rust" @click="settings.faqs.splice(idx, 1)">
                  <Trash2 class="h-4 w-4" />
                </button>
              </div>
              <textarea v-model="faq.answer" rows="2" placeholder="Answer" class="w-full rounded-lg border border-champagne bg-ivory p-2 text-xs text-navy" />
            </div>
          </div>
        </div>
      </div>

      <div class="flex justify-end">
        <button type="submit" class="btn-rust" :disabled="saving">
          <Save class="h-4 w-4" />
          <span>{{ saving ? 'Saving Settings...' : 'Save All Website Settings' }}</span>
        </button>
      </div>
    </form>

    <!-- 5. Wedding Roles Manager -->
    <div class="rounded-2xl border border-champagne bg-ivory p-6 shadow-sm">
      <h2 class="font-heading text-xl font-semibold text-navy">Wedding Roles &amp; Entourage Templates</h2>
      <p class="mt-1 font-body text-xs text-navy/70">
        Customize personalized messages and role questions for each wedding role.
      </p>

      <div class="mt-4 space-y-3">
        <div
          v-for="role in roles"
          :key="role.id"
          class="rounded-xl border border-champagne bg-ivory-cream p-4"
        >
          <div class="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <input v-model="role.name" type="text" class="rounded-lg border border-champagne-dark bg-ivory px-3 py-1.5 text-xs font-semibold text-navy" />
            <input v-model="role.invitation_heading" type="text" placeholder="Card Heading" class="rounded-lg border border-champagne bg-ivory px-3 py-1.5 text-xs text-navy" />
            <input v-model="role.role_question" type="text" placeholder="Role Question" class="rounded-lg border border-champagne bg-ivory px-3 py-1.5 text-xs text-navy" />
          </div>
          <textarea v-model="role.invitation_message" rows="2" placeholder="Personalized role message" class="mt-2 w-full rounded-lg border border-champagne bg-ivory p-2 text-xs text-navy" />
          <div class="mt-2 flex flex-wrap items-center justify-between gap-2">
            <div class="flex gap-4 text-xs text-navy">
              <label class="inline-flex items-center gap-1.5">
                <input v-model="role.is_entourage" type="checkbox" class="accent-rust" />
                Entourage Role (Accept/Decline toggle)
              </label>
              <label class="inline-flex items-center gap-1.5">
                <input v-model="role.show_personal_message" type="checkbox" class="accent-rust" />
                Show Champagne Personal Note
              </label>
            </div>
            <button type="button" class="rounded-full bg-navy px-3.5 py-1 text-xs font-semibold text-ivory hover:bg-rust" @click="saveRole(role)">
              Save Role
            </button>
          </div>
        </div>
      </div>

      <!-- Add Custom Role -->
      <div class="mt-6 rounded-xl border border-dashed border-champagne-dark bg-champagne/20 p-4">
        <p class="font-heading text-xs font-bold uppercase tracking-wider text-rust">Create Additional Custom Role</p>
        <div class="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-3">
          <input v-model="newRole.name" type="text" placeholder="Role Name (e.g., Candle Sponsor)" class="rounded-lg border border-champagne-dark bg-ivory px-3 py-1.5 text-xs text-navy" />
          <input v-model="newRole.role_question" type="text" placeholder="Question (e.g., Will you light our candle?)" class="rounded-lg border border-champagne-dark bg-ivory px-3 py-1.5 text-xs text-navy" />
          <button type="button" class="btn-rust py-1.5 text-xs" @click="createCustomRole">
            <Plus class="h-3.5 w-3.5" /> Add Role
          </button>
        </div>
      </div>
    </div>
  </div>
</template>
