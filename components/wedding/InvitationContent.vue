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
const visibility = computed(() => ({
  ...settings.value.section_visibility,
  entourage: settings.value.section_visibility.entourage && props.site.entourage.length > 0
}))
const verified = ref<VerifiedInvitationPayload | null>(null)
const invitation = computed(() => props.initialInvitation || verified.value)
</script>

<template>
  <WeddingSiteNavigation
    :visibility="visibility"
    :couple-label="`${settings.partner_one_name} & ${settings.partner_two_name}`"
  />

  <main class="[&>section]:scroll-mt-20">
    <WeddingScrapbookHero :settings="settings" :polaroids="site.gallery" :guest-banner="guestBanner">
      <template #note>
        <WeddingPersonalMessageCard v-if="invitation" :invitation="invitation" />
      </template>
      <template #scrapbook>
        <WeddingAdditionalSections
          :settings="settings"
          :events="site.events"
          :gallery="site.gallery"
          :messages="site.messages"
        />
      </template>
    </WeddingScrapbookHero>

    <WeddingEntourage v-if="visibility.entourage" :entries="site.entourage" />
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
