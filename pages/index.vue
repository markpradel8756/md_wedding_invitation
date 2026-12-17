<script setup lang="ts">
import { Heart, Lock } from 'lucide-vue-next'
import type { VerifiedInvitationPayload } from '~/types/wedding'
import { formatWeddingDate, useWeddingSite } from '~/composables/useWeddingSite'

const { data: site, refresh: refreshSite } = await useWeddingSite()

const settings = computed(() => site.value.settings)
const verifiedInvitation = ref<VerifiedInvitationPayload | null>(null)
const hasOpenedEnvelope = ref(false)

useHead(() => ({
  title: settings.value.website_title || 'Mark & Desiree Wedding',
  meta: [
    {
      name: 'description',
      content: `${settings.value.website_title} — ${settings.value.wedding_day_label}, ${formatWeddingDate(settings.value.wedding_date)}. ${settings.value.tagline}`
    }
  ]
}))

function onInvitationVerified(inv: VerifiedInvitationPayload) {
  verifiedInvitation.value = inv
}

async function onRsvpSubmitted(inv: VerifiedInvitationPayload) {
  verifiedInvitation.value = inv
  await refreshSite()
}
</script>

<template>
  <div class="scrapbook-canvas min-h-screen text-ivory">
    <!-- Interactive M&D Loader & Burnt Orange Wax-Seal Envelope Opening -->
    <WeddingOpeningExperience
      :partner-one="settings.partner_one_name"
      :partner-two="settings.partner_two_name"
      :wedding-date-label="formatWeddingDate(settings.wedding_date)"
      @opened="hasOpenedEnvelope = true"
    />

    <!-- Sticky Scrapbook Navigation -->
    <WeddingSiteNavigation
      :visibility="settings.section_visibility"
      :couple-label="`${settings.partner_one_name} & ${settings.partner_two_name}`"
    />

    <main>
      <!-- Main Scrapbook Hero Composition -->
      <WeddingScrapbookHero
        :settings="settings"
        :polaroids="site.gallery"
      />

      <!-- Formal Wedding Invitation Letter & #TheRightMarkForDesiree -->
      <WeddingInvitationLetter :settings="settings" />

      <!-- Live Wedding Countdown Card -->
      <WeddingCountdown :settings="settings" />

      <!-- Personalized Entourage & Champagne Scalloped Personal Message (when verified as entourage) -->
      <WeddingPersonalMessageCard
        v-if="verifiedInvitation"
        :invitation="verifiedInvitation"
      />

      <!-- Wedding Color Palette & Attire Guide -->
      <WeddingColorPaletteSection
        :dress-code="settings.dress_code"
        :show-dress-code="settings.section_visibility.dress_code"
      />

      <!-- Configurable Wedding Sections (Love Story, Ceremony, Reception, Program, Maps, Entourage, Gallery, FAQs, Wishes) -->
      <WeddingAdditionalSections
        :settings="settings"
        :events="site.events"
        :gallery="site.gallery"
        :messages="site.messages"
        :entourage="site.entourage"
      />

      <!-- Interactive Guest RSVP System -->
      <WeddingRsvpSection
        v-if="settings.section_visibility.rsvp"
        :configured="site.configured"
        :rsvp-enabled="settings.rsvp_enabled"
        :rsvp-deadline="settings.rsvp_deadline"
        @verified="onInvitationVerified"
        @submitted="onRsvpSubmitted"
      />
    </main>

    <!-- Romantic Vintage Scrapbook Footer -->
    <footer class="relative overflow-hidden border-t border-champagne/20 bg-navy-deep/80 py-14 text-center">
      <div class="mx-auto max-w-4xl px-4">
        <div class="mx-auto mb-5 h-16 w-16 overflow-hidden rounded-full border-2 border-champagne/70 shadow-wax">
          <img
            src="/images/wax-seal-md.jpg"
            alt="M&D Monogram Wax Seal"
            class="h-full w-full scale-[1.42] object-cover"
          />
        </div>

        <p class="font-script text-4xl text-ivory sm:text-5xl">
          {{ settings.partner_one_name }} &amp; {{ settings.partner_two_name }}
        </p>
        <p class="mt-2 font-heading text-xs uppercase tracking-[0.34em] text-champagne">
          {{ settings.wedding_day_label }} • {{ formatWeddingDate(settings.wedding_date) }}
        </p>
        <p class="mt-1 font-handwriting text-2xl text-burnt-orange-light">
          {{ settings.tagline || 'Together, Forever Begins.' }}
        </p>
        <p class="mt-2 font-heading text-xs font-semibold tracking-[0.24em] text-champagne/90">
          #TheRightMarkForDesiree
        </p>

        <div class="mt-8 flex flex-wrap items-center justify-center gap-4 text-xs text-champagne/65">
          <span class="inline-flex items-center gap-1">
            Crafted with <Heart class="h-3.5 w-3.5 text-burnt-orange" /> for Mark &amp; Desiree
          </span>
          <span>•</span>
          <NuxtLink
            to="/admin"
            class="inline-flex items-center gap-1 transition hover:text-champagne"
          >
            <Lock class="h-3 w-3" />
            <span>Admin Dashboard</span>
          </NuxtLink>
        </div>
      </div>
    </footer>
  </div>
</template>
