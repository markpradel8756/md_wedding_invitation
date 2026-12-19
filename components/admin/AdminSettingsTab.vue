<script setup lang="ts">
import { ArrowDown, ArrowUp, Plus, Save, Trash2, Users } from 'lucide-vue-next'
import type { WeddingSettings } from '~/types/wedding'

const emit = defineEmits<{
  (e: 'saved'): void
}>()

const settings = ref<WeddingSettings | null>(null)
const loading = ref(true)
const saving = ref(false)
const savingEntourage = ref(false)
const statusMsg = ref<string | null>(null)
const errorMsg = ref<string | null>(null)

const newEntourageMember = reactive({
  name: '',
  role: '',
  customRole: ''
})

const CUSTOM_ROLE_OPTION = '__custom__'

const suggestedRoles = [
  "Parents of the Bride",
  "Parents of the Groom",
  "Groom's Witness",
  "Bride's Witness",
  'Wedding Coordinator',
  'Director of the Feast',
  'Assistant Director of the Feast',
  'Food Director',
  'Chairman',
  'Officiating Minister',
  'Speaker',
  'Program Director / Host',
  'Maid of Honor',
  'Best Man',
  'Bridesmaid',
  'Groomsman',
  'Ring Bearer',
  'Bible Bearer',
  'Flower Girl',
  'Usher',
  'Usherette',
  'Principal Sponsor',
  'Secondary Sponsor'
]

async function loadAll() {
  loading.value = true
  try {
    const settingsRes = await $fetch<{ settings: WeddingSettings }>('/api/admin/settings')
    settings.value = {
      ...settingsRes.settings,
      entourage_list: Array.isArray(settingsRes.settings.entourage_list)
        ? settingsRes.settings.entourage_list
        : []
    }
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
        entourage_list: settings.value.entourage_list
          .map((m) => ({ name: m.name.trim(), role: m.role.trim() }))
          .filter((m) => m.name && m.role),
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

function addEntourageMember() {
  if (!settings.value) return
  const name = newEntourageMember.name.trim()
  const role =
    newEntourageMember.role === CUSTOM_ROLE_OPTION
      ? newEntourageMember.customRole.trim()
      : newEntourageMember.role.trim()
  if (!name || !role) {
    errorMsg.value = 'Please enter the person’s name and select their role.'
    return
  }
  errorMsg.value = null
  settings.value.entourage_list.push({ name, role })
  newEntourageMember.name = ''
}

function getRoleOptionsForMember(currentRole: string) {
  if (currentRole && !suggestedRoles.includes(currentRole)) {
    return [currentRole, ...suggestedRoles]
  }
  return suggestedRoles
}

function moveEntourageMember(index: number, direction: -1 | 1) {
  if (!settings.value) return
  const list = settings.value.entourage_list
  const target = index + direction
  if (target < 0 || target >= list.length) return
  const [moved] = list.splice(index, 1)
  list.splice(target, 0, moved)
}

function removeEntourageMember(index: number) {
  settings.value?.entourage_list.splice(index, 1)
}

async function saveEntourageOnly() {
  if (!settings.value) return
  savingEntourage.value = true
  statusMsg.value = null
  errorMsg.value = null
  try {
    const cleaned = settings.value.entourage_list
      .map((m) => ({ name: m.name.trim(), role: m.role.trim() }))
      .filter((m) => m.name && m.role)
    const res = await $fetch<{ settings: WeddingSettings }>('/api/admin/settings', {
      method: 'PUT',
      body: { entourage_list: cleaned }
    })
    settings.value = res.settings
    statusMsg.value = `Saved ${cleaned.length} wedding entourage entry(ies) and published to the invitation.`
    emit('saved')
  } catch (err: any) {
    errorMsg.value = err?.data?.statusMessage || 'Failed to save wedding entourage.'
  } finally {
    savingEntourage.value = false
  }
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

    <!-- 5. Wedding Entourage Manager (Manual Name + Role Assignment) -->
    <div class="rounded-2xl border border-champagne bg-ivory p-6 shadow-sm">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div class="flex items-center gap-2">
            <Users class="h-5 w-5 text-burnt-orange" />
            <h2 class="font-heading text-xl font-semibold text-navy">Wedding Entourage &amp; Roles</h2>
          </div>
          <p class="mt-1 font-body text-xs text-navy/70">
            Add each person’s name and assign their exact wedding role. People sharing the same role are automatically grouped together on the public Wedding Entourage section.
          </p>
        </div>

        <button
          type="button"
          class="btn-rust py-2 text-xs"
          :disabled="savingEntourage"
          @click="saveEntourageOnly"
        >
          <Save class="h-3.5 w-3.5" />
          <span>{{ savingEntourage ? 'Saving...' : 'Save Entourage List' }}</span>
        </button>
      </div>

      <!-- Quick Add Person + Role Row -->
      <div class="mt-5 rounded-xl border border-dashed border-champagne-dark bg-champagne/20 p-4">
        <p class="font-heading text-xs font-bold uppercase tracking-wider text-rust">
          Add Entourage Member
        </p>
        <div class="mt-2.5 grid grid-cols-1 gap-2.5 sm:grid-cols-12">
          <input
            v-model="newEntourageMember.name"
            type="text"
            placeholder="Person’s Name (e.g., Mr. Eugenio Cortez)"
            class="rounded-lg border border-champagne-dark bg-ivory px-3 py-2 text-xs text-navy sm:col-span-5"
            @keydown.enter.prevent="addEntourageMember"
          />
          <select
            v-model="newEntourageMember.role"
            aria-label="Select Wedding Role"
            class="rounded-lg border border-champagne-dark bg-ivory px-3 py-2 text-xs text-navy sm:col-span-5"
          >
            <option value="" disabled>Select Wedding Role...</option>
            <option v-for="r in suggestedRoles" :key="r" :value="r">
              {{ r }}
            </option>
            <option :value="CUSTOM_ROLE_OPTION">+ Custom Role...</option>
          </select>
          <button
            type="button"
            class="btn-rust py-2 text-xs sm:col-span-2"
            @click="addEntourageMember"
          >
            <Plus class="h-3.5 w-3.5" />
            <span>Add</span>
          </button>
        </div>
        <div v-if="newEntourageMember.role === CUSTOM_ROLE_OPTION" class="mt-2.5">
          <input
            v-model="newEntourageMember.customRole"
            type="text"
            placeholder="Type custom role name..."
            class="w-full rounded-lg border border-burnt-orange/50 bg-ivory px-3 py-2 text-xs text-navy"
            @keydown.enter.prevent="addEntourageMember"
          />
        </div>
        <p class="mt-2 font-body text-[11px] text-navy/65">
          Tip: Your selected role stays picked so you can quickly add multiple people under the same role (e.g., all Bridesmaids or Groomsmen), then click <strong>Save Entourage List</strong>.
        </p>
      </div>

      <!-- Current Entourage Entries -->
      <div v-if="settings.entourage_list.length > 0" class="mt-5 space-y-2.5">
        <div
          v-for="(member, idx) in settings.entourage_list"
          :key="idx"
          class="flex flex-col gap-2 rounded-xl border border-champagne bg-ivory-cream p-3 sm:flex-row sm:items-center"
        >
          <span class="w-6 shrink-0 text-center font-mono text-[11px] text-navy/50">
            {{ idx + 1 }}
          </span>
          <input
            v-model="member.name"
            type="text"
            placeholder="Person’s Name"
            class="flex-1 rounded-lg border border-champagne-dark bg-ivory px-3 py-1.5 text-xs font-semibold text-navy"
          />
          <select
            v-model="member.role"
            aria-label="Member Wedding Role"
            class="flex-1 rounded-lg border border-champagne bg-ivory px-3 py-1.5 text-xs text-rust"
          >
            <option v-for="r in getRoleOptionsForMember(member.role)" :key="r" :value="r">
              {{ r }}
            </option>
          </select>
          <div class="flex shrink-0 items-center justify-end gap-1">
            <button
              type="button"
              class="rounded-lg border border-champagne bg-ivory p-1.5 text-navy/70 hover:border-navy hover:text-navy disabled:opacity-35"
              :disabled="idx === 0"
              title="Move up"
              @click="moveEntourageMember(idx, -1)"
            >
              <ArrowUp class="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              class="rounded-lg border border-champagne bg-ivory p-1.5 text-navy/70 hover:border-navy hover:text-navy disabled:opacity-35"
              :disabled="idx === settings.entourage_list.length - 1"
              title="Move down"
              @click="moveEntourageMember(idx, 1)"
            >
              <ArrowDown class="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              class="rounded-lg border border-rust/35 bg-ivory p-1.5 text-rust hover:bg-rust hover:text-ivory"
              title="Remove entry"
              @click="removeEntourageMember(idx)"
            >
              <Trash2 class="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      <p v-else class="mt-5 rounded-xl border border-champagne/70 bg-ivory-cream py-6 text-center font-body text-xs italic text-navy/65">
        No entourage members added yet. Use the form above to add names and roles.
      </p>
    </div>
  </div>
</template>
