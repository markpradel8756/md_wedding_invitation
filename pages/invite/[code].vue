<script setup lang="ts">
import { AlertCircle, ArrowLeft, Eye, Heart, Lock } from 'lucide-vue-next'
import type { VerifiedInvitationPayload } from '~/types/wedding'
import { formatWeddingDate, useWeddingSite } from '~/composables/useWeddingSite'

const route = useRoute()
const code = computed(() => String(route.params.code || '').trim())
const isPreview = computed(() => route.query.preview === '1')

const { data: site, refresh: refreshSite } = await useWeddingSite()
const settings = computed(() => site.value.settings)

const {
  data: inviteData,
  error: inviteError,
  refresh: refreshInvite
} = await useAsyncData<VerifiedInvitationPayload | null>(
  `personalized-invite-${code.value}`,
  async () => {
    if (!code.value) return null
    return await $fetch<VerifiedInvitationPayload>(
      `/api/rsvp/invite/${encodeURIComponent(code.value)}`,
      {
        query: isPreview.value ? { preview: '1' } : undefined
      }
    )
  }
)

const invitation = ref<VerifiedInvitationPayload | null>(inviteData.value || null)
watch(inviteData, (val) => {
  if (val) invitation.value = val
})

useHead(() => ({
  title: invitation.value
    ? `${invitation.value.group.group_name} | ${settings.value.website_title}`
    : settings.value.website_title
}))

const guestGreeting = computed(() => {
  if (!invitation.value) return null
  return `Personal Invitation for ${invitation.value.group.group_name}`
})

async function onRsvpSubmitted(updated: VerifiedInvitationPayload) {
  invitation.value = updated
  await Promise.all([refreshSite(), refreshInvite()])
}
</script>

<template>
  <div class="scrapbook-canvas min-h-screen text-ivory">
    <!-- Admin Preview Banner -->
    <div
      v-if="isPreview"
      class="sticky top-0 z-50 flex flex-wrap items-center justify-between gap-2 bg-burnt-orange px-4 py-2 text-xs font-semibold text-ivory shadow-md"
    >
      <span class="inline-flex items-center gap-2">
        <Eye class="h-4 w-4" />
        <span>Admin Preview Mode — Viewing personalized invitation for {{ invitation?.group.group_name || code }}</span>
      </span>
      <NuxtLink to="/admin" class="underline hover:text-champagne">
        Return to Admin Dashboard
      </NuxtLink>
    </div>

    <!-- Invalid / Not Found Invitation Screen -->
    <div
      v-if="inviteError || !invitation"
      class="flex min-h-screen items-center justify-center px-4 py-16"
    >
      <div class="paper-ivory max-w-lg rounded-2xl p-8 text-center sm:p-10">
        <AlertCircle class="mx-auto h-10 w-10 text-rust" />
        <h1 class="mt-4 font-heading text-3xl font-semibold text-navy">
          Invitation Link Not Found
        </h1>
        <p class="mt-2 font-body text-sm leading-relaxed text-navy/80">
          {{
            inviteError?.data?.statusMessage ||
            'We could not locate an invitation matching this link. You can still search by your full name and invitation code on the main wedding website.'
          }}
        </p>
        <div class="mt-6 flex flex-wrap justify-center gap-3">
          <NuxtLink to="/" class="btn-rust">
            <ArrowLeft class="h-4 w-4" />
            <span>Go to Wedding Website</span>
          </NuxtLink>
        </div>
      </div>
    </div>

    <!-- Valid Personalized Wedding Invitation Experience -->
    <template v-else>
      <WeddingOpeningExperience
        :partner-one="settings.partner_one_name"
        :partner-two="settings.partner_two_name"
        :wedding-date-label="formatWeddingDate(settings.wedding_date)"
        :guest-greeting="guestGreeting"
        :skip-initially="isPreview"
      />

      <WeddingSiteNavigation
        :visibility="settings.section_visibility"
        :couple-label="`${settings.partner_one_name} & ${settings.partner_two_name}`"
      />

      <main>
        <WeddingScrapbookHero
          :settings="settings"
          :polaroids="site.gallery"
          :guest-banner="guestGreeting"
        />

        <!-- Formal Wedding Invitation Letter & #TheRightMarkForDesiree -->
        <WeddingInvitationLetter :settings="settings" />

        <!-- Personalized Entourage Invitation + Vintage Champagne Scalloped Personal Note -->
        <WeddingPersonalMessageCard :invitation="invitation" />

        <WeddingCountdown :settings="settings" />

        <WeddingColorPaletteSection
          :dress-code="settings.dress_code"
          :show-dress-code="settings.section_visibility.dress_code"
        />

        <WeddingAdditionalSections
          :settings="settings"
          :events="site.events"
          :gallery="site.gallery"
          :messages="site.messages"
          :entourage="site.entourage"
        />

        <WeddingRsvpSection
          :configured="site.configured"
          :rsvp-enabled="settings.rsvp_enabled"
          :rsvp-deadline="settings.rsvp_deadline"
          :initial-invitation="invitation"
          :preview-mode="isPreview"
          @submitted="onRsvpSubmitted"
        />
      </main>

      <footer class="border-t border-champagne/20 bg-navy-deep/80 py-12 text-center">
        <p class="font-script text-4xl text-ivory">
          {{ settings.partner_one_name }} &amp; {{ settings.partner_two_name }}
        </p>
        <p class="mt-1 font-heading text-xs uppercase tracking-[0.32em] text-champagne">
          {{ settings.wedding_day_label }} • {{ formatWeddingDate(settings.wedding_date) }}
        </p>
        <p class="mt-1.5 font-heading text-xs font-semibold tracking-[0.24em] text-burnt-orange-light">
          #TheRightMarkForDesiree
        </p>
        <div class="mt-5 flex items-center justify-center gap-3 text-xs text-champagne/65">
          <span class="inline-flex items-center gap-1">
            <Heart class="h-3.5 w-3.5 text-burnt-orange" /> Together, Forever Begins.
          </span>
          <span>•</span>
          <NuxtLink to="/admin" class="inline-flex items-center gap-1 hover:text-champagne">
            <Lock class="h-3 w-3" /> Admin
          </NuxtLink>
        </div>
      </footer>
    </template>
  </div>
</template>
