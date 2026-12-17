<script setup lang="ts">
import {
  AlertCircle,
  CheckCircle2,
  ClipboardCheck,
  KeyRound,
  Lock,
  MessageSquareHeart,
  Search,
  Send,
  Sparkles,
  Users,
  XCircle
} from 'lucide-vue-next'
import type { VerifiedInvitationPayload } from '~/types/wedding'

const props = withDefaults(
  defineProps<{
    configured: boolean
    rsvpEnabled?: boolean
    rsvpDeadline?: string | null
    initialInvitation?: VerifiedInvitationPayload | null
    previewMode?: boolean
  }>(),
  {
    rsvpEnabled: true,
    rsvpDeadline: null,
    initialInvitation: null,
    previewMode: false
  }
)

const emit = defineEmits<{
  (e: 'verified', invitation: VerifiedInvitationPayload): void
  (e: 'submitted', invitation: VerifiedInvitationPayload): void
}>()

// Search & Verification state
const searchMode = ref<'name' | 'code'>('name')
const fullNameInput = ref('')
const codeInput = ref('')
const nameMatchFound = ref(false)
const lookupMessage = ref<string | null>(null)
const lookupError = ref<string | null>(null)
const isSearching = ref(false)

// Verified invitation & form state
const invitation = ref<VerifiedInvitationPayload | null>(props.initialInvitation || null)
const step = ref<'verify' | 'form' | 'review' | 'submitted'>(
  props.initialInvitation
    ? props.initialInvitation.already_submitted
      ? 'submitted'
      : 'form'
    : 'verify'
)

const decisions = reactive<
  Record<
    string,
    {
      attendanceStatus: 'attending' | 'declined'
      roleResponse: 'not_applicable' | 'accepted' | 'declined'
    }
  >
>({})

const personalMessage = ref('')
const messageAuthorName = ref('')
const messageIsPublic = ref(true)
const submitError = ref<string | null>(null)
const isSubmitting = ref(false)

function hydrateDecisions(inv: VerifiedInvitationPayload) {
  for (const key of Object.keys(decisions)) {
    delete decisions[key]
  }
  for (const g of inv.guests) {
    const existingAttendance = g.rsvp_response.attendance_status
    const isEntourage = Boolean(g.role_assignment?.is_entourage)
    const existingRole = g.rsvp_response.role_response
    decisions[g.id] = {
      attendanceStatus: existingAttendance === 'declined' ? 'declined' : 'attending',
      roleResponse: isEntourage
        ? existingRole === 'declined'
          ? 'declined'
          : 'accepted'
        : 'not_applicable'
    }
  }
  if (!messageAuthorName.value) {
    messageAuthorName.value = inv.group.group_name
  }
  if (inv.existing_message) {
    personalMessage.value = inv.existing_message.message
    messageAuthorName.value = inv.existing_message.author_name
    messageIsPublic.value = inv.existing_message.is_public
  }
}

watch(
  () => props.initialInvitation,
  (val) => {
    if (val) {
      invitation.value = val
      hydrateDecisions(val)
      step.value = val.already_submitted ? 'submitted' : 'form'
    }
  },
  { immediate: true }
)

async function handleNameLookup() {
  lookupError.value = null
  lookupMessage.value = null
  if (!fullNameInput.value.trim()) {
    lookupError.value = 'Please enter your full name as written on your invitation.'
    return
  }

  isSearching.value = true
  try {
    const res = await $fetch<{
      found: boolean
      requiresCodeVerification: boolean
      message: string
    }>('/api/rsvp/lookup', {
      method: 'POST',
      body: { fullName: fullNameInput.value.trim() }
    })

    if (res.found) {
      nameMatchFound.value = true
      lookupMessage.value = res.message
    } else {
      nameMatchFound.value = false
      lookupError.value = res.message
    }
  } catch (err: any) {
    lookupError.value =
      err?.data?.data?.message ||
      err?.data?.statusMessage ||
      'Unable to search right now. Please try again.'
  } finally {
    isSearching.value = false
  }
}

async function handleCodeVerify() {
  lookupError.value = null
  if (!codeInput.value.trim()) {
    lookupError.value = 'Please enter your unique invitation code.'
    return
  }

  isSearching.value = true
  try {
    const payload = await $fetch<VerifiedInvitationPayload>('/api/rsvp/verify', {
      method: 'POST',
      body: {
        invitationCode: codeInput.value.trim(),
        fullName: searchMode.value === 'name' ? fullNameInput.value.trim() : undefined
      }
    })
    invitation.value = payload
    hydrateDecisions(payload)
    step.value = payload.already_submitted ? 'submitted' : 'form'
    emit('verified', payload)
  } catch (err: any) {
    lookupError.value =
      err?.data?.data?.message ||
      err?.data?.statusMessage ||
      'We could not verify that invitation code. Please double-check and try again.'
  } finally {
    isSearching.value = false
  }
}

function toggleAttendance(guestId: string) {
  const current = decisions[guestId]
  if (!current) return
  current.attendanceStatus = current.attendanceStatus === 'attending' ? 'declined' : 'attending'
}

function setAttendance(guestId: string, val: 'attending' | 'declined') {
  if (decisions[guestId]) {
    decisions[guestId].attendanceStatus = val
  }
}

function toggleRole(guestId: string) {
  const current = decisions[guestId]
  if (!current || current.roleResponse === 'not_applicable') return
  current.roleResponse = current.roleResponse === 'accepted' ? 'declined' : 'accepted'
}

function setRole(guestId: string, val: 'accepted' | 'declined') {
  if (decisions[guestId]) {
    decisions[guestId].roleResponse = val
  }
}

function openReview() {
  submitError.value = null
  step.value = 'review'
}

async function submitRsvp() {
  if (!invitation.value) return
  if (props.previewMode) {
    submitError.value =
      'Admin Preview Mode is active. Submitting is disabled so real guest records are not modified.'
    return
  }

  submitError.value = null
  isSubmitting.value = true
  try {
    const responses = invitation.value.guests.map((g) => ({
      guestId: g.id,
      attendanceStatus: decisions[g.id]?.attendanceStatus || 'declined',
      roleResponse: g.role_assignment?.is_entourage
        ? decisions[g.id]?.roleResponse === 'accepted'
          ? 'accepted'
          : 'declined'
        : 'not_applicable'
    }))

    const updated = await $fetch<VerifiedInvitationPayload>('/api/rsvp/submit', {
      method: 'POST',
      body: {
        invitationCode: invitation.value.invitation_code,
        verificationToken: invitation.value.verification_token || null,
        responses,
        personalMessage: personalMessage.value.trim() || null,
        messageAuthorName: messageAuthorName.value.trim() || invitation.value.group.group_name,
        messageIsPublic: messageIsPublic.value
      }
    })

    invitation.value = updated
    hydrateDecisions(updated)
    step.value = 'submitted'
    emit('submitted', updated)
  } catch (err: any) {
    if (err?.data?.data?.code === 'RSVP_ALREADY_SUBMITTED' && err?.data?.data?.invitation) {
      invitation.value = err.data.data.invitation
      hydrateDecisions(err.data.data.invitation)
      step.value = 'submitted'
      return
    }
    submitError.value =
      err?.data?.data?.message ||
      err?.data?.statusMessage ||
      'Unable to save your RSVP. Please try again.'
  } finally {
    isSubmitting.value = false
  }
}

function resetVerification() {
  invitation.value = null
  step.value = 'verify'
  nameMatchFound.value = false
  lookupMessage.value = null
  lookupError.value = null
  codeInput.value = ''
}

const confirmedList = computed(() => {
  if (!invitation.value) return []
  return invitation.value.guests.filter((g) =>
    step.value === 'submitted'
      ? g.rsvp_response.attendance_status === 'attending'
      : decisions[g.id]?.attendanceStatus === 'attending'
  )
})

const declinedList = computed(() => {
  if (!invitation.value) return []
  return invitation.value.guests.filter((g) =>
    step.value === 'submitted'
      ? g.rsvp_response.attendance_status === 'declined'
      : decisions[g.id]?.attendanceStatus === 'declined'
  )
})

const formattedDeadline = computed(() => {
  const dl = invitation.value?.rsvp_deadline || props.rsvpDeadline
  if (!dl) return null
  try {
    return new Date(dl).toLocaleDateString('en-US', {
      month: 'long',
      day: 'numeric',
      year: 'numeric',
      timeZone: 'Asia/Manila'
    })
  } catch {
    return dl
  }
})
</script>

<template>
  <section id="rsvp" class="relative py-16 sm:py-20">
    <div class="mx-auto max-w-4xl px-4 sm:px-6">
      <div class="paper-ivory relative overflow-hidden rounded-2xl px-6 py-12 sm:px-12 sm:py-16">
        <!-- Double Stationery Border -->
        <div
          class="pointer-events-none absolute inset-3 rounded-xl border border-champagne/90"
          aria-hidden="true"
        />

        <!-- Watercolor Corner Florals -->
        <img
          src="/images/floral-corner-ivory.jpg"
          alt=""
          aria-hidden="true"
          class="watercolor-multiply absolute -left-2 -top-2 w-28 opacity-80 sm:w-40"
        />
        <img
          src="/images/floral-corner-ivory.jpg"
          alt=""
          aria-hidden="true"
          class="watercolor-multiply absolute -bottom-2 -right-2 w-28 rotate-180 opacity-80 sm:w-40"
        />

        <div class="relative z-10 mx-auto max-w-2xl">
          <!-- RSVP Header -->
          <div class="text-center">
            <p class="font-heading text-xs font-bold uppercase tracking-[0.34em] text-rust">
              Répondez S’il Vous Plaît
            </p>
            <h2 class="mt-2 font-script text-5xl text-navy sm:text-6xl">
              Kindly Respond
            </h2>
            <p class="mt-1 font-handwriting text-2xl text-rust">
              We have reserved seats especially for you
            </p>
            <p v-if="formattedDeadline" class="mt-2 font-body text-xs text-navy/70">
              Kindly respond on or before <strong class="text-navy">{{ formattedDeadline }}</strong>
            </p>
            <WeddingBotanicalDivider tone="rust" class="my-4" />
          </div>

          <!-- Unconfigured Database Notice (Honest Production Behavior — Zero Fake Guests) -->
          <div
            v-if="!configured"
            class="mt-6 rounded-xl border border-burnt-orange/40 bg-champagne/30 p-6 text-center"
          >
            <Lock class="mx-auto h-7 w-7 text-rust" />
            <h3 class="mt-3 font-heading text-xl font-semibold text-navy">
              RSVP Database Ready to Connect
            </h3>
            <p class="mt-2 font-body text-sm leading-relaxed text-navy/85">
              This wedding website is connected to a real PostgreSQL &amp; Supabase backend with zero fabricated guest records. Configure your Supabase environment variables in <code class="rounded bg-ivory px-1.5 py-0.5 text-xs">.env</code> and apply the migrations in <code class="rounded bg-ivory px-1.5 py-0.5 text-xs">supabase/migrations/</code> to activate live guest verification and RSVP submissions.
            </p>
            <div class="mt-4">
              <NuxtLink to="/admin" class="btn-rust text-sm">
                View Setup Checklist in Admin
              </NuxtLink>
            </div>
          </div>

          <!-- RSVP Closed Notice -->
          <div
            v-else-if="!rsvpEnabled && !invitation"
            class="mt-6 rounded-xl border border-champagne bg-ivory-warm p-6 text-center"
          >
            <p class="font-heading text-xl font-semibold text-navy">RSVP Is Currently Closed</p>
            <p class="mt-2 font-body text-sm text-navy/80">
              Please reach out directly to Mark &amp; Desiree for any attendance updates.
            </p>
          </div>

          <!-- STEP 1: GUEST SEARCH & SECURE VERIFICATION -->
          <div v-else-if="step === 'verify'" class="mt-6">
            <!-- Mode Toggle -->
            <div class="mx-auto mb-6 grid max-w-md grid-cols-2 rounded-full border border-champagne bg-ivory-warm p-1">
              <button
                type="button"
                class="rounded-full px-4 py-2 font-heading text-sm font-semibold transition"
                :class="
                  searchMode === 'name'
                    ? 'bg-navy text-ivory shadow-sm'
                    : 'text-navy/75 hover:text-navy'
                "
                @click="
                  searchMode = 'name';
                  lookupError = null
                "
              >
                Find by Full Name
              </button>
              <button
                type="button"
                class="rounded-full px-4 py-2 font-heading text-sm font-semibold transition"
                :class="
                  searchMode === 'code'
                    ? 'bg-navy text-ivory shadow-sm'
                    : 'text-navy/75 hover:text-navy'
                "
                @click="
                  searchMode = 'code';
                  lookupError = null
                "
              >
                Invitation Code
              </button>
            </div>

            <!-- Mode A: Search by Full Name + Privacy Verification -->
            <form
              v-if="searchMode === 'name' && !nameMatchFound"
              class="space-y-4"
              @submit.prevent="handleNameLookup"
            >
              <div>
                <label
                  for="rsvp-full-name"
                  class="block font-heading text-sm font-semibold uppercase tracking-[0.16em] text-navy"
                >
                  Enter Your Full Name
                </label>
                <p class="mt-0.5 font-body text-xs text-navy/70">
                  Enter your first and last name as written on your invitation.
                </p>
                <div class="relative mt-2">
                  <Search class="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-rust/70" />
                  <input
                    id="rsvp-full-name"
                    v-model="fullNameInput"
                    type="text"
                    autocomplete="name"
                    placeholder="e.g., Maria Clara Santos"
                    class="w-full rounded-xl border border-champagne-dark bg-ivory-cream py-3 pl-10 pr-4 font-body text-sm text-navy placeholder:text-navy/40 focus:border-burnt-orange focus:outline-none focus:ring-2 focus:ring-burnt-orange/25"
                    required
                  />
                </div>
              </div>

              <div
                v-if="lookupError"
                class="flex items-start gap-2.5 rounded-xl border border-rust/40 bg-rust/10 p-3.5 text-sm text-rust-dark"
                role="alert"
              >
                <AlertCircle class="mt-0.5 h-4 w-4 shrink-0" />
                <span>{{ lookupError }}</span>
              </div>

              <button type="submit" class="btn-rust w-full" :disabled="isSearching">
                <Search class="h-4 w-4" />
                <span>{{ isSearching ? 'Searching Invitations...' : 'Find My Invitation' }}</span>
              </button>
            </form>

            <!-- Mode A Step 2 or Mode B: Invitation Code Verification -->
            <form v-else class="space-y-4" @submit.prevent="handleCodeVerify">
              <div
                v-if="lookupMessage && searchMode === 'name'"
                class="flex items-start gap-2.5 rounded-xl border border-champagne-dark bg-champagne/35 p-4 text-sm text-navy"
              >
                <CheckCircle2 class="mt-0.5 h-4 w-4 shrink-0 text-rust" />
                <div>
                  <p class="font-semibold">Invitation Found for {{ fullNameInput }}</p>
                  <p class="mt-0.5 text-xs text-navy/80">{{ lookupMessage }}</p>
                </div>
              </div>

              <div>
                <label
                  for="rsvp-code"
                  class="block font-heading text-sm font-semibold uppercase tracking-[0.16em] text-navy"
                >
                  Unique Invitation Code
                </label>
                <p class="mt-0.5 font-body text-xs text-navy/70">
                  Enter the private code provided by Mark &amp; Desiree (e.g. MD-XXXX-XXXX).
                </p>
                <div class="relative mt-2">
                  <KeyRound class="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-rust/70" />
                  <input
                    id="rsvp-code"
                    v-model="codeInput"
                    type="text"
                    autocomplete="off"
                    placeholder="MD-XXXX-XXXX"
                    class="w-full rounded-xl border border-champagne-dark bg-ivory-cream py-3 pl-10 pr-4 font-mono text-sm uppercase tracking-widest text-navy placeholder:text-navy/40 focus:border-burnt-orange focus:outline-none focus:ring-2 focus:ring-burnt-orange/25"
                    required
                  />
                </div>
              </div>

              <div
                v-if="lookupError"
                class="flex items-start gap-2.5 rounded-xl border border-rust/40 bg-rust/10 p-3.5 text-sm text-rust-dark"
                role="alert"
              >
                <AlertCircle class="mt-0.5 h-4 w-4 shrink-0" />
                <span>{{ lookupError }}</span>
              </div>

              <div class="flex flex-col gap-2 sm:flex-row">
                <button
                  v-if="searchMode === 'name' && nameMatchFound"
                  type="button"
                  class="rounded-full border border-navy/25 px-5 py-3 font-heading text-sm font-semibold text-navy transition hover:border-rust hover:text-rust"
                  @click="
                    nameMatchFound = false;
                    lookupMessage = null;
                    lookupError = null
                  "
                >
                  Back
                </button>
                <button type="submit" class="btn-rust flex-1" :disabled="isSearching">
                  <Lock class="h-4 w-4" />
                  <span>{{ isSearching ? 'Verifying...' : 'Unlock My Invitation' }}</span>
                </button>
              </div>
            </form>
          </div>

          <!-- STEP 2: RESERVED SEATS, ATTENDANCE TOGGLES, ROLE CONFIRMATION & MESSAGE -->
          <div v-else-if="step === 'form' && invitation" class="mt-6 space-y-6">
            <!-- Group & Reserved Seats Banner -->
            <div class="rounded-xl border border-champagne-dark bg-champagne/30 p-5">
              <div class="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p class="font-heading text-xs font-bold uppercase tracking-[0.22em] text-rust">
                    Verified Invitation
                  </p>
                  <h3 class="mt-0.5 font-display text-2xl font-semibold text-navy">
                    {{ invitation.group.group_name }}
                  </h3>
                  <p v-if="invitation.group.household_label" class="font-body text-xs text-navy/75">
                    {{ invitation.group.household_label }}
                  </p>
                </div>

                <div class="flex items-center gap-2 rounded-full bg-navy px-4 py-2 text-ivory">
                  <Users class="h-4 w-4 text-champagne" />
                  <span class="font-heading text-sm font-semibold tracking-wide">
                    {{ invitation.group.reserved_seats }}
                    {{ invitation.group.reserved_seats === 1 ? 'Reserved Seat' : 'Reserved Seats' }}
                  </span>
                </div>
              </div>

              <p class="mt-3 font-body text-xs text-navy/75">
                To honor our venue capacity, attendance is strictly limited to the invited guests named below.
              </p>
            </div>

            <!-- Deadline Passed Lock -->
            <div
              v-if="invitation.rsvp_deadline_passed"
              class="rounded-xl border border-rust/40 bg-rust/10 p-5 text-center text-sm text-rust-dark"
            >
              <p class="font-heading text-lg font-semibold">RSVP Deadline Has Passed</p>
              <p class="mt-1">
                Please contact Mark &amp; Desiree directly if you need to submit or update your response.
              </p>
            </div>

            <!-- Individual Guest Toggle Cards -->
            <template v-else>
              <div class="space-y-4">
                <div
                  v-for="guest in invitation.guests"
                  :key="guest.id"
                  class="rounded-xl border border-champagne bg-ivory-cream/90 p-5 shadow-sm"
                >
                  <div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <div class="flex flex-wrap items-center gap-2">
                        <h4 class="font-display text-lg font-semibold text-navy">
                          {{ guest.full_name }}
                        </h4>
                        <span
                          v-if="guest.role_assignment?.is_entourage"
                          class="inline-flex items-center gap-1 rounded-full bg-burnt-orange/15 px-3 py-0.5 font-heading text-xs font-bold uppercase tracking-wider text-rust"
                        >
                          <Sparkles class="h-3 w-3 text-burnt-orange" />
                          {{ guest.role_assignment.display_role_title }}
                        </span>
                      </div>
                      <p v-if="guest.seat_label" class="mt-0.5 font-body text-xs text-navy/65">
                        {{ guest.seat_label }}
                      </p>
                    </div>

                    <!-- Attendance Toggle Switch (Step 5 of TikTok Flow) -->
                    <div class="flex items-center gap-3">
                      <button
                        type="button"
                        role="switch"
                        :aria-checked="decisions[guest.id]?.attendanceStatus === 'attending'"
                        :aria-label="`Attendance toggle for ${guest.full_name}`"
                        class="relative inline-flex h-8 w-14 shrink-0 cursor-pointer items-center rounded-full border transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-burnt-orange focus:ring-offset-2"
                        :class="
                          decisions[guest.id]?.attendanceStatus === 'attending'
                            ? 'border-rust bg-rust'
                            : 'border-navy/25 bg-champagne/70'
                        "
                        @click="toggleAttendance(guest.id)"
                      >
                        <span
                          class="inline-block h-6 w-6 transform rounded-full bg-ivory shadow transition-transform duration-200"
                          :class="
                            decisions[guest.id]?.attendanceStatus === 'attending'
                              ? 'translate-x-7'
                              : 'translate-x-1'
                          "
                        />
                      </button>

                      <div class="flex rounded-full border border-champagne bg-ivory p-0.5 text-xs">
                        <button
                          type="button"
                          class="rounded-full px-3 py-1.5 font-heading font-semibold transition"
                          :class="
                            decisions[guest.id]?.attendanceStatus === 'attending'
                              ? 'bg-rust text-ivory'
                              : 'text-navy/70 hover:text-navy'
                          "
                          @click="setAttendance(guest.id, 'attending')"
                        >
                          Joyfully Accept
                        </button>
                        <button
                          type="button"
                          class="rounded-full px-3 py-1.5 font-heading font-semibold transition"
                          :class="
                            decisions[guest.id]?.attendanceStatus === 'declined'
                              ? 'bg-navy text-ivory'
                              : 'text-navy/70 hover:text-navy'
                          "
                          @click="setAttendance(guest.id, 'declined')"
                        >
                          Respectfully Decline
                        </button>
                      </div>
                    </div>
                  </div>

                  <!-- Independent Entourage Wedding Role Confirmation (Step 6) -->
                  <div
                    v-if="guest.role_assignment?.is_entourage"
                    class="mt-4 rounded-lg border border-champagne-dark/80 bg-champagne/25 p-4"
                  >
                    <p class="font-heading text-xs font-bold uppercase tracking-[0.2em] text-rust">
                      Wedding Role Confirmation — {{ guest.role_assignment.display_role_title }}
                    </p>
                    <p
                      v-if="guest.role_assignment.role_question"
                      class="mt-1 font-handwriting text-xl text-navy"
                    >
                      {{ guest.role_assignment.role_question }}
                    </p>
                    <p class="mt-0.5 font-body text-[11px] text-navy/70">
                      You may accept or decline your wedding role independently of your wedding attendance.
                    </p>

                    <div class="mt-3 flex flex-wrap items-center gap-3">
                      <button
                        type="button"
                        role="switch"
                        :aria-checked="decisions[guest.id]?.roleResponse === 'accepted'"
                        :aria-label="`Wedding role toggle for ${guest.full_name}`"
                        class="relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full border transition-colors"
                        :class="
                          decisions[guest.id]?.roleResponse === 'accepted'
                            ? 'border-burnt-orange bg-burnt-orange'
                            : 'border-navy/25 bg-ivory'
                        "
                        @click="toggleRole(guest.id)"
                      >
                        <span
                          class="inline-block h-5 w-5 transform rounded-full bg-ivory shadow transition-transform"
                          :class="
                            decisions[guest.id]?.roleResponse === 'accepted'
                              ? 'translate-x-6'
                              : 'translate-x-1'
                          "
                        />
                      </button>

                      <div class="flex flex-wrap gap-2">
                        <button
                          type="button"
                          class="rounded-full border px-4 py-1.5 font-heading text-xs font-semibold transition"
                          :class="
                            decisions[guest.id]?.roleResponse === 'accepted'
                              ? 'border-burnt-orange bg-burnt-orange text-ivory'
                              : 'border-champagne-dark bg-ivory text-navy/80 hover:border-burnt-orange'
                          "
                          @click="setRole(guest.id, 'accepted')"
                        >
                          Accept Wedding Role
                        </button>
                        <button
                          type="button"
                          class="rounded-full border px-4 py-1.5 font-heading text-xs font-semibold transition"
                          :class="
                            decisions[guest.id]?.roleResponse === 'declined'
                              ? 'border-navy bg-navy text-ivory'
                              : 'border-champagne-dark bg-ivory text-navy/80 hover:border-navy'
                          "
                          @click="setRole(guest.id, 'declined')"
                        >
                          Decline Wedding Role
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <!-- Optional Personal Message for Mark & Desiree (Step 7) -->
              <div class="rounded-xl border border-champagne bg-ivory-cream/90 p-5">
                <label
                  for="rsvp-personal-msg"
                  class="flex items-center gap-2 font-heading text-sm font-semibold uppercase tracking-[0.16em] text-navy"
                >
                  <MessageSquareHeart class="h-4 w-4 text-burnt-orange" />
                  <span>Leave a Personal Message for Mark &amp; Desiree (Optional)</span>
                </label>

                <textarea
                  id="rsvp-personal-msg"
                  v-model="personalMessage"
                  rows="3"
                  maxlength="2000"
                  placeholder="Write your warm wishes, prayers, or a little note for the couple..."
                  class="mt-2.5 w-full rounded-xl border border-champagne-dark bg-ivory p-3.5 font-body text-sm text-navy placeholder:text-navy/40 focus:border-burnt-orange focus:outline-none focus:ring-2 focus:ring-burnt-orange/25"
                />

                <div class="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div class="flex-1">
                    <label for="rsvp-author" class="sr-only">Message Signature</label>
                    <input
                      id="rsvp-author"
                      v-model="messageAuthorName"
                      type="text"
                      maxlength="120"
                      placeholder="Signed by..."
                      class="w-full rounded-lg border border-champagne bg-ivory px-3 py-1.5 font-body text-xs text-navy focus:border-burnt-orange focus:outline-none"
                    />
                  </div>
                  <label class="inline-flex cursor-pointer items-center gap-2 font-body text-xs text-navy/80">
                    <input
                      v-model="messageIsPublic"
                      type="checkbox"
                      class="h-4 w-4 rounded border-champagne-dark accent-rust"
                    />
                    <span>Display on Guest Messages Wall</span>
                  </label>
                </div>
              </div>

              <div class="flex flex-col gap-3 sm:flex-row sm:justify-between">
                <button
                  v-if="!initialInvitation"
                  type="button"
                  class="rounded-full border border-navy/25 px-5 py-3 font-heading text-sm font-semibold text-navy transition hover:border-rust hover:text-rust"
                  @click="resetVerification"
                >
                  Search Another Name
                </button>
                <button type="button" class="btn-rust flex-1 sm:flex-initial" @click="openReview">
                  <ClipboardCheck class="h-4 w-4" />
                  <span>Review Responses</span>
                </button>
              </div>
            </template>
          </div>

          <!-- STEP 3: REVIEW RESPONSES BEFORE PERMANENT SUBMISSION (Step 8) -->
          <div v-else-if="step === 'review' && invitation" class="mt-6 space-y-6">
            <div class="rounded-xl border border-champagne-dark bg-champagne/25 p-5 text-center">
              <p class="font-heading text-xs font-bold uppercase tracking-[0.24em] text-rust">
                Please Review Your RSVP
              </p>
              <h3 class="mt-1 font-display text-2xl font-semibold text-navy">
                {{ invitation.group.group_name }}
              </h3>
              <p class="mt-1 font-body text-xs text-navy/75">
                Once submitted, your RSVP will be locked to prevent duplicate entries.
              </p>
            </div>

            <div class="divide-y divide-champagne rounded-xl border border-champagne bg-ivory-cream">
              <div
                v-for="guest in invitation.guests"
                :key="guest.id"
                class="flex flex-col gap-2 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <p class="font-display text-base font-semibold text-navy">{{ guest.full_name }}</p>
                  <p
                    v-if="guest.role_assignment?.is_entourage"
                    class="font-body text-xs text-navy/75"
                  >
                    {{ guest.role_assignment.display_role_title }}:
                    <strong
                      :class="
                        decisions[guest.id]?.roleResponse === 'accepted'
                          ? 'text-burnt-orange'
                          : 'text-navy/70'
                      "
                    >
                      {{
                        decisions[guest.id]?.roleResponse === 'accepted'
                          ? 'Role Accepted'
                          : 'Role Declined'
                      }}
                    </strong>
                  </p>
                </div>

                <span
                  class="inline-flex w-fit items-center gap-1.5 rounded-full px-3.5 py-1 font-heading text-xs font-bold uppercase tracking-wider"
                  :class="
                    decisions[guest.id]?.attendanceStatus === 'attending'
                      ? 'bg-rust text-ivory'
                      : 'bg-navy/10 text-navy'
                  "
                >
                  <CheckCircle2
                    v-if="decisions[guest.id]?.attendanceStatus === 'attending'"
                    class="h-3.5 w-3.5"
                  />
                  <XCircle v-else class="h-3.5 w-3.5" />
                  {{
                    decisions[guest.id]?.attendanceStatus === 'attending'
                      ? 'Joyfully Attending'
                      : 'Respectfully Declined'
                  }}
                </span>
              </div>
            </div>

            <div
              v-if="personalMessage.trim()"
              class="rounded-xl border border-champagne bg-ivory-warm p-4"
            >
              <p class="font-heading text-xs font-bold uppercase tracking-[0.2em] text-rust">
                Your Message
              </p>
              <p class="mt-1.5 font-body text-sm italic text-navy/90">“{{ personalMessage.trim() }}”</p>
              <p class="mt-1 font-handwriting text-lg text-rust">
                — {{ messageAuthorName || invitation.group.group_name }}
              </p>
            </div>

            <div
              v-if="submitError"
              class="flex items-start gap-2.5 rounded-xl border border-rust/40 bg-rust/10 p-3.5 text-sm text-rust-dark"
              role="alert"
            >
              <AlertCircle class="mt-0.5 h-4 w-4 shrink-0" />
              <span>{{ submitError }}</span>
            </div>

            <div class="flex flex-col gap-3 sm:flex-row sm:justify-between">
              <button
                type="button"
                class="rounded-full border border-navy/25 px-6 py-3 font-heading text-sm font-semibold text-navy transition hover:border-rust hover:text-rust"
                :disabled="isSubmitting"
                @click="step = 'form'"
              >
                Go Back &amp; Edit
              </button>
              <button
                type="button"
                class="btn-rust flex-1 sm:flex-initial"
                :disabled="isSubmitting"
                @click="submitRsvp"
              >
                <Send class="h-4 w-4" />
                <span>{{ isSubmitting ? 'Saving RSVP...' : 'Confirm & Submit RSVP' }}</span>
              </button>
            </div>
          </div>

          <!-- STEP 4: THANK YOU / RSVP ALREADY SUBMITTED SUMMARY (Steps 9 & 10) -->
          <div v-else-if="step === 'submitted' && invitation" class="mt-6 space-y-6 text-center">
            <div class="rounded-xl border border-champagne-dark bg-champagne/30 p-6">
              <CheckCircle2 class="mx-auto h-10 w-10 text-rust" />
              <span
                class="mt-3 inline-block rounded-full bg-navy px-4 py-1 font-heading text-[11px] font-bold uppercase tracking-[0.24em] text-champagne"
              >
                RSVP Already Submitted
              </span>
              <h3 class="mt-3 font-script text-4xl text-navy sm:text-5xl">
                Thank You, {{ invitation.group.group_name }}!
              </h3>
              <p class="mt-2 font-body text-sm leading-relaxed text-navy/85">
                Your response has been permanently recorded. We are so grateful for your love and support as we prepare for May 11, 2027.
              </p>
            </div>

            <!-- Confirmed vs Declined Attendance Summary -->
            <div class="grid grid-cols-1 gap-4 text-left sm:grid-cols-2">
              <div class="rounded-xl border border-champagne bg-ivory-cream p-5">
                <p class="font-heading text-xs font-bold uppercase tracking-[0.22em] text-rust">
                  Confirmed Attending ({{ confirmedList.length }})
                </p>
                <ul v-if="confirmedList.length > 0" class="mt-2.5 space-y-2 text-sm text-navy">
                  <li v-for="g in confirmedList" :key="g.id" class="flex flex-col">
                    <span class="font-semibold">{{ g.full_name }}</span>
                    <span
                      v-if="g.role_assignment?.is_entourage"
                      class="text-xs text-burnt-orange"
                    >
                      {{ g.role_assignment.display_role_title }} —
                      {{
                        g.rsvp_response.role_response === 'accepted'
                          ? 'Accepted Role'
                          : 'Declined Role'
                      }}
                    </span>
                  </li>
                </ul>
                <p v-else class="mt-2 font-body text-xs italic text-navy/60">None</p>
              </div>

              <div class="rounded-xl border border-champagne bg-ivory-cream p-5">
                <p class="font-heading text-xs font-bold uppercase tracking-[0.22em] text-navy/70">
                  Respectfully Declined ({{ declinedList.length }})
                </p>
                <ul v-if="declinedList.length > 0" class="mt-2.5 space-y-2 text-sm text-navy/80">
                  <li v-for="g in declinedList" :key="g.id" class="flex flex-col">
                    <span>{{ g.full_name }}</span>
                    <span
                      v-if="g.role_assignment?.is_entourage"
                      class="text-xs text-navy/60"
                    >
                      {{ g.role_assignment.display_role_title }} —
                      {{
                        g.rsvp_response.role_response === 'accepted'
                          ? 'Accepted Role'
                          : 'Declined Role'
                      }}
                    </span>
                  </li>
                </ul>
                <p v-else class="mt-2 font-body text-xs italic text-navy/60">None</p>
              </div>
            </div>

            <div
              v-if="invitation.existing_message"
              class="rounded-xl border border-champagne bg-ivory-warm p-5 text-left"
            >
              <p class="font-heading text-xs font-bold uppercase tracking-[0.2em] text-rust">
                Your Recorded Message
              </p>
              <p class="mt-1.5 font-body text-sm italic text-navy/90">
                “{{ invitation.existing_message.message }}”
              </p>
            </div>

            <p class="font-body text-xs text-navy/70">
              Need to make a change to your response? Please message Mark &amp; Desiree so they can reopen your invitation.
            </p>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>
