<script setup lang="ts">
import type { PublicSitePayload, VerifiedInvitationPayload } from '~/types/wedding'

const props = defineProps<{
  site: PublicSitePayload
  initialInvitation?: VerifiedInvitationPayload | null
  guestBanner?: string | null
  previewMode?: boolean
}>()
const emit = defineEmits<{
  (e: 'submitted', invitation: VerifiedInvitationPayload): void
}>()

const settings = computed(() => props.site.settings)
const visibility = computed(() => settings.value.section_visibility)
const navigationVisibility = computed(() => ({
  ...visibility.value,
  love_story: visibility.value.love_story && settings.value.love_story.length > 0,
  gallery: visibility.value.gallery && props.site.gallery.some(photo =>
    photo.category === 'gallery' || photo.category === 'hero_polaroid'
  ),
  faqs: visibility.value.faqs && settings.value.faqs.length > 0
}))
const verified = ref<VerifiedInvitationPayload | null>(null)
const invitation = computed(() => props.initialInvitation || verified.value)
</script>

<template>
  <WeddingSiteNavigation
    :visibility="navigationVisibility"
    :couple-label="`${settings.partner_one_name} & ${settings.partner_two_name}`"
  />

  <main class="[&>section]:scroll-mt-20">
    <WeddingScrapbookHero :settings="settings" :polaroids="site.gallery" :guest-banner="guestBanner">
      <template #note>
        <WeddingPersonalMessageCard v-if="invitation" :invitation="invitation" />
      </template>
    </WeddingScrapbookHero>

    <WeddingEntourage v-if="visibility.entourage" :entries="site.entourage" />
    <WeddingCountdown :settings="settings" />
    <WeddingAdditionalSections
      :settings="settings"
      :events="site.events"
      :gallery="site.gallery"
      :messages="site.messages"
    />
    <WeddingVenues :settings="settings" :events="site.events" />
    <WeddingColorPaletteSection v-if="visibility.dress_code" :dress-code="settings.dress_code" show-dress-code />

    <WeddingRsvpSection
      v-if="visibility.rsvp"
      :configured="site.configured"
      :rsvp-enabled="settings.rsvp_enabled"
      :rsvp-deadline="settings.rsvp_deadline"
      :initial-invitation="initialInvitation"
      :preview-mode="previewMode"
      @verified="verified = $event"
      @submitted="emit('submitted', $event)"
    />
  </main>
</template>
